const CSV_URL = 'events.csv';
const MIN_Y = 1900, MAX_Y = 2100;
const GROUPS = { le: ['Nghỉ lễ'], gio: ['Ngày giỗ'], sinh_nhat: ['Sinh nhật'], ky_niem: ['Kỷ niệm'], khac: ['Sự kiện'] };
// thứ tự ưu tiên màu khi nhiều sự kiện cùng ngày: sinh nhật, kỷ niệm, giỗ, nghỉ lễ, rồi Mùng 1/Rằm
const PRIORITY = ['sinh_nhat', 'ky_niem', 'gio', 'le'];
const DOW = ['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'];
const $ = id => document.getElementById(id);
const store = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} } };
const mk = (y, m, d) => new Date(y, m, d, 12);
const now = () => { const t = new Date(); return mk(t.getFullYear(), t.getMonth(), t.getDate()); };
const add = (d, n) => mk(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a, b) => a.toDateString() === b.toDateString();
const dim = (y, m) => new Date(y, m + 1, 0).getDate();
const monday = d => add(d, -((d.getDay() + 6) % 7));
const clamp = d => d < mk(MIN_Y, 0, 1) ? mk(MIN_Y, 0, 1) : d > mk(MAX_Y, 11, 31) ? mk(MAX_Y, 11, 31) : d;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cache = new Map();
const lunar = d => {
  const k = d.toDateString();
  if (!cache.has(k)) cache.set(k, Lunar.convert(d.getDate(), d.getMonth() + 1, d.getFullYear()));
  return cache.get(k);
};

let sel = now(), view = store.get('view') || 'month', base = [], own = [], mine = [], hidden = new Set();

/* ---------- Nhóm người dùng (cột ma_nhom) ---------- */
// ma_nhom trống: ai cũng thấy; có mã (nhiều mã ngăn bằng |): chỉ nhóm đó thấy
const norm = s => String(s || '').toUpperCase().replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s+/g, '');
const codesOf = e => e._c || (e._c = (e.ma_nhom || '').split('|').map(norm).filter(Boolean));
let myCodes = []; // [] = không dùng mã; có thể thuộc nhiều nhóm
const visible = e => { const c = codesOf(e); return !c.length || c.some(x => myCodes.includes(x)); };
// người dùng có thể gõ một hoặc nhiều mã, ngăn bằng | , hoặc ;
const parseCodes = raw => [...new Set(String(raw || '').split(/[|,;]/).map(norm).filter(Boolean))];

