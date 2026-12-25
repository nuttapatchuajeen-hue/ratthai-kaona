/* แถบน้อมรำลึก (js/mourning.js) ลอยทับหัวเว็บ → วัดความสูงจริงแล้วตั้ง --mourn-h
   ให้ CSS ของหน้าเลื่อนหัวเว็บลงตาม · ปิดแถบหรือไม่มีแถบ = 0
   ต้องลิงก์ "หลัง" mourning.js (แถบถูกสร้างตอน DOMContentLoaded) */
(function () {
  var prev = 0, on = false;
  function apply(bar) {
    var h = bar.hidden ? 0 : bar.offsetHeight;
    if (h === prev) return;
    prev = h;
    document.documentElement.style.setProperty('--mourn-h', h + 'px');
    var ev = new Event('resize');                // ให้สคริปต์เลื่อนจอ/กราฟวัดตำแหน่งใหม่
    ev.mournBar = true;                          // จอไม่ได้เปลี่ยนขนาดจริง หน้าที่วาดกราฟใหม่หนัก ๆ เช็กค่านี้แล้วข้ามได้
    window.dispatchEvent(ev);
  }
  function start() {
    var bar = document.getElementById('md-mourn-bar');
    if (on || !bar || !window.ResizeObserver) return;
    on = true;
    apply(bar);
    new ResizeObserver(function () { apply(bar); }).observe(bar);
    bar.addEventListener('click', function () { apply(bar); });   // กด × แล้วหัวเว็บกลับที่เดิมทันที
  }
  start();                                                  // สคริปต์อยู่ท้ายหน้า: แถบมีแล้ว
  document.addEventListener('DOMContentLoaded', start);     // อยู่ใน <head> หรือโหลดทยอย (404.html): แถบเพิ่งเกิดตอนนี้
})();
