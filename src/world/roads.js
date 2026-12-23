// Otoyollar, kavşaklar ve yol trafiği.
import { S, T } from "../core/engine.js";
import { clamp, rnd } from "../core/math.js";
import { B, L, Ph, box, mChrome } from "../core/materials.js";
import { junctions, lakeRadiusAt, lakes, roadRoutes } from "./data.js";
import { groundAt, height } from "./terrain.js";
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
// Yolun yüzey yüksekliği: göl üstünde su seviyesinin üzerinden köprü gibi geçer, kıyıda araziye yumuşak iner.
function roadHeight(x, z) {
  let h = Math.max(groundAt(x, z), WATER_Y + 0.6);
  for (const lk of lakes) {
    const d = Math.hypot(x - lk[1], z - lk[2]);
    if (d > lk[3] * 1.45) continue;
    const er = lakeRadiusAt(x, z, lk),
      k = clamp((er * 1.15 - d) / (er * 0.15));
    h += Math.max(0, lk[4] + 2.4 - h) * k;
  }
  return h;
}
// Güzergâhın toplam uzunluğu ve başlangıçtan her noktasına kadar olan mesafe
const paths = roadRoutes.map(pts => {
  const at = [0];
  for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return {
    pts,
    at,
    len: at[at.length - 1]
  };
});
// Güzergâhın d metresindeki nokta (x, z) ve gidiş yönü (dx, dz birim vektör)
function pathPoint(path, d) {
  const { pts, at } = path;
  let i = 1;
  while (i < pts.length - 1 && at[i] < d) i++;
  const a = pts[i - 1],
    b = pts[i],
    seg = at[i] - at[i - 1],
    dx = (b[0] - a[0]) / seg,
    dz = (b[1] - a[1]) / seg,
    k = d - at[i - 1];
  return {
    x: a[0] + dx * k,
    z: a[1] + dz * k,
    dx,
    dz
  };
}
function buildTerrainRoad(path, width, mat, yOff) {
  const stops = [];
  for (let i = 1; i < path.at.length; i++) {
    const from = path.at[i - 1],
      seg = path.at[i] - from,
      n = Math.ceil(seg / 30);
    for (let k = 0; k < n; k++) stops.push(from + seg * k / n);
  }
  stops.push(path.len);
  const posArr = [],
    uvArr = [],
    idx = [];
  stops.forEach((d, i) => {
    // Köşede iki parçanın yön ortalaması: şerit kenarları kesintisiz birleşir
    const p = pathPoint(path, d),
      q = pathPoint(path, Math.min(path.len, d + 0.01)),
      dl = Math.hypot(p.dx + q.dx, p.dz + q.dz),
      nx = -(p.dz + q.dz) / dl * width * 0.5,
      nz = (p.dx + q.dx) / dl * width * 0.5;
    const hL = roadHeight(p.x + nx, p.z + nz) + yOff,
      hR = roadHeight(p.x - nx, p.z - nz) + yOff;
    posArr.push(p.x + nx, hL, p.z + nz, p.x - nx, hR, p.z - nz);
    uvArr.push(0, d / 34, 1, d / 34);
    if (i < stops.length - 1) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  });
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
for (const path of paths) {
  buildTerrainRoad(path, 28, hwyMat, 0.75);
  const steps = Math.max(5, Math.floor(path.len / 450));
  for (let i = 1; i < steps; i++) {
    const p = pathPoint(path, path.len * i / steps),
      nx = -p.dz * 16.2,
      nz = p.dx * 16.2,
      rh = roadHeight(p.x, p.z);
    roadPoles.push([p.x + nx, rh + 4.5, p.z + nz, 0.45, 9.0, 0.45, 0x6d757e]);
    roadLights.push([p.x + nx * 0.92, rh + 9.1, p.z + nz * 0.92, 1.6, 0.6, 1.6]);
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
const vehicles = [];
paths.forEach((path, ri) => {
  for (const dir of [1, -1]) {
    for (let k = 0; k < 3; k++) {
      const mesh = makeCarMesh(0, carColors[(ri + k) % carColors.length]);
      S.add(mesh);
      vehicles.push({
        path,
        dir,
        t: 0.1 + k * 0.28,
        spd: 32 + rnd() * 8,
        mesh
      });
    }
  }
});
function updateTraffic(dt) {
  for (const v of vehicles) {
    v.t += v.dir * (v.spd / v.path.len) * dt;
    if (v.t > 0.95) v.t = 0.05;else if (v.t < 0.05) v.t = 0.95;
    const p = pathPoint(v.path, v.path.len * v.t),
      vx = p.x - p.dz * v.dir * 6.5,
      vz = p.z + p.dx * v.dir * 6.5;
    v.mesh.position.set(vx, roadHeight(vx, vz) + 0.78, vz);
    v.mesh.rotation.y = Math.atan2(p.dx * v.dir, p.dz * v.dir) + Math.PI;
  }
}
export { asphalt, green, hwyTex, lamp, red, roadLights, roadPoles, updateTraffic };
