/* radial-clear.js — ช่วงเส้นโค้งที่ติดไฟตรงปุ่มระบบที่เปิดอยู่ (#radialHud)
   อ่านสถานะจาก class "on" ของปุ่มอย่างเดียว ไม่ยุ่งกับ app.js · สไตล์อยู่ใน radial-clear.css */
(() => {
  const hud = document.getElementById('radialHud');
  if (!hud) return;
  const NS = 'http://www.w3.org/2000/svg', segs = new Map();
  const mark = n => segs.get(n).forEach(p => {
    p.classList.toggle('on', n.classList.contains('on'));
    p.classList.toggle('hot', n.classList.contains('on') && n.matches(':hover, :focus-visible'));
  });
  const mo = new MutationObserver(list => list.forEach(x => mark(x.target)));

  /* เส้นใน index.html คือ M px,18 Q cx,240 px,462 → y แปรตรงกับ t จึงตัดช่วงตามตำแหน่ง --ny ได้ตรง ๆ */
  for (const [cls, id, px, cx] of [['.radial-left', 'rcTrackL', 224, 140], ['.radial-right', 'rcTrackR', 16, 100]]) {
    const side = hud.querySelector(cls), svg = side.querySelector('.radial-arc-svg');
    const stops = [[0, 0], [.22, .38], [.78, .38], [1, 0]].map(([o, a]) => `<stop offset="${o}" class="rc-stop" stop-opacity="${a}"/>`).join('');
    svg.insertAdjacentHTML('afterbegin', `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="18" y2="462">${stops}</linearGradient></defs>`);
    const x = (s, t) => px * (1 - s) * (1 - t) + cx * (s * (1 - t) + t * (1 - s)) + px * s * t, y = t => 18 + 444 * t;
    side.querySelectorAll('.r-node').forEach(n => {
      const c = (parseFloat(n.style.getPropertyValue('--ny')) * 4.8 - 18) / 444, a = c - .042, b = c + .042;
      segs.set(n, ['halo', 'core'].map(k => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('class', 'seg ' + k);
        p.style.setProperty('--nc', n.style.getPropertyValue('--nc'));
        p.setAttribute('d', `M${x(a, a)} ${y(a)} Q${x(a, b)} ${y(c)} ${x(b, b)} ${y(b)}`);
        svg.append(p);
        return p;
      }));
      mark(n);
      mo.observe(n, { attributes: true, attributeFilter: ['class'] });
      ['pointerenter', 'pointerleave', 'focus', 'blur'].forEach(e => n.addEventListener(e, () => mark(n)));
    });
  }
})();