/* ---------- CSV ---------- */
function parseCSV(text) {
  text = text.replace(/^﻿/, '').trim();
  const head = text.split(/\r?\n/)[0], sep = head.split(';').length > head.split(',').length ? ';' : ',';
  const rows = [[]]; let cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === sep) { rows.at(-1).push(cell); cell = ''; }
    else if (c === '\n') { rows.at(-1).push(cell); cell = ''; rows.push([]); }
    else if (c !== '\r') cell += c;
  }
  rows.at(-1).push(cell);
  const keys = rows.shift().map(k => k.trim().toLowerCase());
  if (!['lich', 'ngay', 'thang', 'ten'].every(k => keys.includes(k))) throw new Error('CSV thiếu cột lich, ngay, thang hoặc ten');
  return rows.map(r => Object.fromEntries(keys.map((k, i) => [k, (r[i] || '').trim()]))).filter(e => e.ten && e.ngay && e.thang);
}
function matches(e, d) {
  const isLunar = e.lich.toLowerCase() === 'am', L = isLunar ? lunar(d) : null;
  const day = isLunar ? L.day : d.getDate(), month = isLunar ? L.month : d.getMonth() + 1, year = isLunar ? L.year : d.getFullYear();
  if (isLunar && L.leap) return false;
  if (+e.thang !== month || (e.nam && (e.lap === '1' ? year < +e.nam : +e.nam !== year)) || (e.tu_nam && year < +e.tu_nam) || (e.den_nam && year > +e.den_nam)) return false;
  const rule = e.ngay.toLowerCase();
  const lastLunar = () => lunar(add(d, 1)).day === 1;
  if (rule === 'cuoi') return isLunar ? lastLunar() : day === dim(year, month - 1);
  const nth = rule.match(/^(cn|t[2-7])([1-5])$/);
  if (nth && !isLunar) return d.getDay() === (nth[1] === 'cn' ? 0 : +nth[1][1] - 1) && Math.ceil(day / 7) === +nth[2];
  // giỗ ngày 30 nhưng tháng thiếu: tính vào ngày 29
  if (isLunar && +rule === 30 && day === 29 && lastLunar()) return true;
  return +rule === day;
}
// nhóm cũ (truyen_thong, truong_hoc...) tính là khac; dòng cũ có nghi=1 tính là le
const group = e => e.nghi === '1' ? 'le' : GROUPS[e.nhom] ? e.nhom : 'khac';
const topGroup = ev => PRIORITY.find(k => ev.some(e => group(e) === k));
// có năm gốc (nam + lap=1, hoặc tu_nam): hiện số năm đã qua, ví dụ “sn Minh Anh (4 năm)”
const since = (e, d) => {
  const origin = e.lap === '1' && e.nam ? e.nam : e.tu_nam; // năm gốc: nam (khi lặp hằng năm) hoặc tu_nam
  if (!origin) return '';
  const n = (e.lich.toLowerCase() === 'am' ? lunar(d).year : d.getFullYear()) - +origin;
  return n > 0 ? ` (${n} năm)` : '';
};
const eventsOn = d => {
  const seen = new Set(); // bỏ dòng trùng (ví dụ đã xuất CSV rồi nạp lại)
  return base.concat(own, mine).filter(e => {
    if (hidden.has(group(e)) || !visible(e) || !matches(e, d)) return false;
    const k = e.ten + '|' + group(e);
    return !seen.has(k) && seen.add(k);
  }).map(e => ({ ...e, label: e.ten + since(e, d) }));
};
const chip = e => `<div class="ev g-${group(e)}" title="${esc(e.label + (e.ghi_chu ? ' – ' + e.ghi_chu : ''))}">${esc(e.label)}</div>`;

/* ---------- Bảng trượt chọn ngày ---------- */
let draft = sel;
const range = (a, n) => [...Array(n)].map((_, i) => a + i);
const withMonth = (y, m, d) => mk(y, m, Math.min(d, dim(y, m)));
const wheels = [
  { label: 'Ngày', list: () => range(1, dim(draft.getFullYear(), draft.getMonth())), get: () => draft.getDate(), set: v => mk(draft.getFullYear(), draft.getMonth(), v) },
  { label: 'Tháng', list: () => range(1, 12), get: () => draft.getMonth() + 1, set: v => withMonth(draft.getFullYear(), v - 1, draft.getDate()) },
  { label: 'Năm', list: () => range(MIN_Y, MAX_Y - MIN_Y + 1), get: () => draft.getFullYear(), set: v => withMonth(v, draft.getMonth(), draft.getDate()) }
];
const STEP = 44;
function buildWheels() {
  wheels.forEach(w => {
    const el = document.createElement('div'); el.className = 'wl';
    el.innerHTML = `<span>${w.label}</span><div class="wheel-box"><div class="wheel" tabindex="0" aria-label="${w.label}"></div></div>`;
    $('wheels').append(el);
    w.el = el.querySelector('.wheel');
    w.el.onclick = e => { if (e.target.dataset.v) w.el.scrollTo({ top: w.list().indexOf(+e.target.dataset.v) * STEP, behavior: 'smooth' }); };
    w.el.onscroll = () => {
      clearTimeout(w.timer);
      w.timer = setTimeout(() => readWheel(w), 120);
    };
  });
}
function readWheel(w) {
  clearTimeout(w.timer);
  const v = w.list()[Math.round(w.el.scrollTop / STEP)];
  if (v != null && v !== w.get()) { draft = w.set(v); syncWheels(); }
}
function syncWheels() {
  wheels.forEach(w => {
    const list = w.list();
    if (w.el.children.length !== list.length) w.el.innerHTML = list.map(v => `<div data-v="${v}">${v}</div>`).join('');
    [...w.el.children].forEach(c => c.classList.toggle('on', +c.dataset.v === w.get()));
    const top = list.indexOf(w.get()) * STEP;
    if (Math.abs(w.el.scrollTop - top) > STEP / 2) w.el.scrollTop = top;
  });
  const L = lunar(draft);
  $('preview').textContent = `${DOW[draft.getDay()]} · Âm lịch ${L.day}/${L.month}${L.leap ? ' nhuận' : ''} năm ${Lunar.yearName(L.year)}`;
}

