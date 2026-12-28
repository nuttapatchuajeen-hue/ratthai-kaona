/**
 * neon-api/index.mjs — จุดเชื่อมต่อ Neon Functions (Web Request → Response)
 * รันใน aws-ap-southeast-1 (Singapore) เดียวกับฐานข้อมูล Neon Postgres
 * รองรับ:
 *   - 15 REST API routes (/api/<name>)
 *   - /api/live (Authenticated SSE stream — อัปเดตหน้า Admin แบบเรียลไทม์ข้าม isolate)
 *   - /api/cron (ยืนยัน Neon Function Trigger ด้วย parseTriggerDelivery จาก @neon/functions/triggers)
 */
import { parseTriggerDelivery } from '@neon/functions/triggers';
import authHandler from '../api/_lib/auth.js';
import surveyHandler from '../api/_lib/survey.js';
import voicesHandler from '../api/_lib/voices.js';
import cabinetHandler from '../api/_lib/cabinet.js';
import aiKnowledgeHandler from '../api/_lib/ai-knowledge.js';
import aiDocsHandler from '../api/_lib/ai-docs.js';
import reportsHandler from '../api/_lib/reports.js';
import analyticsHandler from '../api/_lib/analytics.js';
import uploadsHandler from '../api/_lib/uploads.js';
import siteCmsHandler from '../api/_lib/site-cms.js';
import healthHandler from '../api/_lib/health.js';
import adminUsersHandler from '../api/_lib/admin-users.js';
import auditHandler from '../api/_lib/audit.js';
import backupHandler from '../api/_lib/backup.js';
import cronHandler from '../api/_lib/cron.js';
import dbMod from '../api/_lib/_db.js';

const ROUTES = {
  auth: authHandler,
  survey: surveyHandler,
  voices: voicesHandler,
  cabinet: cabinetHandler,
  'ai-knowledge': aiKnowledgeHandler,
  'ai-docs': aiDocsHandler,
  reports: reportsHandler,
  analytics: analyticsHandler,
  uploads: uploadsHandler,
  'site-cms': siteCmsHandler,
  health: healthHandler,
  'admin-users': adminUsersHandler,
  audit: auditHandler,
  backup: backupHandler,
  cron: cronHandler,
};

const MAX_BODY_BYTES = 4 * 1024 * 1024; // 4 MB รองรับอัปโหลดรูปภาพและเอกสาร RAG

function allowedCorsOrigin(origin) {
  if (!origin) return '*';
  const ok = new Set([
    'https://nuttapatchuajeen-hue.github.io',
    'https://ratthai-kaona.vercel.app',
    'https://thaigovernmentdata.netlify.app',
    'https://ratthai-kaona.netlify.app',
    'http://localhost:3333',
    'http://127.0.0.1:3333',
  ]).has(origin) || /^https:\/\/ratthai-kaona[a-z0-9-]*\.vercel\.app$/i.test(origin) || /^http:\/\/(localhost|127\.0\.0\.1):\d{2,5}$/i.test(origin);
  return ok ? origin : '';
}

