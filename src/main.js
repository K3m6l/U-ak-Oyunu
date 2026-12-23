// Oyun döngüsü: her karede fiziği, görevleri, efektleri günceller ve sahneyi çizer.
import "./style.css";
import { state } from "./core/state.js";
import { $, R, S, T, V, cam, windUniform } from "./core/engine.js";
import { clamp } from "./core/math.js";
import { Sound } from "./core/audio.js";
import "./core/materials.js";
import { CITIES_DATA, HALF } from "./world/data.js";
import { SEASONS, WEATHERS } from "./world/terrain.js";
import { waterSurfaceAt, waterUniforms } from "./world/water.js";
import { updateTraffic } from "./world/roads.js";
import "./world/collision.js";
import { beacons, rabbitLights, radars, windsocks } from "./world/airports.js";
import "./world/cities.js";
import { windmills } from "./world/farms.js";
import "./world/vegetation.js";
import { balloons, lighthouseBeam } from "./world/landmarks.js";
import { FIRE_LOC } from "./world/fire.js";
import { weatherZones } from "./world/weather.js";
import { RAIN_N, SNOW_N, rainGeo, rainPos, rainPts, snowGeo, snowPos, snowPts } from "./world/precipitation.js";
import { cloudMesh, cloudMesh2 } from "./world/sky.js";
import "./aircraft/geometry.js";
import "./aircraft/models.js";
import { AIRCRAFT } from "./aircraft/catalog.js";
import { activeBlurs, activeBurners, activeProps, activeRotors, activeStrobes, activeTailRotors, activeTilts, builtPlanes, plane } from "./aircraft/fleet.js";
import { fpsCockpit, fpsHorizon3d, fpsStick, fpsThrottle } from "./aircraft/cockpit.js";
import { smokeTrail, updateSpray, wingTrailL, wingTrailR } from "./fx/particles.js";
import { career, ownedIndex } from "./game/career.js";
import { updateMission } from "./game/missions.js";
import "./game/contracts.js";
import { computeSafeRoute, navTargetCity, navWaypoints } from "./game/navigation.js";
import { localZone, updateWeatherZones } from "./game/storms.js";
import { updateCrashPhysics } from "./game/crash.js";
import { air, camLookSmooth, camPosSmooth, ctrlPitch, ctrlRoll, fly, onWater, pitch, pos, reset, roll, speed, thr, yaw } from "./game/flight.js";
import "./game/session.js";
import { applySeason, applyWeather, sky } from "./world/atmosphere.js";
import { renderMenu, selectAircraft } from "./ui/menu.js";
import { M, base, bigMapOpen, drawBigMap, mc } from "./ui/map.js";
import "./ui/buttons.js";
import "./ui/input.js";
import * as sessionModule from './game/session.js';
import * as mathModule from './core/math.js';

state.selectedAircraft = ownedIndex();
reset(CITIES_DATA[0]);
selectAircraft(state.selectedAircraft, true);
applySeason(state.currentSeason);
applyWeather(state.currentWeather);
renderMenu();
let last = performance.now(),
  routeRecalcT = 0;
