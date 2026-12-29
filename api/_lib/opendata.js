/**
 * /api/opendata — พร็อกซีข้อมูลเปิดภาครัฐไทย (data.go.th CKAN API) สำหรับ stats/index.html
 *
 * ต้นทาง: https://data.go.th/api/3/action/ (ไม่มี CORS header สำหรับเบราว์เซอร์โดยตรง)
 *   - package_search?rows=20&sort=metadata_modified desc → จำนวนชุดข้อมูลทั้งหมด + 20 ชุดข้อมูลอัปเดตล่าสุด
 *   - package_search?rows=0&facet.field=["organization"] → อันดับหน่วยงานที่เผยแพร่มากที่สุด (นับครบทุกหน่วยงาน)
 *     เดิมใช้ organization_list?limit=400 ซึ่งได้แค่ 400 หน่วยงานแรกตามตัวอักษร (data.go.th มีเกิน 1,000 หน่วยงาน)
 *     อันดับ 1 จึงผิด: ได้ กรมกิจการเด็กและเยาวชน 408 ชุด แทน กรุงเทพมหานคร 1,390 ชุด (ตรวจ 10 ธ.ค. 2569)
 *   - package_search?rows=0&fq=metadata_modified:[NOW-7DAYS TO NOW] → จำนวนชุดข้อมูลที่อัปเดตใน 7 วัน (นับทั้งพอร์ทัล
 *     ไม่ใช่นับจาก 20 รายการล่าสุด ซึ่งจะไม่มีทางเกิน 20)
 *
 * แคชในหน่วยความจำ 10 นาที + คืนข้อมูลเก่าเมื่อต้นทางช้า/ล่มชั่วคราว
 *
 * ตรวจปัญหา (10 ธ.ค. 2569): บน Vercel (sin1) ตอบ 502 "data.go.th returned empty payload" ภายใน ~0.5 วินาที
 * ทั้งที่จากเครื่องในไทยใช้ได้ — data.go.th อยู่หลัง Cloudflare
 *   - ตอบ 502 จะแนบ upstream = สถานะ/หัวข้อ Cloudflare/ต้นข้อความที่ data.go.th ตอบแต่ละคำขอ
 *   - ?diag=1 → ลองหลายแบบ (https.get กับ fetch() × UA ของเรา/หัวแบบเบราว์เซอร์ + หน้าแรก + /cdn-cgi/trace)
 *     แล้วรายงานผล ไม่แคช — data.go.th ไม่มีระเบียน IPv6 (AAAA) จึงไม่ต้องลอง IPv6
 */
const https = require('https');

const TTL_MS = 10 * 60 * 1000;
let memo = null;

const OUR_HEADERS = {
  'User-Agent': 'ratthai-kaona-stats/1.0 (+https://github.com/nuttapatchuajeen-hue/ratthai-kaona)',
  'Accept': 'application/json'
};
const BROWSER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'th-TH,th;q=0.9,en;q=0.8'
};

// คำขอดิบ: คืน {status, headers, body, ms} ทุกสถานะ (ไม่โยนเพราะ 403) — opts: headers, cap (ตัดตัวอักษร)
function fetchRaw(url, ms, opts) {
  opts = opts || {};
  return new Promise((resolve, reject) => {
    const t0 = Date.now();
    const fail = (msg) => reject(Object.assign(new Error(msg), { detail: { ms: Date.now() - t0 } }));
    const req = https.get(url, {
      headers: opts.headers || OUR_HEADERS,
      timeout: ms || 14000
    }, (res) => {
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { if (!opts.cap || data.length < opts.cap) data += c; });
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: data, ms: Date.now() - t0 }));
      res.on('error', (e) => fail(e.code || e.message));
    });
    req.on('error', (e) => fail(e.code ? e.code + ' ' + e.message : e.message));
    req.on('timeout', () => { req.destroy(); fail('timeout'); });
  });
}

// สรุปคำตอบต้นทางสั้น ๆ สำหรับรายงานปัญหา (หัวข้อ Cloudflare + ต้นข้อความ 300 ตัวอักษร)
function summary(r) {
  const h = r.headers || {};
  return {
    status: r.status, ms: r.ms, server: h.server, cfRay: h['cf-ray'], cfMitigated: h['cf-mitigated'],
    contentType: h['content-type'], bytes: r.body.length, snippet: r.body.slice(0, 300)
  };
}

