// Klasik görevler, halka/iniş kontrolü ve kontrat teslimi.
import { state } from "../core/state.js";
import { $, S, T, V } from "../core/engine.js";
import { Sound } from "../core/audio.js";
import { CITIES_DATA } from "../world/data.js";
import { FIRE_LOC, fireFlames, fireGroup } from "../world/fire.js";
import { career, saveCareer } from "./career.js";
import { setNavTarget } from "./navigation.js";
import { air, onWater, pos, setNote, speed } from "./flight.js";
import { showResult } from "./session.js";

/* --- KLASİK GÖREVLER + KARİYER KARGO/YOLCU KONTRATLARI --- */
const MISSIONS = [{
  id: 'rings',
  title: '1. Çamlık Halkaları',
  desc: 'Zonguldak pistinden kalk ve Çamlık Ormanı üzerindeki 6 altın halkadan geç.',
  timeLimit: 115,
  reward: 9000,
  pts: [{
    x: 0,
    y: 95,
    z: -900,
    r: 48,
    type: 'ring'
  }, {
    x: -750,
    y: 175,
    z: -1750,
    r: 48,
    type: 'ring'
  }, {
    x: -1650,
    y: 215,
    z: -2200,
    r: 48,
    type: 'ring'
  }, {
    x: -2400,
    y: 185,
    z: -1300,
    r: 48,
    type: 'ring'
  }, {
    x: -1500,
    y: 120,
    z: -250,
    r: 48,
    type: 'ring'
  }, {
    x: -300,
    y: 90,
    z: 350,
    r: 52,
    type: 'ring'
  }]
}, {
  id: 'water',
  title: '2. Göl İnişi',
  desc: 'Mavi Göl sularına alçal, su halkasından geç ve göle yumuşak iniş yap!',
  timeLimit: 145,
  reward: 14000,
  pts: [{
    x: -1400,
    y: 280,
    z: 1800,
    r: 55,
    type: 'ring'
  }, {
    x: -1800,
    y: 360,
    z: 6200,
    r: 55,
    type: 'ring'
  }, {
    x: -4000,
    y: 180,
    z: 7400,
    r: 55,
    type: 'ring'
  }, {
    x: -5200,
    y: 25.5,
    z: 6400,
    r: 100,
    type: 'waterland'
  }]
}, {
  id: 'fire',
  title: '3. Orman Yangını Söndürme',
  desc: 'Deniz Uçağı veya Kurtarma Helikopteri ile gölden su al, Çamlık yangınına Space ile su bırak!',
  timeLimit: 170,
  reward: 22000,
  isFire: true,
  pts: [{
    x: -2600,
    y: FIRE_LOC.y + 45,
    z: -2200,
    r: 130,
    type: 'fire'
  }]
}, {
  id: 'tour',
  title: '4. Ankara Başkent Turu',
  desc: 'Yüksek irtifa halkalarını takip ederek Ankara bulvarları üzerinden uç.',
  timeLimit: 185,
  reward: 18000,
  pts: [{
    x: 1800,
    y: 220,
    z: -1200,
    r: 58,
    type: 'ring'
  }, {
    x: 4400,
    y: 320,
    z: -1800,
    r: 58,
    type: 'ring'
  }, {
    x: 7400,
    y: 360,
    z: -2200,
    r: 62,
    type: 'ring'
  }, {
    x: 5800,
    y: 120,
    z: -3600,
    r: 60,
    type: 'ring'
  }]
}, {
  id: 'slalom',
  title: '5. İstanbul Boğaz Geçişi',
  desc: 'Boğaz Köprüsü ve İstanbul gökdelenleri arasından geçip İstanbul pistine in!',
  timeLimit: 210,
  reward: 26000,
  pts: [{
    x: -3200,
    y: 180,
    z: -2600,
    r: 58,
    type: 'ring'
  }, {
    x: -5800,
    y: 160,
    z: -4200,
    r: 58,
    type: 'ring'
  }, {
    x: -7600,
    y: 95,
    z: -5200,
    r: 65,
    type: 'ring'
  }, {
    x: -6800,
    y: 2,
    z: -4400,
    r: 65,
    type: 'land'
  }]
}];
state.startCityIdx = 0;
state.activeContract = null;
const ringGroup = new T.Group();
S.add(ringGroup);
const activeRingMat = new T.MeshBasicMaterial({
  color: 0xffd35a,
  side: T.DoubleSide
});
const nextRingMat = new T.MeshBasicMaterial({
  color: 0x33ff88,
  transparent: true,
  opacity: 0.32,
  side: T.DoubleSide
});
const landZoneMat = new T.MeshBasicMaterial({
  color: 0x3fe07f,
  transparent: true,
  opacity: 0.45,
  side: T.DoubleSide,
  depthWrite: false
});
const waterZoneMat = new T.MeshBasicMaterial({
  color: 0x38d9ff,
  transparent: true,
  opacity: 0.55,
  side: T.DoubleSide
});
const destBeaconMesh = new T.Mesh(new T.CylinderGeometry(35, 35, 900, 16, 1, true), new T.MeshBasicMaterial({
  color: 0x22d3ee,
  transparent: true,
  opacity: 0.25,
  side: T.DoubleSide,
  depthWrite: false
}));
destBeaconMesh.visible = false;
S.add(destBeaconMesh);
const prevPos = V(0, 0, 0);
state.lastTouchSink = 0;
state.currentMission = null;
state.wpIndex = 0;
state.missionTime = 0;
state.missionEnded = false;
state.inMenu = true;
state.waterTank = 0;
state.fireHealth = 100;
const wpMeshes = [];
function buildMissionRings() {
  while (ringGroup.children.length) {
    const old = ringGroup.children[0];
    ringGroup.remove(old);
    old.geometry.dispose(); // malzemeler ortak, sadece geometri bırakılır
  }
  wpMeshes.length = 0;
  fireGroup.visible = false;
  destBeaconMesh.visible = false;
  if (state.activeContract) {
    const tc = state.activeContract.toCity;
    destBeaconMesh.position.set(tc.ax, 450, tc.az);
    destBeaconMesh.visible = true;
    const lz = new T.Mesh(new T.PlaneGeometry(90, 2400), landZoneMat);
    lz.rotation.x = -Math.PI / 2;
    lz.position.set(tc.ax, 1.8, tc.az);
    ringGroup.add(lz);
    return;
  }
  if (!state.currentMission) return;
  if (state.currentMission.isFire) {
    fireGroup.visible = true;
    state.fireHealth = 100;
    state.waterTank = 0;
    return;
  }
  state.currentMission.pts.forEach((pt, i) => {
    let m;
    if (pt.type === 'waterland') {
      m = new T.Mesh(new T.RingGeometry(pt.r * 0.7, pt.r, 32), waterZoneMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(pt.x, pt.y, pt.z);
    } else if (pt.type === 'land') {
      m = new T.Mesh(new T.PlaneGeometry(86, 2400), landZoneMat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(pt.x, 1.7, pt.z);
    } else {
      m = new T.Mesh(new T.TorusGeometry(pt.r, 2.8, 12, 32), i === 0 ? activeRingMat : nextRingMat);
      m.position.set(pt.x, pt.y, pt.z);
      if (i + 1 < state.currentMission.pts.length) {
        const nxt = state.currentMission.pts[i + 1];
        m.lookAt(nxt.x, nxt.y, nxt.z);
      } else m.lookAt(0, pt.y, 0);
    }
    ringGroup.add(m);
    wpMeshes.push(m);
  });
}

/* --- KONTRAT ÜRETİCİ (YAKIN & UZAK ŞEHİRLER) --- */

const _tmpV = V(0, 0, 0);
function missionPay(m, used) {
  const first = !career.completed[m.id];
  if (first || used < career.completed[m.id]) career.completed[m.id] = used;
  const pay = first ? m.reward : Math.round(m.reward * 0.25 / 100) * 100;
  career.money += pay;
  saveCareer();
  return pay;
}
function updateMission(dt) {
  if (state.missionEnded || state.dead) {
    if (pos) prevPos.copy(pos);
    return;
  }
  if (state.activeContract) {
    const tc = state.activeContract.toCity;
    const distM = Math.hypot(pos.x - tc.ax, pos.z - tc.az);
    $('missionTitle').textContent = `📦 ${state.activeContract.fromCity.name} ➔ ${tc.name} (+${state.activeContract.reward.toLocaleString('tr-TR')} ₺)`;
    $('missionSub').textContent = `Hedef Havalimanına Mesafe: ${(distM / 1000).toFixed(2)} km · Pistte Dur!`;
    if (!air && !onWater && Math.abs(pos.x - tc.ax) < 44 && Math.abs(pos.z - tc.az) < 1200 && speed < 10) {
      career.money += state.activeContract.reward;
      const idx = CITIES_DATA.indexOf(tc);
      if (idx >= 0) state.startCityIdx = idx;
      saveCareer();
      const rwd = state.activeContract.reward;
      state.activeContract = null;
      setNavTarget(null);
      showResult(true, 'Teslimat Tamamlandı!', `${tc.name} Havalimanına güvenle indin ve +${rwd.toLocaleString('tr-TR')} ₺ kazandın! Artık Hangar'dan yeni uçaklar alabilirsin.`);
    }
    prevPos.copy(pos);
    return;
  }
  if (!state.currentMission) {
    prevPos.copy(pos);
    return;
  }
  state.missionTime -= dt;
  if (state.missionTime <= 0) {
    state.missionTime = 0;
    showResult(false, 'Süre Doldu!', 'Görev süresi bitti. Tekrar dene!');
    prevPos.copy(pos);
    return;
  }
  if (state.currentMission.isFire) {
    const fScale = 0.35 + state.fireHealth / 100 * 0.85;
    fireFlames.forEach((fm, i) => {
      fm.scale.set(fScale, fScale * (0.8 + Math.sin(state.animT * 8 + i) * 0.25), fScale);
    });
    if (state.fireHealth <= 0) {
      const used = Math.round(state.currentMission.timeLimit - state.missionTime);
      const pay = missionPay(state.currentMission, used);
      showResult(true, 'Yangın Söndürüldü!', `Çamlık ormanını ${used} sn'de kurtardın! +${pay.toLocaleString('tr-TR')} ₺`);
      prevPos.copy(pos);
      return;
    }
    $('missionTitle').textContent = state.currentMission.title;
    const dF = Math.round(Math.hypot(pos.x - FIRE_LOC.x, pos.z - FIRE_LOC.z));
    $('missionSub').textContent = `Yangın: %${Math.round(state.fireHealth)} · Su: %${Math.round(state.waterTank)} · Mesafe: ${dF} m · ${Math.ceil(state.missionTime)} sn`;
    $('waterBar').style.width = state.waterTank + '%';
    prevPos.copy(pos);
    return;
  }
  const pt = state.currentMission.pts[state.wpIndex];
  let hit = false;
  if (pt.type === 'waterland') hit = onWater && Math.hypot(pos.x - pt.x, pos.z - pt.z) < pt.r;else if (pt.type === 'land') hit = !air && !onWater && Math.abs(pos.x - pt.x) < 44 && Math.abs(pos.z - pt.z) < 1200 && speed < 12;else {
    const m = wpMeshes[state.wpIndex],
      c = m.position,
      n = V(0, 0, 1).applyQuaternion(m.quaternion);
    const d0 = _tmpV.copy(prevPos).sub(c).dot(n),
      d1 = _tmpV.copy(pos).sub(c).dot(n);
    if (d0 * d1 <= 0 && d0 !== d1) {
      const t = d0 / (d0 - d1);
      _tmpV.copy(prevPos).lerp(pos, t);
      hit = _tmpV.distanceTo(c) < pt.r;
    }
  }
  if (hit) {
    if (wpMeshes[state.wpIndex]) wpMeshes[state.wpIndex].visible = false;
    Sound.ring();
    state.wpIndex++;
    if (state.wpIndex >= state.currentMission.pts.length) {
      const used = Math.round(state.currentMission.timeLimit - state.missionTime);
      const pay = missionPay(state.currentMission, used);
      showResult(true, 'Görev Tamamlandı!', `${state.currentMission.title} görevini ${used} sn'de başardın! +${pay.toLocaleString('tr-TR')} ₺${pay < state.currentMission.reward ? ' (tekrar ödülü)' : ''}`);
      prevPos.copy(pos);
      return;
    }
    if (wpMeshes[state.wpIndex] && state.currentMission.pts[state.wpIndex].type === 'ring') wpMeshes[state.wpIndex].material = activeRingMat;
    setNote('Hedef geçildi! Sıradaki noktaya yönel.', 2.5);
  }
  if (wpMeshes[state.wpIndex] && state.currentMission.pts[state.wpIndex].type === 'ring') wpMeshes[state.wpIndex].rotation.z += dt * 0.8;
  $('missionTitle').textContent = state.currentMission.title;
  const dNow = Math.round(Math.hypot(pos.x - state.currentMission.pts[state.wpIndex].x, pos.z - state.currentMission.pts[state.wpIndex].z));
  $('missionSub').textContent = `Hedef: ${state.wpIndex + 1}/${state.currentMission.pts.length} · Mesafe: ${dNow} m · Süre: ${Math.ceil(state.missionTime)} sn`;
  prevPos.copy(pos);
}

/* BÖLGESEL HAVA DURUMU ETKİSİ (DİNAMİK OLUŞUM & DAĞILIM) */
export { MISSIONS, buildMissionRings, prevPos, updateMission };
