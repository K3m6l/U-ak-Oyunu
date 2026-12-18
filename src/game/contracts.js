// Kargo/yolcu kontratlarının üretilmesi.
import { state } from "../core/state.js";
import { $ } from "../core/engine.js";
import { CITIES_DATA } from "../world/data.js";
import { AIRCRAFT } from "../aircraft/catalog.js";
import { startCareerFlight } from "./session.js";

/* --- KONTRAT ÜRETİCİ (YAKIN & UZAK ŞEHİRLER) --- */
const CARGO_NAMES = ['Acil Tıbbi Malzeme', 'Elektronik Yedek Parça', 'Gıda & Soğuk Zincir', 'Tekstil & İhracat Kargosu', 'Savunma Sanayi Parçası', 'Posta & E-Ticaret Kargosu'];
const PAX_NAMES = ['VIP Yolcu Kafilesi', 'Turizm Charter Uçuşu', 'Bölgesel Yolcu Hattı', 'Öğrenci Grubu Uçuşu'];
function buildContracts() {
  const fromC = CITIES_DATA[state.startCityIdx],
    ac = AIRCRAFT[state.selectedAircraft];
  const list = $('contractList');
  list.innerHTML = '';
  $('careerPlaneLabel').textContent = ac.name;
  $('careerCapLabel').textContent = `Kapasite: ${ac.cargoCap.toLocaleString('tr-TR')} kg · ${ac.paxCap} Yolcu · Maks ${Math.round(ac.maxSpeed * 3.6)} km/sa`;
  const targets = CITIES_DATA.filter((_, i) => i !== state.startCityIdx).map(tc => {
    const dist = Math.hypot(tc.ax - fromC.ax, tc.az - fromC.az) / 1000;
    return {
      tc,
      dist
    };
  }).sort((a, b) => a.dist - b.dist);
  targets.forEach(({
    tc,
    dist
  }, idx) => {
    const isFar = dist > 14;
    const reqKg = Math.min(ac.cargoCap, Math.round((0.55 + idx % 3 * 0.15) * ac.cargoCap));
    const usePax = ac.paxCap >= 20 && idx % 2 === 1;
    const reqPax = usePax ? Math.round(ac.paxCap * (0.65 + 0.1 * (idx % 3))) : 0;
    const basePay = usePax ? reqPax * 420 + dist * 1400 : reqKg * 4.5 + dist * 1100;
    const reward = Math.round(basePay / 100) * 100;
    const card = document.createElement('button');
    card.className = 'mcard';
    const tagCls = isFar ? 'badge far' : 'badge';
    const tagTxt = isFar ? 'Uzak Şehir' : 'Yakın Şehir';
    const loadTxt = usePax ? `👥 ${reqPax} Yolcu` : `📦 ${reqKg.toLocaleString('tr-TR')} kg Kargo`;
    card.innerHTML = `<h4><span>${fromC.name} ➔ ${tc.name}</span><span class="${tagCls}">${tagTxt}</span></h4>
   <p>${usePax ? PAX_NAMES[idx % PAX_NAMES.length] : CARGO_NAMES[idx % CARGO_NAMES.length]} · ${loadTxt}<br>Mesafe: <b>${dist.toFixed(1)} km</b> · Kazanç: <b style="color:#6ee7b7">+${reward.toLocaleString('tr-TR')} ₺</b></p>`;
    card.onclick = () => startCareerFlight(fromC, tc, reqKg, reqPax, reward, dist);
    list.appendChild(card);
  });
}
export { buildContracts };
