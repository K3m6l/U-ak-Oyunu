// Fırtına, kasırga ve kar bölgelerinin görselleri ve şimşek havuzu.
import { S, T } from "../core/engine.js";

/* --- DİNAMİK BÖLGESEL HAVA CEPHELERİ (VOLÜMETRİK FIRTINA + ÇATALLI YILDIRIM + KASIRGA HUNİSİ + KAR) --- */
const weatherZones = [];
const lightningBolts = [];
let wxNavRefreshTimer = 0;
function makeStormPuffTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  grd.addColorStop(0, 'rgba(255,255,255,0.95)');
  grd.addColorStop(0.45, 'rgba(225,235,248,0.65)');
  grd.addColorStop(0.78, 'rgba(165,180,200,0.22)');
  grd.addColorStop(1, 'rgba(120,140,165,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function makeVortexTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    const y = Math.random() * 256,
      w = 60 + Math.random() * 140,
      x = Math.random() * 256;
    const grd = g.createLinearGradient(x, y, x + w, y);
    grd.addColorStop(0, 'rgba(200,220,235,0)');
    grd.addColorStop(0.5, `rgba(180,205,225,${0.18 + Math.random() * 0.22})`);
    grd.addColorStop(1, 'rgba(200,220,235,0)');
    g.fillStyle = grd;
    g.fillRect(x, y, w, 4 + Math.random() * 8);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(3, 2);
  return t;
}
function makeRainCurtainTex() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 256);
  for (let i = 0; i < 140; i++) {
    const x = Math.random() * 128,
      y = Math.random() * 220,
      len = 18 + Math.random() * 36;
    g.strokeStyle = `rgba(190,215,240,${0.08 + Math.random() * 0.18})`;
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - 4, y + len);
    g.stroke();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(4, 2);
  return t;
}
const stormPuffTex = makeStormPuffTex();
const vortexTex = makeVortexTex();
const rainCurtainTex = makeRainCurtainTex();

