// Hava bölgelerinin hareketi, yeniden oluşması ve şimşek çakması.
import { state } from "../core/state.js";
import { $, V } from "../core/engine.js";
import { clamp } from "../core/math.js";
import { Sound } from "../core/audio.js";
import { HALF } from "../world/data.js";
import { WEATHERS, height } from "../world/terrain.js";
import { WX_NAMES, buildWeatherZoneVisual, lightningBolts, removeWeatherZoneVisual, weatherZones } from "../world/weather.js";
import { computeSafeRoute, navTargetCity } from "./navigation.js";
import { pos, setNote } from "./flight.js";
import { bigMapOpen, drawBigMap } from "../ui/map.js";

function placeSeg(seg, ax, ay, az, bx, by, bz) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    len = Math.hypot(dx, dy, dz) || 1;
  const mx = (ax + bx) * 0.5,
    my = (ay + by) * 0.5,
    mz = (az + bz) * 0.5;
  const dir = V(dx, dy, dz).normalize(),
    up = V(0, 1, 0);
  seg.m.position.set(mx, my, mz);
  seg.m.scale.set(1, len, 1);
  seg.m.quaternion.setFromUnitVectors(up, dir);
  seg.g.position.set(mx, my, mz);
  seg.g.scale.set(1, len, 1);
  seg.g.quaternion.setFromUnitVectors(up, dir);
}
function spawn3DLightning(cx, cz) {
  const b = lightningBolts.find(x => x.life <= 0) || lightningBolts[0];
  const lx = cx + (Math.random() - .5) * 1500,
    lz = cz + (Math.random() - .5) * 1500;
  const topY = 1350,
    botY = Math.max(0, height(lx, lz));
  const pts = [[lx, topY, lz]];
  for (let i = 1; i <= 9; i++) {
    const t = i / 9,
      px = pts[i - 1][0] + (Math.random() - .5) * 180,
      pz = pts[i - 1][2] + (Math.random() - .5) * 180;
    pts.push([px, topY * (1 - t) + botY * t, pz]);
  }
  for (let i = 0; i < 9; i++) placeSeg(b.segs[i], pts[i][0], pts[i][1], pts[i][2], pts[i + 1][0], pts[i + 1][1], pts[i + 1][2]);
  for (let k = 9; k < 14; k++) {
    const bi = 2 + (k - 9),
      p0 = pts[bi],
      bx = p0[0] + (Math.random() - .5) * 360,
      by = p0[1] - 140 - Math.random() * 180,
      bz = p0[2] + (Math.random() - .5) * 360;
    placeSeg(b.segs[k], p0[0], p0[1], p0[2], bx, by, bz);
  }
  b.grp.visible = true;
  b.life = b.maxLife;
  for (const w of weatherZones) {
    if (w.flashCore && Math.hypot(w.x - lx, w.z - lz) < w.r * 1.1) w.flashPower = 1.0;
  }
  if (Math.hypot(pos.x - lx, pos.z - lz) < 5200) {
    $('lightningFlash').style.opacity = '0.58';
    setTimeout(() => $('lightningFlash').style.opacity = '0', 95);
    Sound.thunder();
  }
}
function spawnDynamicWeatherZone(nearPlayer = false, initialAge = 0) {
  const types = ['storm', 'storm', 'hurricane', 'snow'];
  const type = types[Math.random() * types.length | 0];
  const names = WX_NAMES[type];
  const name = names[Math.random() * names.length | 0];
  const r = type === 'hurricane' ? 1650 + Math.random() * 550 : type === 'storm' ? 2100 + Math.random() * 700 : 2300 + Math.random() * 750;
  let x, z;
  if (nearPlayer) {
    x = clamp(pos.x + (Math.random() - .5) * 1400, -HALF + 3500, HALF - 3500);
    z = clamp(pos.z + (Math.random() - .5) * 1400, -HALF + 3500, HALF - 3500);
  } else {
    x = (Math.random() - .5) * (HALF * 2 - 7000);
    z = (Math.random() - .5) * (HALF * 2 - 7000);
  }
  const spd = type === 'hurricane' ? 24 : type === 'storm' ? 18 : 11;
  const ang = Math.random() * 6.28;
  const sp = {
    type,
    name,
    x,
    z,
    r,
    vx: Math.cos(ang) * spd,
    vz: Math.sin(ang) * spd,
    age: initialAge,
    life: 62 + Math.random() * 58
  };
  buildWeatherZoneVisual(sp);
  weatherZones.push(sp);
  return sp;
}
/* BÖLGESEL HAVA DURUMU ETKİSİ (DİNAMİK OLUŞUM & DAĞILIM) */
let localZone = null;
function updateWeatherZones(dt) {
  localZone = null;
  let changed = false;
  for (let i = weatherZones.length - 1; i >= 0; i--) {
    const w = weatherZones[i];
    w.age += dt;
    w.x += w.vx * dt;
    w.z += w.vz * dt;
    if (w.x > HALF - 3000 || w.x < -HALF + 3000) w.vx *= -1;
    if (w.z > HALF - 3000 || w.z < -HALF + 3000) w.vz *= -1;
    const fade = Math.min(1, w.age / 6.0) * Math.min(1, Math.max(0, (w.life - w.age) / 8.0));
    if (w.group) {
      w.group.position.set(w.x, 0, w.z);
      for (const mt of w.mats) mt.m.opacity = mt.baseOp * fade;
      if (w.spinRing) w.spinRing.rotation.y += dt * 0.95;
      if (w.funnel1) w.funnel1.rotation.y += dt * 3.2;
      if (w.funnel2) w.funnel2.rotation.y -= dt * 4.5;
      if (w.baseRing) w.baseRing.rotation.y += dt * 2.8;
      if (w.vTex) {
        w.vTex.offset.y -= dt * 1.6;
        w.vTex.offset.x += dt * 0.7;
      }
      if (w.rTex) {
        w.rTex.offset.y += dt * 2.4;
      }
      if (w.flashCore) {
        w.flashPower = Math.max(0, w.flashPower - dt * 4.2);
        w.flashCore.opacity = w.flashPower * 0.75 * fade;
      }
    }
    const d = Math.hypot(pos.x - w.x, pos.z - w.z);
    if (d < w.r && fade > 0.22) {
      localZone = w.type;
    }
    if (w.age >= w.life) {
      removeWeatherZoneVisual(w);
      weatherZones.splice(i, 1);
      const nearMe = !state.inMenu && Math.random() < 0.32;
      const nw = spawnDynamicWeatherZone(nearMe, 0);
      if (nearMe) setNote(`${nw.type === 'hurricane' ? '🌀' : nw.type === 'snow' ? '❄️' : '⛈️'} Bulunduğun bölgede ${nw.name} oluşuyor!`, 3.5);
      changed = true;
    }
  }
  if (changed && navTargetCity) {
    computeSafeRoute(pos.x, pos.z, navTargetCity.ax, navTargetCity.az);
    if (bigMapOpen) drawBigMap();
  }
  for (const b of lightningBolts) {
    if (b.life > 0) {
      b.life -= dt;
      const op = Math.max(0, b.life / b.maxLife);
      for (const s of b.segs) {
        s.m.material.opacity = op;
        s.g.material.opacity = op * 0.45;
      }
      if (b.life <= 0) b.grp.visible = false;
    }
  }
  if (!state.inMenu) {
    state.nextLightning -= dt;
    if (state.nextLightning <= 0) {
      state.nextLightning = 1.8 + Math.random() * 4.2;
      const storms = weatherZones.filter(z => z.type === 'storm' || z.type === 'hurricane');
      if (storms.length) {
        const s = storms[Math.random() * storms.length | 0];
        spawn3DLightning(s.x, s.z);
      }
      if (WEATHERS[state.currentWeather].storm || localZone === 'storm' || localZone === 'hurricane') spawn3DLightning(pos.x, pos.z);
    }
  }
}
export { localZone, updateWeatherZones };