/* ---------- Các trang lịch ---------- */
const fmt = d => `${d.getDate()}/${d.getMonth() + 1}`;
const lunarText = L => `${L.day}/${L.month}${L.leap ? ' nhuận' : ''}`;
const isLunarMark = L => L.day === 1 || L.day === 15;
const mark = (d, L, ev) => [d.getDay() === 0 && 'sun', same(d, now()) && 'today', same(d, sel) && 'sel'].filter(Boolean).join(' ');
// một màu (tuần, ngày, danh sách): màu ưu tiên cao nhất; không có nhóm nào thì xanh dương nếu là Mùng 1/Rằm
const oneFill = (ev, L) => { const tg = topGroup(ev); return tg ? 'g g-' + tg : isLunarMark(L) ? 'lun' : ''; };
// view Tháng: tối đa 2 màu (nửa trên, nửa dưới) theo thứ tự ưu tiên
const fills = (ev, L) => [...PRIORITY.filter(k => ev.some(e => group(e) === k)).map(k => `var(--g-${k})`), isLunarMark(L) ? 'var(--lun)' : null].filter(Boolean).slice(0, 2);
function monthCell(d) {
  const L = lunar(d), ev = eventsOn(d), out = d.getMonth() !== sel.getMonth() ? ' out' : '';
  const label = L.day === 1 || d.getDate() === 1 ? `${L.day}/${L.month}${L.leap ? 'n' : ''}` : L.day;
  const dots = ev.some(e => group(e) === 'khac') ? '<i></i>' : ''; // các nhóm khác đã có nền màu
  const f = fills(ev, L), cls = (f.length ? ` f${f.length}` : '') + (f.includes('var(--lun)') ? ' lun' : '');
  const style = f.length ? ` style="--c1:${f[0]};--c2:${f[1] || f[0]}"` : '';
  return `<button class="cell ${mark(d, L, ev)}${cls}${out}"${style} data-t="${d.getTime()}" aria-label="${fmt(d)}, âm ${lunarText(L)}${ev.length ? ', ' + esc(ev.map(e => e.label).join(', ')) : ''}"><span class="s">${d.getDate()}</span><span class="l">${label}</span><span class="dots">${dots}</span></button>`;
}
function weekRow(d) {
  const L = lunar(d), ev = eventsOn(d), shown = ev.slice(0, 2), more = ev.length - shown.length;
  return `<button class="row ${mark(d, L, ev)} ${oneFill(ev, L)}" data-t="${d.getTime()}"><span class="date"><small>${d.getDay() ? 'T' + (d.getDay() + 1) : 'CN'}</small><span class="s">${d.getDate()}</span><span class="l">âm ${L.day}/${L.month}${L.leap ? 'n' : ''}</span></span><span class="body"><span class="l">${Lunar.dayName(L.jd)}${L.day === 15 ? ' · Rằm' : L.day === 1 ? ' · Mùng 1' : ''}${more ? ` · +${more} sự kiện` : ''}</span>${shown.map(chip).join('')}</span></button>`;
}
const head = () => [1, 2, 3, 4, 5, 6, 0].map(i => `<div class="dow${i ? '' : ' sun'}">${i ? 'T' + (i + 1) : 'CN'}</div>`).join('');
function info(d) {
  const L = lunar(d);
  return `<div>Ngày <b>${Lunar.dayName(L.jd)}</b> · tháng ${Lunar.monthName(L.month, L.year)}${L.leap ? ' (nhuận)' : ''} · năm ${Lunar.yearName(L.year)}</div><div class="mut">Tiết khí: ${Lunar.term(L.jd)}${Lunar.termStarts(L.jd) ? ' (bắt đầu hôm nay)' : ''}</div>`;
}
const LEGEND = `<div class="legend"><span><i style="background:var(--acc);border-radius:9px"></i>Hôm nay</span><span><i style="background:var(--lun)"></i>Mùng 1, Rằm</span>${PRIORITY.map(k => `<span><i style="background:var(--g-${k})"></i>${GROUPS[k][0]}</span>`).join('')}<span style="color:var(--blue)"><i style="background:var(--blue);width:10px;height:10px;border-radius:10px"></i>${GROUPS.khac[0]}</span></div>`;
const daysFromToday = d => {
  const n = Math.round((d - now()) / 864e5);
  return n > 0 ? `còn ${n} ngày` : n < 0 ? `đã qua ${-n} ngày` : 'hôm nay';
};
// từ ngày 1 của tháng đang xem đến hết tháng kế tiếp — tách "Trong tháng" và "Tháng sau"
function upcoming() {
  const cur = [], next = [];
  const from = mk(sel.getFullYear(), sel.getMonth(), 1);
  const mid = mk(sel.getFullYear(), sel.getMonth() + 1, 1); // ngày 1 tháng sau
  const to = mk(sel.getFullYear(), sel.getMonth() + 2, 0);
  for (let d = from; d <= to; d = add(d, 1)) {
    const l = lunar(d), ev = eventsOn(d), names = ev.map(e => `<span class="${group(e) === 'khac' ? 'kh' : ''}">${esc(e.label)}</span>`), tg = topGroup(ev), lm = isLunarMark(l);
    if (l.day === 1) names.unshift(`<span>Mùng 1 tháng ${l.month}</span>`);
    if (l.day === 15) names.unshift(`<span>Rằm tháng ${l.month}</span>`);
    const cls = [tg && 'g g-' + tg, !tg && lm && 'lun', tg && lm && 'lm'].filter(Boolean).join(' ');
    if (names.length) {
      const btn = `<button class="next ${cls}" data-t="${d.getTime()}"><b>${fmt(d)}</b><span>${names.join(' · ')}<small> · ${daysFromToday(d)} · âm ${lunarText(l)}</small></span></button>`;
      (d < mid ? cur : next).push(btn);
    }
  }
  let html = '';
  if (cur.length) html += `<section class="card"><h2>Trong tháng</h2>${cur.join('')}</section>`;
  if (next.length) html += `<section class="card"><h2>Tháng sau</h2>${next.join('')}</section>`;
  return html;
}
function render() {
  const y = sel.getFullYear(), m = sel.getMonth(), L = lunar(sel), ev = eventsOn(sel);
  let title, html;
  if (view === 'month') {
    const first = monday(mk(y, m, 1)), cells = Math.ceil(((mk(y, m, 1).getDay() + 6) % 7 + dim(y, m)) / 7) * 7;
    title = `${fmt(sel)}/${y}`;
    html = `<div class="grid">${head()}${range(0, cells).map(i => monthCell(add(first, i))).join('')}</div>${LEGEND}
    <section class="card"><h2>${DOW[sel.getDay()]} ${fmt(sel)} · Âm ${lunarText(L)}</h2>${info(sel)}${ev.map(chip).join('')}</section>${upcoming()}`;
  } else if (view === 'week') {
    const first = monday(sel), last = add(first, 6);
    title = `${fmt(first)} – ${fmt(last)}/${last.getFullYear()}`;
    html = range(0, 7).map(i => weekRow(add(first, i))).join('');
  } else {
    title = `${fmt(sel)}/${y}`;
    html = `<div class="day"><section class="top${topGroup(ev) ? ' g g-' + topGroup(ev) : ''}"><div class="cap">Dương lịch · Tháng ${m + 1} năm ${y}</div><div class="big${same(sel, now()) ? ' now' : sel.getDay() === 0 ? ' red' : ''}"><span>${sel.getDate()}</span></div><b>${DOW[sel.getDay()]}</b>${ev.map(chip).join('')}</section>
    <section class="bot${isLunarMark(L) ? ' lun' : ''}"><div class="cap">Âm lịch · Tháng ${L.month}${L.leap ? ' nhuận' : ''} năm ${Lunar.yearName(L.year)}</div><div class="lbig">${L.day}</div>${L.day === 15 ? '<b>Ngày Rằm</b>' : L.day === 1 ? '<b>Mùng 1</b>' : ''}${info(sel)}<h2>Giờ hoàng đạo</h2><div class="hours">${Lunar.goodHours(L.jd).map(h => `<span>${h.replace(' (', '<small>').replace(')', '</small>')}</span>`).join('')}</div></section></div>`;
  }
  document.body.dataset.view = view;
  $('title').textContent = title + ' ▾';
  fitTitle();
  $('view').innerHTML = html;
  [...$('views').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.v === view));
}
// thu nhỏ chữ cho đến khi tiêu đề nằm gọn trong ô
function fitTitle() {
  const t = $('title'); t.style.fontSize = '';
  for (let px = 16; px >= 10 && t.scrollWidth > t.clientWidth; px--) t.style.fontSize = px + 'px';
}
addEventListener('resize', fitTitle);
function go(d) { sel = clamp(d); render(); }
function move(dir) {
  if (view === 'day') go(add(sel, dir));
  else if (view === 'week') go(add(sel, 7 * dir));
  else go(withMonth(sel.getFullYear(), sel.getMonth() + dir, sel.getDate()));
}
function setView(v) { view = v; store.set('view', v); render(); scrollTo(0, 0); }