// 3D Çatallı Kalın Yıldırım Havuzu (ana gövde + 2 yan çatal)
for (let i = 0; i < 6; i++) {
  const grp = new T.Group();
  grp.visible = false;
  const segs = [];
  const boltMat = new T.MeshBasicMaterial({
    color: 0xe8f7ff,
    transparent: true,
    opacity: 1,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  const glowMat = new T.MeshBasicMaterial({
    color: 0x60a5fa,
    transparent: true,
    opacity: 0.45,
    blending: T.AdditiveBlending,
    depthWrite: false
  });
  for (let s = 0; s < 14; s++) {
    const isBranch = s >= 9;
    const m = new T.Mesh(new T.CylinderGeometry(isBranch ? 2.2 : 5.5, isBranch ? 1.0 : 3.2, 1, 5), boltMat.clone());
    const g = new T.Mesh(new T.CylinderGeometry(isBranch ? 7 : 16, isBranch ? 4 : 11, 1, 5), glowMat.clone());
    grp.add(m);
    grp.add(g);
    segs.push({
      m,
      g
    });
  }
  S.add(grp);
  lightningBolts.push({
    grp,
    segs,
    life: 0,
    maxLife: 0.28
  });
}
const wxGroup = new T.Group();
S.add(wxGroup);
function buildWeatherZoneVisual(sp) {
  const root = new T.Group();
  root.position.set(sp.x, 0, sp.z);
  sp.mats = [];
  sp.flashPower = 0;
  if (sp.type === 'hurricane') {
    // Dış sarmal bulut duvarı (3 logaritmik kol) + merkez göz
    const eyeRing = new T.Group();
    for (let arm = 0; arm < 3; arm++) {
      for (let k = 0; k < 11; k++) {
        const frac = k / 10,
          ang = arm * (Math.PI * 2 / 3) + frac * 2.6,
          rad = 320 + frac * sp.r * 0.78;
        const sprMat = new T.SpriteMaterial({
          map: stormPuffTex,
          color: k < 4 ? 0x3b4859 : 0x526378,
          transparent: true,
          opacity: 0.78,
          depthWrite: false
        });
        const spr = new T.Sprite(sprMat);
        spr.position.set(Math.cos(ang) * rad, 780 + frac * 540, Math.sin(ang) * rad);
        const sz = 780 + frac * 520;
        spr.scale.set(sz * 1.35, sz * 0.62, 1);
        eyeRing.add(spr);
        sp.mats.push({
          m: sprMat,
          baseOp: 0.78
        });
      }
    }
    root.add(eyeRing);
    sp.spinRing = eyeRing;
    // Daralan döner hortum hunisi (2 iç içe transparan huni)
    const fTex = vortexTex.clone();
    fTex.needsUpdate = true;
    sp.vTex = fTex;
    const fMat1 = new T.MeshBasicMaterial({
      map: fTex,
      color: 0x64748b,
      transparent: true,
      opacity: 0.52,
      side: T.DoubleSide,
      depthWrite: false
    });
    const funnel1 = new T.Mesh(new T.CylinderGeometry(520, 120, 1250, 24, 6, true), fMat1);
    funnel1.position.y = 630;
    root.add(funnel1);
    sp.funnel1 = funnel1;
    sp.mats.push({
      m: fMat1,
      baseOp: 0.52
    });
    const fMat2 = new T.MeshBasicMaterial({
      map: fTex,
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.32,
      side: T.DoubleSide,
      depthWrite: false
    });
    const funnel2 = new T.Mesh(new T.CylinderGeometry(310, 65, 1200, 20, 4, true), fMat2);
    funnel2.position.y = 600;
    root.add(funnel2);
    sp.funnel2 = funnel2;
    sp.mats.push({
      m: fMat2,
      baseOp: 0.32
    });
    // Taban toz/su spreyi halkası
    const baseMat = new T.MeshBasicMaterial({
      map: fTex,
      color: 0xcbd5e1,
      transparent: true,
      opacity: 0.38,
      side: T.DoubleSide,
      depthWrite: false
    });
    const baseRing = new T.Mesh(new T.CylinderGeometry(360, 540, 140, 24, 1, true), baseMat);
    baseRing.position.y = 70;
    root.add(baseRing);
    sp.baseRing = baseRing;
    sp.mats.push({
      m: baseMat,
      baseOp: 0.38
    });
  } else if (sp.type === 'storm') {
    // Devasa süper hücre fırtına bulutu + yağmur perdesi + iç şimşek parlaması
    const cGrp = new T.Group();
    for (let k = 0; k < 18; k++) {
      const isAnvil = k >= 12,
        ang = k * 2.399,
        dist = (isAnvil ? 0.6 : 0.45) * sp.r * (0.2 + 0.75 * (k / 18));
      const col = isAnvil ? 0x1e293b : k % 2 === 0 ? 0x283548 : 0x334155;
      const sprMat = new T.SpriteMaterial({
        map: stormPuffTex,
        color: col,
        transparent: true,
        opacity: 0.86,
        depthWrite: false
      });
      const spr = new T.Sprite(sprMat);
      spr.position.set(Math.cos(ang) * dist, isAnvil ? 1580 + (k - 12) * 55 : 1180 + k % 4 * 95, Math.sin(ang) * dist);
      const sz = (isAnvil ? 1150 : 920) + Math.random() * 360;
      spr.scale.set(sz * 1.45, sz * 0.65, 1);
      cGrp.add(spr);
      sp.mats.push({
        m: sprMat,
        baseOp: 0.86
      });
    }
    const rTex = rainCurtainTex.clone();
    rTex.needsUpdate = true;
    sp.rTex = rTex;
    const rMat = new T.MeshBasicMaterial({
      map: rTex,
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.34,
      side: T.DoubleSide,
      depthWrite: false
    });
    const rainCyl = new T.Mesh(new T.CylinderGeometry(sp.r * 0.58, sp.r * 0.68, 1180, 24, 1, true), rMat);
    rainCyl.position.y = 590;
    cGrp.add(rainCyl);
    sp.mats.push({
      m: rMat,
      baseOp: 0.34
    });
    const fMat = new T.SpriteMaterial({
      map: stormPuffTex,
      color: 0xbfdbfe,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      depthWrite: false
    });
    const flashCore = new T.Sprite(fMat);
    flashCore.position.set(0, 1260, 0);
    flashCore.scale.set(sp.r * 0.9, sp.r * 0.45, 1);
    cGrp.add(flashCore);
    sp.flashCore = fMat;
    root.add(cGrp);
  } else {
    // Kar & Tipi Cephesi (parlak buz mavisi/beyaz bulut tabakası + tipi sisi)
    for (let k = 0; k < 14; k++) {
      const ang = k * 2.399,
        dist = sp.r * 0.55 * (0.15 + 0.8 * (k / 14));
      const sprMat = new T.SpriteMaterial({
        map: stormPuffTex,
        color: k % 2 === 0 ? 0xdbeafe : 0xf1f5f9,
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      });
      const spr = new T.Sprite(sprMat);
      spr.position.set(Math.cos(ang) * dist, 980 + k % 3 * 110, Math.sin(ang) * dist);
      const sz = 880 + Math.random() * 340;
      spr.scale.set(sz * 1.4, sz * 0.58, 1);
      root.add(spr);
      sp.mats.push({
        m: sprMat,
        baseOp: 0.72
      });
    }
  }
  sp.group = root;
  wxGroup.add(root);
  return sp;
}
const WX_NAMES = {
  storm: ['Marmara Fırtınası', 'İç Anadolu Fırtınası', 'Karadeniz Borası', 'Batı Gök Gürültülü Cephe', 'Toros Süper Hücresi'],
  hurricane: ['Ege Kasırgası', 'Akdeniz Hortumu', 'Kıyı Girdabı', 'Muğla Tayfunu'],
  snow: ['Erzurum Kar Cephesi', 'Karadeniz Tipisi', 'Yayla Kar Dalgası', 'Doğu Buz Cephesi']
};
// Bölgeyi sahneden kaldırır ve GPU belleğini bırakır (Sprite geometrisi ve stormPuffTex ortaktır, onlara dokunulmaz)
function removeWeatherZoneVisual(w) {
  if (!w.group) return;
  wxGroup.remove(w.group);
  w.group.traverse(o => {
    if (o.isMesh) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  if (w.vTex) w.vTex.dispose();
  if (w.rTex) w.rTex.dispose();
  w.group = null;
}
function generateWeatherZones() {
  weatherZones.forEach(removeWeatherZoneVisual);
  weatherZones.length = 0;
  const presets = [{
    type: 'storm',
    name: 'Marmara Fırtınası',
    x: -4200,
    z: -4200,
    r: 2400,
    vx: 15,
    vz: 10,
    age: 18,
    life: 80
  }, {
    type: 'hurricane',
    name: 'Ege Kasırgası',
    x: -10200,
    z: 2500,
    r: 2000,
    vx: 18,
    vz: -12,
    age: 28,
    life: 75
  }, {
    type: 'storm',
    name: 'İç Anadolu Fırtınası',
    x: 4500,
    z: 2800,
    r: 2500,
    vx: -14,
    vz: 14,
    age: 8,
    life: 92
  }, {
    type: 'snow',
    name: 'Erzurum Kar Cephesi',
    x: 14800,
    z: -2400,
    r: 2800,
    vx: -8,
    vz: 8,
    age: 12,
    life: 105
  }, {
    type: 'hurricane',
    name: 'Akdeniz Hortumu',
    x: 6800,
    z: 11200,
    r: 1900,
    vx: -16,
    vz: -10,
    age: 38,
    life: 72
  }, {
    type: 'snow',
    name: 'Karadeniz Kar Dalgası',
    x: 9500,
    z: -9500,
    r: 2400,
    vx: 10,
    vz: 6,
    age: 22,
    life: 95
  }];
  for (const sp of presets) {
    buildWeatherZoneVisual(sp);
    weatherZones.push(sp);
  }
}
generateWeatherZones();

/* --- AKILLI A* FIRTINA KAÇINMA NAVİGASYON MOTORU --- */
export { WX_NAMES, buildWeatherZoneVisual, generateWeatherZones, lightningBolts, removeWeatherZoneVisual, weatherZones };
