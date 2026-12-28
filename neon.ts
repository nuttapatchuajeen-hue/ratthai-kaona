import { defineConfig } from "@neon/config/v1";

// Seeded by `neon config init --from-branch` from production.
export default defineConfig({
  preview: {
    realtime: true,
  },
  auth: true,
  buckets: {
    uploads: { access: "private" },
  },
  functions: {
    ratthaiapi: {
      name: "ratthai-kaona-api",
      source: "neon-api/index.mjs",
      // อีเมลเตือนหลังบ้าน (api/_lib/_alert.js) — ใส่ค่าด้วยสคริปต์ save-resend-key.ps1
      // "skip" = deploy ครั้งที่ไม่มีค่าเหล่านี้ในเครื่อง จะไม่ลบค่าที่ใส่ไว้แล้วใน Neon
      env: {
        RESEND_API_KEY: { value: process.env.RESEND_API_KEY, required: false, onUndefined: "skip" },
        ALERT_EMAIL_TO: { value: process.env.ALERT_EMAIL_TO, required: false, onUndefined: "skip" },
      },
    },
  },
  triggers: {
    // ตรวจสุขภาพ API ข้อมูลสดทั้ง 16 ตัว + อัปเดตแคชสำรองทุกชั่วโมง
    healthcheck: {
      type: "schedule",
      function: "ratthaiapi",
      cron: "0 * * * *",
      functionPath: "/api/cron/health",
      enabled: true,
    },
    // ส่งอีเมลสรุปภาพรวมรายสัปดาห์ทุกเช้าวันจันทร์ 09:00 น. เวลาไทย (02:00 UTC)
    weeklydigest: {
      type: "schedule",
      function: "ratthaiapi",
      cron: "0 2 * * 1",
      functionPath: "/api/cron/digest",
      enabled: true,
    },
  },
});