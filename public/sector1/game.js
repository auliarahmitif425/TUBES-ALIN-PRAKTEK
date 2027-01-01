import init, { s1_spl, s1_invers, s1_dekripsi } from '../pkg/game_wasm.js';

const $ = id => document.getElementById(id);
const angka = id => Number($(id).value);
const SANDI = [7, 11];
const TARGET = [2, 1];                          // titik potong yang diminta

// ---------- skala layar ----------
const skala = () => $('stage').style.setProperty('--skala', Math.min(innerWidth / 1344, innerHeight / 756));
addEventListener('resize', skala); skala();

// ---------- grafik SPL ----------
const g = $('grafik').getContext('2d');
const W = 356, H = 226, R = 10;               // sumbu dari -10 sampai 10
const px = x => 20 + (x + R) / (2 * R) * (W - 40);
const py = y => H - 14 - (y + R) / (2 * R) * (H - 28);

function ruas(x1, y1, x2, y2, warna, lebar = 2) {
  g.strokeStyle = warna; g.lineWidth = lebar;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
}
function garis(a, b, c, warna) {
  if (b !== 0) ruas(px(-R), py((c + a * R) / b), px(R), py((c - a * R) / b), warna, 3);
  else if (a !== 0) ruas(px(c / a), py(-R), px(c / a), py(R), warna, 3);
}
function gambarGrafik() {
  const [a1, b1, c1, a2, b2, c2] = ['a1', 'b1', 'c1', 'a2', 'b2', 'c2'].map(angka);
  const s = JSON.parse(s1_spl(a1, b1, c1, a2, b2, c2));
  g.clearRect(0, 0, W, H);
  for (let i = -R; i <= R; i += 2) {
    ruas(px(i), py(-R), px(i), py(R), '#2c4d6b', 1);
    ruas(px(-R), py(i), px(R), py(i), '#2c4d6b', 1);
  }
  ruas(px(-R), py(0), px(R), py(0), '#8fb3c9');
  ruas(px(0), py(-R), px(0), py(R), '#8fb3c9');
  g.save();
  g.beginPath(); g.rect(20, 14, W - 40, H - 28); g.clip();
  garis(a1, b1, c1, '#4fe0f5');
  if (s.jenis === 'tak_hingga') g.setLineDash([10, 10]);
  garis(a2, b2, c2, '#ff9a2e');
  g.restore();

  g.strokeStyle = '#7df5b0'; g.lineWidth = 2;   // lingkaran target
  g.beginPath(); g.arc(px(TARGET[0]), py(TARGET[1]), 11, 0, 7); g.stroke();

  let teks = 'Sejajar: sistem korslet';
  if (s.jenis === 'tak_hingga') teks = 'Berimpit: daya overload';
  if (s.jenis === 'unik') {
    teks = `Solusi unik: (${+s.x.toFixed(2)}, ${+s.y.toFixed(2)})`;
    if (Math.abs(s.x) <= R && Math.abs(s.y) <= R) {
      g.fillStyle = '#ffd35a';
      g.beginPath(); g.arc(px(s.x), py(s.y), 6, 0, 7); g.fill();
    }
  }
  g.fillStyle = '#eaf6ff'; g.font = '600 14px "Chakra Petch"';
  g.fillText(teks, 24, 20);
  g.fillText('x', W - 14, py(0) + 4); g.fillText('y', px(0) + 6, 12);
  return s;
}

// ---------- periksa jawaban ----------
let terbuka = false, selesai = false, energi = 85;
function pesan(teks, warna) { $('pesan').textContent = teks; $('pesan').style.color = warna; }
function salah(teks) {
  energi = Math.max(10, energi - 10);
  $('energi').style.width = energi + '%';
  pesan(teks, '#ffb066');
}
function periksa() {
  if (terbuka) return;
  if (gambarGrafik().jenis !== 'unik') return salah('Daya belum stabil. Buat kedua garis berpotongan di satu titik.');
  const s = gambarGrafik();
  if (Math.abs(s.x - TARGET[0]) >= 0.01 || Math.abs(s.y - TARGET[1]) >= 0.01)
    return salah(`Titik potong harus di (${TARGET.join(', ')}). Ubah baris kedua.`);
  const k = JSON.parse(s1_dekripsi(...['m11', 'm12', 'm21', 'm22'].map(angka), ...SANDI));
  if (!k) return salah('Matriks A singular (det = 0), tidak punya invers.');
  const benar = $('k1').value !== '' && $('k2').value !== '' &&
    Math.abs(angka('k1') - k[0]) < 0.01 && Math.abs(angka('k2') - k[1]) < 0.01;
  if (!benar) return salah('Kode salah. Hitung lagi A⁻¹ dikali (7, 11).');
  terbuka = true;
  tampilkanLangkah();
  document.activeElement.blur();
  pesan('Pintu terbuka! Terbangkan drone ke pintu dengan tombol panah.', '#7df5b0');
}
function tampilkanLangkah() {
  const { langkah } = JSON.parse(s1_invers(...['m11', 'm12', 'm21', 'm22'].map(angka)));
  $('langkah').textContent = langkah.map(l =>
    l.operasi + '\n' + l.matriks.map(([a, b, c, d]) =>
      `  [ ${+a.toFixed(3)}  ${+b.toFixed(3)} | ${+c.toFixed(3)}  ${+d.toFixed(3)} ]`).join('\n')).join('\n');
  $('obe').hidden = false;
}
$('periksa').onclick = periksa;
document.querySelectorAll('input').forEach(el => {
  el.addEventListener('input', () => {
    // mengubah soal mengunci pintu lagi
    terbuka = selesai = false; $('obe').hidden = true; pesan('', ''); gambarGrafik();
  });
  el.addEventListener('keydown', e => { if (e.key === 'Enter') periksa(); });
});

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
  gerak(Math.min((t - lalu) / 1000, 0.05)); lalu = t;
  gambarRuangan(t);
  if (terbuka && !selesai && drone.y < 150 && Math.abs(drone.x - 421) < 60) {
    selesai = true;
    pesan('Sektor 1 selesai! Reaktor berhasil diakses.', '#7df5b0');
  }
  requestAnimationFrame(loop);
}

await init();
[ruangan, sprite] = await Promise.all([muat('assets/ruangan.png'), muat('assets/drone.png')]);
gambarGrafik();
document.fonts.ready.then(gambarGrafik);
requestAnimationFrame(loop);
