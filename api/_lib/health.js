'use strict';
/**
 * api/_lib/health.js — ระบบเฝ้าระวังสถานะ API ทั้ง 16 ตัว + Neon DB + Object Storage + แคชสำรองใน Postgres
 *   GET    /api/health?fallback=<api_name>  → ดึงแคชสำรองล่าสุดของ API นั้น (Public, ใช้เมื่อเว็บต้นทางล่ม)
 *   GET    /api/health                      → แดชบอร์ดสถานะล่าสุด, uptime 24 ชม., แคชสำรองทั้งหมด (Admin)
 *   POST   /api/health { api_name? }        → สั่งตรวจสุขภาพ API ทันที (ทั้งหมดหรือเจาะจง 1 ตัว) (Admin: admin|editor)
 *   DELETE /api/health?cache=<api_name>     → ล้างแคชสำรองของ API (Admin: admin|editor)
 */
const {
  getSql, applyCors, sendJson, getQuery, readJson,
  requireAdmin, getSiteSetting, logAudit, cleanStr,
} = require('./_db');
const { sendAlert } = require('./_alert');
const { checkStorageHealth } = require('./uploads');

const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://ratthai-kaona.vercel.app').replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 10000;
// timeoutMs   = เวลารอเฉพาะตัว (tle โหลดไฟล์ 2–3 MB จาก CelesTrak ตอนเซิร์ฟเวอร์เพิ่งตื่น · sso ดึงหลายหน้า)
// errorInBody = API นี้ตอบ 200 พร้อม { error } เมื่อต้นทางล่ม → ต้องดูเนื้อคำตอบด้วย
const API_TARGETS = [
  { name: 'air',       label: 'คุณภาพอากาศ (PM2.5)',           path: '/api/air',                  cacheable: true,  method: 'GET' },
  { name: 'dam',       label: 'ระดับน้ำเขื่อนไทย',              path: '/api/dam',                  cacheable: true,  method: 'GET' },
  { name: 'fuel',      label: 'ราคาน้ำมันรายวัน',               path: '/api/fuel',                 cacheable: true,  method: 'GET' },
  { name: 'quake',     label: 'แผ่นดินไหว (USGS/TMD)',          path: '/api/quake',                cacheable: true,  method: 'GET' },
  { name: 'thaiwater', label: 'สถานการณ์น้ำ (ThaiWater)',        path: '/api/thaiwater',            cacheable: true,  method: 'GET' },
  { name: 'warn',      label: 'ประกาศเตือนภัย (ปภ./อุตุฯ)',       path: '/api/warn',                 cacheable: true,  method: 'GET' },
  { name: 'floodhub',  label: 'พยากรณ์น้ำท่วม (Flood Hub)',      path: '/api/floodhub',             cacheable: true,  method: 'GET' },
  { name: 'flights',   label: 'เรดาร์เที่ยวบิน (ADS-B)',         path: '/api/flights',              cacheable: true,  method: 'GET' },
  { name: 'ships',     label: 'ตำแหน่งเรือเดินสมุทร (AIS · ปิดต้นทางแล้ว)', path: '/api/ships', cacheable: false, method: 'GET' },
  { name: 'tle',       label: 'วงโคจรดาวเทียม (TLE · ISS)',      path: '/api/tle?ids=25544',        cacheable: false, method: 'GET', timeoutMs: 35000, errorInBody: true },
  { name: 'traffic',   label: 'สภาพจราจร กทม. (TomTom Tile)',   path: '/api/traffic?k=flow&s=relative0-dark&z=13&x=6382&y=3778', cacheable: false, method: 'GET' },
  { name: 'opendata',  label: 'ชุดข้อมูลเปิด (data.go.th · เบราว์เซอร์ดึงตรง)', path: '/api/opendata', cacheable: true, method: 'GET' },
  { name: 'slide',     label: 'ดินถล่ม / แจ้งเตือนลุ่มน้ำ',        path: '/api/slide',                cacheable: true,  method: 'GET' },
  { name: 'sso',       label: 'ข้อมูลประกันสังคม (สปส. · บันทึกผลแล้ว)', path: '/api/sso',       cacheable: false, method: 'GET', timeoutMs: 25000 },
  { name: 'yt-search', label: 'ค้นหาวิดีโอ (YouTube)',           path: '/api/yt-search?q=thai',     cacheable: false, method: 'GET' },
  { name: 'chat',      label: 'ผู้ช่วย AI (Gemini Endpoint)',     path: '/api/chat',                 cacheable: false, method: 'OPTIONS' },
];

const TARGET_MAP = Object.fromEntries(API_TARGETS.map((t) => [t.name, t]));

