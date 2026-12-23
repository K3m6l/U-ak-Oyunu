// Uçak parçası üreticileri: kanat/gövde loft, iniş takımı, pervane, rotor.
import { T } from "../core/engine.js";
import { Ph, mChrome, mDark, mRed, mTire } from "../core/materials.js";
import { green, red } from "../world/roads.js";

const PhAero = (c, s = 85, op = 1) => new T.MeshPhongMaterial({
  color: c,
  shininess: s,
  specular: 0x99aabb,
  transparent: op < 1,
  opacity: op
});
function loftWing(secs, mat, sym = true, camber = 0.024) {
  const N = 16;
  function buildSide(sign) {
    const pos = [],
      uv = [],
      idx = [],
      Slen = secs.length;
    for (let i = 0; i < Slen; i++) {
      const s = secs[i],
        sx = s.x * sign,
        sy = s.y,
        sz = s.z,
        c = s.c,
        th = s.t,
        tw = s.tw || 0,
        rz = (s.rz || 0) * sign,
        uSpan = i / Math.max(1, Slen - 1);
      for (let j = 0; j <= N; j++) {
        const a = j / N * Math.PI * 2,
          xc = 0.5 * (1 + Math.cos(a));
        const yt = 5 * (0.2969 * Math.sqrt(Math.max(0, xc)) - 0.1260 * xc - 0.3516 * xc * xc + 0.2843 * xc * xc * xc - 0.1036 * xc * xc * xc * xc);
        const cam = camber * Math.sin(Math.PI * xc) * c,
          yl = (a <= Math.PI ? yt : -yt) * th + cam,
          zl = (xc - 0.25) * c;
        const yRot = yl * Math.cos(tw) - zl * Math.sin(tw),
          zRot = zl * Math.cos(tw) + yl * Math.sin(tw);
        pos.push(sx - yRot * Math.sin(rz), sy + yRot * Math.cos(rz), sz + zRot);
        uv.push(uSpan, j / N);
      }
    }
    const stride = N + 1;
    for (let i = 0; i < Slen - 1; i++) for (let j = 0; j < N; j++) {
      const a = i * stride + j,
        b = a + 1,
        c = a + stride,
        d = c + 1;
      if (sign > 0) idx.push(a, c, b, b, c, d);else idx.push(a, b, c, b, d, c);
    }
    for (const endIdx of [0, Slen - 1]) {
      const s = secs[endIdx],
        cx = s.x * sign,
        cy = s.y,
        cz = s.z + s.c * 0.25,
        cIdx = pos.length / 3;
      pos.push(cx, cy, cz);
      uv.push(endIdx === 0 ? 0 : 1, 0.5);
      const base = endIdx * stride;
      for (let j = 0; j < N; j++) {
        const flip = endIdx === 0 ^ sign < 0;
        if (flip) idx.push(cIdx, base + j, base + j + 1);else idx.push(cIdx, base + j + 1, base + j);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return new T.Mesh(geo, mat);
  }
  if (!sym) return buildSide(1);
  const grp = new T.Group();
  grp.add(buildSide(1));
  grp.add(buildSide(-1));
  return grp;
}
function loftFuselage(secs, mat, segs = 24) {
  const pos = [],
    uv = [],
    idx = [],
    Slen = secs.length,
    stride = segs + 1;
  for (let i = 0; i < Slen; i++) {
    const s = secs[i],
      u = i / Math.max(1, Slen - 1),
      w = Math.max(0.004, s.w),
      ht = Math.max(0.004, s.ht),
      hb = Math.max(0.004, s.hb);
    const pw = s.pw || 1,
      pt = s.pt || 1,
      pb = s.pb || 1,
      chine = s.chine || 0,
      vhull = s.vhull || 0,
      y0 = s.y || 0;
    for (let j = 0; j <= segs; j++) {
      const a = j / segs * Math.PI * 2,
        ca = Math.cos(a),
        sa = Math.sin(a);
      let x = Math.sign(ca) * Math.pow(Math.abs(ca), pw) * w * (1 + chine * Math.pow(Math.abs(ca), 5));
      let y = sa >= 0 ? Math.pow(sa, pt) * ht : -Math.pow(-sa, pb) * hb * (1 - vhull) + -hb * (1 - Math.abs(ca) * 0.82) * vhull;
      pos.push(x, y + y0, s.z);
      uv.push(j / segs, u);
    }
  }
  for (let i = 0; i < Slen - 1; i++) for (let j = 0; j < segs; j++) {
    const a = i * stride + j,
      b = a + 1,
      c = a + stride,
      d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  for (const endIdx of [0, Slen - 1]) {
    const s = secs[endIdx],
      cIdx = pos.length / 3;
    pos.push(0, s.y || 0, s.z);
    uv.push(0.5, endIdx === 0 ? 0 : 1);
    const base = endIdx * stride;
    for (let j = 0; j < segs; j++) {
      if (endIdx === 0) idx.push(cIdx, base + j + 1, base + j);else idx.push(cIdx, base + j, base + j + 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return new T.Mesh(geo, mat);
}

/* 3D FPS KOKPİT */

function makeGear(parent, coords, hasSpats = false) {
  const gg = new T.Group();
  for (const [gx, gz, sc, dual] of coords) {
    const outer = new T.Mesh(new T.CylinderGeometry(0.105 * sc, 0.095 * sc, 0.95 * sc, 10), mDark);
    outer.position.set(gx, -0.78 * sc, gz);
    gg.add(outer);
    const piston = new T.Mesh(new T.CylinderGeometry(0.072 * sc, 0.072 * sc, 0.80 * sc, 10), mChrome);
    piston.position.set(gx, -1.38 * sc, gz);
    gg.add(piston);
    const offsets = dual ? [-0.25 * sc, 0.25 * sc] : [0];
    for (const ox of offsets) {
      const tire = new T.Mesh(new T.TorusGeometry(0.32 * sc, 0.14 * sc, 10, 18), mTire);
      tire.rotation.y = Math.PI / 2;
      tire.position.set(gx + ox, -1.72 * sc, gz);
      gg.add(tire);
      const rim = new T.Mesh(new T.CylinderGeometry(0.24 * sc, 0.24 * sc, 0.22 * sc, 12), mChrome);
      rim.rotation.z = Math.PI / 2;
      rim.position.copy(tire.position);
      gg.add(rim);
    }
    if (hasSpats && !dual) {
      const spat = new T.Mesh(new T.SphereGeometry(0.34 * sc, 12, 10), mRed);
      spat.scale.set(0.8, 1.1, 2.2);
      spat.position.set(gx, -1.68 * sc, gz);
      gg.add(spat);
    }
  }
  parent.add(gg);
  return gg;
}
function makeProp(parent, x, y, z, scale = 1, blades = 3) {
  const pg = new T.Group();
  pg.position.set(x, y, z);
  pg.scale.setScalar(scale);
  const spn = new T.Mesh(new T.ConeGeometry(0.45, 0.9, 16), mChrome);
  spn.rotation.x = -Math.PI / 2;
  spn.position.z = -0.4;
  pg.add(spn);
  for (let i = 0; i < blades; i++) {
    const b = new T.Group();
    b.rotation.z = i * Math.PI * 2 / blades;
    const blade = loftWing([{
      x: 0.45,
      y: 0,
      z: 0.04,
      c: 0.20,
      t: 0.04,
      tw: 0.45,
      rz: Math.PI / 2
    }, {
      x: 2.1,
      y: 0,
      z: 0.06,
      c: 0.14,
      t: 0.02,
      tw: 0.12,
      rz: Math.PI / 2
    }], mDark, false, 0.01);
    blade.rotation.z = Math.PI / 2;
    b.add(blade);
    pg.add(b);
  }
  const bm = new T.MeshBasicMaterial({
    color: 0xdde6f0,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  });
  const disc = new T.Mesh(new T.CircleGeometry(2.15, 24), bm);
  disc.position.z = 0.06;
  pg.add(disc);
  parent.add(pg);
  return {
    pg,
    bm
  };
}
// Jet motoru fanı. Eksen geometride z'ye çevrilir; oyun döngüsü rotation.z ile döndürür.
function makeFan(rTop, rBottom, depth, segs) {
  const geo = new T.CylinderGeometry(rTop, rBottom, depth, segs);
  geo.rotateX(Math.PI / 2);
  return new T.Mesh(geo, mDark);
}
// Kanadı motora/şamandıraya bağlayan dikey, aerodinamik kesitli taşıyıcı.
// bottom ve top: { y, front (ön kenar z), chord (z boyunca uzunluk) }
function addPylon(parent, x, bottom, top, thick, mat) {
  parent.add(loftWing([bottom, top].map(e => ({
    x,
    y: e.y,
    z: e.front + e.chord * 0.25,
    c: e.chord,
    t: thick,
    rz: Math.PI / 2
  })), mat, false, 0));
}
// Kanat ucu seyir ışığı: sol (side < 0) kırmızı, sağ yeşil
function addNavLight(parent, side, radius, x, y, z) {
  const light = new T.Mesh(new T.SphereGeometry(radius, 8, 8), side < 0 ? red : green);
  light.position.set(x, y, z);
  parent.add(light);
}
function makePilot(parent, x, y, z, helmetCol = 0x26323f) {
  const head = new T.Mesh(new T.SphereGeometry(0.26, 12, 10), Ph(helmetCol, 90));
  head.position.set(x, y + 0.55, z - 0.05);
  parent.add(head);
  const torso = new T.Mesh(new T.CylinderGeometry(0.28, 0.22, 0.5, 10), mDark);
  torso.position.set(x, y + 0.1, z);
  parent.add(torso);
}

// 1) SPOR PERVANELİ (Başlangıç Küçük Uçağı)

function makeMainRotor(parent, x, y, z, radius = 5.8, blades = 4) {
  const rg = new T.Group();
  rg.position.set(x, y, z);
  rg.add(new T.Mesh(new T.CylinderGeometry(0.46, 0.46, 0.34, 14), mChrome));
  for (let i = 0; i < blades; i++) {
    const b = new T.Group();
    b.rotation.y = i * Math.PI * 2 / blades;
    b.add(loftWing([{
      x: 0.75,
      y: 0.02,
      z: -0.08,
      c: 0.38,
      t: 0.05
    }, {
      x: radius,
      y: 0.02,
      z: 0.05,
      c: 0.26,
      t: 0.03
    }], mDark, false, 0.01));
    rg.add(b);
  }
  const bm = new T.MeshBasicMaterial({
    color: 0xdde6f0,
    transparent: true,
    opacity: 0,
    side: T.DoubleSide,
    depthWrite: false
  });
  const disc = new T.Mesh(new T.CircleGeometry(radius * 1.02, 28), bm);
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.04;
  rg.add(disc);
  parent.add(rg);
  return {
    rg,
    bm
  };
}
function makeTailRotor(parent, x, y, z, radius = 1.35) {
  const tg = new T.Group();
  tg.position.set(x, y, z);
  for (let i = 0; i < 4; i++) {
    const b = new T.Group();
    b.rotation.x = i * Math.PI / 2;
    const blade = loftWing([{
      x: 0.15,
      y: 0,
      z: 0,
      c: 0.18,
      t: 0.03,
      rz: Math.PI / 2
    }, {
      x: radius,
      y: 0,
      z: 0,
      c: 0.15,
      t: 0.02,
      rz: Math.PI / 2
    }], mDark, false, 0);
    blade.rotation.z = Math.PI / 2;
    b.add(blade);
    tg.add(b);
  }
  parent.add(tg);
  return tg;
}

// 9) TAARRUZ HELİKOPTERİ
export { PhAero, addNavLight, addPylon, loftFuselage, loftWing, makeFan, makeGear, makeMainRotor, makePilot, makeProp, makeTailRotor };