/* ---------- Thao tác ---------- */
buildWheels();
$('title').onclick = () => { draft = sel; $('picker').showModal(); syncWheels(); };
$('done').onclick = () => { wheels.forEach(readWheel); $('picker').close(); go(draft); };
$('cancel').onclick = () => $('picker').close();
$('gear').onclick = () => { prefill(); say(''); $('settings').showModal(); $('settings').scrollTop = 0; };
$('closeSettings').onclick = () => $('settings').close();
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('filters').innerHTML = Object.entries(GROUPS).map(([k, [n]]) => `<label><input type="checkbox" value="${k}" checked style="accent-color:var(--acc)">${n}</label>`).join('');
$('filters').onchange = e => { e.target.checked ? hidden.delete(e.target.value) : hidden.add(e.target.value); render(); };
$('today').onclick = () => go(now());
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('views').onclick = e => { if (e.target.dataset.v) setView(e.target.dataset.v); };
$('view').onclick = e => {
  const t = e.target.closest('[data-t]'); if (!t) return;
  const d = new Date(+t.dataset.t);
  if (same(d, sel) && !t.classList.contains('next')) setView('day'); else go(d);
};
let start = null;
$('view').addEventListener('touchstart', e => { start = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
$('view').addEventListener('touchend', e => {
  if (!start) return;
  const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
  start = null;
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1);
}, { passive: true });
document.addEventListener('keydown', e => {
  const n = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (n && !e.altKey && !e.metaKey && !e.ctrlKey && !e.target.matches('input,select') && !document.querySelector('dialog[open]') && $('login').hidden) move(n);
});
// mở lại app vào ngày hôm sau thì chuyển sang ngày mới
let seen = now();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  const t = now(); if (!same(t, seen)) { if (same(sel, seen)) sel = t; seen = t; render(); }
});


