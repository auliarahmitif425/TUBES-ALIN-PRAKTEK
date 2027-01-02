import init, { evaluate_sector2_json } from "../pkg/game_wasm.js";

const PRESETS = {
  normal: {
    name: "Level 1: Normal",
    b1: { x: 2.0, y: 1.0 },
    b2: { x: 1.0, y: 3.0 },
    a: { x: 3.0, y: 1.0 },
    target: { x: 5.0, y: 7.5 }, // Solusi ideal: c1 = 1.50, c2 = 2.00
    asteroids: [
      { x: 1.6, y: 5.6, r: 0.75 },
      { x: 6.4, y: 4.2, r: 0.85 },
      { x: 3.2, y: 1.6, r: 0.65 },
    ],
    initC1: 0.8,
    initC2: 1.0,
  },
  headwind: {
    name: "Level 2: Angin Berlawanan",
    b1: { x: 2.0, y: 0.5 },
    b2: { x: 0.5, y: 2.5 },
    a: { x: -2.0, y: 1.0 },
    target: { x: 5.0, y: 6.0 }, // Solusi ideal: c1 = 2.00, c2 = 2.00
    asteroids: [
      { x: 2.0, y: 4.4, r: 0.75 },
      { x: 4.4, y: 2.4, r: 0.75 },
      { x: 7.2, y: 5.8, r: 0.8 },
    ],
    initC1: 1.0,
    initC2: 0.8,
  },
  nearly_parallel: {
    name: "Level 3: Basis Hampir Sejajar (Bab 4.7)",
    b1: { x: 2.0, y: 1.0 },
    b2: { x: 2.0, y: 1.05 }, // det = 0.10 (hampir sejajar!)
    a: { x: 3.0, y: 1.5 },
    target: { x: 6.0, y: 3.1 }, // Solusi ideal: c1 = 1.00, c2 = 2.00
    asteroids: [
      { x: 2.5, y: 4.8, r: 0.8 },
      { x: 6.5, y: 6.2, r: 0.85 },
    ],
    initC1: 0.5,
    initC2: 0.5,
  },
};

const canvas = document.getElementById("asteroidCanvas");
const ctx = canvas.getContext("2d");

const presetSelect = document.getElementById("presetSelect");
const c1Slider = document.getElementById("c1Slider");
const c2Slider = document.getElementById("c2Slider");
const c1ValEl = document.getElementById("c1Val");
const c2ValEl = document.getElementById("c2Val");
const dotValEl = document.getElementById("dotVal");
const alignBarEl = document.getElementById("alignBar");
const vectorInfoEl = document.getElementById("vectorInfo");
const readoutDetailEl = document.getElementById("readoutDetail");
const statusBannerEl = document.getElementById("statusBanner");
const runBtn = document.getElementById("runBtn");
const resetBtn = document.getElementById("resetBtn");

let currentPreset = PRESETS.normal;
let lastResult = null;
let animFrame = null;
let droneProgress = 0; // 0 = di titik asal, 1 = di ujung vektor v

// Pemetaan koordinat matematika -> pixel Canvas
const ORIGIN_X = 120;
const ORIGIN_Y = 430;
const SCALE = 52;

function toCanvas(pt) {
  return {
    x: ORIGIN_X + pt.x * SCALE,
    y: ORIGIN_Y - pt.y * SCALE,
  };
}

function drawArrow(from, to, color, dashed = false, label = "") {
  const p1 = toCanvas(from);
  const p2 = toCanvas(to);
  const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
  const headLen = 12;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = dashed ? 2.5 : 3.2;
  if (dashed) ctx.setLineDash([7, 5]);

  ctx.beginPath();
  ctx.moveTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(p2.x, p2.y);
  ctx.lineTo(
    p2.x - headLen * Math.cos(angle - Math.PI / 6),
    p2.y - headLen * Math.sin(angle - Math.PI / 6)
  );
  ctx.lineTo(
    p2.x - headLen * Math.cos(angle + Math.PI / 6),
    p2.y - headLen * Math.sin(angle + Math.PI / 6)
  );
  ctx.closePath();
  ctx.fill();

  if (label) {
    ctx.font = "bold 14px Consolas, monospace";
    ctx.fillText(label, (p1.x + p2.x) / 2 + 8, (p1.y + p2.y) / 2 - 8);
  }
  ctx.restore();
}

