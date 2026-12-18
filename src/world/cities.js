// Şehirler: binalar, caddeler, parklar, simge yapılar.
import { S, T } from "../core/engine.js";
import { noise, rnd, segDist } from "../core/math.js";
import { B, L, Ph, box, cylUnit, inst, mBody, mChrome, octUnit, pitchRoof, unit } from "../core/materials.js";
import { CITIES_DATA, cityRadiusAt, fields, roads } from "./data.js";
import { height } from "./terrain.js";
import { asphalt, hwyTex, roadLights, roadPoles } from "./roads.js";
import { solid } from "./collision.js";
import { beacons } from "./airports.js";

/* --- ŞEHİRLER --- */
function makeFacadeTex(kind) {
  const c = document.createElement('canvas'),
    e = document.createElement('canvas');
  c.width = c.height = e.width = e.height = 512;
  const g = c.getContext('2d'),
    eg = e.getContext('2d');
  if (kind === 'glass') {
    const grd = g.createLinearGradient(0, 0, 0, 512);
    grd.addColorStop(0, '#2e5478');
    grd.addColorStop(0.5, '#213b54');
    grd.addColorStop(1, '#182a3d');
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 512);
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 16) {
      g.fillStyle = '#101d2b';
      g.fillRect(0, y, 512, 3);
      g.fillStyle = 'rgba(180,220,255,0.14)';
      g.fillRect(0, y + 3, 512, 2);
      for (let x = 0; x < 512; x += 16) {
        g.fillStyle = '#132233';
        g.fillRect(x, y, 2, 16);
        const lit = rnd() < 0.58;
        g.fillStyle = lit ? rnd() < 0.55 ? '#7cc0ec' : '#5898c8' : '#24405c';
        g.fillRect(x + 2, y + 4, 12, 11);
        if (lit) {
          eg.fillStyle = rnd() < 0.62 ? '#ffe6a8' : '#9cd6ff';
          eg.fillRect(x + 3, y + 5, 10, 9);
        }
      }
    }
  } else {
    g.fillStyle = '#ded7cc';
    g.fillRect(0, 0, 512, 512);
    eg.fillStyle = '#000';
    eg.fillRect(0, 0, 512, 512);
    // Kat silmeleri, balkon korkulukları ve çerçeveli pencereler
    for (let y = 6; y < 496; y += 28) {
      g.fillStyle = '#bfb6a8';
      g.fillRect(0, y - 3, 512, 4);
      g.fillStyle = 'rgba(80,72,64,0.22)';
      g.fillRect(0, y + 1, 512, 2);
      for (let x = 8; x < 496; x += 24) {
        const lit = rnd() < 0.48;
        g.fillStyle = '#ede8df';
        g.fillRect(x - 1, y + 3, 15, 17);
        g.fillStyle = '#2a3947';
        g.fillRect(x + 1, y + 4, 11, 14);
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.fillRect(x + 6, y + 4, 1, 14);
        if (lit) {
          eg.fillStyle = rnd() < 0.78 ? '#ffd478' : '#fff0c2';
          eg.fillRect(x + 2, y + 5, 9, 12);
        }
        if (x % 48 === 8) {
          g.fillStyle = '#7a828a';
          g.fillRect(x - 2, y + 16, 17, 4);
        }
      }
    }
  }
  const map = new T.CanvasTexture(c),
    emap = new T.CanvasTexture(e);
  map.wrapS = map.wrapT = emap.wrapS = emap.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return {
    map,
    emap
  };
}
const gTex = makeFacadeTex('glass'),
  aTex = makeFacadeTex('apt');
const glassCityMat = new T.MeshPhongMaterial({
  map: gTex.map,
  emissiveMap: gTex.emap,
  emissive: 0xffffff,
  emissiveIntensity: 1.15,
  shininess: 110,
  specular: 0xaad4ff
});
const cityMat = new T.MeshLambertMaterial({
  map: aTex.map,
  emissiveMap: aTex.emap,
  emissive: 0xffffff,
  emissiveIntensity: 1.1
});
const roofMat = L(0x4b525a),
  paveMat = L(0x464a50),
  parkMat = L(0x477d3b),
  balconyMat = L(0xc8cfd6);