/* ---------- Sự kiện tự nhập (lưu trên máy) ---------- */
const COLS = ['lich', 'ngay', 'thang', 'nam', 'lap', 'tu_nam', 'den_nam', 'ten', 'nhom', 'ghi_chu'];
const saveMine = () => { store.set('myEvents', JSON.stringify(mine)); showMine(); render(); };
const say = text => { $('formStatus').textContent = text; };
const when = e => `${e.ngay}/${e.thang}${e.nam ? '/' + e.nam : ''}${e.lap === '1' || !e.nam ? ' · hằng năm' : ''} · ${e.lich === 'am' ? 'âm' : 'dương'} lịch`;
function showMine() {
  $('mineList').innerHTML = mine.map((e, i) => `<div class="mine"><span>${esc(e.ten)}<small>${when(e)}</small></span><button type="button" data-i="${i}" aria-label="Xóa ${esc(e.ten)}">Xóa</button></div>`).join('');
  $('export').hidden = !mine.length;
}
function prefill() { // lấy sẵn ngày đang chọn
  const am = $('fCal').value === 'am', L = lunar(sel);
  $('fDay').value = am ? L.day : sel.getDate();
  $('fMonth').value = am ? L.month : sel.getMonth() + 1;
  $('fYear').value = '';
  syncRepeat();
}
// lặp hằng năm: năm là tùy chọn (năm gốc để tính số năm); không lặp: bắt buộc có năm
function syncRepeat() {
  const rep = $('fRepeat').checked;
  $('fYear').placeholder = rep ? 'tùy chọn' : 'bắt buộc';
  if (!rep && !$('fYear').value) $('fYear').value = $('fCal').value === 'am' ? lunar(sel).year : sel.getFullYear();
}
$('fRepeat').onchange = syncRepeat;
$('fGroup').innerHTML = Object.entries(GROUPS).map(([k, [n]]) => `<option value="${k}">${n}</option>`).join('');
$('fGroup').value = 'khac';
$('fCal').onchange = prefill;
$('addForm').onsubmit = ev => {
  ev.preventDefault();
  const lich = $('fCal').value, ten = $('fName').value.trim(), day = +$('fDay').value, month = +$('fMonth').value;
  const year = $('fYear').value.trim();
  if (!ten) return say('Hãy nhập tên sự kiện.');
  if (!Number.isInteger(month) || month < 1 || month > 12) return say('Tháng phải từ 1 đến 12.');
  const repeat = $('fRepeat').checked;
  if (!repeat && !year) return say('Sự kiện không lặp lại cần có năm.');
  if (year && !(+year >= MIN_Y && +year <= MAX_Y)) return say(`Năm phải từ ${MIN_Y} đến ${MAX_Y}.`);
  const max = lich === 'am' ? 30 : dim(+year || 2000, month - 1);
  if (!Number.isInteger(day) || day < 1 || day > max) return say(`Ngày phải từ 1 đến ${max}.`);
  mine.push({ lich, ngay: String(day), thang: String(month), nam: year, lap: repeat ? '1' : '', tu_nam: '', den_nam: '', ten, nhom: $('fGroup').value, ghi_chu: '' });
  saveMine();
  $('fName').value = ''; $('fYear').value = ''; syncRepeat();
  say(`Đã thêm “${ten}” (${when(mine.at(-1))}).`);
};
$('mineList').onclick = ev => {
  const i = ev.target.dataset.i;
  if (i != null && confirm(`Xóa “${mine[i].ten}”?`)) { mine.splice(+i, 1); saveMine(); say('Đã xóa.'); }
};
$('export').onclick = async () => {
  const q = v => /[",;\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
  const text = '﻿' + [COLS.join(','), ...mine.map(e => COLS.map(c => q(e[c] || '')).join(','))].join('\n') + '\n';
  const file = new File([text], 'rieng.csv', { type: 'text/csv' });
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ---------- Nạp dữ liệu ---------- */
const showOwn = () => { $('clear').hidden = !own.length; $('ownStatus').textContent = own.length ? `Đang dùng ${own.length} dòng riêng, chỉ lưu trên máy này.` : ''; };
$('pick').onclick = () => $('file').click();
$('file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const text = await f.text(); own = parseCSV(text); store.set('ownCsv', text); showOwn(); render(); }
  catch (err) { $('ownStatus').textContent = err.message + '. Kiểm tra dòng tiêu đề và lưu file dạng CSV UTF-8.'; }
  e.target.value = '';
};
$('clear').onclick = () => { own = []; store.set('ownCsv', null); showOwn(); render(); };
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

const baseReady = (async () => {
  try { const t = store.get('ownCsv'); if (t) own = parseCSV(t); } catch {}
  try { mine = JSON.parse(store.get('myEvents')) || []; } catch {}
  showOwn(); showMine(); render();
  try {
    const r = await fetch(CSV_URL, { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    base = parseCSV(await r.text());
    baseOk = true;
    $('status').textContent = `Đã đọc ${base.length} dòng từ ${CSV_URL}.`;
  } catch {
    $('status').textContent = `Chưa đọc được ${CSV_URL}. Kiểm tra file đã nằm cùng thư mục với index.html.`;
  }
  render();
})();

/* ---------- Đăng nhập theo nhóm ---------- */
let baseOk = false;
const GKEY = 'lichGroup'; // 'none' hoặc mã nhóm đã chọn
function showGroup() { $('groupStatus').textContent = myCodes.length ? `Đang dùng nhóm ${myCodes.join(', ')}.` : 'Không dùng mã: chỉ thấy thông tin chung.'; }
function showLogin(msg = '') {
  $('loginMsg').textContent = msg;
  $('cancelLogin').hidden = !store.get(GKEY);
  $('login').hidden = false;
}
function choose(v) {
  myCodes = v === 'none' ? [] : parseCodes(v);
  store.set(GKEY, v);
  $('login').hidden = true; $('code').value = '';
  showGroup(); render();
}
async function tryCode(raw) {
  const codes = parseCodes(raw);
  if (!codes.length) return showLogin('Hãy nhập mã nhóm.');
  $('loginMsg').textContent = 'Đang kiểm tra…';
  await baseReady;
  if (!baseOk) return showLogin('Chưa tải được dữ liệu để kiểm tra mã. Kiểm tra kết nối mạng rồi thử lại.');
  const bad = codes.filter(c => !base.some(e => codesOf(e).includes(c)));
  if (bad.length) return showLogin(`Mã không đúng: ${bad.join(', ')}. Hãy kiểm tra lại với người gửi mã.`);
  choose(codes.join('|'));
}
$('loginForm').onsubmit = e => { e.preventDefault(); tryCode($('code').value); };
$('noCode').onclick = () => choose('none');
$('cancelLogin').onclick = () => { $('login').hidden = true; };
$('changeGroup').onclick = () => { $('settings').close(); $('code').value = ''; showLogin(); };
{
  const saved = store.get(GKEY), link = new URLSearchParams(location.search).get('ma');
  if (link) { // link do quản trị viên gửi: ...?ma=01-457
    history.replaceState(null, '', location.pathname);
    $('code').value = parseCodes(link).join('|'); showLogin('Đang kiểm tra mã…'); tryCode(link);
  } else if (saved) myCodes = saved === 'none' ? [] : parseCodes(saved);
  else showLogin();
  showGroup();
}
