// ส่วนติดต่อผู้ใช้: การ์ดสเปกชิ้นส่วน ตารางโครงสร้าง/พื้นที่ คลังแบบบ้าน และสารบัญชิ้นส่วน (ไม่มีระบบแจ้งซ่อม)
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let toastTimer;
export function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

// แสดงการ์ดสเปกชิ้นส่วน/โครงสร้างที่คลิก
export function renderPartCard({ part, partId, hitPoint, layerMeta, onOpen2D, onFocus }) {
  const card = $('#part-card');
  if (!part) {
    card.hidden = true;
    return;
  }
  const lm = layerMeta[part.layer] || { label: part.layer, color: '#666' };
  $('#pc-code').textContent = part.code || partId;
  const layerEl = $('#pc-layer');
  layerEl.textContent = lm.label;
  layerEl.style.borderLeft = `3px solid ${lm.color}`;
  $('#pc-name').textContent = part.name;

  const yVal = hitPoint ? hitPoint[1] : part.pos?.[1];
  const elevText = yVal !== undefined ? ` · ระดับ ${yVal >= 0 ? '+' : '−'}${Math.abs(yVal).toFixed(2)} ม.` : '';
  $('#pc-loc').textContent = `${part.room || '-'}${elevText}`;
  $('#pc-brand').textContent = part.brand || '-';
  $('#pc-sheet').textContent = part.sheet ? `แผ่น ${part.sheet}` : 'A-101';
  $('#pc-desc').textContent = part.spec || '';

  const openBtn = $('#pc-open2d');
  openBtn.textContent = `ดูในแบบ 2D (${part.sheet || 'A-101'})`;
  openBtn.onclick = () => onOpen2D(partId, part.sheet || 'A-101', hitPoint || part.pos);
  $('#pc-focus').onclick = () => onFocus(partId);
  card.hidden = false;
}

// โมดอลเลือกแบบบ้าน / อาคาร (ทำทีละหลัง)
export function renderHousesModal({ houses, activeId, onSelect }) {
  const grid = $('#house-grid');
  grid.innerHTML = houses
    .map((h) => {
      const isAct = h.id === activeId;
      return `<div class="h-card ${isAct ? 'active' : ''} ${h.ready ? '' : 'upcoming'}">
        <div class="h-top">
          <span class="h-code" style="background:${esc(h.accent)}">${esc(h.code)}</span>
          <span class="h-status ${h.ready ? 'hs-ready' : 'hs-next'}">${h.ready ? (isAct ? 'กำลังเปิดดู' : 'พร้อมใช้งาน') : 'คิวสร้างถัดไป'}</span>
        </div>
        <h4>${esc(h.name)}</h4>
        <div class="h-sub">${esc(h.thaiName)}</div>
        <div class="h-meta">${h.area} ตร.ม. · ${h.floors} ชั้น · ${h.beds} ห้อง · ${h.baths} น้ำ · ${h.parking} จอด</div>
        <div class="h-sub">${esc(h.summary)}</div>
        ${
          h.ready
            ? `<div style="margin-top:6px;display:flex;justify-content:flex-end">
                 <button type="button" class="${isAct ? 'btn-ghost' : 'btn-cta'}" data-pick-house="${esc(h.id)}">${isAct ? 'เปิดอยู่แล้ว' : 'เปิดโมเดลนี้'}</button>
               </div>`
            : `<div class="h-sub" style="margin-top:6px;font-style:italic">พร้อมขึ้นโมเดล 3D + ชุดแบบ 2D เมื่อสั่งสร้างหลังถัดไป</div>`
        }
      </div>`;
    })
    .join('');

  grid.querySelectorAll('[data-pick-house]').forEach((btn) => {
    btn.onclick = () => {
      onSelect(btn.dataset.pickHouse);
      $('#houses-modal').hidden = true;
    };
  });
}

