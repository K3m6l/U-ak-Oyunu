// Su sıçraması, iz/duman şeritleri, patlama ve enkaz.
import { state } from "../core/state.js";
import { S, T, V } from "../core/engine.js";
import { clamp } from "../core/math.js";

/* --- PARTİKÜLLER, İZLER & KAZA --- */
const SPRAY_N = 200,
  sprayPos = new Float32Array(SPRAY_N * 3),
  sprayVel = [],
  sprayLife = new Float32Array(SPRAY_N);
for (let i = 0; i < SPRAY_N; i++) {
  sprayVel.push(V(0, 0, 0));
  sprayLife[i] = 0;
  sprayPos[i * 3 + 1] = -9999;
}
const sprayGeo = new T.BufferGeometry();
sprayGeo.setAttribute('position', new T.BufferAttribute(sprayPos, 3));
function makeCircleSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
const circleTex = makeCircleSprite();
const sprayPts = new T.Points(sprayGeo, new T.PointsMaterial({
  color: 0xeaf7ff,
  size: 6.8,
  map: circleTex,
  transparent: true,
  opacity: 0.80,
  depthWrite: false
}));
sprayPts.frustumCulled = false;
S.add(sprayPts);
let sprayIdx = 0;
function spawnSpray(x, y, z, vx, vy, vz, count = 2) {
  for (let c = 0; c < count; c++) {
    const i = sprayIdx++ % SPRAY_N;
    sprayPos[i * 3] = x + (Math.random() - .5) * 4;
    sprayPos[i * 3 + 1] = y + Math.random() * 1.2;
    sprayPos[i * 3 + 2] = z + (Math.random() - .5) * 4;
    sprayVel[i].set(vx + (Math.random() - .5) * 14, vy + Math.random() * 10, vz + (Math.random() - .5) * 14);
    sprayLife[i] = 0.75 + Math.random() * 0.65;
  }
}
function updateSpray(dt) {
  for (let i = 0; i < SPRAY_N; i++) {
    if (sprayLife[i] > 0) {
      sprayLife[i] -= dt;
      sprayVel[i].y -= 18 * dt;
      sprayPos[i * 3] += sprayVel[i].x * dt;
      sprayPos[i * 3 + 1] += sprayVel[i].y * dt;
      sprayPos[i * 3 + 2] += sprayVel[i].z * dt;
      if (sprayLife[i] <= 0) sprayPos[i * 3 + 1] = -9999;
    }
  }
  sprayGeo.attributes.position.needsUpdate = true;
}
function createRibbonTrail(maxPts = 75, baseWidth = 0.65, maxLife = 1.35, opacity = 0.62) {
  const pos = new Float32Array(maxPts * 2 * 3),
    col = new Float32Array(maxPts * 2 * 3),
    idx = [];
  for (let i = 0; i < maxPts - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false
  }));
  mesh.frustumCulled = false;
  S.add(mesh);
  const pts = [];
  let wasActive = false;
  return {
    push(p, sideDir, r, g, b, active) {
      if (!active) {
        wasActive = false;
        return;
      }
      if (!wasActive && pts.length > 0) pts.length = 0;
      wasActive = true;
      pts.unshift({
        p: p.clone(),
        s: sideDir.clone(),
        r,
        g,
        b,
        age: 0
      });
      if (pts.length > maxPts) pts.length = maxPts;
    },
    update(dt) {
      for (let i = pts.length - 1; i >= 0; i--) {
        pts[i].age += dt;
        if (pts[i].age >= maxLife) pts.splice(i, 1);
      }
      for (let i = 0; i < maxPts; i++) {
        const k = i * 6;
        if (i < pts.length && pts.length > 1) {
          const pt = pts[i],
            t = clamp(1 - pt.age / maxLife, 0, 1),
            w = baseWidth * (0.25 + 0.75 * t) * t;
          pos[k] = pt.p.x - pt.s.x * w;
          pos[k + 1] = pt.p.y - pt.s.y * w;
          pos[k + 2] = pt.p.z - pt.s.z * w;
          pos[k + 3] = pt.p.x + pt.s.x * w;
          pos[k + 4] = pt.p.y + pt.s.y * w;
          pos[k + 5] = pt.p.z + pt.s.z * w;
          col[k] = col[k + 3] = pt.r * t;
          col[k + 1] = col[k + 4] = pt.g * t;
          col[k + 2] = col[k + 5] = pt.b * t;
        } else {
          const lp = pts.length ? pts[pts.length - 1].p : {
            x: 0,
            y: -9999,
            z: 0
          };
          pos[k] = pos[k + 3] = lp.x;
          pos[k + 1] = pos[k + 4] = lp.y;
          pos[k + 2] = pos[k + 5] = lp.z;
        }
      }
      geo.attributes.position.needsUpdate = true;
      geo.attributes.color.needsUpdate = true;
    },
    clear() {
      pts.length = 0;
      wasActive = false;
      for (let i = 1; i < pos.length; i += 3) pos[i] = -9999;
      geo.attributes.position.needsUpdate = true;
    }
  };
}
const wingTrailL = createRibbonTrail(75, 0.42, 1.1, 0.58),
  wingTrailR = createRibbonTrail(75, 0.42, 1.1, 0.58),
  smokeTrail = createRibbonTrail(100, 1.15, 2.2, 0.72);
