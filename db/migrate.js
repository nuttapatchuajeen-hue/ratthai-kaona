'use strict';
/**
 * db/migrate.js — รันสร้างตารางทั้ง 10 ตารางบน Neon Postgres (ใช้ Direct / Unpooled connection ตามแนวทาง Neon)
 * วิธีใช้: npm run db:migrate
 */
const fs = require('fs');
const path = require('path');
const { neon } = require('@neondatabase/serverless');
const { loadEnvFiles } = require('./env-loader');

loadEnvFiles();

async function main() {
  // ใช้ DATABASE_URL_UNPOOLED (direct) สำหรับ migration ตาม best practice ของ Neon; ถ้าไม่มีค่อยใช้ DATABASE_URL
  const connUrl = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!connUrl) {
    console.error('❌ ไม่พบ DATABASE_URL_UNPOOLED หรือ DATABASE_URL ใน environment / .env.local');
    process.exit(1);
  }

  const sql = neon(connUrl);
  const schemaPath = path.join(__dirname, 'schema.sql');
  const raw = fs.readFileSync(schemaPath, 'utf8');

  // ลบบรรทัด comment แล้วแยกคำสั่งด้วย ;
  const cleaned = raw
    .split(/\r?\n/)
    .map((line) => (line.trim().startsWith('--') ? '' : line))
    .join('\n');

  const statements = cleaned
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  console.log(`🔧 กำลังรัน migration (${statements.length} คำสั่ง SQL) ไปยัง Neon Postgres...`);

  for (let i = 0; i < statements.length; i++) {
    const stmt = statements[i];
    try {
      await sql.query(stmt);
    } catch (err) {
      console.error(`❌ คำสั่งที่ ${i + 1} ล้มเหลว:\n${stmt.slice(0, 200)}\nสาเหตุ: ${err.message}`);
      process.exit(1);
    }
  }

  const tables = await sql`
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
    ORDER BY table_name
  `;

  console.log(`✅ Migration สำเร็จ! พบตารางใน public schema ทั้งหมด ${tables.length} ตาราง:`);
  for (const t of tables) {
    console.log(`   • ${t.table_name}`);
  }
}

main().catch((err) => {
  console.error('❌ Migration error:', err.message);
  process.exit(1);
});
