// Otoyollar, kavşaklar ve yol trafiği.
import { S, T } from "../core/engine.js";
import { rnd } from "../core/math.js";
import { B, L, Ph, box, mChrome } from "../core/materials.js";
import { junctions, roads } from "./data.js";
import { height } from "./terrain.js";
import { WATER_Y } from "./water.js";

/* --- YOLLAR, KAVŞAKLAR & TRAFİK --- */
const asphalt = L(0x34373c),
  white = B(0xdddddd),
  lamp = B(0xffe08a),
  red = B(0xff4433),
  green = B(0x33ff77);
function makeRoadTex(kind) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const g = c.getContext('2d');
  if (kind === 'asphalt') {
    g.fillStyle = '#2a2e35';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = '#8d939c';
    g.fillRect(0, 0, 7, 256);
    g.fillRect(121, 0, 7, 256);
    g.fillStyle = '#eef2f7';
    g.fillRect(10, 0, 4, 256);
    g.fillRect(114, 0, 4, 256);
    g.fillStyle = '#f5c438';
    for (let y = 8; y < 256; y += 42) {
      g.fillRect(60, y, 3, 24);
      g.fillRect(65, y, 3, 24);
    }
  } else {
    g.fillStyle = '#8f724c';
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = 'rgba(75,56,34,0.45)';
    g.fillRect(28, 0, 18, 256);
    g.fillRect(82, 0, 18, 256);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  return t;
}
const hwyTex = makeRoadTex('asphalt'),
  dirtTex = makeRoadTex('dirt');
function buildTerrainRoad(a, b, width, mat, yOff) {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz),
    segs = Math.max(18, Math.floor(len / 110));
  const nx = -dz / len * (width * 0.5),
    nz = dx / len * (width * 0.5);
  const posArr = [],
    uvArr = [],
    idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs,
      cx = a[0] + dx * t,
      cz = a[1] + dz * t;
    const hL = Math.max(height(cx + nx, cz + nz), WATER_Y + 0.6) + yOff,
      hR = Math.max(height(cx - nx, cz - nz), WATER_Y + 0.6) + yOff;
    posArr.push(cx + nx, hL, cz + nz, cx - nx, hR, cz - nz);
    uvArr.push(0, len * t / 34, 1, len * t / 34);
    if (i < segs) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(posArr, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvArr, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  S.add(new T.Mesh(geo, mat));
}
const hwyMat = new T.MeshLambertMaterial({
    map: hwyTex
  }),
  dirtMat = new T.MeshLambertMaterial({
    map: dirtTex
  });
const roadLights = [],
  roadPoles = [];
for (let ri = 0; ri < roads.length; ri++) {
  const [a, b] = roads[ri];
  buildTerrainRoad(a, b, 28, hwyMat, 0.75);
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz),
    steps = Math.max(5, Math.floor(len / 450));
  const nx = -dz / len * 16.2,
    nz = dx / len * 16.2;
  for (let i = 1; i < steps; i++) {
    const t = i / steps,
      rx = a[0] + dx * t,
      rz = a[1] + dz * t,
      rh = Math.max(height(rx, rz), WATER_Y + 0.6);
    roadPoles.push([rx + nx, rh + 4.5, rz + nz, 0.45, 9.0, 0.45, 0x6d757e]);
    roadLights.push([rx + nx * 0.92, rh + 9.1, rz + nz * 0.92, 1.6, 0.6, 1.6]);
  }
}
const mCurb = L(0xb8bec4),
  mIsland = L(0x4b873e);
for (const [jx, jz, jr] of junctions) {
  const jh = Math.max(height(jx, jz), 0.5);
  const jg = new T.Group();
  jg.position.set(jx, jh + 0.82, jz);
  jg.add(new T.Mesh(new T.CylinderGeometry(jr, jr, 0.55, 28), asphalt));
  const isl = new T.Mesh(new T.CylinderGeometry(jr * 0.38, jr * 0.38, 1.4, 24), mIsland);
  isl.position.y = 0.6;
  jg.add(isl);
  const spire = new T.Mesh(new T.ConeGeometry(1.4, 9.5, 8), mChrome);
  spire.position.y = 8.5;
  jg.add(spire);
  S.add(jg);
}
const carColors = [0xd93829, 0x1e64b8, 0xf2f4f7, 0x252a30, 0xe6a825, 0x2d8a4e];
function makeCarMesh(type, col) {
  const cg = new T.Group(),
    mCar = Ph(col, 90),
    mWin = Ph(0x142638, 140, 0.85);
  box(2.6, 0.95, 5.8, mCar, 0, 0.95, 0, cg);
  box(2.2, 0.85, 2.8, mCar, 0, 1.75, 0.2, cg);
  box(2.24, 0.68, 2.3, mWin, 0, 1.76, 0.18, cg);
  return cg;
}
const laneVehicles = new Map();
for (let ri = 0; ri < roads.length; ri++) {
  const [a, b] = roads[ri],
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    len = Math.hypot(dx, dz);
  const countPerLane = 3;
  for (const dir of [1, -1]) {
    const list = [];
    laneVehicles.set(ri + ':' + dir, list);
    for (let k = 0; k < countPerLane; k++) {
      const mesh = makeCarMesh(0, carColors[(ri + k) % carColors.length]);
      S.add(mesh);
      list.push({
        ri,
        dir,
        len,
        t: 0.1 + k * 0.28,
        spd: 32 + rnd() * 8,
        mesh
      });
    }
  }
}
function updateTraffic(dt) {
  for (const [, list] of laneVehicles) {
    for (const v of list) {
      v.t += v.dir * (v.spd / v.len) * dt;
      if (v.t > 0.95) v.t = 0.05;else if (v.t < 0.05) v.t = 0.95;
      const [a, b] = roads[v.ri],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        nx = -dz / v.len,
        nz = dx / v.len;
      const vx = a[0] + dx * v.t + nx * v.dir * 6.5,
        vz = a[1] + dz * v.t + nz * v.dir * 6.5,
        vy = Math.max(height(vx, vz), WATER_Y + 0.6) + 0.78;
      v.mesh.position.set(vx, vy, vz);
      v.mesh.rotation.y = Math.atan2(dx * v.dir, dz * v.dir) + Math.PI;
    }
  }
}
export { asphalt, green, hwyTex, lamp, red, roadLights, roadPoles, updateTraffic };
