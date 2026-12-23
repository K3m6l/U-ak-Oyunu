// Mini harita ve büyük taktik harita (M).
import { state } from "../core/state.js";
import { $ } from "../core/engine.js";
import { CITIES_DATA, HALF, cityRadiusAt, forestRadiusAt, forests, lakes, roads } from "../world/data.js";
import { height } from "../world/terrain.js";
import { weatherZones } from "../world/weather.js";
import { navSafeDist, navTargetCity, navWaypoints, setNavTarget } from "../game/navigation.js";
import { pos, yaw } from "../game/flight.js";

let bigMapOpen = false;
state.paused = false;
function toggleBigMap(force) {
  const open = typeof force === 'boolean' ? force : !bigMapOpen;
  if (open && (state.inMenu || state.missionEnded)) return;
  bigMapOpen = open;
  $('bigMapModal').style.display = bigMapOpen ? 'flex' : 'none';
  if (bigMapOpen) drawBigMap();
}
/* --- HARİTA ÇİZİMİ (MİNİ RADAR + BÜYÜK M HARİTASI) --- */
const mc = $('map').getContext('2d'),
  base = document.createElement('canvas');
base.width = base.height = 240;
const M = v => (v + HALF) / (HALF * 2) * 240;
{
  const g = base.getContext('2d');
  g.fillStyle = '#132c44';
  g.fillRect(0, 0, 240, 240);
  for (let x = 0; x < 240; x += 3) for (let z = 0; z < 240; z += 3) {
    const wx = x * (HALF * 2 / 240) - HALF,
      wz = z * (HALF * 2 / 240) - HALF,
      h = height(wx, wz);
    let r = 68,
      gr = 126,
      b = 56;
    if (h < -10) {
      r = 24;
      gr = 96;
      b = 152;
    } else if (h > 650) {
      r = 210;
      gr = 218;
      b = 225;
    } else if (h > 420) {
      r = 126;
      gr = 120;
      b = 112;
    } else if (h > 200) {
      r = 54;
      gr = 96;
      b = 46;
    }
    g.fillStyle = `rgb(${r},${gr},${b})`;
    g.fillRect(x, z, 3, 3);
  }
  g.strokeStyle = 'rgba(200,210,220,0.45)';
  g.lineWidth = 1.5;
  for (const [a, b] of roads) {
    g.beginPath();
    g.moveTo(M(a[0]), M(a[1]));
    g.lineTo(M(b[0]), M(b[1]));
    g.stroke();
  }
  for (const [n, x, z] of lakes) {
    g.fillStyle = '#2589d8';
    g.beginPath();
    g.arc(M(x), M(z), 3.5, 0, 7);
    g.fill();
  }
  for (const f of forests) {
    g.fillStyle = 'rgba(34,139,62,0.52)';
    g.beginPath();
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * 6.28,
        rr = forestRadiusAt(f, Math.cos(a) * f[3], Math.sin(a) * f[3]);
      const px = M(f[1] + Math.cos(a) * rr),
        pz = M(f[2] + Math.sin(a) * rr);
      k ? g.lineTo(px, pz) : g.moveTo(px, pz);
    }
    g.closePath();
    g.fill();
  }
  for (const c of CITIES_DATA) {
    g.fillStyle = '#e2e8f0';
    g.beginPath();
    for (let k = 0; k < 18; k++) {
      const a = k / 18 * 6.28,
        rr = cityRadiusAt(c, Math.cos(a) * c.r, Math.sin(a) * c.r);
      const px = M(c.cx + Math.cos(a) * rr),
        pz = M(c.cz + Math.sin(a) * rr);
      k ? g.lineTo(px, pz) : g.moveTo(px, pz);
    }
    g.closePath();
    g.fill();
    g.fillStyle = '#111';
    g.fillRect(M(c.ax) - 2, M(c.az) - 5, 4, 10);
  }
}
const bmc = $('bigMapCanvas').getContext('2d');
function drawBigMap() {
  const W = 840,
    H = 580,
    pad = 24;
  const toX = wx => pad + (wx + HALF) / (HALF * 2) * (W - pad * 2);
  const toY = wz => pad + (wz + HALF) / (HALF * 2) * (H - pad * 2);
  bmc.fillStyle = '#081726';
  bmc.fillRect(0, 0, W, H);
  bmc.globalAlpha = 0.85;
  bmc.drawImage(base, pad, pad, W - pad * 2, H - pad * 2);
  bmc.globalAlpha = 1;
  bmc.strokeStyle = 'rgba(255,255,255,0.06)';
  bmc.lineWidth = 1;
  for (let i = 0; i <= 8; i++) {
    const gx = pad + i * (W - pad * 2) / 8,
      gy = pad + i * (H - pad * 2) / 8;
    bmc.beginPath();
    bmc.moveTo(gx, pad);
    bmc.lineTo(gx, H - pad);
    bmc.stroke();
    bmc.beginPath();
    bmc.moveTo(pad, gy);
    bmc.lineTo(W - pad, gy);
    bmc.stroke();
  }
  for (const w of weatherZones) {
    const cx = toX(w.x),
      cy = toY(w.z),
      rx = w.r / (HALF * 2) * (W - pad * 2),
      ry = w.r / (HALF * 2) * (H - pad * 2);
    bmc.save();
    bmc.beginPath();
    bmc.ellipse(cx, cy, rx, ry, 0, 0, 7);
    if (w.type === 'storm') {
      bmc.fillStyle = 'rgba(239,68,68,0.24)';
      bmc.fill();
      bmc.strokeStyle = '#ef4444';
      bmc.lineWidth = 2;
      bmc.stroke();
      bmc.fillStyle = '#fecaca';
      bmc.font = 'bold 13px sans-serif';
      bmc.textAlign = 'center';
      bmc.fillText('⚡ ' + w.name, cx, cy + 4);
    } else if (w.type === 'hurricane') {
      bmc.fillStyle = 'rgba(249,115,22,0.28)';
      bmc.fill();
      bmc.strokeStyle = '#fb923c';
      bmc.lineWidth = 2.5;
      bmc.setLineDash([6, 4]);
      bmc.stroke();
      bmc.setLineDash([]);
      bmc.fillStyle = '#fed7aa';
      bmc.font = 'bold 13px sans-serif';
      bmc.textAlign = 'center';
      bmc.fillText('🌀 ' + w.name, cx, cy + 4);
    } else {
      bmc.fillStyle = 'rgba(56,189,248,0.22)';
      bmc.fill();
      bmc.strokeStyle = '#38bdf8';
      bmc.lineWidth = 1.8;
      bmc.stroke();
      bmc.fillStyle = '#bae6fd';
      bmc.font = 'bold 12px sans-serif';
      bmc.textAlign = 'center';
      bmc.fillText('❄️ ' + w.name, cx, cy + 4);
    }
    bmc.restore();
  }
  if (navWaypoints.length) {
    bmc.save();
    if (navTargetCity) {
      bmc.strokeStyle = 'rgba(255,255,255,0.25)';
      bmc.lineWidth = 1.5;
      bmc.setLineDash([5, 5]);
      bmc.beginPath();
      bmc.moveTo(toX(pos.x), toY(pos.z));
      bmc.lineTo(toX(navTargetCity.ax), toY(navTargetCity.az));
      bmc.stroke();
    }
    bmc.setLineDash([]);
    bmc.strokeStyle = '#22d3ee';
    bmc.lineWidth = 3.5;
    bmc.beginPath();
    bmc.moveTo(toX(pos.x), toY(pos.z));
    for (const wp of navWaypoints) bmc.lineTo(toX(wp.x), toY(wp.z));
    bmc.stroke();
    for (let i = 0; i < navWaypoints.length - 1; i++) {
      bmc.fillStyle = '#67e8f9';
      bmc.beginPath();
      bmc.arc(toX(navWaypoints[i].x), toY(navWaypoints[i].z), 3.5, 0, 7);
      bmc.fill();
    }
    bmc.restore();
    $('bmRouteInfo').innerHTML = `Hedef: <b style="color:#ffd35a">${navTargetCity.name} Havalimanı</b> · Güvenli Rota: <b>${(navSafeDist / 1000).toFixed(1)} km</b> (Fırtınalar aşılıyor)`;
  } else {
    $('bmRouteInfo').textContent = 'Haritada bir şehre veya havalimanına tıklayarak fırtınadan kaçınan otomatik rota çiz.';
  }
  for (const f of forests) {
    bmc.save();
    bmc.beginPath();
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.28,
        rr = forestRadiusAt(f, Math.cos(a) * f[3], Math.sin(a) * f[3]);
      const px = toX(f[1] + Math.cos(a) * rr),
        py = toY(f[2] + Math.sin(a) * rr);
      k ? bmc.lineTo(px, py) : bmc.moveTo(px, py);
    }
    bmc.closePath();
    bmc.fillStyle = 'rgba(34,197,94,0.16)';
    bmc.fill();
    bmc.strokeStyle = 'rgba(74,222,128,0.45)';
    bmc.lineWidth = 1.2;
    bmc.stroke();
    bmc.fillStyle = 'rgba(187,247,208,0.8)';
    bmc.font = '11px sans-serif';
    bmc.textAlign = 'center';
    bmc.fillText('🌲 ' + f[0], toX(f[1]), toY(f[2]) + 4);
    bmc.restore();
  }
  for (const c of CITIES_DATA) {
    const cx = toX(c.cx),
      cy = toY(c.cz),
      ax = toX(c.ax),
      ay = toY(c.az);
    const isDest = navTargetCity && navTargetCity.name === c.name;
    bmc.save();
    bmc.beginPath();
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * 6.28,
        rr = cityRadiusAt(c, Math.cos(a) * c.r, Math.sin(a) * c.r);
      const px = toX(c.cx + Math.cos(a) * rr),
        py = toY(c.cz + Math.sin(a) * rr);
      k ? bmc.lineTo(px, py) : bmc.moveTo(px, py);
    }
    bmc.closePath();
    bmc.fillStyle = isDest ? 'rgba(255,211,90,0.22)' : 'rgba(226,232,240,0.16)';
    bmc.fill();
    bmc.strokeStyle = isDest ? '#ffd35a' : 'rgba(226,232,240,0.55)';
    bmc.lineWidth = 1.4;
    bmc.stroke();
    bmc.restore();
    bmc.fillStyle = isDest ? '#ffd35a' : '#ffffff';
    bmc.beginPath();
    bmc.arc(ax, ay, 5.5, 0, 7);
    bmc.fill();
    bmc.strokeStyle = '#0f172a';
    bmc.lineWidth = 2;
    bmc.stroke();
    bmc.fillStyle = '#38bdf8';
    bmc.fillRect(ax - 2, ay - 9, 4, 18);
    bmc.font = 'bold 12px sans-serif';
    bmc.textAlign = 'center';
    bmc.strokeStyle = '#06111e';
    bmc.lineWidth = 3.5;
    bmc.strokeText(c.name, cx, cy - 10);
    bmc.fillStyle = isDest ? '#ffd35a' : '#f8fafc';
    bmc.fillText(c.name, cx, cy - 10);
  }
  bmc.save();
  bmc.translate(toX(pos.x), toY(pos.z));
  bmc.rotate(-yaw);
  bmc.fillStyle = '#ff3b30';
  bmc.strokeStyle = '#fff';
  bmc.lineWidth = 1.5;
  bmc.beginPath();
  bmc.moveTo(0, -12);
  bmc.lineTo(8, 9);
  bmc.lineTo(0, 5);
  bmc.lineTo(-8, 9);
  bmc.closePath();
  bmc.fill();
  bmc.stroke();
  bmc.restore();
}
$('bigMapCanvas').onclick = e => {
  const rect = $('bigMapCanvas').getBoundingClientRect();
  const mx = (e.clientX - rect.left) * (840 / rect.width),
    my = (e.clientY - rect.top) * (580 / rect.height);
  const pad = 24,
    wx = (mx - pad) / (840 - pad * 2) * (HALF * 2) - HALF,
    wz = (my - pad) / (580 - pad * 2) * (HALF * 2) - HALF;
  let best = null,
    bestD = 3500;
  for (const c of CITIES_DATA) {
    const d = Math.hypot(wx - c.ax, wz - c.az);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  if (best) {
    setNavTarget(best);
    drawBigMap();
  }
};
export { M, base, bigMapOpen, drawBigMap, mc, toggleBigMap };