function drawGrid() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Garis grid
  ctx.strokeStyle = "rgba(56, 128, 173, 0.16)";
  ctx.lineWidth = 1;
  for (let gx = -2; gx <= 12; gx++) {
    const px = ORIGIN_X + gx * SCALE;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, canvas.height);
    ctx.stroke();
  }
  for (let gy = -2; gy <= 9; gy++) {
    const py = ORIGIN_Y - gy * SCALE;
    ctx.beginPath();
    ctx.moveTo(0, py);
    ctx.lineTo(canvas.width, py);
    ctx.stroke();
  }

  // Sumbu X dan Y
  ctx.strokeStyle = "rgba(140, 178, 204, 0.45)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, ORIGIN_Y);
  ctx.lineTo(canvas.width, ORIGIN_Y);
  ctx.moveTo(ORIGIN_X, 0);
  ctx.lineTo(ORIGIN_X, canvas.height);
  ctx.stroke();
}

function drawTarget(target) {
  const p = toCanvas(target);
  ctx.save();
  ctx.strokeStyle = "#2ee59d";
  ctx.fillStyle = "rgba(46, 229, 157, 0.14)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = "#ff9100";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#2ee59d";
  ctx.font = "bold 12px Consolas, monospace";
  ctx.fillText(`TARGET (${target.x}, ${target.y})`, p.x - 48, p.y - 30);
  ctx.restore();
}

