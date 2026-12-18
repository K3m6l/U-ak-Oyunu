// Ağaçlar, çalılar, kayalar ve çimen (instanced + rüzgar shader'ı).
import { T, windUniform } from "../core/engine.js";
import { noise, rnd, segDist } from "../core/math.js";
import { inst } from "../core/materials.js";
import { HALF, cities, cityRadiusAt, farms, fields, forestRadiusAt, forests, lakes, roads } from "./data.js";
import { height } from "./terrain.js";
import { regTreeCol } from "./collision.js";

/* --- DÜZENLİ, HATASIZ AĞAÇ MODELLERİ, ORMAN BÖLGELERİ & DOĞA --- */
function makeBarkTex(isBirch = false) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = isBirch ? '#dcd9d0' : '#593e28';
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 180; i++) {
    if (isBirch) {
      g.fillStyle = rnd() < .65 ? '#2e2c29' : '#b8b3a8';
      g.fillRect(rnd() * 56, rnd() * 124, 6 + rnd() * 18, 1 + rnd() * 2.5);
    } else {
      g.fillStyle = rnd() < .5 ? '#3a2717' : '#735338';
      g.fillRect(rnd() * 60, rnd() * 120, 2 + rnd() * 3, 10 + rnd() * 26);
    }
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
function makeFoliageTex(kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = kind === 'white' ? '#f2f2f2' : kind === 'pine' ? '#aec7ae' : '#c4d6bf';
  g.fillRect(0, 0, 96, 96);
  for (let i = 0; i < 480; i++) {
    const v = 152 + rnd() * 103 | 0;
    g.fillStyle = kind === 'white' ? `rgb(${v},${v},${v})` : kind === 'pine' ? `rgb(${v * 0.72 | 0},${v},${v * 0.72 | 0})` : `rgb(${v * 0.84 | 0},${v},${v * 0.78 | 0})`;
    g.beginPath();
    g.arc(rnd() * 96, rnd() * 96, 1.6 + rnd() * 3.4, 0, 6.28);
    g.fill();
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const barkMat = new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeBarkTex(false)
});
const birchBarkMat = new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeBarkTex(true)
});
const rockMat = new T.MeshLambertMaterial({
  color: 0x6e736b
});
function addWindShader(mat, amp = 0.25) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uWindTime = windUniform.uTime;
    sh.uniforms.uWindAmp = windUniform.uWind;
    sh.vertexShader = 'uniform float uWindTime;uniform float uWindAmp;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n#ifdef USE_INSTANCING\nvec4 wPosInst=instanceMatrix*vec4(transformed,1.0);float sw=sin(uWindTime*1.8+wPosInst.x*0.035+wPosInst.z*0.035)*${amp.toFixed(2)}*uWindAmp*max(0.0,position.y+0.25);transformed.x+=sw;transformed.z+=sw*0.45;\n#endif`);
  };
  return mat;
}
const pineMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('pine')
}), 0.16);
const broadMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('broad')
}), 0.20);
const birchMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('white')
}), 0.20);
const accentMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('white')
}), 0.20);
const cypressMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('pine')
}), 0.22);
const palmMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('broad'),
  side: T.DoubleSide
}), 0.32);
const bushMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  map: makeFoliageTex('broad')
}), 0.22);
const grassMat = addWindShader(new T.MeshLambertMaterial({
  color: 0xffffff,
  side: T.DoubleSide
}), 0.40);
const pineCrowns = [],
  broadCrowns = [],
  birchCrowns = [],
  accentCrowns = [],
  cypressCrowns = [],
  palmCrowns = [],
  trunks = [],
  birchTrunks = [],
  rocks = [],
  bushes = [],
  grassTufts = [];
const _segUp = new T.Vector3(0, 1, 0),
  _segDir = new T.Vector3(),
  _segQ = new T.Quaternion(),
  _segE = new T.Euler(0, 0, 0, 'XYZ');