state.smokeMode = 0;
const SMOKE_COLS = [[1, 1, 1], [1, 0.28, 0.22], [0.2, 0.75, 1], [1, 0.82, 0.18]];
const EXP_N = 160,
  expPos = new Float32Array(EXP_N * 3),
  expCol = new Float32Array(EXP_N * 3),
  expVel = [],
  expLife = new Float32Array(EXP_N),
  expMax = new Float32Array(EXP_N);
for (let i = 0; i < EXP_N; i++) {
  expVel.push(V(0, 0, 0));
  expLife[i] = 0;
  expPos[i * 3 + 1] = -9999;
}
const expGeo = new T.BufferGeometry();
expGeo.setAttribute('position', new T.BufferAttribute(expPos, 3));
expGeo.setAttribute('color', new T.BufferAttribute(expCol, 3));
const expPts = new T.Points(expGeo, new T.PointsMaterial({
  size: 15,
  map: circleTex,
  vertexColors: true,
  transparent: true,
  opacity: 0.92,
  depthWrite: false
}));
expPts.frustumCulled = false;
S.add(expPts);
const debris = [];
for (let i = 0; i < 18; i++) {
  const m = new T.Mesh(new T.BoxGeometry(1.4, 0.3, 1.8), new T.MeshPhongMaterial({
    color: 0x444444
  }));
  m.visible = false;
  S.add(m);
  debris.push({
    m,
    vel: V(0, 0, 0),
    ang: V(0, 0, 0),
    active: false
  });
}
let crashVel = V(0, 0, 0);
state.shake = 0;
state.burnTimer = 0;
function spawnExplosion(x, y, z, baseVel, count = 100) {
  for (let i = 0; i < count; i++) {
    const idx = i % EXP_N;
    expPos[idx * 3] = x + (Math.random() - .5) * 4;
    expPos[idx * 3 + 1] = y + Math.random() * 3;
    expPos[idx * 3 + 2] = z + (Math.random() - .5) * 4;
    const spd = 15 + Math.random() * 55,
      a = Math.random() * 6.28,
      el = 0.2 + Math.random() * 1.1;
    expVel[idx].set(baseVel.x * 0.35 + Math.cos(a) * spd, Math.sin(el) * spd + 12, baseVel.z * 0.35 + Math.sin(a) * spd);
    const ml = 1.2 + Math.random() * 2.0;
    expLife[idx] = ml;
    expMax[idx] = ml;
    const f = Math.random() < 0.65;
    expCol[idx * 3] = f ? 1.0 : 0.18;
    expCol[idx * 3 + 1] = f ? 0.35 + Math.random() * 0.55 : 0.18;
    expCol[idx * 3 + 2] = f ? 0.05 : 0.20;
  }
  expGeo.attributes.position.needsUpdate = true;
  expGeo.attributes.color.needsUpdate = true;
}

/* --- KLASİK GÖREVLER + KARİYER KARGO/YOLCU KONTRATLARI --- */
export { EXP_N, SMOKE_COLS, crashVel, debris, expCol, expGeo, expLife, expMax, expPos, expVel, smokeTrail, spawnExplosion, spawnSpray, updateSpray, wingTrailL, wingTrailR };
