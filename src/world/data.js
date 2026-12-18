// Harita verisi: şehirler, havalimanları, göller, ormanlar, yollar.
import { noise } from "../core/math.js";

/* --- 10 ŞEHİR & BÜYÜK HAVALİMANLARI DÜNYA HARİTASI (44 km x 44 km) --- */
const HALF = 22000;
const CITIES_DATA = [{
  name: "Zonguldak",
  cx: -1850,
  cz: -200,
  r: 950,
  max: 290,
  ax: 0,
  az: 0,
  kind: "port_coal",
  desc: "Karadeniz kıyısı · Ana Üs"
}, {
  name: "İstanbul",
  cx: -9750,
  cz: -4600,
  r: 1650,
  max: 480,
  ax: -6800,
  az: -4400,
  kind: "bridge",
  desc: "Metropol · Boğaz Köprüsü"
}, {
  name: "Ankara",
  cx: 8300,
  cz: -3500,
  r: 1300,
  max: 360,
  ax: 5800,
  az: -3600,
  kind: "capital",
  desc: "Başkent · Düzenli Bulvarlar"
}, {
  name: "İzmir",
  cx: -15600,
  cz: 3100,
  r: 1350,
  max: 370,
  ax: -13000,
  az: 3100,
  kind: "clock",
  desc: "Ege İncisi · Saat Kulesi"
}, {
  name: "Gökova",
  cx: -6700,
  cz: 8800,
  r: 850,
  max: 240,
  ax: -4800,
  az: 8800,
  kind: "lakes",
  desc: "Muğla · Göller & Çamlık"
}, {
  name: "Antalya",
  cx: 3400,
  cz: 13600,
  r: 1250,
  max: 340,
  ax: 1000,
  az: 13600,
  kind: "resort",
  desc: "Akdeniz Sahili · Oteller"
}, {
  name: "Kapadokya",
  cx: 11100,
  cz: 5200,
  r: 750,
  max: 190,
  ax: 9200,
  az: 5200,
  kind: "cappadocia",
  desc: "Nevşehir · Balonlar & Kayalar"
}, {
  name: "Trabzon",
  cx: 15800,
  cz: -9600,
  r: 980,
  max: 280,
  ax: 13600,
  az: -9600,
  kind: "mountain",
  desc: "Doğu Karadeniz · Yeşil Dağlar"
}, {
  name: "Erzurum",
  cx: 16900,
  cz: -200,
  r: 920,
  max: 250,
  ax: 14800,
  az: -200,
  kind: "snow",
  desc: "Yüksek Yayla · Karlı Zirveler"
}, {
  name: "Gaziantep",
  cx: 14600,
  cz: 12900,
  r: 1100,
  max: 310,
  ax: 12200,
  az: 12900,
  kind: "castle",
  desc: "Güneydoğu · Tarihi Kale"
}];
const cities = CITIES_DATA.map(c => [c.name, c.cx, c.cz, c.r, c.max]);
const fields = CITIES_DATA.map(c => [c.ax, c.az, c.name]);
const farms = [["Gökova Çiftliği", -4200, 11800], ["Ova Çiftliği", 7200, 1200], ["Kuzey Çiftliği", -2800, -8800]];
const forests = [["Çamlık Ormanı", -2600, -2200, 1750], ["Bolu & Zonguldak Ormanı", 3400, -3200, 1950], ["Belgrad Ormanı", -10400, -8200, 1700], ["Kazdağları Ormanı", -13200, -1400, 1850], ["Güney Çam Ormanı", 2200, 7400, 1750], ["Toros Sedir Ormanı", 6800, 13400, 1900], ["Kaçkar Yağmur Ormanı", 12200, -12200, 2100], ["Sarıkamış Çam Ormanı", 14800, 4800, 1750]];
function cityRadiusAt(cObj, dx, dz) {
  const cx = cObj.cx !== undefined ? cObj.cx : cObj[1],
    cz = cObj.cz !== undefined ? cObj.cz : cObj[2],
    r = cObj.r !== undefined ? cObj.r : cObj[3];
  const ang = Math.atan2(dz, dx),
    seed = cx * 0.0017 + cz * 0.0023;
  const stretch = 1 + 0.18 * Math.cos(ang * 2 + seed * 1.1);
  const lobes = 0.22 * Math.sin(ang * 3 + seed) + 0.16 * Math.cos(ang * 5 - seed * 1.35) + 0.10 * Math.sin(ang * 7 + seed * 0.7);
  const n = (noise((cx + dx) / 420, (cz + dz) / 420) - 0.5) * 0.26;
  return r * Math.max(0.58, Math.min(1.42, stretch + lobes + n));
}
function forestRadiusAt(f, dx, dz) {
  const ang = Math.atan2(dz, dx),
    seed = f[1] * 0.0013 + f[2] * 0.0019;
  const lobes = 0.24 * Math.sin(ang * 3 + seed) + 0.17 * Math.cos(ang * 4 - seed * 1.2) + 0.11 * Math.sin(ang * 6 + seed * 0.8);
  return f[3] * Math.max(0.62, Math.min(1.38, 1 + lobes));
}
function inForestRegion(x, z) {
  for (const f of forests) {
    const dx = x - f[1],
      dz = z - f[2];
    if (Math.abs(dx) < f[3] * 1.45 && Math.abs(dz) < f[3] * 1.45 && Math.hypot(dx, dz) < forestRadiusAt(f, dx, dz)) return true;
  }
  return false;
}
const lakes = [["Gölcük", -3200, 1200, 380, 26], ["Zümrüt Gölü", 2800, 3200, 420, 30], ["Yayla Gölü", -1200, -5500, 340, 32], ["Orman Gölü", 5200, -3400, 360, 36], ["Mavi Göl", -5200, 6400, 410, 24], ["Boğaz Koyu", -7600, -5200, 620, 18], ["İzmir Körfezi", -16200, 5600, 680, 16]];
function lakeRadiusAt(x, z, lk) {
  const dx = x - lk[1],
    dz = z - lk[2],
    a = Math.atan2(dz, dx);
  return lk[3] * (1 + 0.13 * Math.sin(a * 3 + lk[1] * 0.01) + 0.07 * Math.cos(a * 5 + lk[2] * 0.01));
}
const roads = [[[1100, -850], [7400, -2200]], [[1100, -850], [-8600, -6200]], [[-8600, -6200], [-14800, 4800]], [[-14800, 4800], [-6200, 10200]], [[-6200, 10200], [2600, 15200]], [[2600, 15200], [13800, 14500]], [[13800, 14500], [10600, 6800]], [[10600, 6800], [7400, -2200]], [[7400, -2200], [15200, -11200]], [[15200, -11200], [16500, 1400]], [[16500, 1400], [10600, 6800]], [[1100, -850], [10600, 6800]]];
const junctions = CITIES_DATA.map(c => [c.cx, c.cz, 54]);

/* --- ARAZİ --- */
export { CITIES_DATA, HALF, cities, cityRadiusAt, farms, fields, forestRadiusAt, forests, inForestRegion, junctions, lakeRadiusAt, lakes, roads };
