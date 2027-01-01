import init, { s1_spl, s1_invers, s1_dekripsi } from '../pkg/game_wasm.js';

const $ = id => document.getElementById(id);
const angka = id => Number($(id).value);

// ---------- skala layar ----------
const skala = () => $('stage').style.setProperty('--skala', Math.min(innerWidth / 1344, innerHeight / 756));
addEventListener('resize', skala); skala();

// ---------- grafik SPL ----------
const g = $('grafik').getContext('2d');
const W = 356, H = 226;
const baca = () => ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].map(angka);
const matriksA = () => ['a1', 'b1', 'a2', 'b2'].map(angka);

function ruas(x1, y1, x2, y2, warna, lebar = 2) {
  g.strokeStyle = warna; g.lineWidth = lebar;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function gambarGrafik() {
  const [a1, b1, c1, a2, b2, c2] = baca();
  const s = JSON.parse(s1_spl(a1, b1, c1, a2, b2, c2));
  ['a1', 'b1', 'a2', 'b2'].forEach((id, i) => $(['m11', 'm12', 'm21', 'm22'][i]).textContent = $(id).value || '0');
  // kuadran pertama seperti mockup; diperlebar kalau titik potongnya di luar
  const muatQ1 = s.jenis !== 'unik' || (s.x >= 0 && s.y >= 0 && s.x <= 8 && s.y <= 8);
  const R = muatQ1 ? 8 : Math.max(10, Math.abs(s.x || 0) * 1.2, Math.abs(s.y || 0) * 1.2);
  const min = muatQ1 ? 0 : -R;
  const px = x => 26 + (x - min) / (R - min) * (W - 50);
  const py = y => H - 24 - (y - min) / (R - min) * (H - 42);

  g.clearRect(0, 0, W, H);
  for (let i = 0; i <= 12; i++) ruas(26 + i * (W - 50) / 12, 18, 26 + i * (W - 50) / 12, H - 24, '#2c4d6b', 1);
  for (let i = 0; i <= 8; i++) ruas(26, 18 + i * (H - 42) / 8, W - 24, 18 + i * (H - 42) / 8, '#2c4d6b', 1);
  ruas(px(min), py(0), W - 14, py(0), '#8fb3c9');
  ruas(px(0), py(min), px(0), 8, '#8fb3c9');
  g.fillStyle = '#8fb3c9';
  g.beginPath(); g.moveTo(px(0), 4); g.lineTo(px(0) - 5, 13); g.lineTo(px(0) + 5, 13); g.fill();
  g.beginPath(); g.moveTo(W - 8, py(0)); g.lineTo(W - 17, py(0) - 5); g.lineTo(W - 17, py(0) + 5); g.fill();
  g.font = '14px "Chakra Petch"';
  g.textAlign = 'right'; g.fillText('x (Katup 1)', W - 6, H - 6); g.textAlign = 'left';
  g.fillText('y (Katup 2)', px(0) + 8, 13);

  g.save();
  g.beginPath(); g.rect(26, 18, W - 50, H - 42); g.clip();
  const garis = (a, b, c, warna) => {
    g.shadowColor = warna; g.shadowBlur = 6;
    if (b !== 0) ruas(px(min), py((c - a * min) / b), px(R), py((c - a * R) / b), warna, 3);
    else if (a !== 0) ruas(px(c / a), py(min), px(c / a), py(R), warna, 3);
  };
  garis(a1, b1, c1, '#4fe0f5');
  if (s.jenis === 'tak_hingga') g.setLineDash([10, 10]);
  garis(a2, b2, c2, '#ff9a2e');
  g.restore();

  let teks = ['Sejajar:', 'sistem korslet'], x = W - 140, y = 40;
  if (s.jenis === 'tak_hingga') teks = ['Berimpit:', 'daya overload'];
  if (s.jenis === 'unik') {
    teks = ['Solusi unik:', terbuka ? 'pintu terbuka' : 'isi nilai x dan y'];
    const tx = px(s.x), ty = py(s.y);
    x = tx < W / 2 + 20 ? tx + 70 : 34; y = Math.max(40, Math.min(H - 60, ty));
    ruas(tx, ty, x < tx ? x + 112 : x - 6, y, '#8fb3c9', 1);
    g.fillStyle = '#ffd35a'; g.strokeStyle = '#fff'; g.lineWidth = 2;
    g.beginPath(); g.arc(tx, ty, 7, 0, 7); g.fill(); g.stroke();
  }
  g.fillStyle = '#eaf6ff';
  g.fillText(teks[0], x, y); g.fillText(teks[1], x, y + 17);
  return s;
}

// ---------- periksa jawaban ----------
let terbuka = false, selesai = false, energi = 85;
function pesan(teks, warna = '#eaf6ff') { $('petunjuk').textContent = teks; $('petunjuk').style.color = warna; }
function salah(teks) {
  energi = Math.max(0, energi - 10);
  if (energi === 0) return ulangi('Energi habis!');
  $('energi').style.width = energi + '%';
  notif(`⚡ Energi −10, sisa ${energi}`);
  pesan(teks, '#ffb066');
}
let oksigen = 100, jedaNotif;
const barOksigen = document.querySelector('.oksigen em');
function notif(teks) {
  $('notif').textContent = teks;
  $('notif').hidden = false;
  clearTimeout(jedaNotif);
  jedaNotif = setTimeout(() => $('notif').hidden = true, 3000);
}
function kurangiOksigen(dt) {                 // habis dalam 3 menit, berhenti saat pintu terbuka
  if (terbuka || !$('intro').hidden) return;
  const sebelum = oksigen;
  oksigen = Math.max(0, oksigen - dt * 100 / 180);
  barOksigen.style.width = oksigen + '%';
  for (const batas of [50, 25, 10])
    if (sebelum > batas && oksigen <= batas) notif(`Oksigen tinggal ${batas}%!`);
  if (oksigen === 0) ulangi('Oksigen habis!');
}
function ulangi(sebab) {
  oksigen = 100;
  barOksigen.style.width = '100%';
  notif(`${sebab} Sektor diulang dari awal.`);
  energi = 85;
  $('energi').style.width = energi + '%';
  for (const [id, nilai] of [['a2', 2], ['b2', 1], ['c2', 3], ['k1', ''], ['k2', '']]) $(id).value = nilai;
  document.activeElement.blur();
  gambarGrafik();
  pesan('Langkah 1: ubah baris kedua sampai kedua garis berpotongan.', '#ff7b6b');
}
function panduan() {
  const s = gambarGrafik();
  if (s.jenis === 'unik') pesan('Langkah 2: daya bisa stabil. Hitung bukaan Katup 1 (x) dan Katup 2 (y) dengan A⁻¹·(c₁, c₂), isi dua kotak di samping matriks, lalu tekan Periksa jawaban.');
  else pesan('Langkah 1: saluran cadangan rusak. Ubah baris kedua (a₂, b₂, c₂) sampai kedua garis berpotongan di satu titik.');
}
function periksa() {
  if (terbuka) return;
  if (gambarGrafik().jenis !== 'unik') return salah('Matriks belum punya invers (det = 0): garisnya sejajar atau berimpit. Ubah a₂ atau b₂.');
  const [a1, b1, c1, a2, b2, c2] = baca();
  const k = JSON.parse(s1_dekripsi(...matriksA(), c1, c2));
  if ($('k1').value === '' || $('k2').value === '')
    return pesan('Isi dulu kedua kotak x dan y di samping matriks.', '#ffb066');   // tanpa potong energi
  const xBenar = Math.abs(angka('k1') - k[0]) < 0.01, yBenar = Math.abs(angka('k2') - k[1]) < 0.01;
  if (!xBenar || !yBenar) {
    const status = xBenar ? 'x sudah benar, y masih salah.' : yBenar ? 'y sudah benar, x masih salah.' : 'x dan y masih salah.';
    return salah(`${status} det = (${a1})(${b2}) − (${b1})(${a2}) = ${+(a1 * b2 - b1 * a2).toFixed(2)}. A⁻¹ = 1/det × [${b2}, ${-b1} ; ${-a2}, ${a1}], lalu kalikan dengan (${c1}, ${c2}). Desimal boleh, 2 angka di belakang koma.`);
  }
  terbuka = true;
  gambarGrafik();
  tampilkanLangkah();
  document.activeElement.blur();
  pesan('Pintu terbuka! Terbangkan drone ke pintu dengan tombol panah.', '#7df5b0');
}
function tampilkanLangkah() {
  const { langkah } = JSON.parse(s1_invers(...matriksA()));
  $('langkah').textContent = langkah.map(l =>
    l.operasi + '\n' + l.matriks.map(([a, b, c, d]) =>
      `  [ ${+a.toFixed(3)}  ${+b.toFixed(3)} | ${+c.toFixed(3)}  ${+d.toFixed(3)} ]`).join('\n')).join('\n');
  $('obe').hidden = false;
}
$('periksa').onclick = periksa;
document.querySelectorAll('input').forEach(el => {
  el.addEventListener('input', () => {
    // mengubah soal mengunci pintu lagi
    const tadiTerbuka = terbuka;
    terbuka = selesai = false; $('obe').hidden = true;
    if (el.id[0] !== 'k' || tadiTerbuka) panduan();
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') periksa(); });
});

// ---------- tombol ▲▼ seperti mockup ----------
document.querySelectorAll('.st').forEach(kotak => {
  const el = kotak.querySelector('input');
  if (el.readOnly) el.title = 'Saluran utama terkunci';
  for (const [ikon, arah] of [['▲', 1], ['▼', -1]]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = ikon; b.tabIndex = -1; b.disabled = el.readOnly;
    b.onclick = () => { el.value = Number(el.value) + arah; el.dispatchEvent(new Event('input')); };
    kotak.append(b);
  }
});

$('mulai').onclick = () => $('intro').hidden = true;

// ---------- kontrol panah ----------
const tombol = new Set();
addEventListener('keydown', e => {
  if (!e.key.startsWith('Arrow')) return;
  if (e.target.tagName === 'INPUT') return;   // di kotak angka, panah tetap mengubah angka
  e.preventDefault();
  tombol.add(e.key);
});
addEventListener('keyup', e => tombol.delete(e.key));
addEventListener('blur', () => tombol.clear());
$('game').addEventListener('mousedown', () => document.activeElement.blur());

// ---------- ruangan & drone ----------
const c = $('game').getContext('2d');
const muat = src => new Promise((ok, gagal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = gagal; i.src = src; });
const LANTAI = [[330, 135, 512, 505], [40, 238, 805, 335]];   // [x1, y1, x2, y2]
const bisa = (x, y) => LANTAI.some(([a, b, d, e]) => x >= a && x <= d && y >= b && y <= e);
const drone = { x: 422, y: 460 };               // titik = posisi bayangan drone
let buka = 0, lalu = 0, ruangan, sprite;

function gerak(dt) {
  const langkah = 220 * dt;
  const dx = (tombol.has('ArrowRight') - tombol.has('ArrowLeft')) * langkah;
  const dy = (tombol.has('ArrowDown') - tombol.has('ArrowUp')) * langkah;
  // per sumbu, supaya drone bisa meluncur di sepanjang dinding
  if (bisa(drone.x + dx, drone.y)) drone.x += dx;
  if (bisa(drone.x, drone.y + dy)) drone.y += dy;
}

function gambarRuangan(t) {
  c.drawImage(ruangan, 0, 0);
  buka += ((terbuka ? 1 : 0) - buka) * 0.08;
  if (buka > 0.01) {                            // dua daun pintu bergeser
    const x = 336, y = 14, w = 170, h = 100, s = w / 2, geser = s * buka;
    c.fillStyle = '#03070d'; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    c.drawImage(ruangan, x, y, s, h, x - geser, y, s, h);
    c.drawImage(ruangan, x + s, y, s, h, x + s + geser, y, s, h);
    c.restore();
  }
  const naik = Math.sin(t / 300) * 4;
  c.fillStyle = '#0006';
  c.beginPath(); c.ellipse(drone.x, drone.y, 30, 9, 0, 0, 7); c.fill();
  const api = c.createLinearGradient(0, drone.y - 40 + naik, 0, drone.y - 8 + naik);
  api.addColorStop(0, '#bff8ff'); api.addColorStop(1, '#27c9ff00');
  c.fillStyle = api;
  c.beginPath(); c.moveTo(drone.x - 9, drone.y - 40 + naik); c.lineTo(drone.x + 9, drone.y - 40 + naik);
  c.lineTo(drone.x, drone.y - 8 + naik); c.fill();
  c.drawImage(sprite, drone.x - 48, drone.y - 124 + naik);
}

function loop(t) {
  const dt = Math.min((t - lalu) / 1000, 0.05); lalu = t;
  gerak(dt);
  kurangiOksigen(dt);
  gambarRuangan(t);
  if (terbuka && !selesai && drone.y < 150 && Math.abs(drone.x - 421) < 60) {
    selesai = true;
    pesan('Sektor 1 selesai! Reaktor berhasil diakses.', '#7df5b0');
  }
  requestAnimationFrame(loop);
}

await init();
[ruangan, sprite] = await Promise.all([muat('assets/ruangan.png'), muat('assets/drone.png')]);
panduan();
document.fonts.ready.then(gambarGrafik);
requestAnimationFrame(loop);