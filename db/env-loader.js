'use strict';
/**
 * db/env-loader.js — โหลดตัวแปรจาก .env.local / .env เข้า process.env (ไม่ทับค่าที่มีอยู่แล้ว)
 * ใช้สำหรับสคริปต์รันในเครื่อง (migrate.js, seed.js, serve.js) — บน Vercel ใช้ Environment Variables โดยตรง
 */
const fs = require('fs');
const path = require('path');

function loadEnvFiles(rootDir) {
  const base = rootDir || path.resolve(__dirname, '..');
  const candidates = ['.env.local', '.env'];
  for (const name of candidates) {
    const file = path.join(base, name);
    if (!fs.existsSync(file)) continue;
    const raw = fs.readFileSync(file, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq <= 0) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = val;
      }
    }
  }
}

module.exports = { loadEnvFiles };
