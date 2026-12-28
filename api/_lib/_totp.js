'use strict';
/**
 * api/_lib/_totp.js — ยืนยันตัวตน 2 ชั้น (TOTP RFC 6238) ด้วย Node crypto ล้วน (ไม่ต้องพึ่งแพ็กเกจภายนอก)
 * ใช้งานร่วมกับ Google Authenticator, Microsoft Authenticator, Authy, 1Password ได้ทันที
 */
const crypto = require('crypto');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const byte of buf) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

function base32Decode(str) {
  const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = ALPHABET.indexOf(ch);
    if (idx < 0) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

function generateSecret() {
  return base32Encode(crypto.randomBytes(20)); // 160-bit secret (32 base32 chars)
}

function totpAt(secret, counter) {
  const key = base32Decode(secret);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

function verifyTotp(secret, code, windowSteps = 1) {
  const cleanCode = String(code || '').replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode) || !secret) return false;
  const nowStep = Math.floor(Date.now() / 30000);
  const expectedBuf = Buffer.from(cleanCode, 'utf8');
  for (let d = -windowSteps; d <= windowSteps; d++) {
    const candidate = Buffer.from(totpAt(secret, nowStep + d), 'utf8');
    if (candidate.length === expectedBuf.length && crypto.timingSafeEqual(candidate, expectedBuf)) {
      return true;
    }
  }
  return false;
}

function otpAuthUri(username, secret) {
  const issuer = 'RatthaiKaonaAdmin';
  const label = encodeURIComponent(issuer + ':' + String(username || 'admin'));
  return 'otpauth://totp/' + label + '?secret=' + encodeURIComponent(secret) + '&issuer=' + encodeURIComponent(issuer) + '&algorithm=SHA1&digits=6&period=30';
}

module.exports = { generateSecret, totpAt, verifyTotp, otpAuthUri };