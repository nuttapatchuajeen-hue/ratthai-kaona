/**
 * neon-api/index.mjs — จุดเชื่อมต่อ Neon Functions (Web Request → Response)
 * รันในภูมิภาค aws-ap-southeast-1 (Singapore) เดียวกับฐานข้อมูล Neon Postgres
 * ส่งต่อทุกเส้นทาง /api/<name> (หรือ /<name>) ไปยัง handler ชุดเดียวกับ api/_lib/
 */
import authHandler from '../api/_lib/auth.js';
import surveyHandler from '../api/_lib/survey.js';
import voicesHandler from '../api/_lib/voices.js';
import cabinetHandler from '../api/_lib/cabinet.js';
import aiKnowledgeHandler from '../api/_lib/ai-knowledge.js';
import reportsHandler from '../api/_lib/reports.js';
import analyticsHandler from '../api/_lib/analytics.js';

const ROUTES = {
  auth: authHandler,
  survey: surveyHandler,
  voices: voicesHandler,
  cabinet: cabinetHandler,
  'ai-knowledge': aiKnowledgeHandler,
  reports: reportsHandler,
  analytics: analyticsHandler,
};

const MAX_BODY_BYTES = 512 * 1024;

async function runNodeHandler(handler, request, url) {
  const headers = {};
  request.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });

  let rawBody = '';
  if (request.method !== 'GET' && request.method !== 'HEAD' && request.method !== 'OPTIONS') {
    const ab = await request.arrayBuffer();
    if (ab.byteLength > MAX_BODY_BYTES) {
      return Response.json({ error: 'Payload too large' }, { status: 413 });
    }
    rawBody = new TextDecoder().decode(ab);
  }

  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers,
    query: Object.fromEntries(url.searchParams.entries()),
    body: rawBody,
    socket: { remoteAddress: headers['x-forwarded-for'] || 'unknown' },
  };

  return new Promise((resolve) => {
    const outHeaders = new Headers();
    const chunks = [];
    let finished = false;

    const res = {
      statusCode: 200,
      headersSent: false,
      setHeader(k, v) {
        if (Array.isArray(v)) outHeaders.set(k, v.join(', '));
        else if (v !== undefined) outHeaders.set(k, String(v));
      },
      getHeader(k) {
        return outHeaders.get(k);
      },
      writeHead(code, hdrs) {
        this.statusCode = code;
        if (hdrs && typeof hdrs === 'object') {
          for (const [k, v] of Object.entries(hdrs)) this.setHeader(k, v);
        }
      },
      write(chunk) {
        if (chunk != null) chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : Buffer.from(chunk));
      },
      end(chunk) {
        if (finished) return;
        finished = true;
        this.headersSent = true;
        if (chunk != null) this.write(chunk);
        const body = chunks.length ? Buffer.concat(chunks) : null;
        const status = this.statusCode || 200;
        resolve(new Response(status === 204 ? null : body, { status, headers: outHeaders }));
      },
    };

    Promise.resolve(handler(req, res)).catch((err) => {
      console.error('[neon-api] handler error:', err && err.message || err);
      if (!finished) {
        finished = true;
        resolve(Response.json({ error: 'Internal Server Error' }, { status: 500 }));
      }
    });
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const cleanPath = url.pathname.replace(/^\/+|\/+$/g, '');

    if (!cleanPath || cleanPath === 'health') {
      return Response.json(
        {
          ok: true,
          service: 'ratthai-kaona-api',
          runtime: 'neon-functions',
          routes: Object.keys(ROUTES).map((r) => '/api/' + r),
        },
        {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    }

    const name = cleanPath.replace(/^api\//, '').replace(/\/.*$/, '');
    const handler = Object.prototype.hasOwnProperty.call(ROUTES, name) ? ROUTES[name] : null;
    if (!handler) {
      return Response.json(
        { error: 'Unknown API route: ' + name },
        {
          status: 404,
          headers: { 'Access-Control-Allow-Origin': '*' },
        }
      );
    }

    return runNodeHandler(handler, request, url);
  },
};
