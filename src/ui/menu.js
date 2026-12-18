// Ana menü: hangar/mağaza, kontrat listesi, görev listesi.
import { state } from "../core/state.js";
import { $ } from "../core/engine.js";
import { Sound } from "../core/audio.js";
import { CITIES_DATA } from "../world/data.js";
import { SEASONS, WEATHERS } from "../world/terrain.js";
import { AIRCRAFT } from "../aircraft/catalog.js";
import { showPlaneModel } from "../aircraft/fleet.js";
import { career, setActivePlane } from "../game/career.js";
import { MISSIONS } from "../game/missions.js";
import { buildContracts } from "../game/contracts.js";
import { reset } from "../game/flight.js";
import { startGame } from "../game/session.js";
import { applySeason, applyWeather } from "../world/atmosphere.js";

function selectAircraft(idx, forceUse = false) {
  state.previewAircraft = idx;
  const owned = career.unlocked.includes(AIRCRAFT[idx].id);
  if (owned || forceUse) state.selectedAircraft = idx;
  showPlaneModel(idx);
  updateHangarUI();
}

/* --- PARTİKÜLLER, İZLER & KAZA --- */

function updateHangarUI() {
  const plist = $('planeList');
  plist.innerHTML = '';
  AIRCRAFT.forEach((a, idx) => {
    const owned = career.unlocked.includes(a.id);
    const btn = document.createElement('button');
    btn.className = 'pcard' + (idx === state.previewAircraft ? ' active' : '') + (owned ? '' : ' locked');
    const tagHtml = owned ? `<span class="ownedTag">${idx === state.selectedAircraft ? '✓ Seçili' : '✓ Sahipsin'}</span>` : `<span class="priceTag">🔒 ${a.price.toLocaleString('tr-TR')} ₺</span>`;
    btn.innerHTML = `<b>${a.name}</b><span>${a.tag}</span>${tagHtml}`;
    btn.onclick = () => selectAircraft(idx);
    plist.appendChild(btn);
  });
  const pa = AIRCRAFT[state.previewAircraft],
    owned = career.unlocked.includes(pa.id);
  $('planeDetailTxt').innerHTML = `<b style="color:#ffd35a;font-size:14px">${pa.name}</b><br>Maks Hız: <b>${Math.round(pa.maxSpeed * 3.6)} km/sa</b> · Kargo: <b>${pa.cargoCap.toLocaleString('tr-TR')} kg</b> · Yolcu: <b>${pa.paxCap}</b>`;
  const bb = $('btnBuyPlane');
  if (owned) {
    bb.textContent = state.previewAircraft === state.selectedAircraft ? '✓ Aktif Uçak' : 'Bu Uçağı Seç';
    bb.className = 'sec';
    bb.disabled = state.previewAircraft === state.selectedAircraft;
    bb.onclick = () => {
      setActivePlane(state.previewAircraft);
      updateHangarUI();
      buildContracts();
    };
  } else {
    bb.textContent = `Satın Al (${pa.price.toLocaleString('tr-TR')} ₺)`;
    bb.className = 'gold';
    bb.disabled = career.money < pa.price;
    bb.onclick = () => {
      if (career.money >= pa.price) {
        career.money -= pa.price;
        career.unlocked.push(pa.id);
        setActivePlane(state.previewAircraft);
        Sound.win();
        updateMoneyUI();
        updateHangarUI();
        buildContracts();
      }
    };
  }
}
function updateMoneyUI() {
  $('menuMoney').textContent = `💰 ${career.money.toLocaleString('tr-TR')} ₺`;
}
function renderMenu() {
  updateMoneyUI();
  const sc = $('selStartCity'),
    fc = $('selFreeCity');
  if (sc.options.length === 0) {
    CITIES_DATA.forEach((c, i) => {
      sc.add(new Option(`${c.name} Havalimanı (${c.desc})`, i));
      fc.add(new Option(`${c.name} Havalimanı`, i));
    });
    sc.value = state.startCityIdx;
    fc.value = state.startCityIdx;
    sc.onchange = () => {
      state.startCityIdx = Number(sc.value);
      reset(CITIES_DATA[state.startCityIdx]);
      buildContracts();
    };
    fc.onchange = () => {
      state.startCityIdx = Number(fc.value);
      reset(CITIES_DATA[state.startCityIdx]);
    };
  }
  const slist = $('seasonList');
  slist.innerHTML = '';
  SEASONS.forEach((sn, idx) => {
    const sb = document.createElement('button');
    sb.className = 'pcard' + (idx === state.currentSeason ? ' active' : '');
    sb.innerHTML = `<b>${sn.name}</b><span>${sn.tag}</span>`;
    sb.onclick = () => applySeason(idx);
    slist.appendChild(sb);
  });
  const wlist = $('weatherList');
  wlist.innerHTML = '';
  WEATHERS.forEach((w, idx) => {
    const wb = document.createElement('button');
    wb.className = 'pcard' + (idx === state.currentWeather ? ' active' : '');
    wb.innerHTML = `<b>${w.name}</b><span>${w.tag}</span>`;
    wb.onclick = () => applyWeather(idx);
    wlist.appendChild(wb);
  });
  updateHangarUI();
  buildContracts();
  const list = $('missionList');
  list.innerHTML = '';
  MISSIONS.forEach((m, idx) => {
    const done = career.completed[m.id];
    const div = document.createElement('button');
    div.className = 'mcard';
    div.innerHTML = `<h4><span>${m.title}</span>${done ? `<span class="badge">✓ ${done}s · +${m.reward * 0.25 / 1000}K ₺</span>` : `<span class="badge">+${m.reward / 1000}K ₺</span>`}</h4><p>${m.desc} (${m.timeLimit} sn)</p>`;
    div.onclick = () => startGame(idx);
    list.appendChild(div);
  });
}
document.querySelectorAll('.tabBtn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.tabBtn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tabPane').forEach(p => p.style.display = 'none');
    btn.classList.add('active');
    $('tab-' + btn.dataset.tab).style.display = 'block';
  };
});
export { renderMenu, selectAircraft };