// โมดอลตารางโครงสร้าง พื้นที่ห้อง และปริมาณวัสดุ
export function renderScheduleModal({ meta, engineering, tab = 'structural', onJumpPart }) {
  $('#sm-title').textContent = `ตารางโครงสร้าง & พื้นที่ห้อง (${meta.code} ${meta.name})`;
  $$('[data-schtab]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.schtab === tab)));
  const body = $('#sch-body');

  if (tab === 'structural') {
    body.innerHTML = `<table class="sch-table">
      <thead><tr><th>สัญลักษณ์</th><th>รายการโครงสร้าง</th><th>ขนาดหน้าตัด</th><th>จำนวน</th><th>รายละเอียดเหล็ก/คอนกรีต</th></tr></thead>
      <tbody>${engineering.structural
        .map(
          (r) => `<tr data-part="${esc(r.partId)}" title="คลิกเพื่อดูตำแหน่งใน 3D">
            <td class="mono" style="font-weight:700;color:var(--accent)">${esc(r.mark)}</td>
            <td style="font-weight:600">${esc(r.name)}</td>
            <td class="mono">${esc(r.size)}</td>
            <td class="mono">${esc(r.qty)}</td>
            <td>${esc(r.spec)}</td>
          </tr>`
        )
        .join('')}</tbody></table>`;
  } else if (tab === 'rooms') {
    const total = engineering.rooms.reduce((acc, r) => acc + r.area, 0);
    body.innerHTML = `<table class="sch-table">
      <thead><tr><th>ชั้น</th><th>ชื่อห้อง / พื้นที่</th><th>ขนาดโดยประมาณ</th><th>พื้นที่ (ตร.ม.)</th><th>วัสดุปูพื้น</th></tr></thead>
      <tbody>${engineering.rooms
        .map(
          (r) => `<tr data-part="${esc(r.partId)}" title="คลิกเพื่อดูตำแหน่งใน 3D">
            <td style="font-weight:600">${esc(r.floor)}</td>
            <td style="font-weight:600">${esc(r.name)}</td>
            <td class="mono">${esc(r.dim)}</td>
            <td class="mono" style="font-weight:700">${r.area.toFixed(1)}</td>
            <td>${esc(r.finish)}</td>
          </tr>`
        )
        .join('')}
        <tr style="background:#f4f1eb;font-weight:700"><td colspan="3">รวมพื้นที่ใช้สอยทั้งหมด</td><td class="mono">${total.toFixed(1)} ตร.ม.</td><td>${meta.beds} นอน · ${meta.baths} น้ำ · ${meta.parking} จอด</td></tr>
      </tbody></table>`;
  } else {
    body.innerHTML = `<div class="qty-grid">${engineering.quantities
      .map((q) => `<div class="qty-card"><span>${esc(q.item)}</span><b>${esc(q.value)}</b></div>`)
      .join('')}</div>
      <div class="modal-note">ตัวเลขปริมาณงานเป็นการประมาณจากรูปทรง 3 มิติเพื่อช่วยศึกษาโครงสร้าง ไม่ใช่รายการถอดแบบก่อสร้างจริง</div>`;
  }

  body.querySelectorAll('tr[data-part]').forEach((tr) => {
    tr.onclick = () => {
      $('#schedule-modal').hidden = true;
      onJumpPart(tr.dataset.part);
    };
  });
}

// โมดอลสารบัญชิ้นส่วนทั้งหมด (กดไป 3D หรือ แบบ 2D ได้ทันที)
export function renderAssetsModal({ parts, layerMeta, onPick3D, onPick2D }) {
  const searchEl = $('#am-search');
  const layerEl = $('#am-layer');
  const listEl = $('#am-list');

  const draw = () => {
    const q = searchEl.value.trim().toLowerCase();
    const lf = layerEl.value;
    const entries = Object.entries(parts).filter(([id, p]) => {
      if (lf !== 'all' && p.layer !== lf) return false;
      if (!q) return true;
      return `${p.code} ${p.name} ${p.room} ${p.brand} ${p.spec} ${p.sheet} ${id}`.toLowerCase().includes(q);
    });

    if (!entries.length) {
      listEl.innerHTML = `<div style="text-align:center;padding:30px;color:var(--mut)">ไม่พบชิ้นส่วนที่ตรงกับคำค้น</div>`;
      return;
    }

    listEl.innerHTML = entries
      .map(([id, p]) => {
        const lm = layerMeta[p.layer] || { short: p.layer, color: '#666' };
        return `<div class="am-row">
          <div>
            <strong><span class="mono" style="color:var(--accent);font-size:12px;margin-right:6px">${esc(p.code)}</span>${esc(p.name)}</strong>
            <span>${esc(p.room)} · ${esc(lm.short)} · แผ่น ${esc(p.sheet || 'A-101')}</span>
          </div>
          <div class="am-right">
            <button type="button" class="am-btn" data-go3d="${esc(id)}">ดูใน 3D</button>
            <button type="button" class="am-btn am-btn-2d" data-go2d="${esc(id)}" data-sheet="${esc(p.sheet || 'A-101')}">แบบ 2D</button>
          </div>
        </div>`;
      })
      .join('');

    listEl.querySelectorAll('[data-go3d]').forEach((btn) => {
      btn.onclick = () => {
        $('#assets-modal').hidden = true;
        onPick3D(btn.dataset.go3d);
      };
    });
    listEl.querySelectorAll('[data-go2d]').forEach((btn) => {
      btn.onclick = () => {
        $('#assets-modal').hidden = true;
        onPick2D(btn.dataset.go2d, btn.dataset.sheet);
      };
    });
  };

  searchEl.oninput = draw;
  layerEl.onchange = draw;
  draw();
}

export function bindModalClosers() {
  $$('[data-close-modal]').forEach((btn) => {
    btn.onclick = () => {
      const m = $('#' + btn.dataset.closeModal);
      if (m) m.hidden = true;
    };
  });
  $$('.modal-backdrop').forEach((bg) => {
    bg.addEventListener('click', (e) => {
      if (e.target === bg) bg.hidden = true;
    });
  });
}