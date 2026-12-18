// Fırtınalardan kaçınan A* rota planlayıcı.
import { clamp } from "../core/math.js";
import { HALF } from "../world/data.js";
import { weatherZones } from "../world/weather.js";
import { pos } from "./flight.js";

/* --- AKILLI A* FIRTINA KAÇINMA NAVİGASYON MOTORU --- */
let navTargetCity = null;
let navWaypoints = [];
let navDirectDist = 0,
  navSafeDist = 0;
function computeSafeRoute(sx, sz, tx, tz) {
  const G = 44,
    STEP = HALF * 2 / G;
  const toG = v => clamp(Math.floor((v + HALF) / STEP), 0, G - 1);
  const toW = i => (i + 0.5) * STEP - HALF;
  const startI = toG(sx),
    startJ = toG(sz),
    endI = toG(tx),
    endJ = toG(tz);
  const costGrid = new Float32Array(G * G).fill(1);
  for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const wx = toW(i),
      wz = toW(j);
    let c = 1;
    for (const w of weatherZones) {
      const d = Math.hypot(wx - w.x, wz - w.z);
      if (w.type === 'hurricane' && d < w.r * 1.18) c += 90;else if (w.type === 'storm' && d < w.r * 1.12) c += 55;else if (w.type === 'snow' && d < w.r) c += 4;
    }
    costGrid[j * G + i] = c;
  }
  costGrid[startJ * G + startI] = 1;
  costGrid[endJ * G + endI] = 1;
  const gScore = new Float32Array(G * G).fill(1e9);
  const cameFrom = new Int32Array(G * G).fill(-1);
  const closed = new Uint8Array(G * G);
  const startKey = startJ * G + startI,
    endKey = endJ * G + endI;
  gScore[startKey] = 0;
  const open = [{
    k: startKey,
    f: Math.hypot(endI - startI, endJ - startJ)
  }];
  const dirs = [[-1, 0, 1], [1, 0, 1], [0, -1, 1], [0, 1, 1], [-1, -1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [1, 1, 1.414]];
  while (open.length) {
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) if (open[i].f < open[bestIdx].f) bestIdx = i;
    const cur = open.splice(bestIdx, 1)[0];
    if (cur.k === endKey) break;
    if (closed[cur.k]) continue;
    closed[cur.k] = 1;
    const ci = cur.k % G,
      cj = cur.k / G | 0;
    for (const [dx, dz, dist] of dirs) {
      const ni = ci + dx,
        nj = cj + dz;
      if (ni < 0 || ni >= G || nj < 0 || nj >= G) continue;
      const nk = nj * G + ni;
      if (closed[nk]) continue;
      const ng = gScore[cur.k] + dist * costGrid[nk];
      if (ng < gScore[nk]) {
        gScore[nk] = ng;
        cameFrom[nk] = cur.k;
        open.push({
          k: nk,
          f: ng + Math.hypot(endI - ni, endJ - nj)
        });
      }
    }
  }
  const raw = [];
  let cur = endKey;
  while (cur !== -1 && cur !== startKey) {
    raw.push({
      x: toW(cur % G),
      z: toW(cur / G | 0)
    });
    cur = cameFrom[cur];
  }
  raw.reverse();
  if (raw.length) raw[raw.length - 1] = {
    x: tx,
    z: tz
  };else raw.push({
    x: tx,
    z: tz
  });
  const smooth = [];
  for (let i = 0; i < raw.length; i++) {
    if (i === raw.length - 1 || i % 2 === 0) smooth.push(raw[i]);
  }
  navWaypoints = smooth;
  navDirectDist = Math.hypot(tx - sx, tz - sz);
  let sd = 0,
    px = sx,
    pz = sz;
  for (const p of navWaypoints) {
    sd += Math.hypot(p.x - px, p.z - pz);
    px = p.x;
    pz = p.z;
  }
  navSafeDist = sd;
}
function setNavTarget(cityObj) {
  navTargetCity = cityObj;
  if (!cityObj) {
    navWaypoints = [];
    return;
  }
  computeSafeRoute(pos.x, pos.z, cityObj.ax, cityObj.az);
}

/* kar ve yağmur partikülleri */
export { computeSafeRoute, navSafeDist, navTargetCity, navWaypoints, setNavTarget };