function addSeg(arr, ax, ay, az, bx, by, bz, rad, col) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    len = Math.hypot(dx, dy, dz);
  if (len < 0.05) return;
  _segDir.set(dx / len, dy / len, dz / len);
  _segQ.setFromUnitVectors(_segUp, _segDir);
  _segE.setFromQuaternion(_segQ, 'XYZ');
  arr.push([(ax + bx) * 0.5, (ay + by) * 0.5, (az + bz) * 0.5, rad, len, rad, col, _segE.x, _segE.y, _segE.z]);
}
function addTree(x, z, h, s, inForest = false) {
  regTreeCol(x, z, s * 0.30, h + s * 1.12);
  const rot = rnd() * 6.28,
    baseY = h - 1.2;

  // 1. Sahil Palmiyesi (3 parçalı kavisli gövde + 9 yapraklı taç + hindistan cevizi kümesi)
  if (!inForest && h < 6.5 && h > -2.5 && rnd() < 0.38) {
    const ph = s * 0.96,
      leanAmt = s * (0.16 + rnd() * 0.16);
    const p1x = x + Math.cos(rot) * leanAmt * 0.25,
      p1z = z + Math.sin(rot) * leanAmt * 0.25,
      p1y = h + ph * 0.34;
    const p2x = x + Math.cos(rot) * leanAmt * 0.65,
      p2z = z + Math.sin(rot) * leanAmt * 0.65,
      p2y = h + ph * 0.68;
    const tx = x + Math.cos(rot) * leanAmt,
      tz = z + Math.sin(rot) * leanAmt,
      ty = h + ph;
    addSeg(trunks, x, baseY, z, p1x, p1y, p1z, s * 0.060, 0x7d6142);
    addSeg(trunks, p1x, p1y - 0.15, p1z, p2x, p2y, p2z, s * 0.048, 0x8a6d4b);
    addSeg(trunks, p2x, p2y - 0.15, p2z, tx, ty, tz, s * 0.038, 0x947654);
    for (let k = 0; k < 9; k++) {
      const fa = rot + k * (Math.PI * 2 / 9),
        fx = tx + Math.cos(fa) * s * 0.48,
        fy = ty - s * (0.05 + k % 2 * 0.06),
        fz = tz + Math.sin(fa) * s * 0.48;
      _segDir.set(fx - tx, fy - ty, fz - tz).normalize();
      _segQ.setFromUnitVectors(_segUp, _segDir);
      _segE.setFromQuaternion(_segQ, 'XYZ');
      palmCrowns.push([(tx + fx) * 0.5, (ty + fy) * 0.5, (tz + fz) * 0.5, s * 0.14, s * 0.54, s * 0.045, 0x428f36, _segE.x, _segE.y, _segE.z]);
    }
    return;
  }

  // 2. Akdeniz Selvisi (kök + ince 3 katlı koni siluet)
  if (h < 190 && rnd() < 0.12) {
    const ch = s * 1.28;
    addSeg(trunks, x, baseY, z, x, h + s * 0.32, z, s * 0.065, 0x573b24);
    cypressCrowns.push([x, h + ch * 0.36, z, s * 0.17, ch * 0.44, s * 0.17, 0x194222, 0, rot, 0]);
    cypressCrowns.push([x, h + ch * 0.62, z, s * 0.135, ch * 0.42, s * 0.135, 0x1e4b28, 0, rot + 0.7, 0]);
    cypressCrowns.push([x, h + ch * 0.86, z, s * 0.085, ch * 0.34, s * 0.085, 0x255930, 0, rot + 1.4, 0]);
    return;
  }

  // 3. Canlı Renkli Ağaçlar (%22 oranında: Sarı, Pembe, Mor, Kızıl & Gümüş Huş)
  if (rnd() < 0.22) {
    const useBirch = rnd() < 0.45,
      tArr = useBirch ? birchTrunks : trunks,
      tCol = useBirch ? 0xe6e2d8 : 0x5c3e26,
      cArr = useBirch ? birchCrowns : accentCrowns;
    const splitY = h + s * 0.44,
      topY = h + s * 0.92;
    addSeg(tArr, x, baseY, z, x, h + s * 0.10, z, s * 0.098, tCol);
    addSeg(tArr, x, baseY, z, x, splitY, z, s * 0.072, tCol);
    for (let b = 0; b < 4; b++) {
      const ba = rot + b * (Math.PI / 2) + (rnd() - .5) * 0.28;
      const bx = x + Math.cos(ba) * s * (0.20 + rnd() * 0.06),
        by = h + s * (0.72 + rnd() * 0.10),
        bz = z + Math.sin(ba) * s * (0.20 + rnd() * 0.06);
      addSeg(tArr, x, splitY - 0.3, z, bx, by, bz, s * 0.034, tCol);
      cArr.push([bx, by, bz, s * 0.24, s * 0.20, s * 0.24, 0xff6fa8, 0, ba, 0]);
    }
    addSeg(tArr, x, splitY - 0.3, z, x, topY, z, s * 0.040, tCol);
    cArr.push([x, topY + s * 0.05, z, s * 0.30, s * 0.25, s * 0.30, 0xffd426, 0, rot, 0]);
    return;
  }

  // 4. Çok Katmanlı Karaçam / Ladin (kök + sağlam gövde + 5-6 katmanlı konik taç)
  if (h > 135 || rnd() < (inForest ? 0.58 : 0.46)) {
    addSeg(trunks, x, baseY, z, x, h + s * 0.12, z, s * 0.115, 0x4a321e);
    addSeg(trunks, x, baseY, z, x, h + s * 0.98, z, s * 0.080, 0x5c3e26);
    const tiers = 5 + (rnd() < 0.45 ? 1 : 0);
    for (let t = 0; t < tiers; t++) {
      const frac = t / (tiers - 1);
      const ty = h + s * (0.36 + frac * 0.86),
        tw = s * (0.47 - frac * 0.31),
        th = s * (0.36 - frac * 0.10);
      pineCrowns.push([x, ty, z, tw, th, tw, 0x1b5829, 0, rot + t * 0.72, 0]);
    }
  } else {
    // 5. Normal Yeşil Meşe / Çınar / Gürgen (kök + 4 ana dal + 6 katmanlı dolgun yaprak tacı)
    const splitY = h + s * 0.42,
      topY = h + s * 0.88;
    addSeg(trunks, x, baseY, z, x, h + s * 0.12, z, s * 0.125, 0x4a321e);
    addSeg(trunks, x, baseY, z, x, splitY, z, s * 0.088, 0x5c3e26);
    for (let b = 0; b < 4; b++) {
      const ba = rot + b * (Math.PI / 2) + (rnd() - .5) * 0.26;
      const bx = x + Math.cos(ba) * s * (0.24 + rnd() * 0.06),
        by = h + s * (0.70 + rnd() * 0.10),
        bz = z + Math.sin(ba) * s * (0.24 + rnd() * 0.06);
      addSeg(trunks, x, splitY - 0.3, z, bx, by, bz, s * 0.040, 0x5c3e26);
      broadCrowns.push([bx, by, bz, s * 0.26, s * 0.21, s * 0.26, 0x3d7d31, 0, ba, 0]);
      if (rnd() < 0.65) broadCrowns.push([bx * 0.65 + x * 0.35, by + s * 0.14, bz * 0.65 + z * 0.35, s * 0.22, s * 0.18, s * 0.22, 0x4c8c3a, 0, ba + 0.8, 0]);
    }
    addSeg(trunks, x, splitY - 0.3, z, x, topY, z, s * 0.046, 0x5c3e26);
    broadCrowns.push([x, topY + s * 0.06, z, s * 0.32, s * 0.25, s * 0.32, 0x528c3a, 0, rot, 0]);
  }

  // Orman içi çalı & yosunlu kaya detayı
  if (inForest && rnd() < 0.36) {
    const ba = rnd() * 6.28,
      bd = s * (0.32 + rnd() * 0.48),
      bx = x + Math.cos(ba) * bd,
      bz = z + Math.sin(ba) * bd,
      bh = height(bx, bz),
      bs = s * (0.14 + rnd() * 0.11);
    bushes.push([bx, bh + bs * 0.36, bz, bs * 1.28, bs * 0.72, bs * 1.15, 0x346e29, 0, ba, 0]);
  }
  if (inForest && rnd() < 0.12) {
    const ra = rnd() * 6.28,
      rd = s * (0.42 + rnd() * 0.58),
      rx = x + Math.cos(ra) * rd,
      rz = z + Math.sin(ra) * rd,
      rh = height(rx, rz),
      rs = 1.8 + rnd() * 3.2;
    rocks.push([rx, rh + rs * 0.30, rz, rs * 1.3, rs * 0.8, rs * 1.1, 0x6e736b, rnd() * 0.3, ra, rnd() * 0.3]);
  }
}
const inLake = (x, z, m = 1.18) => lakes.some(lk => Math.hypot(x - lk[1], z - lk[2]) < lk[3] * m);
const isBlocked = (x, z) => cities.some(c => {
  const dx = x - c[1],
    dz = z - c[2],
    d = Math.hypot(dx, dz);
  return d < c[3] * 1.6 && d < cityRadiusAt(c, dx, dz) + 45;
}) || fields.some(f => Math.abs(x - f[0]) < 480 && Math.abs(z - f[1]) < 1720) || farms.some(fm => Math.hypot(x - fm[1], z - fm[2]) < 310) || roads.some(q => segDist(x, z, q[0], q[1]) < 55) || inLake(x, z, 1.16);

