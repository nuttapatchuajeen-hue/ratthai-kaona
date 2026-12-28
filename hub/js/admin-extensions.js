/* ============================================================================
 * hub/js/admin-extensions.js — ส่วนต่อขยายศูนย์จัดการหลังบ้าน รัฐไทยก้าวหน้า
 * ครอบคลุมทั้ง 5 ด้าน: Storage+SSE+Digest, Site CMS, AI Ops+RAG, API Health, Security+RBAC+Audit+Backup
 * ============================================================================ */
(function () {
  'use strict';

  const core = window.__MDAdmin;
  if (!core) return;
  const { API_ORIGIN, state, $, esc, fmtDate, showToast, getToken, apiFetch, loadAll, deviceName } = core;

  const ext = {
    cms: { banners: [], settings: {} },
    ragDocs: [],
    ragStats: { total_chunks: 0, total_chars: 0 },
    health: null,
    sessions: [],
    adminUsers: [],
    auditLogs: [],
    auditFilter: 'all',
    sse: null,
    sseTimer: null,
    sseRetryMs: 2000,
    lastFp: null,
  };

  function resizeImageToBase64(file, maxDim) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(url);
        const scale = Math.min(1, (maxDim || 900) / Math.max(img.width || 1, img.height || 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d').drawImage(img, 0, 0, w, h);
        const dataUrl = cv.toDataURL('image/webp', 0.85);
        if (dataUrl.startsWith('data:image/webp')) resolve({ contentType: 'image/webp', dataBase64: dataUrl });
        else resolve({ contentType: 'image/jpeg', dataBase64: cv.toDataURL('image/jpeg', 0.86) });
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('อ่านไฟล์รูปไม่สำเร็จ')); };
      img.src = url;
    });
  }

  async function uploadImageToNeon(file, scope, maxDim) {
    const { contentType, dataBase64 } = await resizeImageToBase64(file, maxDim || 900);
    return apiFetch('/api/uploads', {
      method: 'POST',
      body: JSON.stringify({ scope, filename: file.name || 'image', contentType, dataBase64 }),
    });
  }

  // ── 1. LIVE SSE STREAM (/api/live) ──
  function setLiveBadge(mode, text) {
    const el = $('live-pill');
    if (!el) return;
    el.classList.toggle('on', mode === 'on');
    el.innerHTML = `<i aria-hidden="true"></i>${esc(text)}`;
  }

  function stopLiveStream() {
    if (ext.sse) { try { ext.sse.close(); } catch (_) {} ext.sse = null; }
    if (ext.sseTimer) { clearTimeout(ext.sseTimer); ext.sseTimer = null; }
    setLiveBadge('off', 'OFFLINE');
  }

  async function startLiveStream() {
    stopLiveStream();
    if (!getToken() || typeof EventSource === 'undefined') return;
    setLiveBadge('off', 'CONNECTING');
    try {
      const tk = await apiFetch('/api/auth', { method: 'POST', allow401: true, body: JSON.stringify({ action: 'stream-ticket' }) });
      if (!tk || !tk.ticket) return;
      const es = new EventSource(API_ORIGIN + '/api/live?ticket=' + encodeURIComponent(tk.ticket));
      ext.sse = es;

      es.addEventListener('hello', (ev) => {
        ext.sseRetryMs = 2000;
        setLiveBadge('on', 'LIVE');
        try { ext.lastFp = JSON.parse(ev.data).fingerprint || null; } catch (_) {}
      });

      es.addEventListener('delta', (ev) => {
        try {
          const fp = JSON.parse(ev.data).fingerprint || {};
          const prev = ext.lastFp || {};
          if (fp.last_report_id > (prev.last_report_id || 0)) showToast('🔔 มีรายงานแจ้งข้อมูลผิดรายการใหม่เข้ามา!');
          else if (fp.last_survey_id > (prev.last_survey_id || 0)) showToast('📋 มีผู้ตอบแบบประเมินออนไลน์เข้ามาใหม่!');
          ext.lastFp = fp;
          loadAll();
        } catch (_) {}
      });

      es.onerror = () => {
        if (ext.sse) { try { ext.sse.close(); } catch (_) {} ext.sse = null; }
        setLiveBadge('off', 'RECONNECTING');
        if (!getToken()) return;
        const wait = ext.sseRetryMs;
        ext.sseRetryMs = Math.min(30000, ext.sseRetryMs * 1.8);
        ext.sseTimer = setTimeout(startLiveStream, wait);
      };
    } catch (_) {
      setLiveBadge('off', 'STANDBY');
    }
  }

  // ── 2. CABINET PHOTO UPLOAD TO NEON OBJECT STORAGE ──
  function syncMinisterPhotoPreview() {
    const val = ($('mm-photo') ? $('mm-photo').value : '').trim();
    const img = $('mm-photo-preview');
    if (!img) return;
    if (!val) { img.hidden = true; img.src = ''; return; }
    if (val.startsWith('s3:')) {
      img.src = API_ORIGIN + '/api/uploads?key=' + encodeURIComponent(val.slice(3));
      img.hidden = false;
    } else if (/^[\w-]+\.(jpe?g|png|webp)$/i.test(val)) {
      img.src = '../cabinet/photos/' + val;
      img.hidden = false;
    } else {
      img.hidden = true;
    }
  }

  if ($('mm-photo')) $('mm-photo').addEventListener('input', syncMinisterPhotoPreview);
  if ($('mm-photo-file')) {
    $('mm-photo-file').addEventListener('change', async (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const st = $('mm-photo-status');
      st.textContent = 'กำลังย่อและอัปโหลดขึ้น Neon Storage…';
      try {
        const res = await uploadImageToNeon(f, 'cabinet', 800);
        $('mm-photo').value = res.photo_value || ('s3:' + res.key);
        syncMinisterPhotoPreview();
        st.textContent = `อัปโหลดสำเร็จ (${Math.round((res.byte_size || 0) / 1024)} KB) — กดบันทึกเพื่อใช้งาน`;
        showToast('อัปโหลดรูปขึ้น Neon Object Storage สำเร็จ');
      } catch (err) {
        st.textContent = '';
        showToast('อัปโหลดไม่สำเร็จ: ' + err.message, true);
      } finally { e.target.value = ''; }
    });
  }

  // ── 3. AI OPERATIONS: CONFIG + RAG DOCS + QUALITY GAPS ──
  function renderAiConfigAndRag() {
    const cfg = (ext.cms.settings && ext.cms.settings.ai_config) || {};
    if ($('cfg-ai-primary')) $('cfg-ai-primary').value = cfg.primary_model || 'gemini-3.6-flash';
    if ($('cfg-ai-fallback')) $('cfg-ai-fallback').value = cfg.fallback_model || 'gemini-flash-latest';
    if ($('cfg-ai-limit')) $('cfg-ai-limit').value = cfg.daily_limit ?? 400;
    if ($('cfg-ai-topk')) $('cfg-ai-topk').value = cfg.rag_top_k ?? 4;
    if ($('cfg-ai-rag')) $('cfg-ai-rag').checked = cfg.rag_enabled !== false;
    if ($('cfg-ai-maint')) $('cfg-ai-maint').checked = !!cfg.maintenance_ai;
    if ($('cfg-ai-header')) $('cfg-ai-header').value = cfg.prompt_header || '';

    const pill = $('rag-stats-pill');
    if (pill) pill.textContent = `${ext.ragDocs.length} เอกสาร · ${ext.ragStats.total_chunks || 0} chunks`;

    const host = $('rag-doc-list');
    if (!host) return;
    host.innerHTML = '';
    if (!ext.ragDocs.length) {
      host.innerHTML = '<p class="hint">ยังไม่มีเอกสารในคลัง RAG — ลองอัปโหลดไฟล์ .md/.txt หรือวางข้อความด้านบนเพื่อให้ผู้ช่วย AI ค้นหาอัตโนมัติ</p>';
      return;
    }
    ext.ragDocs.forEach((d) => {
      const card = document.createElement('div');
      card.className = 'item-card' + (d.is_active ? '' : ' is-hidden');
      card.innerHTML = `
        <div class="card-top">
          <div>
            <strong>${esc(d.title)}</strong>
            <span class="meta-chip" style="margin-left:0.4rem">${esc(d.category)}</span>
            <span class="badge-pill badge-edit">${d.chunk_count} chunks · ${Math.round((d.text_len || 0) / 1000)}K ตัวอักษร</span>
          </div>
          <div class="actions-row">
            <span class="badge-pill ${d.is_active ? 'badge-show' : 'badge-hide'}">${d.is_active ? 'เปิดค้นหา RAG' : 'ปิดชั่วคราว'}</span>
            <button type="button" class="btn btn-sm btn-tog-doc">${d.is_active ? 'ปิด' : 'เปิด'}</button>
            <button type="button" class="btn btn-danger btn-sm btn-del-doc">ลบ</button>
          </div>
        </div>
        <div class="hint" style="font-family:var(--font-mono);font-size:0.74rem">slug: ${esc(d.slug)} · อัปเดต: ${esc(fmtDate(d.updated_at))}</div>
      `;
      card.querySelector('.btn-tog-doc').addEventListener('click', async () => {
        try {
          await apiFetch('/api/ai-docs', { method: 'PATCH', body: JSON.stringify({ id: d.id, is_active: !d.is_active }) });
          showToast(d.is_active ? 'ปิดเอกสาร RAG แล้ว' : 'เปิดเอกสาร RAG แล้ว');
          await loadExtensions();
        } catch (err) { showToast(err.message, true); }
      });
      card.querySelector('.btn-del-doc').addEventListener('click', async () => {
        if (!confirm(`ลบเอกสาร RAG "${d.title}" และ chunk ทั้งหมดใช่ไหม?`)) return;
        try {
          await apiFetch('/api/ai-docs?id=' + d.id, { method: 'DELETE' });
          showToast('ลบเอกสาร RAG แล้ว');
          await loadExtensions();
        } catch (err) { showToast(err.message, true); }
      });
      host.appendChild(card);
    });
  }

  function renderAiGaps() {
    const an = state.analytics;
    const pills = $('an-ai-fb-pills');
    const host = $('an-ai-gaps');
    if (!pills || !host) return;
    const s = (an && an.summary) || {};
    pills.innerHTML = `
      <span class="badge-pill badge-done">👍 ถูกใจ ${s.ai_feedback_up_30d || 0}</span>
      <span class="badge-pill badge-hide">👎 ไม่ถูกใจ ${s.ai_feedback_down_30d || 0}</span>
      <span class="badge-pill badge-review">❓ ตอบไม่ได้ ${s.ai_no_answer_30d || 0}</span>
    `;
    const gaps = (an && an.aiGapLogs) || [];
    host.innerHTML = '';
    if (!gaps.length) {
      host.innerHTML = '<p class="hint">ยังไม่มีคำถามที่ตอบไม่ได้หรือได้รับ 👎 ในช่วงนี้</p>';
      return;
    }
    gaps.forEach((g) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div class="card-top">
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center">
            ${g.feedback === -1 ? '<span class="badge-pill badge-hide">👎 ไม่ถูกใจ</span>' : ''}
            ${g.is_no_answer ? '<span class="badge-pill badge-review">ตอบว่าไม่มีข้อมูล</span>' : ''}
            ${g.promoted_knowledge_id ? '<span class="badge-pill badge-done">✓ เพิ่มเข้าคลังแล้ว</span>' : ''}
            <span class="meta-chip">${esc(g.page_path || '/')}</span>
            <span class="hint" style="font-family:var(--font-mono);font-size:0.74rem">${esc(fmtDate(g.created_at))}</span>
          </div>
          <button type="button" class="btn btn-primary btn-sm btn-promote">➕ เพิ่มเข้าคลังความรู้ AI</button>
        </div>
        <div style="font-weight:600;margin-bottom:0.3rem">คำถาม: ${esc(g.question_preview)}</div>
        ${g.reply_preview ? `<div class="hint">คำตอบเดิมของ AI: ${esc(g.reply_preview)}</div>` : ''}
      `;
      card.querySelector('.btn-promote').addEventListener('click', () => {
        $('pm-log-id').value = g.id;
        $('pm-q').value = g.question_preview || '';
        $('pm-title').value = (g.question_preview || '').slice(0, 80);
        $('pm-content').value = '';
        $('pm-err').textContent = '';
        $('promote-modal').hidden = false;
        setTimeout(() => $('pm-content').focus(), 40);
      });
      host.appendChild(card);
    });
  }

  // ── 4. SITE CMS (BANNERS, CONTROLS, STATIC OVERRIDES) ──
  const TONE_TH = { info: 'ข่าวสาร (ฟ้า)', success: 'สำเร็จ (เขียว)', warn: 'เตือน/ปรับปรุง (เหลือง)', urgent: 'ด่วน (แดง)', mourning: 'น้อมรำลึก (ดำ-เทา)' };
  function toLocalInput(iso) {
    if (!iso) return '';
    try { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
    catch (_) { return ''; }
  }
  function openBannerModal(b) {
    $('bm-title').textContent = b ? 'แก้ไขแถบประกาศ' : 'สร้างแถบประกาศใหม่';
    $('bm-id').value = b ? b.id : '';
    $('bm-name').value = b ? b.title : '';
    $('bm-tone').value = b ? b.tone : 'info';
    $('bm-msg-th').value = b ? b.message_th : '';
    $('bm-msg-en').value = b ? (b.message_en || '') : '';
    $('bm-link').value = b ? (b.link_url || '') : '';
    $('bm-link-lbl').value = b ? (b.link_label || '') : '';
    $('bm-pages').value = b ? (b.target_pages || 'all') : 'all';
    $('bm-start').value = b ? toLocalInput(b.starts_at) : '';
    $('bm-end').value = b ? toLocalInput(b.ends_at) : '';
    $('bm-img-key').value = b ? (b.image_key || '') : '';
    $('bm-dismiss').checked = b ? b.dismissible !== false : true;
    $('bm-active').checked = b ? !!b.is_active : true;
    $('bm-err').textContent = '';
    $('banner-modal').hidden = false;
  }

  function renderSiteCms() {
    const host = $('cms-banner-list');
    if (host) {
      host.innerHTML = '';
      const banners = ext.cms.banners || [];
      if (!banners.length) {
        host.innerHTML = '<p class="hint">ยังไม่มีแถบประกาศหน้าเว็บ — กดปุ่ม "+ สร้างแถบประกาศใหม่" ด้านบนเพื่อแสดงข่าวด่วน</p>';
      } else {
        banners.forEach((b) => {
          const card = document.createElement('div');
          card.className = 'item-card' + (b.is_active ? '' : ' is-hidden');
          card.innerHTML = `
            <div class="card-top">
              <div style="display:flex;gap:0.45rem;flex-wrap:wrap;align-items:center">
                <strong>${esc(b.title)}</strong>
                <span class="badge-pill ${b.is_active ? 'badge-show' : 'badge-hide'}">${b.is_active ? 'เปิดแสดง' : 'ปิดอยู่'}</span>
                <span class="badge-pill badge-edit">${esc(TONE_TH[b.tone] || b.tone)}</span>
                <span class="meta-chip">หน้า: ${esc(b.target_pages || 'all')}</span>
              </div>
              <div class="actions-row">
                <button type="button" class="btn btn-gold btn-sm btn-ed-b">แก้ไข</button>
                <button type="button" class="btn btn-sm btn-tog-b">${b.is_active ? 'ปิด' : 'เปิด'}</button>
                <button type="button" class="btn btn-danger btn-sm btn-del-b">ลบ</button>
              </div>
            </div>
            <div class="comment-txt" style="margin:0.25rem 0">${esc(b.message_th)}</div>
            <div class="hint" style="font-size:0.76rem">${b.starts_at ? 'เริ่ม: ' + esc(fmtDate(b.starts_at)) : 'แสดงทันที'} · ${b.ends_at ? 'สิ้นสุด: ' + esc(fmtDate(b.ends_at)) : 'ไม่มีวันหมดอายุ'}${b.link_url ? ' · ลิงก์: ' + esc(b.link_url) : ''}</div>
          `;
          card.querySelector('.btn-ed-b').addEventListener('click', () => openBannerModal(b));
          card.querySelector('.btn-tog-b').addEventListener('click', async () => {
            try { await apiFetch('/api/site-cms', { method: 'PATCH', body: JSON.stringify({ id: b.id, is_active: !b.is_active }) }); showToast(b.is_active ? 'ปิดแถบประกาศแล้ว' : 'เปิดแถบประกาศแล้ว'); await loadExtensions(); }
            catch (err) { showToast(err.message, true); }
          });
          card.querySelector('.btn-del-b').addEventListener('click', async () => {
            if (!confirm(`ลบแถบประกาศ "${b.title}" ใช่ไหม?`)) return;
            try { await apiFetch('/api/site-cms?id=' + b.id, { method: 'DELETE' }); showToast('ลบแถบประกาศแล้ว'); await loadExtensions(); }
            catch (err) { showToast(err.message, true); }
          });
          host.appendChild(card);
        });
      }
    }
    const ctl = (ext.cms.settings && ext.cms.settings.site_controls) || {};
    if ($('ctl-maint')) $('ctl-maint').checked = !!ctl.maintenance_mode;
    if ($('ctl-maint-msg')) $('ctl-maint-msg').value = ctl.maintenance_message || '';
    if ($('ctl-alert-report')) $('ctl-alert-report').checked = ctl.alert_on_report !== false;
    if ($('ctl-alert-api')) $('ctl-alert-api').checked = ctl.alert_on_api_down !== false;
    if ($('ctl-weekly-digest')) $('ctl-weekly-digest').checked = ctl.weekly_digest_enabled !== false;
    const lbls = ctl.data_updated_labels || {};
    if ($('ctl-lbl-cab')) $('ctl-lbl-cab').value = lbls.cabinet || '';
    if ($('ctl-lbl-ele')) $('ctl-lbl-ele').value = lbls.election || '';

    const ov = (ext.cms.settings && ext.cms.settings.static_overrides) || {};
    if ($('ov-speaker')) $('ov-speaker').value = ov.parliament_speaker || '';
    if ($('ov-dep1')) $('ov-dep1').value = ov.deputy_speaker_1 || '';
    if ($('ov-dep2')) $('ov-dep2').value = ov.deputy_speaker_2 || '';
    if ($('ov-senate')) $('ov-senate').value = ov.senate_president || '';
    if ($('ov-bkk')) $('ov-bkk').value = ov.bkk_governor || '';
    if ($('ov-note')) $('ov-note').value = ov.custom_note || '';
  }
  // ── 5. API HEALTH MONITOR ──
  function renderHealth() {
    const h = ext.health;
    const infraBar = $('health-infra-bar');
    const grid = $('health-api-grid');
    const cacheBody = $('health-cache-rows');
    const badge = $('tab-health-badge');
    if (!h || !grid) return;

    const downCnt = (h.apis || []).filter((a) => a.latest && !a.latest.ok).length;
    if (badge) { badge.textContent = downCnt; badge.hidden = downCnt === 0; }

    const pg = h.infra?.postgres || {};
    const st = h.infra?.storage || {};
    infraBar.innerHTML = `
      <span class="badge-pill ${pg.ok ? 'badge-done' : 'badge-hide'}">Neon Postgres: ${pg.ok ? 'ปกติ (' + pg.latency_ms + ' ms)' : 'ขัดข้อง'}</span>
      <span class="badge-pill ${st.ok ? 'badge-done' : 'badge-review'}">Object Storage (${esc(st.bucket || 'uploads')}): ${st.ok ? 'พร้อมใช้งาน (' + st.latency_ms + ' ms)' : esc(st.error || 'ยังไม่พร้อม')}</span>
      <span class="badge-pill badge-edit">Cron Triggers: healthcheck (ทุก 1 ชม.) · weeklydigest (จันทร์ 09:00)</span>
    `;

    grid.innerHTML = '';
    (h.apis || []).forEach((a) => {
      const lat = a.latest;
      const cls = !lat ? '' : (lat.ok ? ' ok' : ' down');
      const pillCls = !lat ? 'badge-muted' : (lat.ok ? 'badge-done' : 'badge-hide');
      const pillTxt = !lat ? 'ยังไม่เคยตรวจ' : (lat.ok ? `HTTP ${lat.status_code} · ${lat.latency_ms} ms` : `ล่ม (HTTP ${lat.status_code || 0})`);
      const card = document.createElement('div');
      card.className = 'health-card' + cls;
      card.innerHTML = `
        <div class="card-top" style="margin:0">
          <strong style="font-family:var(--font-mono);font-size:0.86rem">/api/${esc(a.name)}</strong>
          <span class="badge-pill ${pillCls}">${esc(pillTxt)}</span>
        </div>
        <div style="font-size:0.82rem;color:var(--text-body)">${esc(a.label)}</div>
        <div class="hint" style="font-size:0.74rem">
          Uptime 24 ชม.: <b>${a.uptime_24h != null ? a.uptime_24h + '%' : '-'}</b>
          ${a.avg_ms_24h ? ` · เฉลี่ย ${a.avg_ms_24h} ms` : ''}
          ${a.cache ? ` · <span style="color:var(--accent-green)">มีแคชสำรอง</span>` : ''}
        </div>
        ${lat && lat.error_msg ? `<div style="font-size:0.74rem;color:#ff9c78">${esc(lat.error_msg)}</div>` : ''}
        <div class="actions-row" style="justify-content:space-between;margin-top:auto">
          <span class="hint" style="font-size:0.7rem">${lat ? esc(fmtDate(lat.checked_at)) : ''}</span>
          <button type="button" class="btn btn-sm btn-probe-one">ตรวจ</button>
        </div>
      `;
      card.querySelector('.btn-probe-one').addEventListener('click', async (ev) => {
        const btn = ev.currentTarget;
        btn.disabled = true; btn.textContent = '…';
        try {
          await apiFetch('/api/health', { method: 'POST', body: JSON.stringify({ api_name: a.name }) });
          showToast(`ตรวจ /api/${a.name} เรียบร้อยแล้ว`);
          await loadExtensions();
        } catch (err) { showToast(err.message, true); }
        finally { btn.disabled = false; btn.textContent = 'ตรวจ'; }
      });
      grid.appendChild(card);
    });

    const caches = h.caches || [];
    if (!caches.length) {
      cacheBody.innerHTML = '<tr><td colspan="5" class="hint">ยังไม่มีข้อมูลแคชสำรอง — กด "ตรวจเช็กทั้งหมด 16 ตัวตอนนี้" เพื่อสร้างแคช</td></tr>';
    } else {
      cacheBody.innerHTML = '';
      caches.forEach((c) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td style="font-family:var(--font-mono)">/api/${esc(c.api_name)}</td>
          <td style="font-family:var(--font-mono);font-size:0.76rem">${esc(c.cache_key)}</td>
          <td class="num">${(Number(c.byte_size || 0) / 1024).toFixed(1)} KB</td>
          <td style="font-family:var(--font-mono);font-size:0.76rem">${esc(fmtDate(c.fetched_at))}</td>
          <td class="num">
            <a class="btn btn-sm" href="${esc(API_ORIGIN + '/api/health?fallback=' + encodeURIComponent(c.api_name))}" target="_blank" rel="noopener">ดู JSON</a>
            <button type="button" class="btn btn-danger btn-sm btn-clr-cache">ล้าง</button>
          </td>
        `;
        tr.querySelector('.btn-clr-cache').addEventListener('click', async () => {
          try {
            await apiFetch('/api/health?cache=' + encodeURIComponent(c.api_name), { method: 'DELETE' });
            showToast('ล้างแคชสำรอง /api/' + c.api_name + ' แล้ว');
            await loadExtensions();
          } catch (err) { showToast(err.message, true); }
        });
        cacheBody.appendChild(tr);
      });
    }
  }

  // ── 6. SECURITY: 2FA TOTP, ACTIVE SESSIONS, MULTI-ADMIN RBAC, AUDIT & ROLLBACK ──
  function renderTotp() {
    const enabled = !!(state.user && state.user.totp_enabled);
    const stEl = $('totp-status-text');
    const actEl = $('totp-actions');
    if (!stEl || !actEl) return;
    stEl.innerHTML = enabled
      ? '<span class="badge-pill badge-done">เปิดใช้งาน 2FA อยู่</span> บัญชีนี้ต้องกรอกรหัส 6 หลักจากแอป Authenticator ทุกครั้งที่เข้าสู่ระบบ'
      : '<span class="badge-pill badge-review">ยังไม่เปิด 2FA</span> แนะนำให้เปิดเพื่อป้องกันแม้รหัสผ่านรั่วไหล';
    actEl.innerHTML = enabled
      ? '<button type="button" class="btn btn-danger btn-sm" id="btn-totp-disable">ปิดใช้งาน 2FA</button>'
      : '<button type="button" class="btn btn-primary btn-sm" id="btn-totp-start">ตั้งค่า 2FA ทันที</button>';

    const startBtn = $('btn-totp-start');
    if (startBtn) startBtn.addEventListener('click', async () => {
      try {
        const d = await apiFetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'totp-setup' }) });
        $('totp-secret-code').textContent = d.secret;
        $('totp-uri-wrap').innerHTML = `<a class="btn btn-sm" href="${esc(d.otpauth_uri)}">เปิดในแอป Authenticator (otpauth://)</a>`;
        $('totp-verify-code').value = '';
        $('totp-setup-box').hidden = false;
      } catch (err) { showToast(err.message, true); }
    });

    const disBtn = $('btn-totp-disable');
    if (disBtn) disBtn.addEventListener('click', async () => {
      const pw = prompt('กรอกรหัสผ่านปัจจุบันเพื่อยืนยันการปิด 2FA:');
      if (!pw) return;
      try {
        await apiFetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'totp-disable', currentPassword: pw }) });
        state.user.totp_enabled = false;
        $('totp-setup-box').hidden = true;
        renderTotp();
        showToast('ปิดใช้งาน 2FA เรียบร้อยแล้ว');
      } catch (err) { showToast(err.message, true); }
    });
  }

  function renderSessions() {
    const body = $('active-sessions-rows');
    if (!body) return;
    if (!ext.sessions.length) { body.innerHTML = '<tr><td colspan="6" class="hint">ไม่มีข้อมูลเซสชัน</td></tr>'; return; }
    body.innerHTML = '';
    ext.sessions.forEach((s) => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><b>${esc(s.username)}</b> <span class="badge-pill badge-muted">${esc(s.role)}</span></td>
        <td title="${esc(s.user_agent)}">${esc(deviceName(s.user_agent))} ${s.is_current ? '<span class="badge-pill badge-done">เครื่องนี้</span>' : ''}</td>
        <td style="font-family:var(--font-mono);font-size:0.76rem">${s.same_network ? '<span class="badge-pill badge-done">เครือข่ายนี้</span>' : '#' + esc(s.network)}</td>
        <td style="font-family:var(--font-mono);font-size:0.74rem">${esc(fmtDate(s.last_seen_at))}</td>
        <td style="font-family:var(--font-mono);font-size:0.74rem">${esc(fmtDate(s.expires_at))}</td>
        <td class="num">${s.is_current ? '<span class="hint">กำลังใช้</span>' : '<button type="button" class="btn btn-danger btn-sm btn-kick">เตะออก</button>'}</td>
      `;
      const kick = tr.querySelector('.btn-kick');
      if (kick) kick.addEventListener('click', async () => {
        try {
          await apiFetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'revoke-session', session_id: s.id }) });
          showToast('บังคับออกจากระบบแล้ว');
          await loadExtensions();
        } catch (err) { showToast(err.message, true); }
      });
      body.appendChild(tr);
    });
  }

  function renderAdminUsers() {
    const body = $('admin-users-rows');
    const isSuper = state.user && (state.user.role === 'superadmin' || state.user.role === 'admin');
    if ($('btn-add-admin-user')) $('btn-add-admin-user').hidden = !isSuper;
    if (!body) return;
    if (!ext.adminUsers.length) { body.innerHTML = '<tr><td colspan="7" class="hint">ไม่มีข้อมูล</td></tr>'; return; }
    body.innerHTML = '';
    ext.adminUsers.forEach((u) => {
      const isMe = state.user && u.id === state.user.id;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td style="font-family:var(--font-mono)"><b>${esc(u.username)}</b>${isMe ? ' <span class="badge-pill badge-edit">คุณ</span>' : ''}</td>
        <td>${esc(u.display_name)}</td>
        <td>${isSuper ? `<select class="input u-role" style="padding:0.25rem 0.45rem;font-size:0.78rem;width:auto">
          <option value="superadmin">superadmin</option><option value="admin">admin</option><option value="editor">editor</option>
          <option value="moderator">moderator</option><option value="viewer">viewer</option></select>` : `<span class="badge-pill badge-gold">${esc(u.role)}</span>`}</td>
        <td><span class="badge-pill ${u.is_active ? 'badge-show' : 'badge-hide'}">${u.is_active ? 'เปิดใช้' : 'ระงับ'}</span></td>
        <td>${u.totp_enabled ? '<span class="badge-pill badge-done">เปิด</span>' : '<span class="hint">ปิด</span>'}</td>
        <td style="font-family:var(--font-mono);font-size:0.74rem">${esc(fmtDate(u.last_login_at))}</td>
        <td class="num">${isSuper ? `<div class="actions-row" style="justify-content:flex-end">
          <button type="button" class="btn btn-sm btn-u-pw">รีเซ็ตรหัส</button>
          ${!isMe ? `<button type="button" class="btn btn-sm btn-u-tog">${u.is_active ? 'ระงับ' : 'เปิดใช้'}</button>` : ''}
          ${!isMe ? '<button type="button" class="btn btn-danger btn-sm btn-u-del">ลบ</button>' : ''}
        </div>` : '<span class="hint">-</span>'}</td>
      `;
      if (isSuper) {
        const sel = tr.querySelector('.u-role');
        sel.value = u.role;
        sel.addEventListener('change', async () => {
          try { await apiFetch('/api/admin-users', { method: 'PATCH', body: JSON.stringify({ id: u.id, role: sel.value }) }); showToast(`เปลี่ยนบทบาทของ ${u.username} เป็น ${sel.value} แล้ว`); await loadExtensions(); }
          catch (err) { showToast(err.message, true); sel.value = u.role; }
        });
        tr.querySelector('.btn-u-pw').addEventListener('click', async () => {
          const pw = prompt(`ตั้งรหัสผ่านใหม่ให้ "${u.username}" (อย่างน้อย 12 ตัวอักษร):`);
          if (!pw) return;
          try { await apiFetch('/api/admin-users', { method: 'PATCH', body: JSON.stringify({ id: u.id, new_password: pw }) }); showToast(`รีเซ็ตรหัสผ่านให้ ${u.username} แล้ว`); }
          catch (err) { showToast(err.message, true); }
        });
        const tog = tr.querySelector('.btn-u-tog');
        if (tog) tog.addEventListener('click', async () => {
          try { await apiFetch('/api/admin-users', { method: 'PATCH', body: JSON.stringify({ id: u.id, is_active: !u.is_active }) }); showToast(u.is_active ? `ระงับบัญชี ${u.username} แล้ว` : `เปิดใช้งานบัญชี ${u.username} แล้ว`); await loadExtensions(); }
          catch (err) { showToast(err.message, true); }
        });
        const del = tr.querySelector('.btn-u-del');
        if (del) del.addEventListener('click', async () => {
          if (!confirm(`ลบบัญชีผู้ดูแล "${u.username}" ถาวรใช่ไหม?`)) return;
          try { await apiFetch('/api/admin-users?id=' + u.id, { method: 'DELETE' }); showToast(`ลบบัญชี ${u.username} แล้ว`); await loadExtensions(); }
          catch (err) { showToast(err.message, true); }
        });
      }
      body.appendChild(tr);
    });
  }

  function renderAuditLogs() {
    const host = $('audit-log-list');
    if (!host) return;
    const filtered = ext.auditLogs.filter((l) => ext.auditFilter === 'all' || l.resource_type === ext.auditFilter);
    host.innerHTML = '';
    if (!filtered.length) { host.innerHTML = '<p class="hint">ยังไม่มีประวัติการแก้ไขในหมวดนี้</p>'; return; }
    filtered.slice(0, 50).forEach((l) => {
      const card = document.createElement('div');
      card.className = 'item-card';
      card.innerHTML = `
        <div class="card-top" style="margin-bottom:0.25rem">
          <div style="display:flex;gap:0.4rem;flex-wrap:wrap;align-items:center">
            <span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--accent-cyan)">#${l.id}</span>
            <span class="badge-pill badge-edit">${esc(l.action)}</span>
            <span class="meta-chip">${esc(l.resource_type)}</span>
            <b>${esc(l.admin_username || 'system')}</b>
          </div>
          <div class="actions-row">
            <span class="hint" style="font-family:var(--font-mono);font-size:0.72rem">${esc(fmtDate(l.created_at))}</span>
            ${l.can_rollback ? '<button type="button" class="btn btn-gold btn-sm btn-rollback">↩ ย้อนกลับ</button>' : ''}
          </div>
        </div>
        <div style="font-size:0.86rem">${esc(l.summary)}</div>
        ${(l.before_data || l.after_data) ? `<details style="margin-top:0.4rem"><summary class="hint" style="cursor:pointer">ดูข้อมูลก่อน / หลังแก้ไข (JSON)</summary><pre class="prompt-preview" style="max-height:180px">BEFORE: ${esc(JSON.stringify(l.before_data, null, 2))}\n\nAFTER: ${esc(JSON.stringify(l.after_data, null, 2))}</pre></details>` : ''}
      `;
      const rb = card.querySelector('.btn-rollback');
      if (rb) rb.addEventListener('click', async () => {
        if (!confirm(`ย้อนคืนข้อมูลจากประวัติ #${l.id} (${l.summary}) กลับไปเป็นค่าเดิมใช่ไหม?`)) return;
        try {
          const r = await apiFetch('/api/audit', { method: 'POST', body: JSON.stringify({ action: 'rollback', id: l.id }) });
          showToast('✓ ' + (r.message || 'ย้อนคืนข้อมูลแล้ว'));
          await loadAll();
        } catch (err) { showToast('ย้อนกลับไม่สำเร็จ: ' + err.message, true); }
      });
      host.appendChild(card);
    });
  }

  // ── 7. DOWNLOAD BACKUP / CSV ──
  async function downloadBackup(target) {
    const format = target === 'all' ? 'json' : 'csv';
    try {
      const res = await fetch(`${API_ORIGIN}/api/backup?target=${encodeURIComponent(target)}&format=${format}`, {
        headers: { Authorization: 'Bearer ' + getToken() },
      });
      if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.error || ('HTTP ' + res.status)); }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const day = new Date().toISOString().slice(0, 10);
      a.download = target === 'all' ? `ratthai-kaona-backup-${day}.json` : `ratthai-${target}-${day}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('ดาวน์โหลดไฟล์เรียบร้อยแล้ว');
    } catch (err) { showToast('ส่งออกไม่สำเร็จ: ' + err.message, true); }
  }

  async function loadExtensions() {
    const [cmsRes, docsRes, hRes, sesRes, usrRes, audRes] = await Promise.allSettled([
      apiFetch('/api/site-cms'),
      apiFetch('/api/ai-docs'),
      apiFetch('/api/health'),
      apiFetch('/api/auth?mode=sessions'),
      apiFetch('/api/admin-users'),
      apiFetch('/api/audit?limit=80'),
    ]);
    if (cmsRes.status === 'fulfilled') ext.cms = cmsRes.value || { banners: [], settings: {} };
    if (docsRes.status === 'fulfilled') { ext.ragDocs = docsRes.value.documents || []; ext.ragStats = docsRes.value.stats || { total_chunks: 0, total_chars: 0 }; }
    if (hRes.status === 'fulfilled') ext.health = hRes.value;
    if (sesRes.status === 'fulfilled') ext.sessions = sesRes.value.sessions || [];
    if (usrRes.status === 'fulfilled') ext.adminUsers = usrRes.value.users || [];
    if (audRes.status === 'fulfilled') ext.auditLogs = audRes.value.logs || [];

    renderAiConfigAndRag();
    renderAiGaps();
    renderSiteCms();
    renderHealth();
    renderTotp();
    renderSessions();
    renderAdminUsers();
    renderAuditLogs();
  }

  // ── EVENTS ──
  if ($('btn-full-backup')) $('btn-full-backup').addEventListener('click', () => downloadBackup('all'));
  document.querySelectorAll('[data-exp]').forEach((b) => b.addEventListener('click', () => downloadBackup(b.dataset.exp)));

  if ($('btn-save-ai-cfg')) $('btn-save-ai-cfg').addEventListener('click', async () => {
    try {
      await apiFetch('/api/site-cms', {
        method: 'PATCH',
        body: JSON.stringify({
          target: 'setting', setting_key: 'ai_config',
          value: {
            primary_model: $('cfg-ai-primary').value, fallback_model: $('cfg-ai-fallback').value,
            daily_limit: Number($('cfg-ai-limit').value) || 400, rag_top_k: Number($('cfg-ai-topk').value) || 4,
            rag_enabled: $('cfg-ai-rag').checked, maintenance_ai: $('cfg-ai-maint').checked,
            prompt_header: $('cfg-ai-header').value.trim(),
          },
        }),
      });
      showToast('บันทึกการตั้งค่าผู้ช่วย AI ลง Neon แล้ว');
      await loadAll();
    } catch (err) { showToast('บันทึกไม่สำเร็จ: ' + err.message, true); }
  });

  if ($('rag-file')) $('rag-file').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    if (!$('rag-title').value.trim()) $('rag-title').value = f.name.replace(/\.(md|txt)$/i, '');
    const reader = new FileReader();
    reader.onload = () => { $('rag-text').value = String(reader.result || ''); };
    reader.readAsText(f, 'utf-8');
  });

  if ($('btn-rag-add')) $('btn-rag-add').addEventListener('click', async () => {
    const title = $('rag-title').value.trim(), raw_text = $('rag-text').value.trim(), category = $('rag-cat').value.trim() || 'เอกสารอ้างอิง';
    if (!title || raw_text.length < 30) { showToast('กรุณากรอกชื่อเอกสารและเนื้อหาอย่างน้อย 30 ตัวอักษร', true); return; }
    try {
      const r = await apiFetch('/api/ai-docs', { method: 'POST', body: JSON.stringify({ title, category, raw_text }) });
      $('rag-title').value = ''; $('rag-text').value = ''; if ($('rag-file')) $('rag-file').value = '';
      showToast(`เพิ่มเอกสาร RAG แล้ว (แบ่งเป็น ${r.chunk_count} chunks)`);
      await loadExtensions();
    } catch (err) { showToast('เพิ่มไม่สำเร็จ: ' + err.message, true); }
  });

  if ($('btn-rag-test')) $('btn-rag-test').addEventListener('click', async () => {
    const q = $('rag-test-q').value.trim(), out = $('rag-test-out');
    if (!q) return;
    out.hidden = false; out.innerHTML = '<p class="hint">กำลังค้นหาจาก Neon Postgres (pg_trgm)…</p>';
    try {
      const d = await apiFetch('/api/ai-docs?q=' + encodeURIComponent(q));
      const m = d.matches || [];
      out.innerHTML = m.length
        ? m.map((x, idx) => `<div class="item-card"><div class="card-top" style="margin-bottom:0.3rem"><strong>#${idx + 1} ${esc(x.doc_title)}${x.heading ? ' — ' + esc(x.heading) : ''}</strong><span class="badge-pill badge-done">score ${x.score}</span></div><div class="hint" style="white-space:pre-wrap;color:var(--text-primary)">${esc(x.content)}</div></div>`).join('')
        : '<div class="item-card"><span class="hint">ไม่พบชิ้นส่วนเอกสารที่ตรงกับคำถามนี้</span></div>';
    } catch (err) { out.innerHTML = `<p class="hint" style="color:#ff9c78">${esc(err.message)}</p>`; }
  });

  if ($('btn-pm-cancel')) $('btn-pm-cancel').addEventListener('click', () => { $('promote-modal').hidden = true; });
  if ($('promote-form')) $('promote-form').addEventListener('submit', async (e) => {
    e.preventDefault(); $('pm-err').textContent = '';
    try {
      await apiFetch('/api/analytics', {
        method: 'POST',
        body: JSON.stringify({ type: 'promote_knowledge', log_id: Number($('pm-log-id').value) || 0, title: $('pm-title').value.trim(), content: $('pm-content').value.trim() }),
      });
      $('promote-modal').hidden = true;
      showToast('เพิ่มเข้าคลังข้อมูลผู้ช่วย AI เรียบร้อยแล้ว!');
      await loadAll();
    } catch (err) { $('pm-err').textContent = err.message; }
  });

  if ($('btn-new-banner')) $('btn-new-banner').addEventListener('click', () => openBannerModal(null));
  if ($('btn-bm-cancel')) $('btn-bm-cancel').addEventListener('click', () => { $('banner-modal').hidden = true; });
  if ($('bm-img-file')) $('bm-img-file').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { const r = await uploadImageToNeon(f, 'banner', 600); $('bm-img-key').value = r.key; showToast('อัปโหลดภาพแบนเนอร์แล้ว'); }
    catch (err) { showToast(err.message, true); }
    finally { e.target.value = ''; }
  });
  if ($('banner-form')) $('banner-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = $('bm-id').value;
    const payload = {
      title: $('bm-name').value.trim(), tone: $('bm-tone').value,
      message_th: $('bm-msg-th').value.trim(), message_en: $('bm-msg-en').value.trim(),
      link_url: $('bm-link').value.trim(), link_label: $('bm-link-lbl').value.trim(),
      target_pages: $('bm-pages').value.trim() || 'all',
      starts_at: $('bm-start').value ? new Date($('bm-start').value).toISOString() : null,
      ends_at: $('bm-end').value ? new Date($('bm-end').value).toISOString() : null,
      image_key: $('bm-img-key').value.trim(),
      dismissible: $('bm-dismiss').checked, is_active: $('bm-active').checked,
    };
    if (id) payload.id = Number(id);
    try { await apiFetch('/api/site-cms', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(payload) }); $('banner-modal').hidden = true; showToast('บันทึกแถบประกาศแล้ว'); await loadExtensions(); }
    catch (err) { $('bm-err').textContent = err.message; }
  });

  if ($('btn-save-controls')) $('btn-save-controls').addEventListener('click', async () => {
    try {
      await apiFetch('/api/site-cms', {
        method: 'PATCH',
        body: JSON.stringify({
          target: 'setting', setting_key: 'site_controls',
          value: {
            maintenance_mode: $('ctl-maint').checked, maintenance_message: $('ctl-maint-msg').value.trim(),
            alert_on_report: $('ctl-alert-report').checked, alert_on_api_down: $('ctl-alert-api').checked,
            weekly_digest_enabled: $('ctl-weekly-digest').checked,
            data_updated_labels: { cabinet: $('ctl-lbl-cab').value.trim(), election: $('ctl-lbl-ele').value.trim() },
          },
        }),
      });
      showToast('บันทึกการควบคุมหน้าเว็บและการแจ้งเตือนแล้ว');
      await loadExtensions();
    } catch (err) { showToast(err.message, true); }
  });

  if ($('btn-save-overrides')) $('btn-save-overrides').addEventListener('click', async () => {
    try {
      await apiFetch('/api/site-cms', {
        method: 'PATCH',
        body: JSON.stringify({
          target: 'setting', setting_key: 'static_overrides',
          value: {
            parliament_speaker: $('ov-speaker').value.trim(), deputy_speaker_1: $('ov-dep1').value.trim(),
            deputy_speaker_2: $('ov-dep2').value.trim(), senate_president: $('ov-senate').value.trim(),
            bkk_governor: $('ov-bkk').value.trim(), custom_note: $('ov-note').value.trim(),
          },
        }),
      });
      showToast('บันทึกข้อมูลกลางแล้ว (เชื่อมเข้าคลัง AI อัตโนมัติ)');
      await loadAll();
    } catch (err) { showToast(err.message, true); }
  });

  if ($('btn-health-sweep')) $('btn-health-sweep').addEventListener('click', async () => {
    const btn = $('btn-health-sweep');
    btn.disabled = true; btn.textContent = 'กำลังตรวจเช็กทั้ง 16 API…';
    try {
      const r = await apiFetch('/api/health', { method: 'POST', body: JSON.stringify({}) });
      showToast(`ตรวจครบ ${r.checked} API — ปกติ ${r.okCount} · ขัดข้อง ${r.downCount}`);
      await loadExtensions();
    } catch (err) { showToast('ตรวจไม่สำเร็จ: ' + err.message, true); }
    finally { btn.disabled = false; btn.textContent = '⟳ ตรวจเช็กทั้งหมด 16 ตัวตอนนี้'; }
  });

  if ($('btn-send-digest')) $('btn-send-digest').addEventListener('click', async () => {
    const btn = $('btn-send-digest'), out = $('digest-result');
    btn.disabled = true; out.textContent = 'กำลังสรุปและส่งอีเมล…';
    try {
      const r = await apiFetch('/api/cron?job=digest', { method: 'POST', body: JSON.stringify({ job: 'digest' }) });
      out.textContent = r.ok ? 'ส่งอีเมลสรุปรายสัปดาห์แล้ว' : (r.error || 'ส่งไม่สำเร็จ');
    } catch (err) { out.textContent = 'ส่งไม่สำเร็จ: ' + err.message; }
    finally { btn.disabled = false; }
  });

  if ($('btn-totp-confirm')) $('btn-totp-confirm').addEventListener('click', async () => {
    try {
      await apiFetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'totp-verify', code: $('totp-verify-code').value.trim() }) });
      state.user.totp_enabled = true; $('totp-setup-box').hidden = true; renderTotp();
      showToast('เปิดใช้งาน 2FA สำเร็จแล้ว!');
    } catch (err) { showToast(err.message, true); }
  });

  if ($('btn-kick-others')) $('btn-kick-others').addEventListener('click', async () => {
    if (!confirm('บังคับออกจากระบบทุกเครื่องอื่น ยกเว้นเครื่องที่ใช้อยู่ตอนนี้ใช่ไหม?')) return;
    try { await apiFetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'revoke-session', session_id: 'others' }) }); showToast('เตะเครื่องอื่นออกทั้งหมดแล้ว'); await loadExtensions(); }
    catch (err) { showToast(err.message, true); }
  });

  if ($('btn-add-admin-user')) $('btn-add-admin-user').addEventListener('click', () => { $('user-form').reset(); $('um-err').textContent = ''; $('user-modal').hidden = false; });
  if ($('btn-um-cancel')) $('btn-um-cancel').addEventListener('click', () => { $('user-modal').hidden = true; });
  if ($('user-form')) $('user-form').addEventListener('submit', async (e) => {
    e.preventDefault(); $('um-err').textContent = '';
    try {
      await apiFetch('/api/admin-users', {
        method: 'POST',
        body: JSON.stringify({ username: $('um-user').value.trim(), display_name: $('um-name').value.trim(), role: $('um-role').value, password: $('um-pass').value.trim() }),
      });
      $('user-modal').hidden = true; showToast('สร้างบัญชีผู้ดูแลใหม่เรียบร้อยแล้ว'); await loadExtensions();
    } catch (err) { $('um-err').textContent = err.message; }
  });

  if ($('audit-res-filter')) $('audit-res-filter').addEventListener('change', (e) => { ext.auditFilter = e.target.value; renderAuditLogs(); });

  window.__MDAdminExt = {
    loadExtensions,
    syncMinisterPhotoPreview,
    onSignedIn: () => { startLiveStream(); },
    onSignedOut: () => { stopLiveStream(); },
  };
})();