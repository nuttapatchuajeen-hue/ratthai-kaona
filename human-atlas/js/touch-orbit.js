/* ═══════════════════════════════════════════════════════════════════════════
   touch-orbit.js — นิ้วบนโมเดล 3 มิติ
   นิ้วเดียว = หมุน · สองนิ้ว = ซูมและเลื่อน · แตะ = เลือก

   ใช้ร่วมกัน 4 หน้า (ร่างกาย เนื้อเยื่อ คลังโรค พืช & สัตว์) · หน้าไวรัสใช้ของ 3Dmol เอง
   รับเฉพาะนิ้ว (pointerType "touch") เมาส์กับปากกายังวิ่งผ่านโค้ดของแต่ละหน้าตามเดิม
   ฟังที่กรอบโมเดลไม่ใช่ที่ canvas เพื่อให้เริ่มลากบนป้ายชื่อที่ลอยทับโมเดลได้ด้วย
   ═══════════════════════════════════════════════════════════════════════════ */
const SLOP = 8; // ขยับไม่เกินนี้ (px) ยังนับเป็นการแตะ

export function touchOrbit(stage, canvas, { start, rotate, pan, zoom, tap }) {
  // ไม่ตั้งบรรทัดนี้ เบราว์เซอร์จะยึดนิ้วไปเลื่อน/ซูมหน้าเว็บ แล้วส่ง pointercancel ตั้งแต่ขยับแรก
  // กล่องที่เลื่อนได้ในกรอบโมเดล (แถบเครื่องมือ บทเรียน) ยังเลื่อนได้ปกติ
  stage.style.touchAction = 'none';

  const fingers = new Map(); // pointerId → { x, y }
  let from = null, dragging = false, pinched = false;

  const mine = e => e.pointerType === 'touch' && fingers.has(e.pointerId);
  const pair = () => {
    const [a, b] = fingers.values();
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, gap: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) };
  };

  stage.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    if (e.target !== canvas && !e.target.closest('.pin-layer')) return;
    e.stopPropagation();
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (fingers.size > 1) { pinched = true; return; }
    from = { x: e.clientX, y: e.clientY, onModel: e.target === canvas };
    dragging = pinched = false;
    start?.();
  }, true);

  stage.addEventListener('pointermove', e => {
    if (!mine(e)) return;
    e.stopPropagation();
    const f = fingers.get(e.pointerId);
    const dx = e.clientX - f.x, dy = e.clientY - f.y;

    if (fingers.size > 1) {
      const was = pair();
      f.x = e.clientX; f.y = e.clientY;
      const now = pair();
      zoom(was.gap / now.gap); // กางนิ้ว = ระยะกล้องสั้นลง
      pan(now.x - was.x, now.y - was.y);
      return;
    }
    if (pinched) { f.x = e.clientX; f.y = e.clientY; return; } // ยกนิ้วไม่พร้อมกัน นิ้วที่เหลือไม่ควรหมุนโมเดล
    if (!dragging && Math.hypot(e.clientX - from.x, e.clientY - from.y) < SLOP) return;
    dragging = true;
    f.x = e.clientX; f.y = e.clientY;
    rotate(dx, dy);
  }, true);

  const lift = e => {
    if (!mine(e)) return;
    e.stopPropagation();
    fingers.delete(e.pointerId);
    // แตะบนป้ายชื่อ = ปุ่มของป้ายทำงานเอง ไม่ต้องเลือกซ้ำ
    if (e.type === 'pointerup' && !fingers.size && !dragging && !pinched && from.onModel) tap?.(e.clientX, e.clientY);
  };
  stage.addEventListener('pointerup', lift, true);
  stage.addEventListener('pointercancel', lift, true);
}
