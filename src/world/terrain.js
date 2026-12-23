// Yükseklik fonksiyonu height(x,z), zemin mesh'i, mevsim ve hava tanımları.
import { state } from "../core/state.js";
import { C, S, T } from "../core/engine.js";
import { clamp, fbm, hash, noise, rnd, segDist } from "../core/math.js";
import { HALF, cities, cityRadiusAt, farms, fields, inForestRegion, lakeRadiusAt, lakes, roads } from "./data.js";

function height(x, z) {
  let h = Math.max(1.5, (fbm(x / 2200, z / 2200) - .22) * 560 + (noise(x / 520, z / 520) - .5) * 95);
  const dErz = Math.hypot(x - 16500, z - 1400);
  if (dErz < 4500) h += clamp(1 - dErz / 4500) * 280;
  let flat = 1;
  for (const f of fields) flat = Math.min(flat, clamp((segDist(x, z, [f[0], f[1] - 1650], [f[0], f[1] + 1650]) - 650) / 720));
  for (const c of cities) {
    const dx = x - c[1],
      dz = z - c[2],
      d = Math.hypot(dx, dz);
    if (d < c[3] * 2.1) flat = Math.min(flat, clamp((d - cityRadiusAt(c, dx, dz) - 70) / 620));
  }
  for (const fm of farms) flat = Math.min(flat, clamp((Math.hypot(x - fm[1], z - fm[2]) - 420) / 460));
  for (const r of roads) flat = Math.min(flat, clamp((segDist(x, z, r[0], r[1]) - 160) / 420));
  h *= flat;
  const e = Math.max(Math.abs(x), Math.abs(z)) / HALF;
  if (e > .82) h += (e - .82) * 5 * (760 + 1350 * fbm(x / 950, z / 950));
  for (const lk of lakes) {
    const d = Math.hypot(x - lk[1], z - lk[2]);
    if (d < lk[3] * 1.9) {
      const er = lakeRadiusAt(x, z, lk);
      if (d < er) {
        const t = d / er;
        h = lk[4] - 18 * (1 - t * t);
      } else if (d < er * 1.65) {
        let k = clamp((d - er) / (er * 0.65));
        k = k * k * (3 - 2 * k);
        h = lk[4] * (1 - k) + h * k;
      }
    }
  }
  return h;
}
function makeGroundTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#dedede';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 18000; i++) {
    const x = rnd() * 512,
      y = rnd() * 512,
      v = 165 + rnd() * 80 | 0;
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.fillRect(x, y, 1 + rnd() * 3, 1 + rnd() * 3);
  }
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * 512,
      y = rnd() * 512,
      v = 115 + rnd() * 55 | 0;
    g.fillStyle = `rgba(${v},${v},${v},0.32)`;
    g.fillRect(x, y, 2 + rnd() * 7, 1 + rnd() * 4);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(220, 220);
  return t;
}
const GROUND_SEGS = 256,
  GROUND_STEP = HALF * 2 / GROUND_SEGS;
const ground = new T.PlaneGeometry(HALF * 2, HALF * 2, GROUND_SEGS, GROUND_SEGS);
ground.rotateX(-Math.PI / 2);
const P = ground.attributes.position;
for (let i = 0; i < P.count; i++) {
  P.setY(i, height(P.getX(i), P.getZ(i)));
}
ground.computeVertexNormals();
// Ekranda çizilen zemin üçgeninin yüksekliği. Fizik bunu kullanır; height() ise dünya üretimi içindir.
function groundAt(x, z) {
  const u = clamp((x + HALF) / GROUND_STEP, 0, GROUND_SEGS - 1e-6),
    v = clamp((z + HALF) / GROUND_STEP, 0, GROUND_SEGS - 1e-6),
    i = Math.floor(u),
    j = Math.floor(v),
    f = u - i,
    g = v - j,
    k = j * (GROUND_SEGS + 1) + i,
    b = P.getY(k + GROUND_SEGS + 1),
    d = P.getY(k + 1);
  if (f + g <= 1) {
    const a = P.getY(k);
    return a + (d - a) * f + (b - a) * g;
  }
  const c = P.getY(k + GROUND_SEGS + 2);
  return c + (b - c) * (1 - f) + (d - c) * (1 - g);
}
const N = ground.attributes.normal,
  col = new Float32Array(P.count * 3),
  rockCol = new T.Color(0x6d675e);