// ── /api/live: Authenticated Server-Sent Events (SSE) สำหรับหน้า Admin ──
function handleLiveSse(request, url) {
  const origin = request.headers.get('origin') || '';
  const corsOrigin = allowedCorsOrigin(origin);
  if (origin && !corsOrigin) {
    return Response.json({ error: 'Origin not allowed' }, { status: 403 });
  }

  const ticket = url.searchParams.get('ticket') || '';
  const claims = dbMod.verifyStreamTicket(ticket);
  if (!claims) {
    return Response.json({ error: 'Invalid or expired stream ticket' }, {
      status: 401,
      headers: { 'Access-Control-Allow-Origin': corsOrigin || '*' },
    });
  }

  const enc = new TextEncoder();
  let pollTimer = null;
  let pingTimer = null;
  let closed = false;

  const stream = new ReadableStream({
    async start(controller) {
      const sql = dbMod.getSql();
      const send = (eventName, payload) => {
        if (closed) return;
        try {
          controller.enqueue(enc.encode(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`));
        } catch (_) {
          cleanup();
        }
      };

      const cleanup = () => {
        if (closed) return;
        closed = true;
        if (pollTimer) clearInterval(pollTimer);
        if (pingTimer) clearInterval(pingTimer);
        try { controller.close(); } catch (_) {}
      };

      if (request.signal) {
        request.signal.addEventListener('abort', cleanup);
      }

      let lastSig = '';
      try {
        const fp = await analyticsHandler.getLiveFingerprint(sql);
        lastSig = JSON.stringify(fp);
        send('hello', { ok: true, ts: Date.now(), fingerprint: fp });
      } catch (err) {
        send('error', { message: err.message });
      }

      // Heartbeat ทุก 25 วินาที (กัน proxy/isolate ตัดสตรีมเงียบ)
      pingTimer = setInterval(() => {
        if (closed) return;
        try { controller.enqueue(enc.encode(': ping\n\n')); } catch (_) { cleanup(); }
      }, 25000);

      // ตรวจ delta จาก Postgres ทุก 6 วินาที (รองรับหลาย isolate พร้อมกัน)
      pollTimer = setInterval(async () => {
        if (closed) return;
        try {
          const fp = await analyticsHandler.getLiveFingerprint(sql);
          const sig = JSON.stringify(fp);
          if (sig !== lastSig) {
            lastSig = sig;
            send('delta', { ts: Date.now(), fingerprint: fp });
          }
        } catch (_) {}
      }, 6000);
    },
    cancel() {
      closed = true;
      if (pollTimer) clearInterval(pollTimer);
      if (pingTimer) clearInterval(pingTimer);
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Access-Control-Allow-Origin': corsOrigin || '*',
    },
  });
}

async function runNodeHandler(handler, request, url, extraReq = {}) {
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

  const req = Object.assign({
    method: request.method,
    url: url.pathname + url.search,
    headers,
    query: Object.fromEntries(url.searchParams.entries()),
    body: rawBody,
    socket: { remoteAddress: headers['x-forwarded-for'] || 'unknown' },
  }, extraReq);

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
      getHeader(k) { return outHeaders.get(k); },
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
        resolve(new Response(status === 204 || status === 302 ? null : body, { status, headers: outHeaders }));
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
          routes: [...Object.keys(ROUTES).map((r) => '/api/' + r), '/api/live'],
        },
        { headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' } }
      );
    }

    const name = cleanPath.replace(/^api\//, '').replace(/\/.*$/, '');

    if (name === 'live' && request.method === 'GET') {
      return handleLiveSse(request, url);
    }

    const handler = Object.prototype.hasOwnProperty.call(ROUTES, name) ? ROUTES[name] : null;
    if (!handler) {
      return Response.json(
        { error: 'Unknown API route: ' + name },
        { status: 404, headers: { 'Access-Control-Allow-Origin': '*' } }
      );
    }

    // ถ้าเป็น /api/cron และมี header ของ Neon Function Trigger → ตรวจด้วย parseTriggerDelivery
    const extraReq = {};
    if (name === 'cron' && request.method === 'POST' && request.headers.has('x-neon-trigger-invocation-id')) {
      const parsed = await parseTriggerDelivery(request);
      if (!parsed.ok) {
        return Response.json({ error: 'Trigger verification failed: ' + parsed.error }, { status: parsed.error === 'invalid_body' ? 400 : 401 });
      }
      extraReq._triggerVerified = {
        invocationId: parsed.invocation.invocationId,
        triggerName: (parsed.invocation.trigger && parsed.invocation.trigger.name) || '',
        type: parsed.invocation.type,
      };
    }

    return runNodeHandler(handler, request, url, extraReq);
  },
};