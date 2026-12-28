'use strict';
/**
 * api/_lib/ai-docs.js — คลังเอกสาร RAG ของผู้ช่วย AI (Chunking + Hybrid pg_trgm/Keyword Retrieval บน Neon Postgres)
 *   GET    /api/ai-docs                  → รายการเอกสารทั้งหมดในคลัง RAG (Admin)
 *   GET    /api/ai-docs?q=...            → ทดสอบค้นหา chunk ที่เกี่ยวข้องกับคำถาม (Admin)
 *   POST   /api/ai-docs                  → เพิ่มเอกสารใหม่ + แบ่ง chunk อัตโนมัติ (Admin: admin|editor)
 *   PATCH  /api/ai-docs                  → แก้ไขเอกสาร/เปิด-ปิด + re-chunk อัตโนมัติ (Admin: admin|editor)
 *   DELETE /api/ai-docs?id=123           → ลบเอกสารและ chunk ทั้งหมด (Admin: admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, logAudit, cleanStr,
} = require('./_db');

function extractKeywords(text) {
  const clean = String(text || '').toLowerCase().replace(/[#*_`[\]()<>|]/g, ' ');
  const tokens = clean.match(/[ก-๛]{2,}|[a-z0-9][a-z0-9._-]{1,}/gi) || [];
  const freq = new Map();
  for (const t of tokens) {
    if (t.length > 48) continue;
    freq.set(t, (freq.get(t) || 0) + 1);
  }
  return Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 45)
    .map(([w]) => w)
    .join(' ');
}

function chunkDocument(rawText, docTitle) {
  const text = String(rawText || '').replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  const blocks = text.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const chunks = [];
  let heading = cleanStr(docTitle || '', 200);
  let buf = '';

  const flush = () => {
    const body = buf.trim();
    if (!body) return;
    chunks.push({
      heading,
      content: body.slice(0, 1500),
      keywords: extractKeywords(heading + ' ' + body),
      char_len: Math.min(body.length, 1500),
    });
    buf = body.length > 180 ? body.slice(-120) + '\n' : '';
  };

  for (const blk of blocks) {
    const hMatch = blk.match(/^#{1,4}\s+(.+)/);
    if (hMatch) {
      if (buf.trim().length > 220) flush();
      heading = cleanStr(hMatch[1].replace(/[*`#]/g, ''), 200);
      buf = (buf ? buf + '\n' : '') + blk;
      continue;
    }
    if ((buf + '\n\n' + blk).length > 920 && buf.trim().length > 160) flush();
    if (blk.length > 1200) {
      const parts = blk.match(/[\s\S]{1,880}(?:\s|$)/g) || [blk];
      for (const p of parts) {
        if ((buf + '\n' + p).length > 960 && buf.trim().length > 100) flush();
        buf = (buf ? buf + '\n' : '') + p.trim();
      }
    } else {
      buf = (buf ? buf + '\n\n' : '') + blk;
    }
  }
  if (buf.trim()) {
    chunks.push({
      heading,
      content: buf.trim().slice(0, 1500),
      keywords: extractKeywords(heading + ' ' + buf),
      char_len: Math.min(buf.trim().length, 1500),
    });
  }
  return chunks.slice(0, 180);
}

function queryTerms(question) {
  const q = String(question || '').trim().toLowerCase();
  const raw = q.match(/[ก-๛]{2,}|[a-z0-9]{2,}/gi) || [];
  const terms = new Set();
  for (const tok of raw) {
    terms.add(tok);
    if (/^[ก-๛]+$/.test(tok) && tok.length >= 8) {
      for (let i = 0; i <= tok.length - 4 && terms.size < 18; i += 3) {
        terms.add(tok.slice(i, i + 5));
      }
    }
    if (terms.size >= 18) break;
  }
  return Array.from(terms).slice(0, 14);
}

async function retrieveRelevantChunks(sql, question, topK = 4) {
  const q = cleanStr(question, 400);
  if (!q || q.length < 2) return [];
  const k = Math.max(1, Math.min(8, Number(topK) || 4));
  const terms = queryTerms(q);

  const candidates = await sql`
    SELECT c.id, c.document_id, c.chunk_index, c.heading, c.content, c.keywords,
           d.title AS doc_title, d.category AS doc_category, d.source_name,
           GREATEST(
             word_similarity(${q}, c.content),
             word_similarity(${q}, c.heading),
             word_similarity(${q}, c.keywords)
           ) AS sim
    FROM ai_doc_chunks c
    JOIN ai_documents d ON d.id = c.document_id
    WHERE d.is_active = TRUE
    ORDER BY sim DESC
    LIMIT 30
  `;
  if (!candidates.length) return [];

  const scored = candidates.map((row) => {
    const hay = `${row.doc_title} ${row.heading} ${row.content} ${row.keywords}`.toLowerCase();
    let hits = 0;
    for (const t of terms) if (hay.includes(t)) hits++;
    const termRatio = terms.length ? hits / terms.length : 0;
    const score = Number(row.sim || 0) * 0.65 + termRatio * 0.55;
    return { ...row, score: Number(score.toFixed(4)), hits };
  });

  return scored
    .filter((r) => r.score >= 0.14 || r.hits >= 2)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

async function replaceChunks(sql, docId, chunks) {
  await sql`DELETE FROM ai_doc_chunks WHERE document_id = ${docId}`;
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    await sql`
      INSERT INTO ai_doc_chunks (document_id, chunk_index, heading, content, keywords, char_len)
      VALUES (${docId}, ${i}, ${ch.heading}, ${ch.content}, ${ch.keywords}, ${ch.char_len})
    `;
  }
  await sql`UPDATE ai_documents SET chunk_count = ${chunks.length}, updated_at = NOW() WHERE id = ${docId}`;
}

async function handler(req, res) {
  const { handled } = applyCors(req, res, 'GET, POST, PATCH, DELETE, OPTIONS');
  if (handled) return;

  const admin = await requireAdmin(req, res);
  if (!admin) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET') {
      if (q.q && String(q.q).trim()) {
        const matches = await retrieveRelevantChunks(sql, q.q, Number(q.k) || 5);
        return sendJson(res, 200, { query: cleanStr(q.q, 240), matches });
      }

      const docs = await sql`
        SELECT id, slug, title, category, source_name, object_key,
               LENGTH(raw_text)::int AS text_len, chunk_count, is_active, created_at, updated_at
        FROM ai_documents
        ORDER BY updated_at DESC, id DESC
      `;
      const [stats] = await sql`
        SELECT COUNT(*)::int AS total_chunks, COALESCE(SUM(char_len), 0)::int AS total_chars
        FROM ai_doc_chunks
      `;
      return sendJson(res, 200, { documents: docs, stats: stats || { total_chunks: 0, total_chars: 0 } });
    }

    if (req.method === 'POST') {
      if (!['superadmin', 'admin', 'editor'].includes(admin.role)) {
        return sendJson(res, 403, { error: `บทบาท "${admin.role}" ไม่มีสิทธิ์แก้ไขคลังเอกสาร AI` });
      }
      let body;
      try { body = await readJson(req, 1024 * 1024); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้องหรือเอกสารใหญ่เกิน 1 MB' }); }

      const title = cleanStr(body.title, 220);
      const rawText = String(body.raw_text || '').trim().slice(0, 200000);
      if (!title || rawText.length < 30) {
        return sendJson(res, 400, { error: 'กรุณาระบุชื่อเอกสารและเนื้อหาอย่างน้อย 30 ตัวอักษร' });
      }
      const slug = cleanStr(body.slug, 80).toLowerCase().replace(/[^a-z0-9_-]/g, '_') || `doc_${Date.now()}`;
      const category = cleanStr(body.category || 'เอกสารอ้างอิง', 80);
      const sourceName = cleanStr(body.source_name || '', 200);
      const objectKey = cleanStr(body.object_key || '', 240);
      const isActive = body.is_active === undefined ? true : !!body.is_active;

      const chunks = chunkDocument(rawText, title);
      const inserted = await sql`
        INSERT INTO ai_documents (slug, title, category, source_name, object_key, raw_text, chunk_count, is_active, updated_by)
        VALUES (${slug}, ${title}, ${category}, ${sourceName}, ${objectKey}, ${rawText}, ${chunks.length}, ${isActive}, ${admin.id})
        RETURNING id, slug, title, category, source_name, chunk_count, is_active, created_at, updated_at
      `;
      await replaceChunks(sql, inserted[0].id, chunks);

      await logAudit(sql, admin, {
        action: 'create',
        resourceType: 'ai_document',
        resourceId: inserted[0].id,
        summary: `เพิ่มเอกสาร RAG "${title}" (${chunks.length} chunks)`,
        afterData: { id: inserted[0].id, title, chunk_count: chunks.length },
      });
      return sendJson(res, 201, { ok: true, document: inserted[0], chunk_count: chunks.length });
    }

    if (req.method === 'PATCH') {
      if (!['superadmin', 'admin', 'editor'].includes(admin.role)) {
        return sendJson(res, 403, { error: `บทบาท "${admin.role}" ไม่มีสิทธิ์แก้ไขคลังเอกสาร AI` });
      }
      let body;
      try { body = await readJson(req, 1024 * 1024); } catch (_) { return sendJson(res, 400, { error: 'รูปแบบ JSON ไม่ถูกต้อง' }); }

      const id = Number(body.id || q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const curRows = await sql`SELECT * FROM ai_documents WHERE id = ${id} LIMIT 1`;
      if (!curRows[0]) return sendJson(res, 404, { error: 'ไม่พบเอกสารนี้' });
      const c = curRows[0];

      const nextTitle = body.title !== undefined ? cleanStr(body.title, 220) : c.title;
      const nextCat = body.category !== undefined ? cleanStr(body.category, 80) : c.category;
      const nextSrc = body.source_name !== undefined ? cleanStr(body.source_name, 200) : c.source_name;
      const nextActive = typeof body.is_active === 'boolean' ? body.is_active : c.is_active;
      const nextText = body.raw_text !== undefined ? String(body.raw_text).trim().slice(0, 200000) : c.raw_text;

      await sql`
        UPDATE ai_documents
        SET title = ${nextTitle}, category = ${nextCat}, source_name = ${nextSrc},
            is_active = ${nextActive}, raw_text = ${nextText}, updated_by = ${admin.id}, updated_at = NOW()
        WHERE id = ${id}
      `;

      let chunkCount = c.chunk_count;
      if (body.raw_text !== undefined || body.title !== undefined) {
        const chunks = chunkDocument(nextText, nextTitle);
        await replaceChunks(sql, id, chunks);
        chunkCount = chunks.length;
      }

      await logAudit(sql, admin, {
        action: 'update',
        resourceType: 'ai_document',
        resourceId: id,
        summary: `อัปเดตเอกสาร RAG "${nextTitle}" (${nextActive ? 'เปิด' : 'ปิด'})`,
      });
      return sendJson(res, 200, { ok: true, id, chunk_count: chunkCount, is_active: nextActive });
    }

    if (req.method === 'DELETE') {
      if (!['superadmin', 'admin', 'editor'].includes(admin.role)) {
        return sendJson(res, 403, { error: `บทบาท "${admin.role}" ไม่มีสิทธิ์ลบเอกสาร AI` });
      }
      const id = Number(q.id);
      if (!Number.isInteger(id) || id <= 0) return sendJson(res, 400, { error: 'ระบุ id ไม่ถูกต้อง' });
      const deleted = await sql`DELETE FROM ai_documents WHERE id = ${id} RETURNING id, title`;
      if (!deleted[0]) return sendJson(res, 404, { error: 'ไม่พบเอกสารนี้' });

      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'ai_document',
        resourceId: id,
        summary: `ลบเอกสาร RAG "${deleted[0].title}"`,
      });
      return sendJson(res, 200, { ok: true, id });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/ai-docs] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการคลังเอกสาร RAG' });
  }
}

handler.chunkDocument = chunkDocument;
handler.retrieveRelevantChunks = retrieveRelevantChunks;
module.exports = handler;