const SEASONS = [{
  id: 'spring',
  name: 'İlkbahar',
  tag: 'Canlı Yeşil & Çiçek',
  skyDay: 0x82c4f5,
  fog: 0x9bd2f8,
  pine: [0x185c28, 0x257835, 0x2e7568, 0x339142],
  broad: [0x429932, 0x5cb03c, 0x357d29, 0x74b83d],
  birch: [0xffd633, 0xff82b2, 0xc574e8, 0xffe45e],
  accent: [0xff6fa8, 0xff94c2, 0xffd426, 0xb86eff, 0xff5942],
  cypress: [0x1a4724, 0x22592e],
  palm: [0x3f8f34, 0x55a842],
  bush: [0x3b8531, 0x4fa13d, 0x63b349, 0xd4749c],
  grass: [0x62ab3e, 0x82c24a, 0xe6c84f],
  snow: false
}, {
  id: 'summer',
  name: 'Yaz',
  tag: 'Altın & Turkuaz',
  skyDay: 0x8fc4f0,
  fog: 0x9cc8ee,
  pine: [0x164f23, 0x216b2f, 0x2c6e63, 0x2d803a],
  broad: [0x347329, 0x498533, 0x2b6123, 0x699e36],
  birch: [0xffd230, 0xff7eb3, 0xe89b2d, 0x85c441],
  accent: [0xff66a3, 0xffc929, 0xb066ff, 0xff5238, 0xff8ec7],
  cypress: [0x173d20, 0x1f4f2a],
  palm: [0x428f36, 0x58a644],
  bush: [0x326e29, 0x448234, 0x55943f, 0xc99438],
  grass: [0x58963c, 0x7aa843, 0x9cb34c],
  snow: false
}, {
  id: 'autumn',
  name: 'Sonbahar',
  tag: 'Turuncu & Kızıl',
  skyDay: 0xa6bcd0,
  fog: 0xc2b8a8,
  pine: [0x204d25, 0x2e612d, 0x386e35],
  broad: [0xd97228, 0xe69c2e, 0xb04522, 0x7a8a34],
  birch: [0xebad28, 0xf27d24, 0xd44b22],
  accent: [0xd93b2b, 0xf29f24, 0xa83232, 0xe8c238, 0x7a6a2e],
  cypress: [0x224a25, 0x2f592c],
  palm: [0x738a34, 0x998e35],
  bush: [0xb86d2a, 0x8f5d28, 0xc98a2c],
  grass: [0xb59138, 0xc97b32, 0x8c7032],
  snow: false
}, {
  id: 'winter',
  name: 'Kış',
  tag: 'Karlı & Soğuk',
  skyDay: 0x9ab0c4,
  fog: 0xc8d6e2,
  pine: [0x224a35, 0x456b59, 0xdbe6ed],
  broad: [0x7a8085, 0x9ca6ad, 0xcad5de],
  birch: [0x969fa6, 0xb8c4cc, 0xdde6ed],
  accent: [0x9e7d78, 0xb8c4cc, 0x8f9aa3, 0xcad5de],
  cypress: [0x2b4d3b, 0x557364],
  palm: [0x4c7353, 0x768f78],
  bush: [0x6c7d73, 0x9cb0a6, 0xd0dde3],
  grass: [0xd8e4ec, 0xb8c8d4, 0xe8f0f5],
  snow: true
}];
const WEATHERS = [{
  id: 'clear',
  name: 'Açık Güneşli',
  tag: 'Net Görüş',
  fogNear: 4200,
  fogFar: 24000,
  cloudOp: 0.75,
  rain: false,
  storm: false
}, {
  id: 'cloudy',
  name: 'Parçalı Bulutlu',
  tag: 'Yumuşak Işık',
  fogNear: 2600,
  fogFar: 17500,
  cloudOp: 0.92,
  rain: false,
  storm: false
}, {
  id: 'rain',
  name: 'Yağmurlu',
  tag: 'Sağanak & Sis',
  fogNear: 1300,
  fogFar: 10500,
  cloudOp: 0.96,
  rain: true,
  storm: false
}, {
  id: 'storm',
  name: 'Fırtınalı',
  tag: 'Şimşek & Rüzgar',
  fogNear: 950,
  fogFar: 8200,
  cloudOp: 0.98,
  rain: true,
  storm: true
}];
state.currentSeason = 1;
state.currentWeather = 0;
function paintGround(sIdx) {
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      z = P.getZ(i),
      h = P.getY(i),
      slope = 1 - N.getY(i),
      detail = noise(x / 260, z / 260);
    const inSnowZone = Math.hypot(x - 16500, z - 1400) < 3400;
    if (sIdx === 3 || inSnowZone && h > 120) {
      if (h < -9) C.set(0xb8b29a);else if (h > 450 || inSnowZone) C.set(0xf0f5fa);else C.set(detail > .5 ? 0xe4edf5 : 0xd2dfe9);
      if (slope > 0.22 && h < 850) C.lerp(rockCol, clamp((slope - 0.22) * 2.6, 0, 0.75));
    } else if (sIdx === 2) {
      if (h < -8) C.set(0xc9b57c);else if (h < -1) C.set(0x8c8742);else if (h > 920) C.set(0xf2f6fa);else if (h > 540) C.set(0x7a7166);else if (h > 240) C.set(detail > .55 ? 0x7d6b32 : 0x525c2b);else C.set(detail > .62 ? 0xc49539 : detail > .3 ? 0x8a7d34 : 0x666b2e);
      if (slope > 0.12 && h < 900) C.lerp(rockCol, clamp((slope - 0.12) * 3.2, 0, 0.85));
    } else if (sIdx === 0) {
      if (h < -8) C.set(0xd9c98e);else if (h < -1) C.set(0x7ab048);else if (h > 940) C.set(0xf2f6fa);else if (h > 560) C.set(0x7d7569);else if (h > 240) C.set(detail > .55 ? 0x4b873a : 0x396e2f);else C.set(detail > .62 ? 0x89bd46 : detail > .3 ? 0x58a83c : 0x4b9433);
      if (slope > 0.12 && h < 900) C.lerp(rockCol, clamp((slope - 0.12) * 3.2, 0, 0.85));
    } else {
      if (h < -8) C.set(0xd4c388);else if (h < -1) C.set(0x8c9e52);else if (h > 920) C.set(0xf2f6fa);else if (h > 540) C.set(0x7a7166);else if (h > 240) C.set(detail > .55 ? 0x496f38 : 0x365b2d);else C.set(detail > .62 ? 0x9aa84c : detail > .3 ? 0x588f3d : 0x4a7d34);
      if (slope > 0.12 && h < 900) C.lerp(rockCol, clamp((slope - 0.12) * 3.2, 0, 0.85));
    }
    if (h > 2 && h < 560 && inForestRegion(x, z)) {
      const fCol = sIdx === 3 ? 0xb9cad4 : sIdx === 2 ? 0x5c4b22 : sIdx === 0 ? 0x275922 : 0x234f20;
      C.lerp(new T.Color(fCol), 0.45);
    }
    C.multiplyScalar(.88 + .22 * hash(x * 0.1, z * 0.1));
    col[i * 3] = C.r;
    col[i * 3 + 1] = C.g;
    col[i * 3 + 2] = C.b;
  }
  ground.setAttribute('color', new T.BufferAttribute(col, 3));
  ground.attributes.color.needsUpdate = true;
}
paintGround(state.currentSeason);
S.add(new T.Mesh(ground, new T.MeshLambertMaterial({
  vertexColors: true,
  map: makeGroundTex()
})));
export { SEASONS, WEATHERS, groundAt, height, paintGround };
