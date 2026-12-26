/* ===== year-tuck.js — ที่ย่อของปุ่มเลือกปี (มุมขวาบน · เฉพาะจอกว้างกว่า 860px) =====
   ใช้ร่วมกัน: year-switch.js (หน้า ส.ส.) + bkk-years.js (หน้า กทม.) เป็นคนโหลดไฟล์นี้
   › = หุบปุ่มปีไปชิดขอบขวา เหลือแถบเล็ก ‹ · ‹ = กางกลับ · จำสถานะไว้ใน localStorage ใช้ร่วมกันทุกหน้า
   ตอนกางอยู่ จะกันที่ด้านขวาของแถวหัวหน้า (.phead/.pagehead) ไม่ให้แท็บไปอยู่ใต้ปุ่ม
   มือถือไม่มีที่ย่อ เพราะปุ่มปีจัดที่ไว้แยกต่างหากแล้ว */
(function () {
  if (window.__yearTuck) return; window.__yearTuck = 1;
  var KEY = 'md-year-tuck', root = document.documentElement, tucked = false;
  try { tucked = localStorage.getItem(KEY) === '1'; } catch (e) { }
  root.classList.toggle('yr-tucked', tucked);        // ตั้งก่อนวาดหน้า ปุ่มจะได้ไม่กระพริบ

  var CSS = '.yeartuck{display:none}'
    + '@media(min-width:861px){'
    + 'html .yearbtn.yearbtn{right:40px;height:42px;border-radius:14px 0 0 14px}'
    + 'html.yr-tucked .yearbtn.yearbtn{display:none}'
    + '.yeartuck{position:fixed;top:calc(78px + var(--mourn-h,0px));right:14px;z-index:59;box-sizing:border-box;'
    + 'width:27px;height:42px;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;'
    + 'color:var(--ink,#16323f);background:var(--paper,#fff);border:1px solid var(--line,#dbe4ea);'
    + 'border-radius:0 14px 14px 0;box-shadow:var(--shadow-lg,0 12px 30px -12px rgba(10,40,60,.3));transition:border-color .14s}'
    + '.yeartuck:hover{border-color:var(--orange,#5E7488)}'
    + '.yeartuck i{width:8px;height:8px;border-top:1.8px solid currentColor;border-right:1.8px solid currentColor;'
    + 'transform:translateX(-2px) rotate(45deg);opacity:.75}'
    + 'html.yr-tucked .yeartuck{right:0;border-right:0;border-radius:12px 0 0 12px}'
    + 'html.yr-tucked .yeartuck i{transform:translateX(2px) rotate(-135deg)}'
    + '}'
    + '@media print{.yeartuck{display:none}}';

  function mount() {
    if (!document.querySelector('.yearbtn')) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'yeartuck'; b.innerHTML = '<i aria-hidden="true"></i>';
    document.body.appendChild(b);
    var head = document.querySelector('.phead, .pagehead');

    function clear() {
      if (!head) return;
      head.style.paddingRight = '';
      if (!b.offsetWidth) return;                    // มือถือ: ไม่มีปุ่มลอย ไม่ต้องกันที่
      var yb = document.querySelector('.yearbtn');
      var f = (tucked || !yb ? b : yb).getBoundingClientRect(), h = head.getBoundingClientRect();
      if (h.top + window.scrollY >= f.bottom) return; // หัวหน้าอยู่ต่ำกว่าปุ่ม ไม่ชนกัน
      var need = Math.ceil(h.right - f.left + 12);
      if (need > parseFloat(getComputedStyle(head).paddingRight)) head.style.paddingRight = need + 'px';
    }
    function apply() {
      root.classList.toggle('yr-tucked', tucked);
      var t = tucked ? 'แสดงปุ่มเลือกปี' : 'ย่อปุ่มเลือกปี';
      b.title = t; b.setAttribute('aria-label', t);
      b.setAttribute('aria-expanded', String(!tucked));
      clear();
    }
    b.addEventListener('click', function () {
      tucked = !tucked;
      try { localStorage.setItem(KEY, tucked ? '1' : '0'); } catch (e) { }
      apply();
    });
    apply();
    window.addEventListener('resize', clear);
    window.addEventListener('load', clear);
    window.addEventListener('md-langchange', function () { setTimeout(clear, 60); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(clear);  // ฟอนต์มา ปุ่มกว้างขึ้น
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
