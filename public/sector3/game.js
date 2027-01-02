import init, { sector3_transformasi, sector3_eigen } from '../pkg/game_wasm.js';

const $ = (id) => document.getElementById(id);
const angka = (id) => Number($(id).value) || 0;

// Skala layar mengikuti mockup 1344x756
const skala = () => $('stage').style.setProperty('--skala', Math.min(innerWidth / 1344, innerHeight / 756));
addEventListener('resize', skala);
skala();

// Tutup dialog intro
$('mulai').addEventListener('click', () => {
  $('intro').hidden = true;
});

const ctxGame = $('game').getContext('2d');
const ctxGrid = $('grid').getContext('2d');
const GW = 842, GH = 546;
const KW = 356, KH = 226;

function bacaMatriks() {
  return [angka('a00'), angka('a01'), angka('a10'), angka('a11')];
}

// Gambar garis bantu panah
function gambarPanah(ctx, x1, y1, x2, y2, warna, lebar = 2, putus = false) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.fillStyle = warna;
  ctx.lineWidth = lebar;
  if (putus) ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  const sudut = Math.atan2(y2 - y1, x2 - x1);
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - 9 * Math.cos(sudut - 0.4), y2 - 9 * Math.sin(sudut - 0.4));
  ctx.lineTo(x2 - 9 * Math.cos(sudut + 0.4), y2 - 9 * Math.sin(sudut + 0.4));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// 1. Panel Kanan: Preview Grid Transformasi Persegi Satuan & Vektor Eigen
function renderGridTransformasi(tData, eData) {
  ctxGrid.clearRect(0, 0, KW, KH);
  const cx = KW / 2;
  const cy = KH / 2;
  const unit = 32;
  const px = (x) => cx + x * unit;
  const py = (y) => cy - y * unit;

  // Grid koordinat
  ctxGrid.strokeStyle = '#244563';
  ctxGrid.lineWidth = 1;
  for (let x = -5; x <= 5; x++) {
    ctxGrid.beginPath(); ctxGrid.moveTo(px(x), 8); ctxGrid.lineTo(px(x), KH - 8); ctxGrid.stroke();
  }
  for (let y = -3; y <= 3; y++) {
    ctxGrid.beginPath(); ctxGrid.moveTo(8, py(y)); ctxGrid.lineTo(KW - 8, py(y)); ctxGrid.stroke();
  }

  // Sumbu X & Y
  ctxGrid.strokeStyle = '#6f97b3';
  ctxGrid.beginPath(); ctxGrid.moveTo(8, cy); ctxGrid.lineTo(KW - 8, cy); ctxGrid.stroke();
  ctxGrid.beginPath(); ctxGrid.moveTo(cx, 8); ctxGrid.lineTo(cx, KH - 8); ctxGrid.stroke();

  // Persegi satuan asli (putus-putus)
  ctxGrid.save();
  ctxGrid.strokeStyle = '#9bb8cc';
  ctxGrid.setLineDash([4, 4]);
  ctxGrid.strokeRect(px(0), py(1), unit, unit);
  ctxGrid.restore();

  // Persegi satuan hasil transformasi A (cyan)
  const pts = tData.persegi_satuan;
  ctxGrid.save();
  ctxGrid.fillStyle = '#5fe3f533';
  ctxGrid.strokeStyle = '#5fe3f5';
  ctxGrid.lineWidth = 2;
  ctxGrid.beginPath();
  ctxGrid.moveTo(px(pts[0][0]), py(pts[0][1]));
  for (let i = 1; i < 4; i++) ctxGrid.lineTo(px(pts[i][0]), py(pts[i][1]));
  ctxGrid.closePath();
  ctxGrid.fill();
  ctxGrid.stroke();
  ctxGrid.restore();

  // Garis arah vektor eigen (oranye)
  if (eData.vektor_eigen_1) {
    const [vx, vy] = eData.vektor_eigen_1;
    gambarPanah(ctxGrid, cx, cy, px(vx * 2.2), py(vy * 2.2), '#ff9a2e', 2.5);
  }
  if (eData.vektor_eigen_2) {
    const [vx, vy] = eData.vektor_eigen_2;
    gambarPanah(ctxGrid, cx, cy, px(vx * 2.2), py(vy * 2.2), '#ffd166', 2);
  }
}