// Parçacığı, oyuncuyla birlikte hareket eden kutunun içinde tutar (bir kenardan çıkan karşıdan girer)
const wrapAxis = (v, min, span) => v - Math.floor((v - min) / span) * span;
function wrapAround(arr, n, size, below, tall) {
  for (let i = 0; i < n; i++) {
    arr[i * 3] = wrapAxis(arr[i * 3], pos.x - size / 2, size);
    arr[i * 3 + 1] = wrapAxis(arr[i * 3 + 1], pos.y - below, tall);
    arr[i * 3 + 2] = wrapAxis(arr[i * 3 + 2], pos.z - size / 2, size);
  }
}
function loop(now) {
  const dt = state.paused ? 0 : clamp((now - last) / 1000, 0, .05); // duraklatınca saat ve trafik de durur
  last = now;
  state.animT += dt;
  state.time = (state.time + dt * state.rate / 20) % 24;
  windUniform.uTime.value = state.animT;
  const frozen = state.paused || bigMapOpen;
  if (!state.paused) updateWeatherZones(dt);
  fly(dt, now);
  if (!frozen) updateMission(dt);
  updateSpray(dt);
  wingTrailL.update(dt);
  wingTrailR.update(dt);
  smokeTrail.update(dt);
  updateCrashPhysics(dt);
  updateTraffic(dt);
  if (navTargetCity && !state.inMenu) {
    routeRecalcT += dt;
    if (routeRecalcT > 3.0) {
      routeRecalcT = 0;
      computeSafeRoute(pos.x, pos.z, navTargetCity.ax, navTargetCity.az);
    }
  }
  Sound.update(thr, speed, !!AIRCRAFT[state.selectedAircraft].isHeli, !!AIRCRAFT[state.selectedAircraft].isJet, !state.inMenu && !state.dead && !state.missionEnded && !frozen);
  for (const rad of radars) rad.rotation.y += dt * 1.8;
  for (const wm of windmills) wm.rotation.z += dt * 2.4;
  for (const ws of windsocks) ws.rotation.y = Math.sin(state.animT * 0.7) * 0.25;
  lighthouseBeam.rotation.y += dt * 1.3;
  for (const bl of balloons) {
    bl.g.position.y = bl.by + Math.sin(state.animT * 0.5 + bl.ph) * 16;
    bl.g.rotation.y += dt * 0.08;
  }
  const bOn = Math.sin(state.animT * 5) > 0.4;
  for (const b of beacons) b.visible = bOn;
  const rStep = Math.floor(state.animT * 10) % 8;
  for (const rl of rabbitLights) rl.m.visible = rl.i === rStep;
  cloudMesh.position.x = cloudMesh2.position.x = state.animT * 14 % 4000 - 2000;
  const showSnow = SEASONS[state.currentSeason].snow || localZone === 'snow' || Math.hypot(pos.x - 16500, pos.z - 1400) < 3400;
  snowPts.visible = showSnow;
  if (showSnow) {
    for (let i = 0; i < SNOW_N; i++) {
      snowPos[i * 3 + 1] -= 28 * dt;
      snowPos[i * 3] += Math.sin(state.animT + i) * 6 * dt;
    }
    wrapAround(snowPos, SNOW_N, 700, 80, 320);
    snowGeo.attributes.position.needsUpdate = true;
  }
  const showRain = WEATHERS[state.currentWeather].rain || localZone === 'storm' || localZone === 'hurricane';
  rainPts.visible = showRain;
  if (showRain) {
    for (let i = 0; i < RAIN_N; i++) {
      rainPos[i * 3 + 1] -= 195 * dt;
      rainPos[i * 3] -= 22 * dt;
    }
    wrapAround(rainPos, RAIN_N, 520, 60, 280);
    rainGeo.attributes.position.needsUpdate = true;
  }
  plane.position.copy(pos);
  plane.rotation.set(pitch, yaw, roll);
  const isFps = !state.inMenu && state.camMode === 1 && !state.dead;
  const visIdx = state.inMenu ? state.previewAircraft : state.selectedAircraft;
  builtPlanes.forEach((m, i) => m.g.visible = i === visIdx && !isFps && !state.dead);
  fpsCockpit.visible = isFps;
  plane.visible = true;
  if (isFps) {
    fpsHorizon3d.rotation.z = -roll;
    fpsHorizon3d.position.y = -0.38 - clamp(pitch * 0.14, -0.12, 0.12); // burun yukarı → ufuk aşağı
    fpsStick.rotation.x = -ctrlPitch * 0.35;
    fpsStick.rotation.z = -ctrlRoll * 0.35;
    fpsThrottle.rotation.x = -thr * 0.55;
  }
  if (!state.dead) {
    const pSpd = (state.inMenu ? 10 : 2 + thr * 48) * dt;
    for (const p of activeProps) p.rotation.z += pSpd;
    for (const r of activeRotors) r.rotation.y += pSpd * 0.9;
    for (const tr of activeTailRotors) tr.rotation.x += pSpd * 1.3;
    const tiltTarget = state.inMenu ? -0.35 : air ? -clamp(speed / 85, 0, 1) * Math.PI / 2 : 0;
    for (const tl of activeTilts) tl.rotation.x += (tiltTarget - tl.rotation.x) * Math.min(1, dt * 3.5);
  }
  for (const bm of activeBlurs) bm.opacity = state.dead || state.inMenu ? 0 : clamp(thr * 0.42, 0, 0.42);
  for (const stb of activeStrobes) stb.visible = !state.dead && Math.sin(state.animT * 9) > 0.82;
  for (const brn of activeBurners) {
    brn.visible = !state.dead && !state.inMenu && thr > 0.12;
    const sc = 0.35 + thr * 1.15 + Math.sin(state.animT * 45) * 0.09;
    brn.scale.set(0.8 + thr * 0.4, 0.8 + thr * 0.4, sc);
  }
  const targetFov = state.inMenu ? 60 : 65 + clamp(speed / 350, 0, 1) * 16;
  if (Math.abs(cam.fov - targetFov) > 0.1) {
    cam.fov += (targetFov - cam.fov) * Math.min(1, dt * 4);
    cam.updateProjectionMatrix();
  }
  if (state.inMenu) {
    const oa = state.animT * 0.35,
      cd = AIRCRAFT[state.previewAircraft].camDist;
    cam.position.set(pos.x + Math.sin(oa) * cd, pos.y + cd * 0.32, pos.z + Math.cos(oa) * cd);
    cam.lookAt(pos.x, pos.y + 1.5, pos.z);
  } else {
    const cd = AIRCRAFT[state.selectedAircraft].camDist;
    // FPS'te de takip kamerasının yeri hesaplanır; çıkışta kamera uzaktan uçarak gelmesin
    const off = state.camMode === 2 ? V(cd * 1.7, cd * 0.52, cd * 0.3) : V(0, cd * 0.26, cd);
    off.applyEuler(new T.Euler(pitch * .45, yaw, roll * 0.18, 'YXZ'));
    const targetCamPos = pos.clone().add(off);
    if (state.camMode === 1 && !state.dead) {
      const eye = V(0, 1.48, -1.55).applyEuler(plane.rotation);
      cam.position.copy(pos).add(eye);
      const qLook = new T.Quaternion().setFromEuler(new T.Euler(state.fpsLookY, state.fpsLookX, 0, 'YXZ'));
      cam.quaternion.copy(plane.quaternion).multiply(qLook);
      camPosSmooth.copy(targetCamPos);
      camLookSmooth.copy(pos);
    } else {
      const cws = waterSurfaceAt(targetCamPos.x, targetCamPos.z);
      targetCamPos.y = Math.max(targetCamPos.y, cws.y + 3);
      camPosSmooth.lerp(targetCamPos, Math.min(1, dt * 8.5));
      camLookSmooth.lerp(pos, Math.min(1, dt * 11));
      cam.position.copy(camPosSmooth);
      if (state.shake > 0) cam.position.add(V((Math.random() - .5) * state.shake * 3.5, (Math.random() - .5) * state.shake * 3.5, (Math.random() - .5) * state.shake * 3.5));
      cam.lookAt(camLookSmooth);
    }
  }
  waterUniforms.uTime.value = state.animT;
  waterUniforms.uCamPos.value.copy(cam.position);
  waterUniforms.uWind.value = windUniform.uWind.value;
  sky();
  R.render(S, cam);
  if (!state.inMenu) {
    const hh = state.time | 0,
      mm = state.time % 1 * 60 | 0;
    const statusTag = state.dead ? ' · 💥 Kaza' : onWater ? ' · 🌊 Suda' : air ? ' · ✈️ Havada' : ' · 🛞 Pistte';
    const deg = (Math.round(-yaw * 180 / Math.PI) % 360 + 360) % 360;
    const dirs = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
    const dirTxt = dirs[Math.round(deg / 45) % 8];
    const navTxt = navTargetCity ? `<br>Nav: <b style="color:#22d3ee">${navTargetCity.name} (${(Math.hypot(pos.x - navTargetCity.ax, pos.z - navTargetCity.az) / 1000).toFixed(1)} km)</b>` : '';
    $('hudText').innerHTML = `<b>${AIRCRAFT[state.selectedAircraft].name}</b><br>Bakiye: <b style="color:#6ee7b7">${career.money.toLocaleString('tr-TR')} ₺</b><br>Hız: <b>${Math.round(speed * 3.6)}</b> km/sa${statusTag}<br>İrtifa: <b>${Math.max(0, Math.round(pos.y - builtPlanes[state.selectedAircraft].gearY))}</b> m · Gaz: <b>%${Math.round(thr * 100)}</b><br>Saat: <b>${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}</b>${navTxt}`;
    $('hdgBadge').textContent = `${dirTxt} · ${String(deg).padStart(3, '0')}°`;
    $('fpsHud').style.display = isFps ? 'block' : 'none';
    if (isFps) {
      $('fpsHorizon').style.transform = `translate(-50%,-50%) translateY(${clamp(pitch * 95, -75, 75)}px) rotate(${roll}rad)`;
      $('fpsSpd').textContent = `${Math.round(speed * 3.6)} km/sa`;
      $('fpsAlt').textContent = `${Math.max(0, Math.round(pos.y - builtPlanes[state.selectedAircraft].gearY))} m`;
      $('fpsHdg').textContent = `HDG ${String(deg).padStart(3, '0')}° · ${dirTxt}`;
    }
    $('msg').textContent = state.note;
    mc.drawImage(base, 0, 0);
    for (const w of weatherZones) {
      mc.fillStyle = w.type === 'storm' ? 'rgba(239,68,68,0.35)' : w.type === 'hurricane' ? 'rgba(249,115,22,0.42)' : 'rgba(56,189,248,0.30)';
      mc.beginPath();
      mc.arc(M(w.x), M(w.z), Math.max(4, w.r / (HALF * 2) * 240), 0, 7);
      mc.fill();
    }
    if (navWaypoints.length) {
      mc.strokeStyle = '#22d3ee';
      mc.lineWidth = 2;
      mc.beginPath();
      mc.moveTo(M(pos.x), M(pos.z));
      for (const wp of navWaypoints) mc.lineTo(M(wp.x), M(wp.z));
      mc.stroke();
    }
    if (state.currentMission && state.currentMission.isFire) {
      mc.fillStyle = '#ff4422';
      mc.beginPath();
      mc.arc(M(FIRE_LOC.x), M(FIRE_LOC.z), 6, 0, 7);
      mc.fill();
    } else if (state.currentMission && state.wpIndex < state.currentMission.pts.length) {
      const pt = state.currentMission.pts[state.wpIndex];
      mc.strokeStyle = '#ffd35a';
      mc.lineWidth = 2;
      mc.beginPath();
      mc.arc(M(pt.x), M(pt.z), 6, 0, 7);
      mc.stroke();
    }
    mc.save();
    mc.translate(M(pos.x), M(pos.z));
    mc.rotate(-yaw);
    mc.fillStyle = '#ff3b30';
    mc.beginPath();
    mc.moveTo(0, -10);
    mc.lineTo(6, 7);
    mc.lineTo(-6, 7);
    mc.fill();
    mc.restore();
    if (bigMapOpen) drawBigMap();
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Hata ayıklama kancası: tarayıcı konsolunda __game.state ile oyunun anlık durumuna bakılabilir.
window.__game = { state, scene: S, modules: { session: sessionModule, math: mathModule } };
