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
 */
const https = require('https');

const TTL_MS = 10 * 60 * 1000;
let memo = null;

function getJSON(url, ms) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'ratthai-kaona-stats/1.0 (+https://github.com/nuttapatchuajeen-hue/ratthai-kaona)',
        'Accept': 'application/json'
      },
      timeout: ms || 14000
    }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error('HTTP ' + res.statusCode));
      }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', (c) => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (err) { reject(err); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
  });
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

  if (count == null && !datasets.length && !orgs.length) {
    throw new Error('data.go.th returned empty payload');
  }

  return {
    ok: true,
    source: 'data.go.th',
    fetchedAt: new Date().toISOString(),
    count,
    orgs,
    datasets,
    fresh7
  };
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
    res.statusCode = 502;
    res.end(JSON.stringify({ ok: false, error: err && err.message ? err.message : 'upstream failed' }));
  }
};