// 1. Yoğun Orman Bölgeleri (merkeze doğru sıklaşan gür ormanlar)
for (const f of forests) {
  const [, ox, oz, or] = f;
  let fc = 0,
    tries = 0;
  while (fc < 1350 && tries < 6800) {
    tries++;
    const a = rnd() * 6.28,
      effR = forestRadiusAt(f, Math.cos(a) * or, Math.sin(a) * or);
    const rad = Math.pow(rnd(), 0.62) * effR,
      x = ox + Math.cos(a) * rad,
      z = oz + Math.sin(a) * rad,
      h = height(x, z);
    if (h < -2 || h > 680 || isBlocked(x, z)) continue;
    addTree(x, z, h, 16 + rnd() * 21, true);
    fc++;
  }
}
// 2. Orta Yoğunluklu Doğal Korular & Vadi Ağaçları
let treeCount = 0;
while (treeCount < 3200) {
  const x = (rnd() - .5) * HALF * 1.88,
    z = (rnd() - .5) * HALF * 1.88,
    h = height(x, z);
  if (h < -3 || h > 650 || noise(x / 950 + 9, z / 950) < .43 || isBlocked(x, z)) continue;
  addTree(x, z, h, 14 + rnd() * 18, false);
  treeCount++;
}
// 3. Seyrek / Az Yoğunluklu Açık Alan & Tepe Ağaçları
let sparseCount = 0,
  sparseTries = 0;
