// Uçuş fiziği (fly), su bırakma, reset ve uçuş durumu (pos, speed, ...).
import { state } from "../core/state.js";
import { $, V } from "../core/engine.js";
import { clamp } from "../core/math.js";
import { Sound } from "../core/audio.js";
import { CITIES_DATA, HALF } from "../world/data.js";
import { groundAt } from "../world/terrain.js";
import { waterSurfaceAt } from "../world/water.js";
import { TREE_CELL, solids, treeGrid } from "../world/collision.js";
import { FIRE_LOC } from "../world/fire.js";
import { AIRCRAFT } from "../aircraft/catalog.js";
import { activeAils, activeElevs, activeGears, activeRuds, builtPlanes, plane, shadowBlob } from "../aircraft/fleet.js";
import { EXP_N, SMOKE_COLS, debris, expGeo, expLife, expPos, smokeTrail, spawnSpray, wingTrailL, wingTrailR } from "../fx/particles.js";
import { prevPos } from "./missions.js";
import { localZone } from "./storms.js";
import { triggerCrash } from "./crash.js";
import { bigMapOpen } from "../ui/map.js";
import { axis, keys } from "../ui/input.js";

function dropWaterAction() {
  if (state.inMenu || state.dead || state.missionEnded || state.paused || bigMapOpen) return;
  if (!AIRCRAFT[state.selectedAircraft].canDropWater) {
    setNote('Bu hava aracında su tankı yok.', 3.0);
    return;
  }
  if (state.waterTank > 10 || state.currentMission && state.currentMission.isFire && state.waterTank > 0) {
    const dropAmt = Math.min(state.waterTank, 50);
    state.waterTank -= dropAmt;
    Sound.splash();
    spawnSpray(pos.x, pos.y - 2, pos.z, 0, -16, 0, 55);
    if (state.currentMission && state.currentMission.isFire) {
      const dFire = Math.hypot(pos.x - FIRE_LOC.x, pos.z - FIRE_LOC.z);
      if (dFire < 175 && pos.y < FIRE_LOC.y + 210) {
        state.fireHealth = Math.max(0, state.fireHealth - 34);
        setNote(state.fireHealth <= 0 ? 'Yangın tamamen söndürüldü!' : 'İsabet! Yangın %' + Math.round(100 - state.fireHealth) + ' söndürüldü!', 3);
      } else setNote('Su boşaltıldı! Yangının tam üzerine alçal.', 3);
    }
  } else {
    spawnSpray(pos.x, pos.y - 2, pos.z, 0, -12, 0, 28);
    if (state.currentMission && state.currentMission.isFire) setNote('Depo boş! Su almak için bir gölün üzerinde alçak uç!', 3);
  }
}
/* --- UÇUŞ FİZİĞİ --- */
let pos, yaw, pitch, roll, speed, thr, air, onWater;
state.dead = undefined;
let pitchVel = 0,
  rollVel = 0,
  yawVel = 0,
  ctrlPitch = 0,
  ctrlRoll = 0,
  ctrlYaw = 0;
let gearRetract = 0,
  airTime = 0,
  noteTimer = 0;
state.animT = 0;
state.camMode = 0;
state.time = 14.5;
state.rate = 1;
state.note = '';
state.fpsLookX = 0;
state.fpsLookY = 0;
state.nextLightning = 4;
// dur saniye sonra silinir; dur = 0 ise değiştirilene kadar kalır
function setNote(msg, dur = 0) {
  state.note = msg;
  noteTimer = dur;
}
const camPosSmooth = V(0, 12, 1000),
  camLookSmooth = V(0, 3.5, 900);
