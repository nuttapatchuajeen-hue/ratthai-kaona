'use strict';
/**
 * api/_lib/uploads.js — ระบบอัปโหลดและให้บริการไฟล์ผ่าน Neon Object Storage (Bucket: uploads)
 *   POST   /api/uploads                   → อัปโหลดรูป/เอกสาร (base64 JSON)
 *   GET    /api/uploads?key=...           → ให้บริการไฟล์ (redirect 302 ไป presigned URL)
 *   GET    /api/uploads?key=...&mode=json → คืน { url } presigned URL
 *   GET    /api/uploads?list=1            → รายการไฟล์ที่อัปโหลดทั้งหมด (Admin)
 *   DELETE /api/uploads?key=...           → ลบไฟล์ออกจาก S3 + DB (Admin: admin|editor)
 */
const crypto = require('crypto');
const { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand, HeadBucketCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  getClientIp, requireAdmin, logAudit, rateLimit, cleanStr,
} = require('./_db');

const BUCKET = process.env.NEON_STORAGE_BUCKET || 'uploads';
const PUBLIC_SCOPES = new Set(['cabinet', 'banner']);
const ALL_SCOPES = new Set(['cabinet', 'banner', 'report', 'doc']);

const IMAGE_MIME_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const DOC_MIME_EXT = {
  'text/markdown': 'md',
  'text/plain': 'txt',
};

let _s3 = null;
function storageReady() {
  return !!(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_ENDPOINT_URL_S3);
}

function getS3() {
  if (!_s3) {
    if (!storageReady()) throw new Error('ยังไม่ได้ตั้งค่าตัวแปร Neon Object Storage (AWS_ENDPOINT_URL_S3)');
    _s3 = new S3Client({
      region: process.env.AWS_REGION || 'ap-southeast-1',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });
  }
  return _s3;
}

function validateKey(key) {
  const k = String(key || '').trim().replace(/^s3:/, '');
  if (!k || k.length > 220 || k.includes('..') || k.startsWith('/')) return '';
  if (!/^(cabinet|banner|report|doc)\/[a-zA-Z0-9._-]+$/.test(k)) return '';
  return k;
}

async function checkStorageHealth() {
  if (!storageReady()) return { ok: false, error: 'ไม่ได้ตั้งค่า AWS_ENDPOINT_URL_S3' };
  const t0 = Date.now();
  try {
    await getS3().send(new HeadBucketCommand({ Bucket: BUCKET }));
    return { ok: true, latency_ms: Date.now() - t0, bucket: BUCKET };
  } catch (err) {
    return { ok: false, latency_ms: Date.now() - t0, bucket: BUCKET, error: cleanStr(err.message || err.name, 200) };
  }
}

