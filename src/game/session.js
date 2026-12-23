// Oyun oturumu: menüye dönüş, görev/kontrat/serbest uçuş başlatma.
import { state } from "../core/state.js";
import { $ } from "../core/engine.js";
import { Sound } from "../core/audio.js";
import { CITIES_DATA } from "../world/data.js";
import { AIRCRAFT } from "../aircraft/catalog.js";
import { showPlaneModel } from "../aircraft/fleet.js";
import { career, ownedIndex } from "./career.js";
import { MISSIONS, buildMissionRings } from "./missions.js";
import { setNavTarget } from "./navigation.js";
import { reset, setNote } from "./flight.js";
import { renderMenu } from "../ui/menu.js";
import { keys } from "../ui/input.js";
import { toggleBigMap } from "../ui/map.js";

// Yangın görevi için ödünç verilen deniz uçağından önceki uçak (ödünç yoksa null)
let loanFrom = null;
function returnLoan() {
  if (loanFrom !== null) state.selectedAircraft = loanFrom;
  loanFrom = null;
}
function showResult(win, title, desc) {
  state.missionEnded = true;
  $('resTitle').textContent = title;
  $('resTitle').style.color = win ? '#3fe07f' : '#ff5a4d';
  $('resDesc').textContent = desc;
  const curIdx = state.currentMission ? MISSIONS.indexOf(state.currentMission) : -1;
  $('btnNext').style.display = win && curIdx >= 0 && curIdx + 1 < MISSIONS.length ? 'inline-block' : 'none';
  $('btnRetry').style.display = state.currentMission ? 'inline-block' : 'none'; // teslim edilen kontrat tekrarlanamaz
  $('deadOverlay').style.display = 'none';
  $('resultModal').style.display = 'flex';
  if (win) Sound.win();
}
function openMenu() {
  toggleBigMap(false);
  returnLoan();
  if (!career.unlocked.includes(AIRCRAFT[state.selectedAircraft].id)) state.selectedAircraft = ownedIndex();
  state.previewAircraft = state.selectedAircraft;
  state.paused = false;
  state.inMenu = true;
  state.missionEnded = false;
  state.currentMission = null;
  state.activeContract = null;
  setNavTarget(null);
  buildMissionRings();
  reset(CITIES_DATA[state.startCityIdx]);
  showPlaneModel(state.previewAircraft);
  $('menu').style.display = 'flex';
  $('resultModal').style.display = 'none';
  $('deadOverlay').style.display = 'none';
  $('hud').style.display = 'none';
  $('mapWrap').style.display = 'none';
  $('missionBox').style.display = 'none';
  $('fpsHud').style.display = 'none';
  $('stallWarn').style.display = 'none';
  $('wxWarn').style.display = 'none';
  $('msg').textContent = '';
  for (const k in keys) keys[k] = false;
  renderMenu();
}
function enterFlightUI(hasMissionBox, hasWaterBar) {
  Sound.init();
  Sound.resume();
  state.inMenu = false;
  state.missionEnded = false;
  showPlaneModel(state.selectedAircraft);
  $('menu').style.display = 'none';
  $('resultModal').style.display = 'none';
  $('hud').style.display = 'block';
  $('mapWrap').style.display = 'block';
  $('missionBox').style.display = hasMissionBox ? 'block' : 'none';
  $('waterBarWrap').style.display = hasWaterBar ? 'block' : 'none';
  buildMissionRings();
  focus();
}
function startCareerFlight(fromC, toC, cargoKg, pax, reward, distKm) {
  state.activeContract = {
    fromCity: fromC,
    toCity: toC,
    cargoKg,
    pax,
    reward,
    distKm
  };
  state.currentMission = null;
  reset(fromC);
  setNavTarget(toC);
  enterFlightUI(true, false);
  setNote(`Yük yüklendi! M harfiyle rotayı gör, fırtınalardan kaçarak ${toC.name} pistine in.`, 7);
}
function startGame(missionIdx) {
  state.activeContract = null;
  returnLoan();
  if (missionIdx >= 0 && MISSIONS[missionIdx].isFire && !AIRCRAFT[state.selectedAircraft].canDropWater) {
    loanFrom = state.selectedAircraft;
    state.selectedAircraft = AIRCRAFT.findIndex(a => a.id === 'seaplane'); // sadece bu görev için ödünç
  }
  state.currentMission = missionIdx >= 0 ? MISSIONS[missionIdx] : null;
  state.wpIndex = 0;
  state.missionTime = state.currentMission ? state.currentMission.timeLimit : 0;
  const spawnC = missionIdx >= 0 ? CITIES_DATA[0] : CITIES_DATA[state.startCityIdx];
  reset(spawnC);
  setNavTarget(null);
  enterFlightUI(!!state.currentMission, !!(state.currentMission && state.currentMission.isFire));
}
export { openMenu, showResult, startCareerFlight, startGame };