async function getJSON(url, ms, opts) {
  const r = await fetchRaw(url, ms, opts);
  if (r.status !== 200) throw Object.assign(new Error('HTTP ' + r.status), { detail: summary(r) });
  try { return JSON.parse(r.body); }
  catch (e) { throw Object.assign(new Error('not JSON'), { detail: summary(r) }); }
}

// ทำไมคำขอหนึ่งใช้ไม่ได้ (จากผล Promise.allSettled) — null = ใช้ได้
function why(r) {
  if (r.status === 'rejected') {
    const e = r.reason || {};
    return Object.assign({ error: e.message || String(e) }, e.detail || {});
  }
  if (r.value && r.value.success === false) {
    return { error: 'CKAN success:false', snippet: JSON.stringify(r.value.error || r.value).slice(0, 300) };
  }
  return null;
}

async function fetchFresh() {
  const API = 'https://data.go.th/api/3/action/package_search?';
  const pkgSorted = API + 'rows=20&sort=metadata_modified%20desc';
  const pkgPlain  = API + 'rows=20';
  const orgFacet  = API + 'rows=0&facet.field=%5B%22organization%22%5D&facet.limit=12';
  const fresh7Url = API + 'rows=0&fq=metadata_modified:%5BNOW-7DAYS%20TO%20NOW%5D';

  const [pkgRes, orgRes, f7Res] = await Promise.allSettled([
    getJSON(pkgSorted, 14000).catch(() => getJSON(pkgPlain, 14000)),
    getJSON(orgFacet, 16000),
    getJSON(fresh7Url, 14000)
  ]);

  const pkgJson = pkgRes.status === 'fulfilled' ? pkgRes.value : null;
  const orgJson = orgRes.status === 'fulfilled' ? orgRes.value : null;
  const f7Json  = f7Res.status === 'fulfilled' ? f7Res.value : null;

  const countOf = (j) => (j && j.result && typeof j.result.count === 'number') ? j.result.count : null;
  // คำขออันดับหน่วยงานก็ได้จำนวนชุดข้อมูลทั้งหมดมาด้วย → ใช้แทนเมื่อคำขอรายการล่าสุดล้ม
  const count = countOf(pkgJson) != null ? countOf(pkgJson) : countOf(orgJson);
  const fresh7 = countOf(f7Json);

  const rawList = (pkgJson && pkgJson.result && Array.isArray(pkgJson.result.results))
    ? pkgJson.result.results : [];

  const datasets = rawList.map((d) => ({
    title: String(d.title || d.name || '').trim(),
    name: String(d.name || ''),
    org: String((d.organization && (d.organization.title || d.organization.name)) || 'หน่วยงานรัฐ'),
    modified: d.metadata_modified || d.metadata_created || null,
    formats: Array.from(new Set(
      (d.resources || []).map((r) => String(r.format || '').toUpperCase().trim()).filter(Boolean)
    )).slice(0, 4)
  })).filter((x) => x.title);

  const facet = orgJson && orgJson.success && orgJson.result && orgJson.result.search_facets
    && orgJson.result.search_facets.organization;
  const rawOrgs = (facet && Array.isArray(facet.items)) ? facet.items : [];

  const orgs = rawOrgs
    .filter((o) => (o.count || 0) > 0)
    .sort((a, b) => (b.count || 0) - (a.count || 0))
    .slice(0, 12)
    .map((o) => ({
      title: String(o.display_name || o.name || '—'),
      name: String(o.name || ''),
      package_count: Number(o.count) || 0
    }));

  const upstream = {};
  [['latest', pkgRes], ['orgs', orgRes], ['fresh7', f7Res]].forEach(([k, r]) => {
    const w = why(r);
    if (w) upstream[k] = w;
  });

  if (count == null && !datasets.length && !orgs.length) {
    const errs = Object.values(upstream);
    const cfBlocked = errs.length > 0 && errs.every((u) => u && u.status === 403 && /cloudflare/i.test(String(u.server || '')));
    throw Object.assign(new Error('data.go.th returned empty payload'), { upstream, cfBlocked });
  }

  const body = {
    ok: true,
    source: 'data.go.th',
    fetchedAt: new Date().toISOString(),
    count,
    orgs,
    datasets,
    fresh7
  };
  if (Object.keys(upstream).length) body.upstreamErrors = upstream;   // บางส่วนล้ม (เช่น จำนวน 7 วัน) — ให้เห็นว่าเพราะอะไร
  return body;
}

