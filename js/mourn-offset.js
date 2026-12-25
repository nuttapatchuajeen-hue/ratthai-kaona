/* แถบน้อมรำลึก (js/mourning.js) ลอยทับหัวเว็บ → วัดความสูงจริงแล้วตั้ง --mourn-h
   ให้ CSS ของหน้าเลื่อนหัวเว็บลงตาม · ปิดแถบหรือไม่มีแถบ = 0
   ต้องลิงก์ "หลัง" mourning.js (แถบถูกสร้างตอน DOMContentLoaded) */
(function () {
  var prev = 0;
  function apply(bar) {
    var h = bar.hidden ? 0 : bar.offsetHeight;
    if (h === prev) return;
    prev = h;
    document.documentElement.style.setProperty('--mourn-h', h + 'px');
    window.dispatchEvent(new Event('resize'));   // ให้สคริปต์เลื่อนจอ/กราฟวัดตำแหน่งใหม่
  }
  function start() {
    var bar = document.getElementById('md-mourn-bar');
    if (!bar || !window.ResizeObserver) return;
    apply(bar);
    new ResizeObserver(function () { apply(bar); }).observe(bar);
    bar.addEventListener('click', function () { apply(bar); });   // กด × แล้วหัวเว็บกลับที่เดิมทันที
  }
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
