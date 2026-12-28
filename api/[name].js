/* api/[name].js — ฟังก์ชัน Vercel ตัวเดียวรับทุก /api/<ชื่อ>
   แพ็กเกจ Hobby รับได้ไม่เกิน 12 ฟังก์ชันต่อ deploy จึงรวมไว้ที่นี่
   - 15 ตัวที่ใช้ฐานข้อมูล (NEON_ONLY) รันที่ Neon Functions ในเว็บจริง · ส่วนในเครื่อง serve.js เรียกผ่านไฟล์นี้ได้
   - ตัวดึงข้อมูลสดจากหน่วยงานภายนอก (CACHEABLE_PROXIES) รองรับ Fallback Cache อัตโนมัติจาก Neon Postgres เมื่อต้นทางล่ม */
const H = {
  'admin-users': () => require('./_lib/admin-users.js'),
  'ai-docs': () => require('./_lib/ai-docs.js'),
  'ai-knowledge': () => require('./_lib/ai-knowledge.js'),
  air: () => require('./_lib/air.js'),
  analytics: () => require('./_lib/analytics.js'),
  audit: () => require('./_lib/audit.js'),
  auth: () => require('./_lib/auth.js'),
  backup: () => require('./_lib/backup.js'),
  cabinet: () => require('./_lib/cabinet.js'),
  chat: () => require('./_lib/chat.js'),
  cron: () => require('./_lib/cron.js'),
  dam: () => require('./_lib/dam.js'),
  flights: () => require('./_lib/flights.js'),
  floodhub: () => require('./_lib/floodhub.js'),
  fuel: () => require('./_lib/fuel.js'),
  health: () => require('./_lib/health.js'),
  opendata: () => require('./_lib/opendata.js'),
  quake: () => require('./_lib/quake.js'),
  reports: () => require('./_lib/reports.js'),
  ships: () => require('./_lib/ships.js'),
  'site-cms': () => require('./_lib/site-cms.js'),
  slide: () => require('./_lib/slide.js'),
  sso: () => require('./_lib/sso.js'),
  survey: () => require('./_lib/survey.js'),
  thaiwater: () => require('./_lib/thaiwater.js'),
  tle: () => require('./_lib/tle.js'),
  traffic: () => require('./_lib/traffic.js'),
  uploads: () => require('./_lib/uploads.js'),
  voices: () => require('./_lib/voices.js'),
  warn: () => require('./_lib/warn.js'),
  'yt-search': () => require('./_lib/yt-search.js'),
};

const NEON_ONLY = new Set([
  'admin-users', 'ai-docs', 'ai-knowledge', 'analytics', 'audit', 'auth',
  'backup', 'cabinet', 'cron', 'health', 'reports', 'site-cms', 'survey', 'uploads', 'voices',
]);

const CACHEABLE_PROXIES = new Set([
  'air', 'dam', 'fuel', 'quake', 'thaiwater', 'warn',
  'floodhub', 'flights', 'ships', 'tle', 'traffic', 'opendata', 'slide',
]);

const NEON_API_BASE = (process.env.NEON_API_BASE || 'https://br-proud-bird-bir1mvcs-ratthaiapi.compute.c-5.ap-southeast-1.aws.neon.tech').replace(/\/+$/, '');

async function tryServeFallback(name, res) {
  try {
    const r = await fetch(`${NEON_API_BASE}/api/health?fallback=${encodeURIComponent(name)}`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!r.ok) return false;
    const d = await r.json();
    if (!d || !d.payload) return false;
    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Ratthai-Cache', 'fallback');
    if (d.fetched_at) res.setHeader('X-Ratthai-Cached-At', String(d.fetched_at));
    res.setHeader('Cache-Control', 'public, s-maxage=30');
    res.end(JSON.stringify(d.payload));
    return true;
  } catch (_) {
    return false;
  }
}

module.exports = async (req, res) => {
  const name = String((req.query && req.query.name) || '').replace(/\.js$/, '');
  const closed = process.env.VERCEL && NEON_ONLY.has(name);
  const load = !closed && Object.prototype.hasOwnProperty.call(H, name) ? H[name] : null;
  if (!load) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ error: 'unknown api: ' + name }));
    return;
  }

  // สำหรับ GET proxy ภายนอก → ห่อ res เพื่อดัก 5xx/exception แล้วสลับไปใช้แคชสำรองจาก Neon Postgres อัตโนมัติ
  if (req.method === 'GET' && CACHEABLE_PROXIES.has(name)) {
    let bufferedStatus = 200;
    const origEnd = res.end.bind(res);
    const origWriteHead = res.writeHead ? res.writeHead.bind(res) : null;
    const bufferedHeaders = {};
    const origSetHeader = res.setHeader.bind(res);
    let intercepted = false;

    const proxyRes = Object.create(res);
    proxyRes.setHeader = (k, v) => { bufferedHeaders[k.toLowerCase()] = [k, v]; };
    proxyRes.getHeader = (k) => bufferedHeaders[k.toLowerCase()] && bufferedHeaders[k.toLowerCase()][1];
    proxyRes.writeHead = (code, hdrs) => {
      bufferedStatus = code;
      if (hdrs) for (const [k, v] of Object.entries(hdrs)) bufferedHeaders[k.toLowerCase()] = [k, v];
    };
    const chunks = [];
    proxyRes.write = (c) => { if (c != null) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(String(c))); };
    proxyRes.end = (c) => {
      if (intercepted) return;
      intercepted = true;
      if (c != null) proxyRes.write(c);
      const code = proxyRes.statusCode && proxyRes.statusCode !== 200 ? proxyRes.statusCode : bufferedStatus;
      if (code >= 500) {
        tryServeFallback(name, res).then((served) => {
          if (served) return;
          for (const [, [k, v]] of Object.entries(bufferedHeaders)) origSetHeader(k, v);
          res.statusCode = code;
          origEnd(chunks.length ? Buffer.concat(chunks) : undefined);
        });
        return;
      }
      for (const [, [k, v]] of Object.entries(bufferedHeaders)) origSetHeader(k, v);
      if (origWriteHead && code !== 200) res.statusCode = code;
      else res.statusCode = code;
      origEnd(chunks.length ? Buffer.concat(chunks) : undefined);
    };

    try {
      await load()(req, proxyRes);
      return;
    } catch (err) {
      if (!res.headersSent) {
        const served = await tryServeFallback(name, res);
        if (served) return;
        res.statusCode = 502;
        origSetHeader('Content-Type', 'application/json; charset=utf-8');
        origEnd(JSON.stringify({ error: 'Upstream proxy error' }));
      }
      return;
    }
  }

  return load()(req, res);
};
module.exports.config = { maxDuration: 60 };