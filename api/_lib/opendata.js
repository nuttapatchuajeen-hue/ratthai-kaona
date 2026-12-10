/**
 * /api/opendata — พร็อกซีข้อมูลเปิดภาครัฐไทย (data.go.th CKAN API) สำหรับ stats/index.html
 *
 * ต้นทาง: https://data.go.th/api/3/action/ (ไม่มี CORS header สำหรับเบราว์เซอร์โดยตรง)
 *   - package_search?rows=20&sort=metadata_modified desc → จำนวนชุดข้อมูลทั้งหมด + 20 ชุดข้อมูลอัปเดตล่าสุด
 *   - organization_list?all_fields=true&include_dataset_count=true&limit=400 → อันดับหน่วยงานที่เผยแพร่มากที่สุด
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
  const pkgSorted = 'https://data.go.th/api/3/action/package_search?rows=20&sort=metadata_modified%20desc';
  const pkgPlain  = 'https://data.go.th/api/3/action/package_search?rows=20';
  const orgUrl    = 'https://data.go.th/api/3/action/organization_list?all_fields=true&include_dataset_count=true&limit=400';

  const [pkgRes, orgRes] = await Promise.allSettled([
    getJSON(pkgSorted, 14000).catch(() => getJSON(pkgPlain, 14000)),
    getJSON(orgUrl, 16000)
  ]);

  const pkgJson = pkgRes.status === 'fulfilled' ? pkgRes.value : null;
  const orgJson = orgRes.status === 'fulfilled' ? orgRes.value : null;

  const count = (pkgJson && pkgJson.result && typeof pkgJson.result.count === 'number')
    ? pkgJson.result.count : null;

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

  const rawOrgs = (orgJson && orgJson.success && Array.isArray(orgJson.result))
    ? orgJson.result : [];

  const orgs = rawOrgs
    .filter((o) => (o.package_count || 0) > 0)
    .sort((a, b) => (b.package_count || 0) - (a.package_count || 0))
    .slice(0, 12)
    .map((o) => ({
      title: String(o.title || o.display_name || o.name || '—'),
      name: String(o.name || ''),
      package_count: Number(o.package_count) || 0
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
    datasets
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