// 2. Canvas Utama: Ruang Cermin, Drone + Perisai, Laser, dan Inti AI
function renderRuangCermin(tData, eData) {
  ctxGame.clearRect(0, 0, GW, GH);

  // Latar grid ruangan
  ctxGame.strokeStyle = '#142c47';
  ctxGame.lineWidth = 1;
  for (let x = 0; x < GW; x += 42) {
    ctxGame.beginPath(); ctxGame.moveTo(x, 0); ctxGame.lineTo(x, GH); ctxGame.stroke();
  }
  for (let y = 0; y < GH; y += 42) {
    ctxGame.beginPath(); ctxGame.moveTo(0, y); ctxGame.lineTo(GW, y); ctxGame.stroke();
  }

  // Dinding pembatas
  ctxGame.strokeStyle = '#2f7090';
  ctxGame.lineWidth = 6;
  ctxGame.strokeRect(18, 18, GW - 36, GH - 36);

  const intiX = 680, intiY = 160;
  const cerminX = 420, cerminY = 160;
  const droneX = 210, droneY = 370;

  // Cermin pembelok di tengah atas
  ctxGame.save();
  ctxGame.strokeStyle = '#9beeff';
  ctxGame.lineWidth = 8;
  ctxGame.beginPath();
  ctxGame.moveTo(cerminX - 45, cerminY - 35);
  ctxGame.lineTo(cerminX + 45, cerminY + 35);
  ctxGame.stroke();
  ctxGame.fillStyle = '#dcecf7';
  ctxGame.font = '14px "Chakra Petch"';
  ctxGame.fillText('CERMIN', cerminX - 24, cerminY - 46);
  ctxGame.restore();

  // Inti AI bercahaya
  ctxGame.save();
  ctxGame.shadowColor = '#ff5a5f';
  ctxGame.shadowBlur = 24;
  ctxGame.fillStyle = '#ff9a2e';
  ctxGame.beginPath();
  ctxGame.arc(intiX, intiY, 36, 0, Math.PI * 2);
  ctxGame.fill();
  ctxGame.fillStyle = '#fff';
  ctxGame.beginPath();
  ctxGame.arc(intiX, intiY, 14, 0, Math.PI * 2);
  ctxGame.fill();
  ctxGame.restore();
  ctxGame.fillStyle = '#ffd166';
  ctxGame.font = 'bold 15px "Chakra Petch"';
  ctxGame.fillText('INTI AI', intiX - 26, intiY + 58);

  // Sinar laser hasil transformasi A * [1, 0] dari cermin
  const [lx, ly] = tData.vektor_hasil;
  const normL = Math.hypot(lx, ly) || 1;
  const targetX = cerminX + (lx / normL) * 260;
  const targetY = cerminY - (ly / normL) * 260;
  ctxGame.save();
  ctxGame.strokeStyle = '#5fe3f5';
  ctxGame.shadowColor = '#5fe3f5';
  ctxGame.shadowBlur = 12;
  ctxGame.lineWidth = 4;
  ctxGame.beginPath();
  ctxGame.moveTo(intiX, intiY);
  ctxGame.lineTo(cerminX, cerminY);
  ctxGame.lineTo(targetX, targetY);
  ctxGame.stroke();
  ctxGame.restore();

  // Garis panduan vektor eigen dari drone (Av = λv)
  if (eData.vektor_eigen_1) {
    const [ex, ey] = eData.vektor_eigen_1;
    gambarPanah(ctxGame, droneX, droneY, droneX + ex * 130, droneY - ey * 130, '#ff9a2e', 2, true);
    ctxGame.fillStyle = '#ff9a2e';
    ctxGame.font = '14px "Chakra Petch"';
    ctxGame.fillText('Av = λv', droneX + ex * 135, droneY - ey * 135);
  }

  // Drone & perisai berdasarkan slider sudut
  const rad = (angka('sudut') * Math.PI) / 180;
  ctxGame.save();
  ctxGame.translate(droneX, droneY);
  // Badan drone
  ctxGame.fillStyle = '#1f5470';
  ctxGame.strokeStyle = '#5fe3f5';
  ctxGame.lineWidth = 3;
  ctxGame.beginPath();
  ctxGame.arc(0, 0, 22, 0, Math.PI * 2);
  ctxGame.fill();
  ctxGame.stroke();

  // Perisai berputar sesuai sudut (sumbu Y canvas ke bawah -> -rad)
  ctxGame.rotate(-rad);
  ctxGame.strokeStyle = '#ffa94a';
  ctxGame.lineWidth = 6;
  ctxGame.beginPath();
  ctxGame.arc(0, 0, 34, -0.7, 0.7);
  ctxGame.stroke();
  ctxGame.restore();
}

function perbaruiTampilan() {
  const [a00, a01, a10, a11] = bacaMatriks();
  const tData = JSON.parse(sector3_transformasi(a00, a01, a10, a11, 1, 0));
  const eData = JSON.parse(sector3_eigen(a00, a01, a10, a11));

  if (eData.nilai_eigen) {
    const [l1, l2] = eData.nilai_eigen;
    $('out-lambda').textContent = `λ₁ = ${l1.toFixed(2)}, λ₂ = ${l2.toFixed(2)}`;
  } else {
    $('out-lambda').textContent = 'λ kompleks (kasus batas)';
  }
  $('out-sudut').textContent = `${angka('sudut')}°`;

  renderGridTransformasi(tData, eData);
  renderRuangCermin(tData, eData);
}

async function mulai() {
  await init();
  ['a00', 'a01', 'a10', 'a11', 'sudut'].forEach((id) => {
    $(id).addEventListener('input', perbaruiTampilan);
  });
  perbaruiTampilan();
}

mulai();