const SLOPE_EPS = 6;
// Zeminin x ve z yönündeki eğimi (yükselme / mesafe)
function groundSlope(x, z) {
  return [(groundAt(x + SLOPE_EPS, z) - groundAt(x - SLOPE_EPS, z)) / (2 * SLOPE_EPS), (groundAt(x, z + SLOPE_EPS) - groundAt(x, z - SLOPE_EPS)) / (2 * SLOPE_EPS)];
}
function applyGear(gears) {
  for (const gg of gears) {
    gg.scale.y = 1 - gearRetract * 0.85;
    gg.position.y = gearRetract * 0.8;
  }
}
function reset(cityObj = CITIES_DATA[0]) {
  const gy = typeof builtPlanes !== 'undefined' && builtPlanes[state.selectedAircraft] ? builtPlanes[state.selectedAircraft].gearY : 3.5;
  const cd = typeof AIRCRAFT !== 'undefined' && AIRCRAFT[state.selectedAircraft] ? AIRCRAFT[state.selectedAircraft].camDist : 26;
  const sx = cityObj ? cityObj.ax : 0,
    sz = (cityObj ? cityObj.az : 0) + 950;
  pos = V(sx, gy, sz);
  yaw = pitch = roll = speed = thr = 0;
  pitchVel = rollVel = yawVel = ctrlPitch = ctrlRoll = ctrlYaw = 0;
  state.dead = air = onWater = false;
  state.paused = false;
  gearRetract = airTime = 0;
  for (const m of builtPlanes) applyGear(m.gears);
  setNote('');
  state.shake = 0;
  state.burnTimer = 0;
  if ($('deadOverlay')) $('deadOverlay').style.display = 'none';
  if ($('stallWarn')) $('stallWarn').style.display = 'none';
  for (const d of debris) {
    d.active = false;
    d.m.visible = false;
  }
  for (let i = 0; i < EXP_N; i++) {
    expLife[i] = 0;
    expPos[i * 3 + 1] = -9999;
  }
  expGeo.attributes.position.needsUpdate = true;
  camPosSmooth.set(sx, gy + cd * 0.26, sz + cd);
  camLookSmooth.copy(pos);
  if (typeof prevPos !== 'undefined') prevPos.copy(pos);
  if (typeof wingTrailL !== 'undefined') {
    wingTrailL.clear();
    wingTrailR.clear();
    smokeTrail.clear();
  }
}
function fly(dt, nowMs) {
  if (state.dead || state.inMenu || state.missionEnded || bigMapOpen || state.paused) return;
  const ac = AIRCRAFT[state.selectedAircraft];
  const thrIn = axis('KeyW', 'KeyS');
  thr = thrIn !== 0 ? clamp(thr + thrIn * dt * (thrIn < 0 ? 0.82 : 0.48)) : Math.max(0, thr - dt * .085);
  const ceil = ac.isHeli ? 1800 : ac.id === 'concorde' || ac.id === 'fighter' ? 6500 : ac.isJet ? 4800 : 2800;
  const altF = clamp(1 - Math.max(0, pos.y - ceil * 0.6) / (ceil * 0.4));
  const baseDrag = onWater ? ac.waterBonus ? 0.32 : 0.48 : ac.id === 'airliner' || ac.id === 'jumbo747' ? 0.15 : ac.isJet ? 0.19 : 0.175;
  const topEndDrag = !onWater && thr * ac.maxSpeed > speed && speed > ac.maxSpeed * 0.78 ? 0.45 : 1.0;
  const airBrake = air && keys['KeyS'] && thr < 0.08 ? 0.24 : 0;
  speed += ((thr * altF * ac.maxSpeed - speed) * (baseDrag * topEndDrag + airBrake) - Math.sin(pitch) * 18) * dt;
  if (!air) {
    const brk = keys['KeyS'] ? onWater ? 34 : 46 : thr < 0.06 ? 11 : 0;
    speed -= brk * dt;
  }
  speed = Math.max(0, speed);
  const rawUp = axis('ArrowDown', 'ArrowUp'),
    rawTurn = axis('ArrowLeft', 'ArrowRight'),
    rawRud = axis('KeyQ', 'KeyE');
  const inLerp = Math.min(1, dt * 6.5);
  ctrlPitch += (rawUp - ctrlPitch) * inLerp;
  ctrlRoll += (rawTurn - ctrlRoll) * inLerp;
  ctrlYaw += (rawRud - ctrlYaw) * inLerp;
  for (let i = 0; i < activeAils.length; i++) activeAils[i].rotation.x = (i % 2 === 0 ? -1 : 1) * ctrlRoll * 0.42; // çift sıra = sol kanat
  for (let i = 0; i < activeElevs.length; i++) {
    const el = activeElevs[i];
    el.rotation.x = -ctrlPitch * 0.38 + (el.userData.elevon ? (i % 2 === 0 ? -1 : 1) * ctrlRoll * 0.42 : 0);
  }
  for (const rd of activeRuds) rd.rotation.y = -ctrlYaw * 0.45;
  let turbRoll = 0,
    turbPitch = 0;
  if (air) {
    if (localZone === 'storm') {
      turbRoll = Math.sin(state.animT * 9) * 0.35;
      turbPitch = Math.cos(state.animT * 7) * 0.22;
      pos.x += Math.sin(state.animT * 3) * 14 * dt;
    } else if (localZone === 'hurricane') {
      turbRoll = Math.sin(state.animT * 13) * 0.75;
      turbPitch = Math.cos(state.animT * 11) * 0.45;
      pos.x += Math.cos(state.animT * 4) * 38 * dt;
      pos.z += Math.sin(state.animT * 4) * 38 * dt;
      yaw += 0.35 * dt;
    }
  }
  $('wxWarn').style.display = localZone === 'storm' || localZone === 'hurricane' ? 'block' : 'none';
  if (localZone === 'hurricane') $('wxWarn').textContent = '🌀 KASIRGA GİRDABI · ACİL ROTA DIŞINA ÇIK!';else if (localZone === 'storm') $('wxWarn').textContent = '⚡ FIRTINA & YILDIRIM ALANI · ROTAYI TAKİP ET!';
  if (ac.isHeli) {
    if (air) {
      rollVel += (ctrlRoll * ac.rollRate + turbRoll - rollVel * 3.4 - (Math.abs(rawTurn) < 0.01 ? roll * 1.9 : 0)) * dt;
      pitchVel += (ctrlPitch * ac.pitchRate + turbPitch - pitchVel * 3.6 - (Math.abs(rawUp) < 0.01 ? pitch * 0.9 : 0)) * dt;
      yawVel += (Math.sin(roll) * 0.72 + ctrlYaw * 1.35 - yawVel) * Math.min(1, dt * 5.5);
      roll = clamp(roll + rollVel * dt, -0.95, 0.95);
      pitch = clamp(pitch + pitchVel * dt, -0.85, 0.85);
      yaw += yawVel * dt;
      pos.add(V(0, 0, -speed * dt).applyEuler(plane.rotation.set(pitch, yaw, roll)));
      pos.y += (thr * altF - 0.36) * 36 * dt;
    } else {
      rollVel = 0;
      roll += ((onWater ? Math.sin(state.animT * 2.2) * 0.03 + ctrlRoll * 0.08 : 0) - roll) * Math.min(1, dt * 5);
      yawVel += (ctrlRoll * 0.5 + ctrlYaw * 1.1 - yawVel) * Math.min(1, dt * 5);
      yaw += yawVel * dt;
      pitch = clamp(pitch + ctrlPitch * dt * 0.8, 0, 0.22);
      pos.add(V(0, 0, -speed * dt).applyEuler(plane.rotation.set(pitch, yaw, roll)));
      if (thr > 0.40) {
        air = true;
        onWater = false;
        pos.y += 1.5 * dt;
      }
    }
  } else {
    if (air) {
      const auth = clamp(speed / 55, 0.25, 1.2);
      rollVel += (ctrlRoll * ac.rollRate * auth + turbRoll - rollVel * 2.8 - (Math.abs(rawTurn) < 0.01 ? roll * 2.2 : 0)) * dt;
      if (Math.abs(rawTurn) < 0.01 && Math.abs(roll) < 0.015 && Math.abs(rollVel) < 0.05) {
        roll = 0;
        rollVel = 0;
      }
      pitchVel += (ctrlPitch * ac.pitchRate * auth + turbPitch - pitchVel * 3.2) * dt;
      yawVel += (Math.sin(roll) * 0.62 + ctrlYaw * 0.42 - yawVel) * Math.min(1, dt * 4.5);
      roll = clamp(roll + rollVel * dt, -1.4, 1.4);
      pitch = clamp(pitch + pitchVel * dt, -1.2, 1.2);
      yaw += yawVel * dt;
    } else {
      rollVel = 0;
      roll += ((onWater ? Math.sin(state.animT * 2.2) * 0.03 + ctrlRoll * 0.08 : 0) - roll) * Math.min(1, dt * 5);
      yawVel += ((ctrlRoll + ctrlYaw) * (onWater ? 0.8 : 0.65) * clamp(speed / 22) - yawVel) * Math.min(1, dt * 5);
      yaw += yawVel * dt;
      const takeoffSpd = onWater ? ac.waterBonus ? 42 : 52 : 60;
      pitchVel += ((speed > takeoffSpd * 0.92 ? ctrlPitch * 1.1 : -0.7) - pitchVel) * Math.min(1, dt * 5);
      pitch = clamp(pitch + pitchVel * dt, 0, .32);
      if (speed > takeoffSpd && pitch > .05) {
        air = true;
        onWater = false;
      }
    }
    pos.add(V(0, 0, -speed * dt).applyEuler(plane.rotation.set(pitch, yaw, roll)));
    if (air && speed < 55) {
      pos.y -= (55 - speed) * .8 * dt;
      pitchVel -= .45 * dt;
    }
  }
  const ws = waterSurfaceAt(pos.x, pos.z),
    overWater = ws.over,
    wY = ws.y,
    gy = builtPlanes[state.selectedAircraft].gearY;
  if (ac.canDropWater && overWater && pos.y < wY + 18 && state.waterTank < 100) {
    state.waterTank = Math.min(100, state.waterTank + 45 * dt);
    setNote('Su tankı doluyor (%' + Math.round(state.waterTank) + ')', 0.6);
  }
  const g = overWater ? wY + 1.6 : ws.y + gy;
  const gSurf = overWater ? wY : ws.y,
    altAbove = Math.max(0, pos.y - gSurf);
  shadowBlob.position.set(pos.x, gSurf + 0.45, pos.z);
  const sSize = 16 + altAbove * 0.18;
  shadowBlob.scale.set(sSize / 18, sSize / 18, 1);
  shadowBlob.material.opacity = state.dead ? 0 : clamp(0.75 - altAbove / 260, 0, 0.75);
  if (air && !state.dead) {
    const wingAxis = V(1, 0, 0).applyEuler(plane.rotation);
    if (state.smokeMode > 0) {
      const c = SMOKE_COLS[state.smokeMode - 1];
      smokeTrail.push(V(0, 0, 7).applyEuler(plane.rotation).add(pos), wingAxis, c[0], c[1], c[2], true);
    } else smokeTrail.push(pos, wingAxis, 1, 1, 1, false);
    const wsSpan = builtPlanes[state.selectedAircraft].wingSpan || 8;
    const showWing = ac.isJet && speed > 175 || Math.abs(roll) > 0.42 && speed > 65;
    wingTrailL.push(V(-wsSpan, 0.2, 2).applyEuler(plane.rotation).add(pos), wingAxis, 0.92, 0.96, 1.0, showWing);
    wingTrailR.push(V(wsSpan, 0.2, 2).applyEuler(plane.rotation).add(pos), wingAxis, 0.92, 0.96, 1.0, showWing);
  } else {
    const zAxis = V(1, 0, 0);
    smokeTrail.push(pos, zAxis, 1, 1, 1, false);
    wingTrailL.push(pos, zAxis, 1, 1, 1, false);
    wingTrailR.push(pos, zAxis, 1, 1, 1, false);
  }
  if (air) airTime += dt;
  if (!state.dead && pos.y <= g) {
    const sink = air ? ac.isHeli ? (0.36 - thr) * 36 - Math.sin(pitch) * speed * 0.4 : -Math.sin(pitch) * speed + Math.max(0, 55 - speed) * .8 : 0,
      announce = airTime > 1; // kalkışta yere bir an değmek iniş sayılmasın
    const maxSink = ac.waterBonus ? 24 : 16;
    if (overWater) {
      if (air && (sink > maxSink || Math.abs(roll) > .48)) {
        pos.y = wY + 1.0;
        spawnSpray(pos.x, wY, pos.z, 0, 20, 0, 40);
        triggerCrash('Suya sert çakıldın!');
      } else {
        if (air && announce) {
          setNote('Su inişi başarılı!', 4);
          Sound.splash();
          spawnSpray(pos.x, wY, pos.z, 0, 12, 0, 28);
        }
        air = false;
        airTime = 0;
        onWater = true;
        pitch = Math.max(0, pitch);
        pos.y = g;
      }
    } else {
      onWater = false;
      // Kaza ölçütü zemine göre yaklaşma hızı, yatış ve eğimdir; zeminin deniz seviyesinden yüksekliği değil.
      const [gx, gz] = groundSlope(pos.x, pos.z),
        closing = sink - (Math.sin(yaw) * gx + Math.cos(yaw) * gz) * Math.cos(pitch) * speed,
        maxSlope = ac.isHeli ? 0.35 : 0.16;
      if (air && (closing > 15 || Math.abs(roll) > .38 || Math.hypot(gx, gz) > maxSlope)) {
        pos.y = g;
        triggerCrash('Sert çakıldın!');
      } else {
        if (air && announce) {
          state.lastTouchSink = Math.max(0, closing);
          setNote(`İniş başarılı! Dikey hız ${state.lastTouchSink.toFixed(1)} m/s`, 4);
          Sound.touch();
        }
        air = false;
        airTime = 0;
        pitch = Math.max(0, pitch);
        pos.y = g;
      }
    }
  } else if (!air) {
    if (ac.isHeli) {
      if (thr > 0.40) {
        air = true;
        onWater = false;
      } else pos.y = g;
    } else {
      const takeoffSpd = onWater ? ac.waterBonus ? 42 : 52 : 60;
      if (speed > takeoffSpd && pitch > .05) {
        air = true;
        onWater = false;
      } else pos.y = g;
    }
  }
  if (noteTimer > 0) {
    noteTimer -= dt;
    if (noteTimer <= 0) {
      noteTimer = 0;
      state.note = '';
    }
  }
  const altM = Math.max(0, pos.y - gy),
    isStall = air && !ac.isHeli && speed < 55,
    nearCeil = air && altF < 0.5,
    warnEl = $('stallWarn');
  if (nearCeil) {
    warnEl.textContent = `⚠ SERVİS TAVANI (${Math.round(altM)} m)`;
    warnEl.style.display = 'block';
    Sound.stall(nowMs);
  } else if (isStall) {
    warnEl.textContent = '⚠ DÜŞÜK HIZ · STALL!';
    warnEl.style.display = 'block';
    Sound.stall(nowMs);
  } else warnEl.style.display = 'none';
  const targetGear = air && pos.y > g + 14 ? 1 : 0;
  gearRetract += (targetGear - gearRetract) * Math.min(1, dt * 4);
  applyGear(activeGears);
  if (solids.some(s => Math.abs(pos.x - s[0]) < s[2] + 4 && Math.abs(pos.z - s[1]) < s[3] + 4 && pos.y < s[4] + 2)) triggerCrash('Binaya veya kuleye çarptın!');
  if (!state.dead) {
    const cgx = Math.floor(pos.x / TREE_CELL),
      cgz = Math.floor(pos.z / TREE_CELL);
    for (let ox = -1; ox <= 1 && !state.dead; ox++) for (let oz = -1; oz <= 1 && !state.dead; oz++) {
      const bucket = treeGrid.get(cgx + ox + ',' + (cgz + oz));
      if (!bucket) continue;
      for (const tc of bucket) {
        if (pos.y < tc.topY && Math.hypot(pos.x - tc.x, pos.z - tc.z) < tc.r + 2.8) {
          triggerCrash('Ağaca çarptın!');
          break;
        }
      }
    }
  }
  if (Math.max(Math.abs(pos.x), Math.abs(pos.z)) > HALF - 600) {
    pos.x = clamp(pos.x, -HALF + 600, HALF - 600);
    pos.z = clamp(pos.z, -HALF + 600, HALF - 600);
    yaw += Math.PI * dt * .5;
    setNote('Harita sınırı: geri dön!', 1.5);
  }
}
export { air, camLookSmooth, camPosSmooth, ctrlPitch, ctrlRoll, dropWaterAction, fly, onWater, pitch, pos, reset, roll, setNote, speed, thr, yaw };