const glassBuilds = [],
  cylGlassBuilds = [],
  octGlassBuilds = [],
  aptBuilds = [],
  roofParts = [],
  pitchedRoofs = [],
  podiums = [],
  balconies = [],
  spires = [],
  cityTopBeacons = [],
  street = [],
  streetPoles = [],
  cityParks = [],
  cityAsphalt = [];
const aptColors = [0xf2ece1, 0xe8d8c3, 0xdec7b2, 0xd0dce2, 0xdcd9d0, 0xe6cfc0],
  glassColors = [0xc5dff2, 0xb8d4e8, 0xd6e6f2, 0xaac8de, 0xdce8f0];
function addStreetLamp(x, y, z) {
  streetPoles.push([x, y + 4.2, z, 0.35, 8.4, 0.35, 0x525a64]);
  street.push([x, y + 8.6, z, 1.3, 0.7, 1.3]);
}
function buildCityStadium(sx, sz) {
  const sh = height(sx, sz),
    sg = new T.Group();
  sg.position.set(sx, sh + 0.5, sz);
  const bowl = new T.Mesh(new T.CylinderGeometry(115, 96, 28, 32, 1, true), Ph(0xe2e6eb, 45));
  bowl.position.y = 14;
  sg.add(bowl);
  const rim = new T.Mesh(new T.TorusGeometry(106, 12, 10, 32), Ph(0xf0f4f8, 60));
  rim.rotation.x = Math.PI / 2;
  rim.scale.set(1, 1, 0.35);
  rim.position.y = 28;
  sg.add(rim);
  const turf = new T.Mesh(new T.CylinderGeometry(86, 86, 1, 24), L(0x3c8f36));
  turf.position.y = 1.2;
  sg.add(turf);
  S.add(sg);
  solid(sx, sz, 215, 215, sh + 32);
}
function buildCityLandmark(c) {
  const {
    cx,
    cz,
    kind
  } = c;
  const ch = height(cx, cz);
  if (kind === 'bridge') {
    const bx = -7600,
      bz = -5200,
      bg = new T.Group();
    bg.position.set(bx, 18, bz);
    box(980, 4, 34, asphalt, 0, 28, 0, bg);
    for (const tx of [-240, 240]) {
      for (const tz of [-18, 18]) box(8, 145, 8, mBody, tx, 68, tz, bg);
      box(8, 8, 44, mBody, tx, 136, 0, bg);
      box(8, 8, 44, mBody, tx, 82, 0, bg);
    }
    const bcnL = new T.Mesh(new T.SphereGeometry(2.5, 8, 8), B(0xff3322));
    bcnL.position.set(-240, 144, 0);
    bg.add(bcnL);
    beacons.push(bcnL);
    const bcnR = new T.Mesh(new T.SphereGeometry(2.5, 8, 8), B(0xff3322));
    bcnR.position.set(240, 144, 0);
    bg.add(bcnR);
    beacons.push(bcnR);
    S.add(bg);
    for (const tx of [-240, 240]) solid(bx + tx, bz, 12, 46, 160);
  } else if (kind === 'clock') {
    const kg = new T.Group();
    kg.position.set(cx, ch + 0.6, cz);
    box(14, 6, 14, L(0xe6dec8), 0, 3, 0, kg);
    box(8, 38, 8, L(0xf2ead6), 0, 24, 0, kg);
    box(9.5, 8, 9.5, Ph(0x2c4a66, 70), 0, 46, 0, kg);
    const dome = new T.Mesh(new T.SphereGeometry(4.5, 12, 8), mChrome);
    dome.position.y = 52;
    kg.add(dome);
    S.add(kg);
    solid(cx, cz, 16, 16, ch + 56);
  } else if (kind === 'capital') {
    const ag = new T.Group();
    ag.position.set(cx, ch + 0.6, cz);
    const sh = new T.Mesh(new T.CylinderGeometry(8, 12, 135, 16), Ph(0xe8ecf0, 60));
    sh.position.y = 68;
    ag.add(sh);
    const orb = new T.Mesh(new T.SphereGeometry(20, 18, 14), Ph(0x285680, 120));
    orb.scale.set(1, 0.55, 1);
    orb.position.y = 138;
    ag.add(orb);
    const sp = new T.Mesh(new T.CylinderGeometry(0.6, 2.2, 35, 8), mChrome);
    sp.position.y = 162;
    ag.add(sp);
    S.add(ag);
    solid(cx, cz, 28, 28, ch + 175);
  } else if (kind === 'castle') {
    const cg = new T.Group();
    cg.position.set(cx, ch + 0.6, cz);
    const mound = new T.Mesh(new T.CylinderGeometry(68, 92, 24, 20), L(0x8c7b62));
    mound.position.y = 12;
    cg.add(mound);
    const wall = new T.Mesh(new T.CylinderGeometry(62, 64, 22, 16), L(0xd4c3a3));
    wall.position.y = 34;
    cg.add(wall);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      box(12, 28, 12, L(0xc4b08e), Math.cos(a) * 62, 36, Math.sin(a) * 62, cg);
    }
    S.add(cg);
    solid(cx, cz, 140, 140, ch + 50);
  } else if (kind === 'cappadocia') {
    const mRock = L(0xd9b89c),
      mCap = L(0x9e7356);
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 6.28,
        d = 280 + rnd() * 520,
        px = cx + Math.cos(a) * d,
        pz = cz + Math.sin(a) * d,
        ph = height(px, pz),
        h = 24 + rnd() * 36;
      const body = new T.Mesh(new T.ConeGeometry(7 + rnd() * 5, h, 9), mRock);
      body.position.set(px, ph + h * 0.5, pz);
      S.add(body);
      const cap = new T.Mesh(new T.SphereGeometry(5 + rnd() * 3, 8, 8), mCap);
      cap.scale.set(1.2, 0.65, 1.2);
      cap.position.set(px, ph + h, pz);
      S.add(cap);
    }
  } else if (kind === 'port_coal') {
    const mCrane = Ph(0xd9482b, 50);
    for (let i = 0; i < 3; i++) {
      const pz = cz - 140 + i * 140,
        px = cx - 650,
        ph = height(px, pz);
      box(14, 44, 14, mCrane, px, ph + 22, pz);
      box(42, 3, 4, mCrane, px + 10, ph + 45, pz);
    }
  }
}
for (const cObj of CITIES_DATA) {
  const {
    name: cname,
    cx,
    cz,
    r,
    max
  } = cObj;
  const cRoadTex = hwyTex.clone();
  cRoadTex.needsUpdate = true;
  cRoadTex.repeat.set(1, 18);
  const cRoadMat = new T.MeshLambertMaterial({
    map: cRoadTex
  });
  const ch = height(cx, cz);
  const mainNS = new T.Mesh(new T.BoxGeometry(26, 0.45, r * 2.05), cRoadMat);
  mainNS.position.set(cx, ch + 0.65, cz);
  S.add(mainNS);
  const mainEW = new T.Mesh(new T.BoxGeometry(26, 0.45, r * 2.05), cRoadMat);
  mainEW.rotation.y = Math.PI / 2;
  mainEW.position.set(cx, ch + 0.68, cz);
  S.add(mainEW);
  const diagAng = 0.52 + (cx * 0.001 + cz * 0.001) % 0.6;
  const diagAve = new T.Mesh(new T.BoxGeometry(18, 0.44, r * 2.1), cRoadMat);
  diagAve.rotation.y = diagAng;
  diagAve.position.set(cx, ch + 0.66, cz);
  S.add(diagAve);
  const dSin = Math.sin(diagAng),
    dCos = Math.cos(diagAng);
  const diagA = [cx - dSin * r * 1.05, cz - dCos * r * 1.05],
    diagB = [cx + dSin * r * 1.05, cz + dCos * r * 1.05];
  const plaza = new T.Mesh(new T.CylinderGeometry(36, 36, 0.6, 24), paveMat);
  plaza.position.set(cx, ch + 0.72, cz);
  S.add(plaza);
  cityAsphalt.push([cx - 16, ch + 0.55, cz, 7, 0.65, r * 2.0, 0x9ca2a8], [cx + 16, ch + 0.55, cz, 7, 0.65, r * 2.0, 0x9ca2a8]);
  const subRoads = [];
  for (const off of [-r * 0.52, r * 0.52]) {
    const ox = (rnd() - .5) * 120,
      oz = (rnd() - .5) * 120;
    const subEW = new T.Mesh(new T.BoxGeometry(15, 0.42, r * 1.55), cRoadMat);
    subEW.rotation.y = Math.PI / 2;
    subEW.position.set(cx + ox, ch + 0.60, cz + off);
    S.add(subEW);
    const subNS = new T.Mesh(new T.BoxGeometry(15, 0.42, r * 1.55), cRoadMat);
    subNS.position.set(cx + off, ch + 0.62, cz + oz);
    S.add(subNS);
    subRoads.push([[cx + ox - r * 0.77, cz + off], [cx + ox + r * 0.77, cz + off]], [[cx + off, cz + oz - r * 0.77], [cx + off, cz + oz + r * 0.77]]);
  }
  for (let d = -r * 0.92; d <= r * 0.92; d += 160) {
    if (Math.abs(d) < 60) continue;
    addStreetLamp(cx + 15, ch + 0.7, cz + d);
    addStreetLamp(cx + d, ch + 0.7, cz + 15);
  }
  cityParks.push([cx + 120, height(cx + 120, cz + 120) + 0.6, cz + 120, 105, 0.6, 105, 0x4a853c]);
  if (cname === 'İstanbul' || cname === 'Ankara') buildCityStadium(cx - 320, cz + 320);
  buildCityLandmark(cObj);
  const step = r > 1200 ? 115 : 96;
  const span = Math.ceil(r * 1.45);
  for (let gx = -span; gx <= span; gx += step) for (let gz = -span; gz <= span; gz += step) {
    const x = gx + (rnd() - .5) * step * 0.28,
      z = gz + (rnd() - .5) * step * 0.28;
    const effR = cityRadiusAt(cObj, x, z);
    const d = Math.hypot(x, z) / effR;
    if (d > 1.02 || rnd() < (d > 0.78 ? 0.34 : 0.14)) continue;
    const px = cx + x,
      pz = cz + z;
    // Ana caddeler, çapraz bulvar ve ara sokakların içine bina koyma!
    if (Math.abs(x) < 46 || Math.abs(z) < 46) continue;
    if (segDist(px, pz, diagA, diagB) < 34) continue;
    if (subRoads.some(sr => segDist(px, pz, sr[0], sr[1]) < 32)) continue;
    if (Math.abs(x - 120) < 68 && Math.abs(z - 120) < 68) continue;
    if ((cname === 'İstanbul' || cname === 'Ankara') && Math.hypot(x + 320, z - 320) < 145) continue;
    if (fields.some(f => px > f[0] - 320 && px < f[0] + 640 && Math.abs(pz - f[1]) < 1780)) continue;
    if (roads.some(q => segDist(px, pz, q[0], q[1]) < 55)) continue;
    const gy = height(px, pz);
    const subHub = noise(px / 310, pz / 310) > 0.62;
    const isCore = (d < 0.45 || subHub && d < 0.75) && max > 220,
      w = 26 + rnd() * 34,
      dep = 24 + rnd() * 34;
    const h = (isCore ? 74 + Math.pow(rnd(), 1.55) * (max - 35) : 17 + Math.pow(rnd(), 2.1) * (max * 0.56)) * (1 - d * 0.52);
    const rotY = rnd() < 0.34 ? (rnd() - 0.5) * 0.38 : 0;
    solid(px, pz, w, dep, gy + h);
    if (isCore && h > 78) {
      const gc = glassColors[rnd() * glassColors.length | 0],
        podH = 14 + rnd() * 10,
        midH = h * 0.74,
        topH = h - podH - midH;
      podiums.push([px, gy + podH / 2 - 1.5, pz, w * 1.16, podH + 3, dep * 1.16, 0x555e68, 0, rotY, 0]);
      const shapePick = rnd();
      if (shapePick < 0.28) {
        const rad = Math.min(w, dep) * 0.50;
        cylGlassBuilds.push([px, gy + podH + midH / 2, pz, rad, midH, rad, gc, 0, rotY, 0]);
        if (topH > 12) cylGlassBuilds.push([px, gy + podH + midH + topH / 2, pz, rad * 0.72, topH, rad * 0.72, gc, 0, rotY, 0]);
        roofParts.push([px, gy + h + 1.6, pz, rad * 0.9, 3.2, rad * 0.9, 0x3d444d, 0, rotY, 0]);
      } else if (shapePick < 0.55) {
        const rad = Math.min(w, dep) * 0.52;
        octGlassBuilds.push([px, gy + podH + midH / 2, pz, rad, midH, rad, gc, 0, rotY, 0]);
        if (topH > 12) octGlassBuilds.push([px, gy + podH + midH + topH / 2, pz, rad * 0.75, topH, rad * 0.75, gc, 0, rotY, 0]);
        roofParts.push([px, gy + h + 1.6, pz, rad * 0.85, 3.2, rad * 0.85, 0x3d444d, 0, rotY, 0]);
      } else {
        glassBuilds.push([px, gy + podH + midH / 2, pz, w, midH, dep, gc, 0, rotY, 0]);
        if (topH > 12) glassBuilds.push([px, gy + podH + midH + topH / 2, pz, w * 0.72, topH, dep * 0.72, gc, 0, rotY, 0]);
        roofParts.push([px, gy + h + 1.8, pz, w * 0.42, 3.6, dep * 0.42, 0x3d444d, 0, rotY, 0]);
      }
      if (h > 148) {
        const spH = 24 + rnd() * 26;
        spires.push([px, gy + h + spH / 2, pz, 1.4, spH, 1.4, 0xd0d8e0]);
        cityTopBeacons.push([px, gy + h + spH + 1.5, pz, 3.2, 3.2, 3.2]);
      }
    } else {
      // Zemin kaideli, balkonlu, L-kanatlı ve düzgün çatılı gerçekçi konut/apartman modelleri
      const ac = aptColors[rnd() * aptColors.length | 0];
      const baseH = 3.2;
      podiums.push([px, gy + baseH / 2 - 1.8, pz, w * 1.04, baseH + 3.6, dep * 1.04, 0x646c75, 0, rotY, 0]);
      aptBuilds.push([px, gy + h / 2, pz, w, h, dep, ac, 0, rotY, 0]);
      // Çok katlı apartmanlara balkon katları
      if (h >= 24 && rnd() < 0.55) {
        const tiers = Math.min(3, Math.floor(h / 12));
        for (let bt = 1; bt <= tiers; bt++) {
          const by = gy + bt * (h / (tiers + 1));
          balconies.push([px, by, pz, w * 1.06, 1.2, dep * 0.58, 0xc8cfd6, 0, rotY, 0]);
        }
      }
      // Bazı binalara yan kanat (L-plan) ekle
      if (h < 44 && rnd() < 0.38) {
        const wh = h * (0.62 + rnd() * 0.22),
          ww = w * 0.56,
          wd = dep * 0.52;
        const offX = Math.cos(rotY) * w * 0.36,
          offZ = -Math.sin(rotY) * w * 0.36;
        aptBuilds.push([px + offX, gy + wh / 2, pz + offZ, ww, wh, wd, ac, 0, rotY, 0]);
      }
      if (h < 42 && rnd() < 0.48) {
        const roofH = 7.5 + rnd() * 2.5;
        pitchedRoofs.push([px, gy + h + roofH * 0.5, pz, w * 1.05, roofH, dep * 1.05, rnd() < 0.55 ? 0xb34734 : 0x78523d, 0, rotY, 0]);
        if (rnd() < 0.6) roofParts.push([px + w * 0.18, gy + h + roofH * 0.65, pz, 2.4, 4.2, 2.4, 0x8c4a3e, 0, rotY, 0]);
      } else {
        roofParts.push([px, gy + h + 1.1, pz, w * 0.94, 2.2, dep * 0.94, 0x494f57, 0, rotY, 0]);
        roofParts.push([px, gy + h + 3.2, pz, w * 0.32, 2.8, dep * 0.32, 0x6b7280, 0, rotY, 0]);
      }
    }
  }
}
inst(unit, paveMat, cityAsphalt);
inst(unit, parkMat, cityParks);
inst(unit, paveMat, podiums);
inst(unit, glassCityMat, glassBuilds);
inst(cylUnit, glassCityMat, cylGlassBuilds);
inst(octUnit, glassCityMat, octGlassBuilds);
inst(unit, cityMat, aptBuilds);
inst(unit, balconyMat, balconies);
inst(unit, roofMat, roofParts);
inst(pitchRoof, L(0xffffff), pitchedRoofs);
inst(unit, mChrome, spires);
inst(unit, L(0x525a64), roadPoles);
inst(unit, L(0x525a64), streetPoles);
const streetMesh = inst(unit, B(0xffe08a), street),
  roadRedMesh = inst(unit, B(0xffe4a0), roadLights),
  cityBeaconMesh = inst(unit, B(0xff2211), cityTopBeacons);

/* çiftlikler */
export { cityBeaconMesh, cityMat, glassCityMat, roadRedMesh, streetMesh };