async function handler(req, res) {
  const { handled } = applyCors(req, res, 'GET, POST, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET') {
      if (String(q.list || '') === '1') {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
        const scope = cleanStr(q.scope || '', 24);
        const files = ALL_SCOPES.has(scope)
          ? await sql`
              SELECT id, object_key, scope, original_name, content_type, byte_size, created_at
              FROM uploaded_files WHERE scope = ${scope} ORDER BY created_at DESC LIMIT 100
            `
          : await sql`
              SELECT id, object_key, scope, original_name, content_type, byte_size, created_at
              FROM uploaded_files ORDER BY created_at DESC LIMIT 100
            `;
        return sendJson(res, 200, { bucket: BUCKET, ready: storageReady(), files });
      }

      const key = validateKey(q.key);
      if (!key) return sendJson(res, 400, { error: 'รหัสไฟล์ (key) ไม่ถูกต้อง' });
      const scope = key.split('/')[0];

      if (!PUBLIC_SCOPES.has(scope)) {
        const admin = await requireAdmin(req, res);
        if (!admin) return;
      }

      if (!storageReady()) {
        return sendJson(res, 503, { error: 'ระบบจัดเก็บไฟล์ยังไม่พร้อมใช้งาน' });
      }

      const url = await getSignedUrl(
        getS3(),
        new GetObjectCommand({ Bucket: BUCKET, Key: key }),
        { expiresIn: PUBLIC_SCOPES.has(scope) ? 3600 : 600 }
      );

      if (cleanStr(q.mode, 16) === 'json') {
        return sendJson(res, 200, { ok: true, key, url });
      }

      res.statusCode = 302;
      res.setHeader('Location', url);
      res.setHeader('Cache-Control', PUBLIC_SCOPES.has(scope) ? 'public, max-age=1800' : 'no-store');
      res.end();
      return;
    }

    if (req.method === 'POST') {
      if (!storageReady()) return sendJson(res, 503, { error: 'ยังไม่ได้ตั้งค่า Neon Object Storage' });

      let body;
      try { body = await readJson(req, 4 * 1024 * 1024); } catch (e) {
        return sendJson(res, e.message === 'PAYLOAD_TOO_LARGE' ? 413 : 400, {
          error: e.message === 'PAYLOAD_TOO_LARGE' ? 'ไฟล์มีขนาดใหญ่เกินกำหนด' : 'รูปแบบ JSON ไม่ถูกต้อง',
        });
      }

      const scope = cleanStr(body.scope || 'cabinet', 24).toLowerCase();
      if (!ALL_SCOPES.has(scope)) return sendJson(res, 400, { error: 'scope ไม่ถูกต้อง (cabinet, banner, report, doc)' });

      let admin = null;
      if (scope === 'report') {
        const ip = getClientIp(req);
        if (!rateLimit('upload-report', ip, 6, 3600)) {
          return sendJson(res, 429, { error: 'อัปโหลดภาพแนบถี่เกินไป กรุณารอสักครู่แล้วลองใหม่ครับ' });
        }
      } else {
        admin = await requireAdmin(req, res, ['admin', 'editor']);
        if (!admin) return;
      }

      const rawB64 = String(body.dataBase64 || '').replace(/^data:[^;]+;base64,/i, '').trim();
      if (!rawB64) return sendJson(res, 400, { error: 'ไม่พบข้อมูลไฟล์ที่ส่งมา' });

      const contentType = cleanStr(body.contentType || '', 80).toLowerCase();
      const allowedMap = scope === 'doc' ? DOC_MIME_EXT : IMAGE_MIME_EXT;
      const ext = allowedMap[contentType];
      if (!ext) {
        return sendJson(res, 400, {
          error: scope === 'doc'
            ? 'รองรับเฉพาะไฟล์ข้อความ (.md, .txt)'
            : 'รองรับเฉพาะไฟล์รูปภาพ JPEG, PNG, WebP หรือ GIF เท่านั้น',
        });
      }

      const buf = Buffer.from(rawB64, 'base64');
      const maxBytes = scope === 'report' ? 1.5 * 1024 * 1024 : 2.5 * 1024 * 1024;
      if (!buf.length || buf.length > maxBytes) {
        return sendJson(res, 413, { error: `ขนาดไฟล์ต้องไม่เกิน ${(maxBytes / 1048576).toFixed(1)} MB` });
      }

      if (scope !== 'doc') {
        const isJpg = buf[0] === 0xff && buf[1] === 0xd8;
        const isPng = buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
        const isGif = buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46;
        const isWebp = buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
        if (!(isJpg || isPng || isGif || isWebp)) {
          return sendJson(res, 400, { error: 'ไฟล์ไม่ใช่รูปภาพที่ถูกต้อง' });
        }
      }

      const idPart = `${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}`;
      const objectKey = `${scope}/${idPart}.${ext}`;
      const originalName = cleanStr(body.filename || `${idPart}.${ext}`, 180);

      await getS3().send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: objectKey,
        Body: buf,
        ContentType: contentType,
        CacheControl: PUBLIC_SCOPES.has(scope) ? 'public, max-age=31536000, immutable' : 'private, no-store',
      }));

      await sql`
        INSERT INTO uploaded_files (object_key, scope, original_name, content_type, byte_size, uploaded_by)
        VALUES (${objectKey}, ${scope}, ${originalName}, ${contentType}, ${buf.length}, ${admin ? admin.id : null})
      `;

      if (admin) {
        await logAudit(sql, admin, {
          action: 'create',
          resourceType: 'upload',
          resourceId: objectKey,
          summary: `อัปโหลดไฟล์ ${originalName} (${Math.round(buf.length / 1024)} KB)`,
          afterData: { object_key: objectKey, scope, byte_size: buf.length },
        });
      }

      return sendJson(res, 201, {
        ok: true,
        key: objectKey,
        photo_value: 's3:' + objectKey,
        byte_size: buf.length,
        content_type: contentType,
      });
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;

      const key = validateKey(q.key);
      if (!key) return sendJson(res, 400, { error: 'รหัสไฟล์ (key) ไม่ถูกต้อง' });

      if (storageReady()) {
        await getS3().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key })).catch(() => {});
      }
      await sql`DELETE FROM uploaded_files WHERE object_key = ${key}`;
      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'upload',
        resourceId: key,
        summary: `ลบไฟล์ ${key} ออกจาก Object Storage`,
      });
      return sendJson(res, 200, { ok: true, key });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/uploads] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการจัดการไฟล์: ' + cleanStr(err.message, 120) });
  }
}

handler.checkStorageHealth = checkStorageHealth;
handler.storageReady = storageReady;
module.exports = handler;