// fetch() ของ Node (undici) คนละชุดโค้ดกับ https.get → ลายนิ้วมือ TLS/HTTP ต่างกัน ใช้เทียบว่า Cloudflare กันเพราะลายนิ้วมือหรือไม่
async function fetchUndici(url, ms, headers) {
  const t0 = Date.now();
  try {
    const r = await fetch(url, { headers, signal: AbortSignal.timeout(ms) });
    const h = {};
    r.headers.forEach((v, k) => { h[k] = v; });
    return { status: r.status, headers: h, body: (await r.text()).slice(0, 4096), ms: Date.now() - t0 };
  } catch (e) {
    const why = (e.cause && (e.cause.code || e.cause.message)) || e.name || e.message;
    throw Object.assign(new Error(String(why)), { detail: { ms: Date.now() - t0 } });
  }
}

// ?diag=1 — ลองต่อ data.go.th หลายแบบพร้อมกันแล้วรายงาน (เพื่อหาว่า Cloudflare กันเพราะอะไร)
async function diagnose() {
  const small = 'https://data.go.th/api/3/action/package_search?rows=0';
  const html = Object.assign({}, BROWSER_HEADERS, { Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
  const get = (url, o) => () => fetchRaw(url, 8000, Object.assign({ cap: 4096 }, o));
  const probes = [
    ['api · https.get · our UA', get(small, {})],
    ['api · https.get · browser headers', get(small, { headers: BROWSER_HEADERS })],
    ['api · fetch() · our UA', () => fetchUndici(small, 8000, OUR_HEADERS)],
    ['api · fetch() · browser headers', () => fetchUndici(small, 8000, BROWSER_HEADERS)],
    ['home page · browser headers', get('https://data.go.th/', { headers: html })],
    ['cdn-cgi/trace (what Cloudflare sees)', get('https://data.go.th/cdn-cgi/trace', {})]
  ];
  const out = { at: new Date().toISOString(), region: process.env.VERCEL_REGION || null, node: process.version };
  try {
    out.dns = (await require('dns').promises.lookup('data.go.th', { all: true })).map((a) => a.address);
  } catch (e) {
    out.dns = 'lookup failed: ' + (e.code || e.message);
  }
  out.probes = await Promise.all(probes.map(([name, run]) =>
    run()
      .then((r) => Object.assign({ name }, summary(r)))
      .catch((e) => Object.assign({ name, error: e.message }, e.detail || {}))
  ));
  return out;
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.url && /[?&]diag=1\b/.test(req.url)) {
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 200;
    res.end(JSON.stringify(await diagnose(), null, 1));
    return;
  }

  try {
    const force = req.url && /[?&]refresh=1\b/.test(req.url);
    if (!force && memo && (Date.now() - memo.at < TTL_MS)) {
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
      res.statusCode = 200;
      res.end(JSON.stringify(memo.body));
      return;
    }
    const body = await fetchFresh();
    memo = { at: Date.now(), body };
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=1800');
    res.statusCode = 200;
    res.end(JSON.stringify(body));
  } catch (err) {
    if (memo && memo.body) {
      res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=1800');
      res.statusCode = 200;
      res.end(JSON.stringify(Object.assign({}, memo.body, { stale: true })));
      return;
    }
    if (err && err.cfBlocked) {
      // data.go.th (Cloudflare) จำกัดการเข้าถึงจากเซิร์ฟเวอร์ต่างประเทศ (เช่น Vercel sin1)
      // หน้า stats/index.html ดึงตรงจากเบราว์เซอร์ผู้ชมผ่าน JSONP เป็นหลักอยู่แล้ว — แคช CDN 15 นาทีเพื่อให้กลับมาใช้ได้อัตโนมัติหากต้นทางปลดบล็อก
      res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=1800');
      res.statusCode = 200;
      res.end(JSON.stringify({
        ok: false,
        blocked: true,
        mode: 'browser-direct',
        source: 'data.go.th',
        error: 'data.go.th (Cloudflare) จำกัดการเข้าถึงจากเซิร์ฟเวอร์ต่างประเทศ — หน้าเว็บดึงข้อมูลตรงจากเบราว์เซอร์ผู้ชมแทน',
        upstream: err.upstream || undefined,
        region: process.env.VERCEL_REGION || undefined
      }));
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.statusCode = 502;
    res.end(JSON.stringify({
      ok: false,
      error: err && err.message ? err.message : 'upstream failed',
      upstream: (err && err.upstream) || undefined,
      region: process.env.VERCEL_REGION || undefined
    }));
  }
};