while (sparseCount < 1200 && sparseTries < 9000) {
  sparseTries++;
  const x = (rnd() - .5) * HALF * 1.88,
    z = (rnd() - .5) * HALF * 1.88,
    h = height(x, z);
  if (h < -2 || h > 620 || noise(x / 950 + 9, z / 950) >= .43 || isBlocked(x, z)) continue;
  addTree(x, z, h, 13 + rnd() * 16, false);
  sparseCount++;
}
let rockCount = 0;
while (rockCount < 750) {
  const x = (rnd() - .5) * HALF * 1.84,
    z = (rnd() - .5) * HALF * 1.84,
    h = height(x, z);
  if (h < 120 || h > 860 || isBlocked(x, z)) continue;
  const rs = 3.2 + rnd() * 6.5;
  rocks.push([x, h + rs * 0.30, z, rs * 1.35, rs * 0.85, rs * 1.1, 0x70756d, rnd() * 0.4, rnd() * 6.28, rnd() * 0.4]);
  rockCount++;
}
let gCount = 0;
while (gCount < 5400) {
  const x = (rnd() - .5) * HALF * 1.8,
    z = (rnd() - .5) * HALF * 1.8,
    h = height(x, z);
  if (h < -1 || h > 340 || inLake(x, z, 1.12) || isBlocked(x, z)) continue;
  const gs = 2.5 + rnd() * 4.2;
  grassTufts.push([x, h + gs * 0.4, z, gs * 0.9, gs * 0.9, gs * 0.9, 0x58963c, 0, rnd() * 3.14, 0]);
  gCount++;
}
inst(new T.CylinderGeometry(0.75, 1.0, 1, 7), barkMat, trunks);
inst(new T.CylinderGeometry(0.75, 0.95, 1, 7), birchBarkMat, birchTrunks);
inst(new T.DodecahedronGeometry(1, 0), rockMat, rocks);
const pineMesh = inst(new T.ConeGeometry(1, 1, 8), pineMat, pineCrowns);
const broadMesh = inst(new T.IcosahedronGeometry(1, 1), broadMat, broadCrowns);
const birchMesh = inst(new T.IcosahedronGeometry(1, 1), birchMat, birchCrowns);
const accentMesh = inst(new T.IcosahedronGeometry(1, 1), accentMat, accentCrowns);
const cypressMesh = inst(new T.ConeGeometry(1, 1, 8), cypressMat, cypressCrowns);
const palmMesh = inst(new T.ConeGeometry(1, 1, 5), palmMat, palmCrowns);
const bushMesh = inst(new T.DodecahedronGeometry(1, 1), bushMat, bushes);
const grassMesh = inst(new T.PlaneGeometry(1, 1), grassMat, grassTufts);

/* --- DENİZ FENERİ, BALONLAR & YANGIN --- */
export { accentCrowns, accentMesh, birchCrowns, birchMesh, broadCrowns, broadMesh, bushMesh, bushes, cypressCrowns, cypressMesh, grassMesh, grassTufts, palmCrowns, palmMesh, pineCrowns, pineMesh };
