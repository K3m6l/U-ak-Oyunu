// Gün döngüsü (sky) ve mevsim/hava durumunu sahneye uygulama.
import { state } from "../core/state.js";
import { C, S, T, V, windUniform } from "../core/engine.js";
import { clamp } from "../core/math.js";
import { SEASONS, WEATHERS, paintGround } from "./terrain.js";
import { waterUniforms } from "./water.js";
import { lamp } from "./roads.js";
import { cityBeaconMesh, cityMat, glassCityMat, roadRedMesh, streetMesh } from "./cities.js";
import { accentCrowns, accentMesh, birchCrowns, birchMesh, broadCrowns, broadMesh, bushMesh, bushes, cypressCrowns, cypressMesh, grassMesh, grassTufts, palmCrowns, palmMesh, pineCrowns, pineMesh } from "./vegetation.js";
import { amb, cloudMat, moon, skyDome, skyUniforms, starMat, stars, sun, sunBall } from "./sky.js";
import { planeGlow } from "../aircraft/fleet.js";
import { localZone } from "../game/storms.js";
import { pos } from "../game/flight.js";

function applySeason(sIdx) {
  state.currentSeason = sIdx;
  const sn = SEASONS[sIdx];
  paintGround(sIdx);
  day.set(sn.skyDay);
  for (let i = 0; i < pineCrowns.length; i++) pineMesh.setColorAt(i, C.set(sn.pine[i % sn.pine.length]));
  if (pineMesh.instanceColor) pineMesh.instanceColor.needsUpdate = true;
  for (let i = 0; i < broadCrowns.length; i++) broadMesh.setColorAt(i, C.set(sn.broad[i % sn.broad.length]));
  if (broadMesh.instanceColor) broadMesh.instanceColor.needsUpdate = true;
  if (birchMesh) {
    for (let i = 0; i < birchCrowns.length; i++) birchMesh.setColorAt(i, C.set(sn.birch[i % sn.birch.length]));
    if (birchMesh.instanceColor) birchMesh.instanceColor.needsUpdate = true;
  }
  if (accentMesh) {
    for (let i = 0; i < accentCrowns.length; i++) accentMesh.setColorAt(i, C.set(sn.accent[i % sn.accent.length]));
    if (accentMesh.instanceColor) accentMesh.instanceColor.needsUpdate = true;
  }
  if (bushMesh) {
    for (let i = 0; i < bushes.length; i++) bushMesh.setColorAt(i, C.set(sn.bush[i % sn.bush.length]));
    if (bushMesh.instanceColor) bushMesh.instanceColor.needsUpdate = true;
  }
  for (let i = 0; i < cypressCrowns.length; i++) cypressMesh.setColorAt(i, C.set(sn.cypress[i % sn.cypress.length]));
  if (cypressMesh.instanceColor) cypressMesh.instanceColor.needsUpdate = true;
  for (let i = 0; i < palmCrowns.length; i++) palmMesh.setColorAt(i, C.set(sn.palm[i % sn.palm.length]));
  if (palmMesh.instanceColor) palmMesh.instanceColor.needsUpdate = true;
  for (let i = 0; i < grassTufts.length; i++) grassMesh.setColorAt(i, C.set(sn.grass[i % sn.grass.length]));
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  document.querySelectorAll('#seasonList .pcard').forEach((el, i) => el.classList.toggle('active', i === sIdx));
}
function applyWeather(wIdx) {
  state.currentWeather = wIdx;
  const w = WEATHERS[wIdx];
  S.fog.near = w.fogNear;
  S.fog.far = w.fogFar;
  waterUniforms.uFogNear.value = w.fogNear;
  waterUniforms.uFogFar.value = w.fogFar;
  windUniform.uWind.value = w.storm ? 2.3 : w.rain ? 1.5 : 1.0;
  document.querySelectorAll('#weatherList .pcard').forEach((el, i) => el.classList.toggle('active', i === wIdx));
}

/* gökyüzü */

const day = new T.Color(0x8fc4f0),
  zenDay = new T.Color(0x2d74c8),
  zenDusk = new T.Color(0x2e2554),
  dusk = new T.Color(0xf5844a),
  night = new T.Color(0x071022);
const _horCol = new T.Color(),
  _zenCol = new T.Color(),
  _sunCol = new T.Color();
function sky() {
  const w = WEATHERS[state.currentWeather];
  const a = (state.time - 6) / 24 * Math.PI * 2,
    e = Math.sin(a),
    d = clamp((e + .16) * 2.1),
    set = clamp(1 - Math.abs(e - .03) * 3.6);
  _horCol.copy(night).lerp(day, d).lerp(dusk, set * .82);
  _zenCol.copy(night).lerp(zenDay, d).lerp(zenDusk, set * .65);
  if (w.storm || localZone === 'storm' || localZone === 'hurricane') {
    _horCol.lerp(new T.Color(0x26313d), 0.58);
    _zenCol.lerp(new T.Color(0x161e28), 0.62);
  } else if (w.rain) {
    _horCol.lerp(new T.Color(0x6c7c8c), 0.42);
    _zenCol.lerp(new T.Color(0x4b5c6e), 0.45);
  }
  S.background.copy(_horCol);
  S.fog.color.copy(_horCol);
  const dir = V(Math.cos(a), e, .32).normalize();
  skyDome.position.copy(pos);
  skyUniforms.uSunDir.value.copy(dir);
  skyUniforms.uZenith.value.copy(_zenCol);
  skyUniforms.uHorizon.value.copy(_horCol);
  skyUniforms.uSunset.value = set * (w.rain ? 0.35 : 1.0);
  skyUniforms.uDay.value = d;
  sunBall.position.copy(pos).addScaledVector(dir, 34000);
  moon.position.copy(pos).addScaledVector(dir, -34000);
  stars.position.copy(pos);
  sun.position.copy(e > -.05 ? dir : dir.clone().negate());
  sun.intensity = (e > -.05 ? .22 + .92 * d : .22) * (w.storm || localZone === 'storm' ? 0.55 : 1.0);
  _sunCol.set(0xffffff).lerp(new T.Color(0xff944d), set * 0.85);
  if (e <= -.05) _sunCol.set(0x7d94e8);
  sun.color.copy(_sunCol);
  amb.intensity = .24 + .48 * d;
  starMat.opacity = clamp(1 - d * 1.15, 0, 1);
  cityMat.emissiveIntensity = (1 - d) * 1.45;
  glassCityMat.emissiveIntensity = (1 - d) * 1.55;
  lamp.color.set(d < .65 ? 0xffe08a : 0x777766);
  streetMesh.visible = d < .7;
  roadRedMesh.visible = d < .75;
  cityBeaconMesh.visible = d < .75;
  planeGlow.intensity = state.planeLightsOn ? 0.4 + (1 - d) * 1.8 : 0;
  cloudMat.opacity = (0.45 + 0.45 * d) * w.cloudOp;
  waterUniforms.uSunDir.value.copy(dir);
  waterUniforms.uSunColor.value.copy(_sunCol);
  waterUniforms.uSkyColor.value.copy(_zenCol);
  waterUniforms.uHorizonColor.value.copy(_horCol);
  waterUniforms.uFogColor.value.copy(S.fog.color);
  waterUniforms.uDayFactor.value = d;
  waterUniforms.uSunset.value = set;
}

/* --- HARİTA ÇİZİMİ (MİNİ RADAR + BÜYÜK M HARİTASI) --- */
export { applySeason, applyWeather, sky };
