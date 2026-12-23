// Klavye, fare ve dokunmatik girdi.
import { state } from "../core/state.js";
import { $ } from "../core/engine.js";
import { dropWaterAction, setNote } from "../game/flight.js";
import { openMenu } from "../game/session.js";
import { applySeason, applyWeather } from "../world/atmosphere.js";
import { bigMapOpen, toggleBigMap } from "./map.js";

const keys = {};
function press(k) {
  if (k === 'Escape') {
    if (bigMapOpen) {
      toggleBigMap(false);
      return;
    }
    if (!state.inMenu) {
      openMenu();
      return;
    }
  }
  if (k === 'KeyM') {
    if (!state.inMenu) toggleBigMap();
    return;
  }
  if (state.inMenu || bigMapOpen) return;
  if (k === 'KeyR') {
    $('btnReset').click();
    return;
  }
  if (state.missionEnded) return;
  if (k === 'KeyP') {
    if (state.dead) return;
    state.paused = !state.paused;
    setNote(state.paused ? '⏸ DURAKLATILDI (P ile devam)' : '', state.paused ? 0 : 0.01);
    return;
  }
  if (state.paused) return;
  if (k === 'KeyC') {
    state.camMode = (state.camMode + 1) % 3;
    state.fpsLookX = state.fpsLookY = 0;
  }
  if (k === 'KeyF') {
    state.camMode = state.camMode === 1 ? 0 : 1;
    state.fpsLookX = state.fpsLookY = 0;
  }
  if (k === 'KeyN') state.time = (state.time + 3) % 24;
  if (k === 'KeyT') {
    state.rate = state.rate === 1 ? 10 : state.rate === 10 ? 0 : 1;
  }
  if (k === 'KeyV') {
    applySeason((state.currentSeason + 1) % 4);
  }
  if (k === 'KeyH') {
    applyWeather((state.currentWeather + 1) % 4);
  }
  if (k === 'KeyL') {
    state.planeLightsOn = !state.planeLightsOn;
  }
  if (k === 'KeyG') {
    $('btnSmoke').click();
  }
  if (k === 'Space') {
    dropWaterAction();
  }
}
addEventListener('keydown', e => {
  // Uçuşta sayfa kaymasın; menü ve pencerelerde ise klavye ile gezinme çalışsın
  const inDialog = e.target.closest?.('.overlay, #deadOverlay, #bigMapModal');
  if (!inDialog && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
  if (!e.repeat) press(e.code);
  keys[e.code] = true;
});
addEventListener('keyup', e => keys[e.code] = false);
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});
addEventListener('mousemove', e => {
  if (state.inMenu || state.camMode !== 1 || bigMapOpen) return;
  const nx = (e.clientX / innerWidth - 0.5) * 2,
    ny = (e.clientY / innerHeight - 0.5) * 2;
  state.fpsLookX = -nx * 0.95;
  state.fpsLookY = -ny * 0.45;
});
document.querySelectorAll('[data-k]').forEach(b => {
  const k = b.dataset.k;
  b.onpointerdown = e => {
    e.preventDefault();
    if ('once' in b.dataset) press(k);else keys[k] = true;
  };
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys[k] = false;
});
const axis = (a, b) => (keys[a] ? 1 : 0) - (keys[b] ? 1 : 0);
export { axis, keys };
