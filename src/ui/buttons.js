// HUD ve menü butonlarının bağlanması.
import { state } from "../core/state.js";
import { $, toggleFullscreen } from "../core/engine.js";
import { Sound } from "../core/audio.js";
import { CITIES_DATA } from "../world/data.js";
import { generateWeatherZones } from "../world/weather.js";
import { MISSIONS } from "../game/missions.js";
import { computeSafeRoute, navTargetCity, setNavTarget } from "../game/navigation.js";
import { dropWaterAction, pos, reset, setNote } from "../game/flight.js";
import { openMenu, startCareerFlight, startGame } from "../game/session.js";
import { drawBigMap, toggleBigMap } from "./map.js";

$('btnFree').onclick = () => startGame(-1);
$('btnMenu').onclick = openMenu;
$('btnBackMenu').onclick = openMenu;
$('btnFs').onclick = toggleFullscreen;
$('btnMenuFs').onclick = toggleFullscreen;
$('btnBigMap').onclick = () => toggleBigMap();
$('map').onclick = () => toggleBigMap();
$('btnCloseBigMap').onclick = () => toggleBigMap(false);
$('btnClearNav').onclick = () => {
  setNavTarget(null);
  drawBigMap();
};
$('btnRefreshWx').onclick = () => {
  generateWeatherZones();
  if (navTargetCity) computeSafeRoute(pos.x, pos.z, navTargetCity.ax, navTargetCity.az);
  drawBigMap();
};
$('btnFps').onclick = () => {
  if (!state.inMenu) {
    state.camMode = state.camMode === 1 ? 0 : 1;
    state.fpsLookX = state.fpsLookY = 0;
    focus();
  }
};
$('btnSmoke').onclick = () => {
  state.smokeMode = (state.smokeMode + 1) % 5;
  $('btnSmoke').classList.toggle('on', state.smokeMode > 0);
  if (!state.paused) setNote(state.smokeMode ? 'Akrobasi Dumanı Açık' : 'Akrobasi Dumanı Kapalı', 2);
};
$('btnDrop').onclick = () => dropWaterAction();
$('btnMute').onclick = () => Sound.toggle();
$('btnMenuMute').onclick = () => Sound.toggle();
$('btnReset').onclick = () => {
  if (state.activeContract) startCareerFlight(state.activeContract.fromCity, state.activeContract.toCity, state.activeContract.cargoKg, state.activeContract.pax, state.activeContract.reward, state.activeContract.distKm);else if (state.currentMission) startGame(MISSIONS.indexOf(state.currentMission));else if (state.missionEnded) openMenu();else reset(CITIES_DATA[state.startCityIdx]);
};
$('btnDeadReset').onclick = () => {
  $('deadOverlay').style.display = 'none';
  $('btnReset').click();
};
$('btnDeadMenu').onclick = openMenu;
$('btnRetry').onclick = () => {
  $('resultModal').style.display = 'none';
  $('btnReset').click();
};
$('btnNext').onclick = () => {
  const i = MISSIONS.indexOf(state.currentMission);
  if (i >= 0 && i + 1 < MISSIONS.length) startGame(i + 1);
};
