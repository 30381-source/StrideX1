/* StrideX POS — ข้อมูลเก็บใน localStorage ของเบราว์เซอร์ (เดโม) */
const $ = s => document.querySelector(s);
const L = (k, d) => JSON.parse(localStorage.getItem(k) || 'null') ?? d;
const S = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const baht = n => '฿' + n.toLocaleString('th-TH');
const sum = a => a.reduce((x, y) => x + y, 0);
const hash = s => { let x = 5381; for (const c of s) x = (x * 33 ^ c.charCodeAt(0)) >>> 0; return x.toString(36); };

// รูปรองเท้า (SVG ในตัว ไม่ต้องใช้อินเทอร์เน็ต)
const shoe = (a, b) => 'data:image/svg+xml;utf8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 120"><rect width="200" height="120" fill="${b}"/>
  <path d="M22 84c0-10 6-14 14-16l26-8 12-22 16 4 10 14 40 10c18 4 32 10 32 24v8H22z" fill="${a}"/>
  <path d="M22 92h172v8c0 5-3 7-7 7H29c-4 0-7-2-7-7z" fill="#fff"/>
  <path d="M72 60l20 16M90 54l20 16" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
  <path d="M40 84h142" stroke="${b}" stroke-width="5"/></svg>`);

const SEED = [
  { id: 1, name: 'StrideX Aero Run', cat: 'วิ่ง', price: 3290, stock: 24, c1: '#FF5A1F', c2: '#DCE4FF' },
  { id: 2, name: 'StrideX Velocity Pro', cat: 'วิ่ง', price: 4590, stock: 12, c1: '#0E1A3D', c2: '#FFD9C8' },
  { id: 3, name: 'StrideX Marathon Lite', cat: 'วิ่ง', price: 2890, stock: 30, c1: '#12A66A', c2: '#D8F5E8' },
  { id: 4, name: 'StrideX Court King', cat: 'บาสเกตบอล', price: 3990, stock: 15, c1: '#E5484D', c2: '#FFE0E1' },
  { id: 5, name: 'StrideX Dunk High', cat: 'บาสเกตบอล', price: 4290, stock: 4, c1: '#6E56CF', c2: '#E8E2FF' },
  { id: 6, name: 'StrideX Striker FG', cat: 'ฟุตบอล', price: 2790, stock: 20, c1: '#F5B700', c2: '#FFF1BF' },
  { id: 7, name: 'StrideX Turf Master', cat: 'ฟุตบอล', price: 1990, stock: 18, c1: '#0E1A3D', c2: '#D8F5E8' },
  { id: 8, name: 'StrideX Gym Flex', cat: 'เทรนนิ่ง', price: 2490, stock: 22, c1: '#1E88E5', c2: '#DCEBFF' },
  { id: 9, name: 'StrideX Lift Base', cat: 'เทรนนิ่ง', price: 3190, stock: 3, c1: '#37474F', c2: '#E4E9EC' },
  { id: 10, name: 'StrideX Street Classic', cat: 'ลำลอง', price: 1790, stock: 40, c1: '#FFFFFF', c2: '#DCE4FF' },
  { id: 11, name: 'StrideX Urban Walk', cat: 'ลำลอง', price: 1590, stock: 35, c1: '#8D6E63', c2: '#F1E6E1' },
  { id: 12, name: 'StrideX Cloud Slide', cat: 'ลำลอง', price: 990, stock: 50, c1: '#FF5A1F', c2: '#FFE5DA' },
];

let products = L('sx_products', null) || (S('sx_products', SEED), SEED);
let me = L('sx_me', null), cart = {}, cat = 'ทั้งหมด', q = '';

/* ---------- สมัคร / เข้าสู่ระบบ ---------- */
const msg = t => $('#authMsg').textContent = t;
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => {
  document.querySelectorAll('.tabs button').forEach(x => x.classList.toggle('on', x === b));
  $('#login').hidden = b.dataset.t !== 'login';
  $('#reg').hidden = b.dataset.t !== 'reg';
  msg('');
});

$('#reg').onsubmit = e => {
  e.preventDefault();
  const f = new FormData(e.target), users = L('sx_users', []);
  const user = f.get('user').trim().toLowerCase();
  if (users.some(u => u.user === user)) return msg('ชื่อผู้ใช้นี้ถูกใช้แล้ว');
  if (f.get('pass').length < 6) return msg('รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร');
  const u = { name: f.get('name').trim(), user, pass: hash(f.get('pass')), role: users.length ? 'พนักงาน' : 'เจ้าของร้าน' };
  users.push(u); S('sx_users', users); login(u);
};

$('#login').onsubmit = e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const u = L('sx_users', []).find(x => x.user === f.get('user').trim().toLowerCase() && x.pass === hash(f.get('pass')));
  u ? login(u) : msg('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
};

function login(u) { me = { name: u.name, user: u.user, role: u.role }; S('sx_me', me); boot(); }
$('#out').onclick = () => { localStorage.removeItem('sx_me'); me = null; cart = {}; boot(); };

function boot() {
  $('#auth').hidden = !!me;
  $('#app').hidden = !me;
  if (!me) return;
  $('#me').textContent = `${me.name} (${me.role})`;
  renderAll();
}

/* ---------- หน้าร้าน ---------- */
function renderCats() {
  const cats = ['ทั้งหมด', ...new Set(products.map(p => p.cat))];
  $('#cats').innerHTML = cats.map(c => `<button class="${c === cat ? 'on' : ''}" data-cat="${c}">${c}</button>`).join('');
}

function renderShop() {
  const list = products.filter(p => (cat === 'ทั้งหมด' || p.cat === cat) && p.name.toLowerCase().includes(q));
  $('#grid').innerHTML = list.map(p => {
    const left = p.stock - (cart[p.id] || 0);
    return `<article class="card ${left <= 0 ? 'out' : ''}">
      <img src="${shoe(p.c1, p.c2)}" alt="${p.name}">
      <div class="info"><h3>${p.name}</h3>
        <div class="row"><b class="price">${baht(p.price)}</b>
          <span class="stock ${left <= 5 ? 'low' : ''}">${left <= 0 ? 'หมด' : 'เหลือ ' + left + ' คู่'}</span></div>
        <button data-add="${p.id}" ${left <= 0 ? 'disabled' : ''}>เพิ่มลงบิล</button>
        ${me.role === 'เจ้าของร้าน' ? `<button class="ghost" data-restock="${p.id}">+ เติมสต๊อก 10 คู่</button>` : ''}
      </div></article>`;
  }).join('') || '<p class="empty">ไม่พบสินค้าที่ค้นหา</p>';
}

function renderCart() {
  const items = Object.entries(cart).map(([id, n]) => ({ p: products.find(x => x.id == id), n }));
  $('#cart').innerHTML = items.map(({ p, n }) => `<li>
    <img src="${shoe(p.c1, p.c2)}" alt=""><div><b>${p.name}</b><small>${baht(p.price)} × ${n}</small></div>
    <div class="qty"><button data-dec="${p.id}" aria-label="ลด">−</button><span>${n}</span><button data-add="${p.id}" aria-label="เพิ่ม">+</button></div></li>`).join('')
    || '<li class="empty">ยังไม่มีสินค้าในบิล<br>เลือกรองเท้าจากรายการด้านซ้าย</li>';
  $('#total').textContent = baht(sum(items.map(i => i.p.price * i.n)));
  $('#pay').disabled = !items.length;
}

document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  const d = t.dataset;
  if (d.cat) { cat = d.cat; renderCats(); renderShop(); }
  if (d.add) { const p = products.find(x => x.id == d.add); if ((cart[p.id] || 0) < p.stock) cart[p.id] = (cart[p.id] || 0) + 1; renderShop(); renderCart(); }
  if (d.dec) { if (--cart[d.dec] <= 0) delete cart[d.dec]; renderShop(); renderCart(); }
  if (d.restock) { products.find(x => x.id == d.restock).stock += 10; S('sx_products', products); renderAll(); toast('เติมสต๊อกแล้ว +10 คู่'); }
  if (d.v) {
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b === t));
    $('#shop').hidden = d.v !== 'shop'; $('#sum').hidden = d.v !== 'sum';
  }
});
$('#search').oninput = e => { q = e.target.value.trim().toLowerCase(); renderShop(); };

/* ---------- ชำระเงิน ---------- */
$('#pay').onclick = () => {
  const items = Object.entries(cart).map(([id, n]) => {
    const p = products.find(x => x.id == id); p.stock -= n;
    return { id: +id, name: p.name, price: p.price, n };
  });
  const total = sum(items.map(i => i.price * i.n));
  const sales = L('sx_sales', []);
  sales.push({ no: sales.length + 1, t: Date.now(), by: me.name, method: $('#method').value, items, total });
  S('sx_sales', sales); S('sx_products', products);
  cart = {}; renderAll(); toast('ชำระเงินสำเร็จ ' + baht(total));
};

/* ---------- สรุปยอดขายเรียลไทม์ ---------- */
function renderSum() {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  const today = L('sx_sales', []).filter(s => s.t >= d0.getTime());
  const rev = sum(today.map(s => s.total)), pcs = sum(today.flatMap(s => s.items.map(i => i.n)));
  $('#stats').innerHTML = [
    ['ยอดขายวันนี้', baht(rev)], ['จำนวนบิล', today.length],
    ['รองเท้าที่ขายได้ (คู่)', pcs], ['เฉลี่ยต่อบิล', baht(today.length ? Math.round(rev / today.length) : 0)],
  ].map(([l, v]) => `<div class="stat"><span>${l}</span><b>${v}</b></div>`).join('');

  const hrs = Array.from({ length: 15 }, (_, i) => i + 8);
  const byH = hrs.map(h => sum(today.filter(s => new Date(s.t).getHours() === h).map(s => s.total)));
  const max = Math.max(...byH, 1);
  $('#chart').innerHTML = hrs.map((h, i) => `<div title="${baht(byH[i])}"><i style="height:${byH[i] / max * 85}%"></i>${h}</div>`).join('');

  const tally = {};
  today.forEach(s => s.items.forEach(i => tally[i.name] = (tally[i.name] || 0) + i.n));
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $('#top').innerHTML = top.map(([n, c]) => `<li>${n}<span>${c} คู่</span></li>`).join('') || '<li class="empty">ยังไม่มีการขายวันนี้</li>';

  $('#recent').innerHTML = today.slice(-8).reverse().map(s => `<li>
    <span>บิล #${s.no} · ${new Date(s.t).toLocaleTimeString('th-TH')} · ${s.method} · ${s.by}</span><b>${baht(s.total)}</b></li>`).join('')
    || '<li class="empty">เมื่อมีการชำระเงิน บิลจะแสดงที่นี่ทันที</li>';
}

function renderAll() { renderCats(); renderShop(); renderCart(); renderSum(); }

/* ---------- เรียลไทม์ ---------- */
setInterval(() => { if (me) { $('#clock').textContent = new Date().toLocaleString('th-TH'); } }, 1000);
setInterval(() => me && renderSum(), 30000); // เปลี่ยนวันอัตโนมัติ
window.addEventListener('storage', () => { // อีกแท็บ/เครื่องเดียวกันขายของ → อัปเดตทันที
  products = L('sx_products', products);
  if (me) renderAll();
});

function toast(t) {
  const el = $('#toast'); el.textContent = t; el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2200);
}

boot();