async function probeOne(target, baseOrigin) {
  const origin = baseOrigin || SITE_ORIGIN;
  const url = origin + target.path;
  const timeoutMs = target.timeoutMs || DEFAULT_TIMEOUT_MS;
  const t0 = Date.now();
  try {
    const r = await fetch(url, {
      method: target.method || 'GET',
      headers: target.method === 'OPTIONS'
        ? { Origin: 'https://ratthai-kaona.vercel.app', 'Access-Control-Request-Method': 'POST' }
        : { Accept: 'application/json, image/*, */*;q=0.8', 'User-Agent': 'RatthaiKaona-HealthMonitor/1.0' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const latency = Date.now() - t0;
    let isOk = target.method === 'OPTIONS' ? (r.status === 204 || r.status === 200) : r.ok;
    let payload = null;
    let errorMsg = '';

    if (target.method !== 'OPTIONS') {
      if (!isOk) {
        const txt = await r.text();
        errorMsg = cleanStr(txt, 180) || `HTTP ${r.status}`;
      } else if (target.errorInBody) {
        const body = await r.json();
        if (body && body.error) {
          isOk = false;
          errorMsg = cleanStr(String(body.error), 180);
        }
      } else if (target.cacheable) {
        const txt = await r.text();
        if (txt.length > 2 && txt.length <= 800 * 1024) {
          try {
            const parsed = JSON.parse(txt);
            if (parsed && typeof parsed === 'object' && !parsed.error && parsed.ok !== false) payload = parsed;
          } catch (_) {}
        }
      } else {
        await r.arrayBuffer();
      }
    } else if (!isOk) {
      errorMsg = `HTTP ${r.status}`;
    }

    return { api_name: target.name, ok: isOk, status_code: r.status, latency_ms: latency, error_msg: errorMsg, payload };
  } catch (err) {
    return {
      api_name: target.name,
      ok: false,
      status_code: 0,
      latency_ms: Date.now() - t0,
      error_msg: cleanStr(err.name === 'TimeoutError' ? `หมดเวลาเชื่อมต่อ (>${timeoutMs / 1000}s)` : (err.message || err.name), 180),
      payload: null,
    };
  }
}

async function runHealthSweep(sql, opts = {}) {
  const onlyName = cleanStr(opts.apiName || '', 40);
  const targets = onlyName && TARGET_MAP[onlyName] ? [TARGET_MAP[onlyName]] : API_TARGETS;
  const baseOrigin = opts.baseOrigin || SITE_ORIGIN;
  const results = [];

  for (let i = 0; i < targets.length; i += 4) {
    const batch = targets.slice(i, i + 4);
    const batchRes = await Promise.all(batch.map((t) => probeOne(t, baseOrigin)));
    results.push(...batchRes);
  }

  for (const r of results) {
    await sql`
      INSERT INTO api_health_checks (api_name, ok, status_code, latency_ms, error_msg)
      VALUES (${r.api_name}, ${r.ok}, ${r.status_code}, ${r.latency_ms}, ${r.error_msg})
    `;
    if (r.ok && r.payload) {
      const raw = JSON.stringify(r.payload);
      await sql`
        INSERT INTO api_fallback_cache (api_name, cache_key, payload, byte_size, fetched_at)
        VALUES (${r.api_name}, 'default', ${raw}::jsonb, ${Buffer.byteLength(raw, 'utf8')}, NOW())
        ON CONFLICT (api_name, cache_key) DO UPDATE
        SET payload = EXCLUDED.payload, byte_size = EXCLUDED.byte_size, fetched_at = NOW()
      `;
    }
  }

  await sql`DELETE FROM api_health_checks WHERE checked_at < NOW() - INTERVAL '30 days'`.catch(() => {});

  const down = results.filter((r) => !r.ok);
  const okCount = results.length - down.length;

  if (!onlyName && down.length > 0 && opts.allowAlert !== false) {
    const controls = await getSiteSetting(sql, 'site_controls', {});
    if (controls.alert_on_api_down !== false) {
      const bucket6h = Math.floor(Date.now() / (6 * 3600 * 1000));
      await sendAlert('api_down', { down, okCount }, `api-down-${bucket6h}`).catch(() => {});
    }
  }

  return { checked: results.length, okCount, downCount: down.length, results };
}

async function handler(req, res) {
  const { handled } = applyCors(req, res, 'GET, POST, DELETE, OPTIONS');
  if (handled) return;

  try {
    const sql = getSql();
    const q = getQuery(req);

    if (req.method === 'GET' && q.fallback) {
      const name = cleanStr(q.fallback, 40);
      const key = cleanStr(q.key || 'default', 160) || 'default';
      if (!TARGET_MAP[name]) return sendJson(res, 404, { error: 'ไม่พบ API นี้' });
      const rows = await sql`
        SELECT payload, fetched_at, byte_size
        FROM api_fallback_cache
        WHERE api_name = ${name} AND cache_key = ${key}
        LIMIT 1
      `;
      if (!rows[0]) return sendJson(res, 404, { error: 'ยังไม่มีแคชสำรองสำหรับ API นี้' });
      return sendJson(
        res,
        200,
        { ok: true, cached: true, api_name: name, fetched_at: rows[0].fetched_at, payload: rows[0].payload },
        'public, s-maxage=30, stale-while-revalidate=120'
      );
    }

    if (req.method === 'GET') {
      const admin = await requireAdmin(req, res);
      if (!admin) return;

      const dbStart = Date.now();
      const [latestRows, uptimeRows, cacheRows, storageHealth] = await Promise.all([
        sql`
          SELECT DISTINCT ON (api_name) api_name, ok, status_code, latency_ms, error_msg, checked_at
          FROM api_health_checks
          ORDER BY api_name, checked_at DESC
        `,
        sql`
          SELECT api_name,
                 COUNT(*)::int AS checks_24h,
                 COUNT(*) FILTER (WHERE ok)::int AS ok_24h,
                 COALESCE(ROUND(AVG(latency_ms)), 0)::int AS avg_ms_24h
          FROM api_health_checks
          WHERE checked_at >= NOW() - INTERVAL '24 hours'
          GROUP BY api_name
        `,
        sql`
          SELECT api_name, cache_key, byte_size, fetched_at
          FROM api_fallback_cache
          ORDER BY fetched_at DESC
        `,
        checkStorageHealth(),
      ]);
      const dbMs = Date.now() - dbStart;

      const latestMap = Object.fromEntries(latestRows.map((r) => [r.api_name, r]));
      const upMap = Object.fromEntries(uptimeRows.map((r) => [r.api_name, r]));
      const cacheMap = Object.fromEntries(cacheRows.filter((c) => c.cache_key === 'default').map((c) => [c.api_name, c]));

      const apis = API_TARGETS.map((t) => {
        const lat = latestMap[t.name] || null;
        const up = upMap[t.name] || { checks_24h: 0, ok_24h: 0, avg_ms_24h: 0 };
        const cache = cacheMap[t.name] || null;
        return {
          name: t.name,
          label: t.label,
          path: t.path,
          cacheable: t.cacheable,
          latest: lat,
          uptime_24h: up.checks_24h ? Number(((up.ok_24h / up.checks_24h) * 100).toFixed(1)) : null,
          checks_24h: up.checks_24h,
          avg_ms_24h: up.avg_ms_24h,
          cache: cache ? { byte_size: cache.byte_size, fetched_at: cache.fetched_at } : null,
        };
      });

      return sendJson(res, 200, {
        site_origin: SITE_ORIGIN,
        infra: { postgres: { ok: true, latency_ms: dbMs }, storage: storageHealth },
        apis,
        caches: cacheRows,
      });
    }

    if (req.method === 'POST') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      let body = {};
      try { body = await readJson(req); } catch (_) {}
      const apiName = cleanStr(body.api_name || q.api_name || '', 40);
      const summary = await runHealthSweep(sql, { apiName, allowAlert: false });
      return sendJson(res, 200, { ok: true, ...summary });
    }

    if (req.method === 'DELETE') {
      const admin = await requireAdmin(req, res, ['admin', 'editor']);
      if (!admin) return;
      const cacheName = cleanStr(q.cache || '', 40);
      if (!cacheName) return sendJson(res, 400, { error: 'ระบุชื่อ cache ที่ต้องการลบ' });
      await sql`DELETE FROM api_fallback_cache WHERE api_name = ${cacheName}`;
      await logAudit(sql, admin, {
        action: 'delete',
        resourceType: 'api_fallback_cache',
        resourceId: cacheName,
        summary: `ล้างแคชสำรองของ /api/${cacheName}`,
      });
      return sendJson(res, 200, { ok: true, cache: cacheName });
    }

    return sendJson(res, 405, { error: 'Method Not Allowed' });
  } catch (err) {
    console.error('[api/health] error:', err.message);
    return sendJson(res, 500, { error: 'เกิดข้อผิดพลาดในการตรวจสถานะ API' });
  }
}

handler.runHealthSweep = runHealthSweep;
handler.API_TARGETS = API_TARGETS;
module.exports = handler;