function drawAsteroids(asteroids) {
  for (const ast of asteroids) {
    const p = toCanvas(ast);
    ctx.save();
    ctx.fillStyle = "#3a4a5e";
    ctx.strokeStyle = "#7a90a8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ast.r * SCALE, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawDrone(pos, angleRad) {
  const p = toCanvas(pos);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(angleRad);

  // Badan drone
  ctx.fillStyle = "#e6f4ff";
  ctx.strokeStyle = "#00e5ff";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Api pendorong
  ctx.fillStyle = "#00e5ff";
  ctx.beginPath();
  ctx.arc(-11, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function renderScene() {
  if (!lastResult) return;
  drawGrid();
  drawAsteroids(currentPreset.asteroids);
  drawTarget(currentPreset.target);

  const origin = { x: 0, y: 0 };

  // Garis siku-siku proyeksi dari ujung v ke ujung proj_a(v)
  const pv = toCanvas(lastResult.v);
  const pp = toCanvas(lastResult.proj);
  ctx.save();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pv.x, pv.y);
  ctx.lineTo(pp.x, pp.y);
  ctx.stroke();
  ctx.restore();

  // Panah angin a (oranye), proyeksi (putus-putus putih), kecepatan v (cyan)
  drawArrow(origin, currentPreset.a, "#ff9100", false, "a");
  drawArrow(origin, lastResult.proj, "#ffffff", true, "proj_a v");
  drawArrow(origin, lastResult.v, "#00e5ff", false, "v");

  // Posisi drone saat ini
  const dronePos = {
    x: lastResult.v.x * droneProgress,
    y: lastResult.v.y * droneProgress,
  };
  const angle = Math.atan2(-lastResult.v.y, lastResult.v.x);
  drawDrone(dronePos, angle);
}

function updateCalculation(showMissionResult = false) {
  const c1 = parseFloat(c1Slider.value);
  const c2 = parseFloat(c2Slider.value);
  c1ValEl.textContent = c1.toFixed(2);
  c2ValEl.textContent = c2.toFixed(2);

  const raw = evaluate_sector2_json(
    c1,
    c2,
    currentPreset.b1.x,
    currentPreset.b1.y,
    currentPreset.b2.x,
    currentPreset.b2.y,
    currentPreset.a.x,
    currentPreset.a.y,
    currentPreset.target.x,
    currentPreset.target.y,
    JSON.stringify(currentPreset.asteroids)
  );
  lastResult = JSON.parse(raw);

  // Tampilkan informasi vektor basis & determinan
  const detText = lastResult.basis.determinant.toFixed(3);
  const basisLabel =
    lastResult.basis.status === "independent"
      ? "Bebas Linear (Unik)"
      : lastResult.basis.status === "nearly_parallel"
      ? "Hampir Sejajar (Sensitif!)"
      : "Sejajar (Bergantung Linear)";

  vectorInfoEl.innerHTML =
    `b1 = (${currentPreset.b1.x}, ${currentPreset.b1.y}) | b2 = (${currentPreset.b2.x}, ${currentPreset.b2.y})<br>` +
    `a  = (${currentPreset.a.x}, ${currentPreset.a.y}) | target = (${currentPreset.target.x}, ${currentPreset.target.y})<br>` +
    `det([b1 b2]) = ${detText} → <strong>${basisLabel}</strong>`;

  dotValEl.textContent = lastResult.dot_va.toFixed(2);
  alignBarEl.style.width = `${lastResult.alignment_pct.toFixed(0)}%`;

  readoutDetailEl.innerHTML =
    `v = (${lastResult.v.x.toFixed(2)}, ${lastResult.v.y.toFixed(2)})<br>` +
    `proj_a(v) = (${lastResult.proj.x.toFixed(2)}, ${lastResult.proj.y.toFixed(2)})<br>` +
    `Orientasi: ${lastResult.orientation}<br>` +
    `Jarak ke target: ${lastResult.distance_to_target.toFixed(2)} | Arah: ${lastResult.alignment_pct.toFixed(0)}%`;

  if (showMissionResult) {
    statusBannerEl.className = "status-banner";
    if (lastResult.mission_status === "TARGET_TERCAPAI") {
      statusBannerEl.classList.add("ok");
      statusBannerEl.textContent = "TARGET TERCAPAI! Drone mendarat dengan selamat.";
    } else if (lastResult.mission_status === "TABRAK_ASTEROID") {
      statusBannerEl.classList.add("fail");
      statusBannerEl.textContent = "GAGAL: Drone menabrak asteroid! Ubah c1/c2.";
    } else {
      statusBannerEl.classList.add("fail");
      statusBannerEl.textContent = "MELESET: Belum tepat di landasan target.";
    }
  }

  renderScene();
}

function loadPreset(key) {
  if (animFrame) cancelAnimationFrame(animFrame);
  currentPreset = PRESETS[key];
  droneProgress = 0;
  c1Slider.value = currentPreset.initC1;
  c2Slider.value = currentPreset.initC2;
  statusBannerEl.className = "status-banner";
  statusBannerEl.textContent = "Geser c1 & c2 lalu klik JALANKAN ORBIT";
  updateCalculation(false);
}

function runOrbitAnimation() {
  if (animFrame) cancelAnimationFrame(animFrame);
  droneProgress = 0;

  function step() {
    droneProgress += 0.025;
    if (droneProgress >= 1) {
      droneProgress = 1;
      updateCalculation(true);
      return;
    }
    renderScene();
    animFrame = requestAnimationFrame(step);
  }
  animFrame = requestAnimationFrame(step);
}

async function main() {
  await init();
  loadPreset("normal");

  presetSelect.addEventListener("change", (e) => loadPreset(e.target.value));
  c1Slider.addEventListener("input", () => {
    droneProgress = 0;
    updateCalculation(false);
  });
  c2Slider.addEventListener("input", () => {
    droneProgress = 0;
    updateCalculation(false);
  });
  runBtn.addEventListener("click", runOrbitAnimation);
  resetBtn.addEventListener("click", () => loadPreset(presetSelect.value));
}

main();