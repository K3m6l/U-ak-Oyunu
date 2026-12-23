// 11 hava aracının 3D modelleri.
import { T } from "../core/engine.js";
import { B, Ph, box, mChrome, mDark, mGlass } from "../core/materials.js";
import { PhAero, addNavLight, addPylon, loftFuselage, loftWing, makeFan, makeGear, makeMainRotor, makePilot, makeProp, makeTailRotor } from "./geometry.js";

// 1) SPOR PERVANELİ (Başlangıç Küçük Uçağı)
function buildSportPlane() {
  const g = new T.Group(),
    props = [],
    blurs = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mW = PhAero(0xf5f7fa, 85),
    mR = PhAero(0xd93829, 80);
  const fp = [[0.08, -6.2], [0.64, -5.9], [1.16, -3.7], [1.22, -2.0], [0.95, 2.2], [0.34, 5.75], [0.14, 6.35]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 28);
  fg.rotateX(Math.PI / 2);
  const fuse = new T.Mesh(fg, mW);
  fuse.scale.set(0.94, 1.08, 1);
  g.add(fuse);
  const st = new T.Mesh(new T.CylinderGeometry(1.06, 1.18, 8.5, 24, 1, true), mR);
  st.rotation.x = Math.PI / 2;
  st.position.set(0, -0.12, -0.5);
  st.scale.set(0.958, 0.25, 1);
  g.add(st);
  const can = new T.Mesh(new T.SphereGeometry(0.93, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), mGlass);
  can.scale.set(0.86, 0.9, 2.35);
  can.position.set(0, 0.72, -1.1);
  g.add(can);
  makePilot(g, 0, 0.72, -0.92, 0xd93829);
  g.add(loftWing([{
    x: 0.75,
    y: -0.15,
    z: -1.65,
    c: 2.95,
    t: 0.34,
    rz: 0
  }, {
    x: 8.65,
    y: 0.28,
    z: -0.98,
    c: 1.35,
    t: 0.15,
    rz: 0.12
  }, {
    x: 9.35,
    y: 1.25,
    z: -0.45,
    c: 0.68,
    t: 0.07,
    rz: 1.28
  }], mW, true, 0));
  for (const s of [-1, 1]) {
    const ap = new T.Group();
    ap.position.set(s * 5.5, 0.08, 0.65);
    ap.add(loftWing([{
      x: s * -1.6,
      y: 0,
      z: 0,
      c: 0.55,
      t: 0.08
    }, {
      x: s * 1.6,
      y: 0,
      z: 0.15,
      c: 0.42,
      t: 0.06
    }], mR, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.15, s * 9.38, 1.28, -0.68);
  }
  const el = new T.Group();
  el.position.set(0, 0.14, 5.95);
  el.add(loftWing([{
    x: 0.15,
    y: 0,
    z: 0,
    c: 0.9,
    t: 0.09
  }, {
    x: 3.25,
    y: 0,
    z: 0.2,
    c: 0.45,
    t: 0.05
  }], mR, true, 0));
  g.add(el);
  elevs.push(el);
  const rp = new T.Group();
  rp.position.set(0, 1.55, 6.15);
  rp.add(loftWing([{
    x: 0,
    y: -1.1,
    z: 0,
    c: 0.9,
    t: 0.10,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 1.4,
    z: 0.2,
    c: 0.55,
    t: 0.06,
    rz: Math.PI / 2
  }], mR, false, 0));
  g.add(rp);
  ruds.push(rp);
  const stb = new T.Mesh(new T.SphereGeometry(0.16, 8, 8), B(0xffffff));
  stb.position.set(0, 3.02, 6.25);
  g.add(stb);
  strobes.push(stb);
  const p = makeProp(g, 0, 0, -6.42, 1.06, 3);
  props.push(p.pg);
  blurs.push(p.bm);
  const gear = makeGear(g, [[-1.9, -1.2, 1.0, false], [1.9, -1.2, 1.0, false], [0, -4.5, 0.82, false]], true);
  return {
    g,
    props,
    blurs,
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 9.2
  };
}

// 2) BÖLGESEL KARGO PERVANELİ (Cessna Caravan)
function buildCaravan() {
  const g = new T.Group(),
    props = [],
    blurs = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mW = PhAero(0xf4f6f9, 82),
    mT = PhAero(0x0f766e, 78),
    mO = PhAero(0xf59e0b, 75);
  const fuse = loftFuselage([{
    z: -6.8,
    y: 0.0,
    w: 0.1,
    ht: 0.1,
    hb: 0.1
  }, {
    z: -5.6,
    y: 0.05,
    w: 0.95,
    ht: 0.85,
    hb: 0.75
  }, {
    z: -3.0,
    y: 0.2,
    w: 1.18,
    ht: 1.25,
    hb: 0.95
  }, {
    z: 2.5,
    y: 0.2,
    w: 1.15,
    ht: 1.22,
    hb: 0.92
  }, {
    z: 5.8,
    y: 0.35,
    w: 0.65,
    ht: 0.72,
    hb: 0.45
  }, {
    z: 8.2,
    y: 0.55,
    w: 0.18,
    ht: 0.25,
    hb: 0.15
  }], mW, 22);
  g.add(fuse);
  g.add(loftFuselage([{
    z: -3.8,
    y: -1.1,
    w: 0.15,
    ht: 0.2,
    hb: 0.2
  }, {
    z: -1.5,
    y: -1.15,
    w: 0.82,
    ht: 0.45,
    hb: 0.42
  }, {
    z: 2.8,
    y: -1.1,
    w: 0.76,
    ht: 0.42,
    hb: 0.38
  }, {
    z: 4.5,
    y: -0.9,
    w: 0.12,
    ht: 0.18,
    hb: 0.18
  }], mT, 16));
  const cock = new T.Mesh(new T.SphereGeometry(1.05, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), mGlass);
  cock.scale.set(1.0, 0.82, 1.5);
  cock.position.set(0, 0.85, -3.6);
  g.add(cock);
  g.add(loftWing([{
    x: 0,
    y: 1.45,
    z: -1.4,
    c: 2.7,
    t: 0.34,
    rz: 0
  }, {
    x: 5.5,
    y: 1.58,
    z: -1.2,
    c: 2.2,
    t: 0.26,
    rz: 0.03
  }, {
    x: 10.5,
    y: 1.75,
    z: -0.9,
    c: 1.45,
    t: 0.16,
    rz: 0.04
  }], mW, true, 0.03));
  g.add(loftWing([{
    x: 1.0,
    y: 1.48,
    z: -0.2,
    c: 0.7,
    t: 0.32
  }, {
    x: 10.0,
    y: 1.75,
    z: -0.1,
    c: 0.4,
    t: 0.15
  }], mO, true, 0));
  for (const s of [-1, 1]) {
    g.add(loftWing([{
      x: s * 1.1,
      y: -0.3,
      z: -0.6,
      c: 0.28,
      t: 0.06,
      rz: s * 0.9
    }, {
      x: s * 4.5,
      y: 1.48,
      z: -0.6,
      c: 0.28,
      t: 0.06,
      rz: s * 0.9
    }], mT, false, 0));
    const ap = new T.Group();
    ap.position.set(s * 7.2, 1.62, 0.4);
    ap.add(loftWing([{
      x: s * -1.8,
      y: 0,
      z: 0,
      c: 0.5,
      t: 0.08
    }, {
      x: s * 1.8,
      y: 0,
      z: 0.08,
      c: 0.38,
      t: 0.06
    }], mT, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.16, s * 10.5, 1.78, -0.8);
  }
  g.add(loftWing([{
    x: 0,
    y: 0.65,
    z: 6.2,
    c: 2.0,
    t: 0.18,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 3.6,
    z: 7.1,
    c: 1.05,
    t: 0.10,
    rz: Math.PI / 2
  }], mT, false, 0));
  const el = new T.Group();
  el.position.set(0, 0.75, 7.4);
  el.add(loftWing([{
    x: 0.15,
    y: 0,
    z: 0,
    c: 1.2,
    t: 0.12
  }, {
    x: 3.8,
    y: 0,
    z: 0.25,
    c: 0.7,
    t: 0.07
  }], mW, true, 0));
  g.add(el);
  elevs.push(el);
  const rp = new T.Group();
  rp.position.set(0, 2.1, 7.8);
  rp.add(loftWing([{
    x: 0,
    y: -1.2,
    z: 0,
    c: 0.6,
    t: 0.08,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 1.4,
    z: 0.2,
    c: 0.42,
    t: 0.06,
    rz: Math.PI / 2
  }], mO, false, 0));
  g.add(rp);
  ruds.push(rp);
  const stb = new T.Mesh(new T.SphereGeometry(0.16, 8, 8), B(0xffffff));
  stb.position.set(0, 3.7, 7.5);
  g.add(stb);
  strobes.push(stb);
  const p = makeProp(g, 0, 0, -6.95, 1.15, 4);
  props.push(p.pg);
  blurs.push(p.bm);
  const gear = makeGear(g, [[-1.9, -0.2, 1.0, false], [1.9, -0.2, 1.0, false], [0, -5.4, 0.85, false]], false);
  return {
    g,
    props,
    blurs,
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 10.5
  };
}

// 3) SAVAŞ JETİ
function buildFighterJet() {
  const g = new T.Group(),
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    burners = [],
    mSt = PhAero(0x3a434e, 95),
    mStD = PhAero(0x1f252c, 80);
  g.add(loftFuselage([{
    z: -9.55,
    y: -0.02,
    w: 0.02,
    ht: 0.02,
    hb: 0.02
  }, {
    z: -6.2,
    y: 0.05,
    w: 0.95,
    ht: 0.68,
    hb: 0.52,
    chine: 0.24
  }, {
    z: -1.5,
    y: 0.06,
    w: 1.72,
    ht: 0.92,
    hb: 0.68,
    chine: 0.26
  }, {
    z: 4.8,
    y: 0.02,
    w: 1.58,
    ht: 0.78,
    hb: 0.62,
    chine: 0.16
  }, {
    z: 6.95,
    y: 0,
    w: 1.25,
    ht: 0.62,
    hb: 0.52
  }], mSt, 26));
  const can = new T.Mesh(new T.SphereGeometry(0.84, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58), Ph(0xd99e26, 160, 0.74));
  can.scale.set(0.88, 0.88, 3.05);
  can.position.set(0, 0.54, -3.2);
  g.add(can);
  makePilot(g, 0, 0.60, -2.95, 0x2c343d);
  g.add(loftWing([{
    x: 1.25,
    y: 0.04,
    z: -2.95,
    c: 6.55,
    t: 0.28
  }, {
    x: 5.60,
    y: -0.02,
    z: 1.35,
    c: 2.95,
    t: 0.16
  }, {
    x: 7.85,
    y: -0.04,
    z: 2.45,
    c: 1.45,
    t: 0.09
  }], mSt, true, 0.012));
  for (const s of [-1, 1]) {
    const ap = new T.Group();
    ap.position.set(s * 4.5, -0.02, 3.45);
    ap.add(loftWing([{
      x: s * -1.6,
      y: 0,
      z: 0,
      c: 0.65,
      t: 0.08
    }, {
      x: s * 1.6,
      y: 0,
      z: 0.45,
      c: 0.45,
      t: 0.06
    }], mStD, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.15, s * 7.95, 0.18, 2.75);
    const bGrp = new T.Group();
    bGrp.position.set(s * 0.58, -0.04, 7.75);
    const outerF = new T.Mesh(new T.ConeGeometry(0.44, 4.2, 14), new T.MeshBasicMaterial({
      color: 0x38b6ff,
      transparent: true,
      opacity: 0.78
    }));
    outerF.rotation.x = Math.PI / 2;
    outerF.position.z = 2.0;
    bGrp.add(outerF);
    g.add(bGrp);
    burners.push(bGrp);
  }
  g.add(loftWing([{
    x: 0.95,
    y: 0.48,
    z: 4.45,
    c: 2.35,
    t: 0.15,
    rz: Math.PI / 2 - 0.32
  }, {
    x: 1.95,
    y: 3.25,
    z: 5.65,
    c: 0.95,
    t: 0.07,
    rz: Math.PI / 2 - 0.32
  }], mStD, true, 0));
  const el = new T.Group();
  el.position.set(0, 0, 6.15);
  el.add(loftWing([{
    x: 1.05,
    y: 0,
    z: 0,
    c: 1.85,
    t: 0.12
  }, {
    x: 3.75,
    y: 0,
    z: 0.85,
    c: 0.85,
    t: 0.06
  }], mStD, true, 0));
  g.add(el);
  elevs.push(el);
  const stb = new T.Mesh(new T.SphereGeometry(0.16, 8, 8), B(0xffffff));
  stb.position.set(1.95, 3.28, 6.15);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-1.65, -0.4, 0.9, false], [1.65, -0.4, 0.9, false], [0, -5.3, 0.78, false]]);
  return {
    g,
    props: [],
    blurs: [],
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners,
    wingSpan: 7.8
  };
}

// 4) BÖLGESEL YOLCU JETİ (CRJ-900)
function buildRegionalJet() {
  const g = new T.Group(),
    props = [],
    blurs = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mW = PhAero(0xf5f7fa, 88),
    mBl = PhAero(0x0284c7, 82),
    mR = PhAero(0xd93829, 75);
  const fp = [[0.08, -11.0], [0.95, -9.8], [1.28, -7.0], [1.32, 4.5], [0.95, 8.2], [0.32, 11.2]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 28);
  fg.rotateX(Math.PI / 2);
  g.add(new T.Mesh(fg, mW));
  const st = new T.Mesh(new T.CylinderGeometry(1.33, 1.33, 13.5, 24, 1, true), mBl);
  st.rotation.x = Math.PI / 2;
  st.position.set(0, -0.2, -0.5);
  st.scale.set(1, 0.22, 1);
  g.add(st);
  const cock = new T.Mesh(new T.SphereGeometry(1.02, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), mGlass);
  cock.scale.set(1.02, 0.75, 1.25);
  cock.position.set(0, 0.52, -8.8);
  g.add(cock);
  const winMat = new T.MeshLambertMaterial({
    color: 0x1a2d40,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.45
  });
  for (const s of [-1, 1]) for (let z = -6.2; z <= 5.2; z += 0.9) {
    const w = new T.Mesh(new T.CylinderGeometry(0.14, 0.14, 0.08, 8), winMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(s * 1.31, 0.32, z);
    g.add(w);
  }
  g.add(loftWing([{
    x: 1.05,
    y: -0.42,
    z: -1.6,
    c: 3.6,
    t: 0.36,
    rz: 0.04
  }, {
    x: 10.5,
    y: 0.18,
    z: 1.6,
    c: 1.3,
    t: 0.13,
    rz: 0.06
  }, {
    x: 11.2,
    y: 1.15,
    z: 2.1,
    c: 0.65,
    t: 0.06,
    rz: 1.15
  }], mW, true, 0.02));
  for (const s of [-1, 1]) {
    const nac = new T.Group();
    nac.position.set(s * 2.05, 0.65, 6.8);
    const cow = new T.Mesh(new T.CylinderGeometry(0.62, 0.58, 3.0, 16), mBl);
    cow.rotation.x = Math.PI / 2;
    nac.add(cow);
    const lip = new T.Mesh(new T.TorusGeometry(0.58, 0.08, 8, 16), mChrome);
    lip.position.z = -1.5;
    nac.add(lip);
    const fan = makeFan(0.45, 0.45, 0.1, 12);
    fan.position.z = -1.53;
    nac.add(fan);
    props.push(fan);
    g.add(nac);
    const ap = new T.Group();
    ap.position.set(s * 7.4, 0.02, 1.2);
    ap.add(loftWing([{
      x: s * -1.6,
      y: 0,
      z: 0,
      c: 0.45,
      t: 0.07
    }, {
      x: s * 1.6,
      y: 0,
      z: 0.3,
      c: 0.32,
      t: 0.05
    }], mBl, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.16, s * 11.2, 1.18, 2.1);
  }
  g.add(loftWing([{
    x: 0,
    y: 0.75,
    z: 7.4,
    c: 2.8,
    t: 0.22,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 4.8,
    z: 9.4,
    c: 1.65,
    t: 0.14,
    rz: Math.PI / 2
  }], mR, false, 0));
  const el = new T.Group();
  el.position.set(0, 4.85, 9.6);
  el.add(loftWing([{
    x: 0.2,
    y: 0,
    z: 0,
    c: 1.4,
    t: 0.13
  }, {
    x: 3.8,
    y: 0,
    z: 0.9,
    c: 0.72,
    t: 0.07
  }], mW, true, 0));
  g.add(el);
  elevs.push(el);
  const rp = new T.Group();
  rp.position.set(0, 2.8, 9.8);
  rp.add(loftWing([{
    x: 0,
    y: -1.4,
    z: 0,
    c: 0.6,
    t: 0.08,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 1.5,
    z: 0.4,
    c: 0.42,
    t: 0.06,
    rz: Math.PI / 2
  }], mW, false, 0));
  g.add(rp);
  ruds.push(rp);
  const stb = new T.Mesh(new T.SphereGeometry(0.18, 8, 8), B(0xffffff));
  stb.position.set(0, 4.95, 10.5);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-2.0, -0.4, 1.0, true], [2.0, -0.4, 1.0, true], [0, -8.0, 0.85, true]]);
  return {
    g,
    props,
    blurs,
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 11.2
  };
}

// 5) YOLCU UÇAĞI (A350)
function buildAirliner() {
  const g = new T.Group(),
    props = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mW = PhAero(0xf5f7fa, 88),
    mNv = PhAero(0x1b5c9e, 80),
    mAu = PhAero(0xe6b432, 90);
  const fp = [[0.08, -11.9], [1.48, -9.5], [1.92, -4.0], [1.92, 4.8], [1.08, 10.6], [0.36, 12.75]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 30);
  fg.rotateX(Math.PI / 2);
  g.add(new T.Mesh(fg, mW));
  const st = new T.Mesh(new T.CylinderGeometry(1.93, 1.93, 14.5, 24, 1, true), mNv);
  st.rotation.x = Math.PI / 2;
  st.position.set(0, -0.25, 0.2);
  st.scale.set(1, 0.22, 1);
  g.add(st);
  const stG = new T.Mesh(new T.CylinderGeometry(1.935, 1.935, 14.5, 24, 1, true), mAu);
  stG.rotation.x = Math.PI / 2;
  stG.position.set(0, -0.02, 0.2);
  stG.scale.set(1, 0.06, 1);
  g.add(stG);
  const cock = new T.Mesh(new T.SphereGeometry(1.36, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.44), mGlass);
  cock.scale.set(1.06, 0.75, 1.25);
  cock.position.set(0, 0.72, -9.55);
  g.add(cock);
  const winMat = new T.MeshLambertMaterial({
    color: 0x1a2d40,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.45
  });
  for (const s of [-1, 1]) for (let z = -7.2; z <= 7.2; z += 1.05) {
    const w = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.08, 8), winMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(s * 1.90, 0.45, z);
    g.add(w);
  }
  g.add(loftWing([{
    x: 1.55,
    y: -0.55,
    z: -2.25,
    c: 5.35,
    t: 0.56,
    rz: 0.06
  }, {
    x: 11.2,
    y: 0.15,
    z: 1.65,
    c: 2.45,
    t: 0.26,
    rz: 0.07
  }, {
    x: 15.15,
    y: 1.85,
    z: 3.65,
    c: 0.65,
    t: 0.06,
    rz: 1.25
  }], mW, true, 0.025));
  for (const s of [-1, 1]) {
    const nac = new T.Group();
    nac.position.set(s * 5.7, -1.08, -0.75);
    const cow = new T.Mesh(new T.CylinderGeometry(0.95, 0.88, 3.6, 18), mW);
    cow.rotation.x = Math.PI / 2;
    nac.add(cow);
    const lip = new T.Mesh(new T.TorusGeometry(0.91, 0.10, 10, 20), mChrome);
    lip.position.z = -1.85;
    nac.add(lip);
    const fan = makeFan(0.75, 0.75, 0.12, 14);
    fan.position.z = -1.83;
    nac.add(fan);
    props.push(fan);
    g.add(nac);
    const ap = new T.Group();
    ap.position.set(s * 9.4, 0.12, 2.7);
    ap.add(loftWing([{
      x: s * -1.9,
      y: 0,
      z: 0,
      c: 0.55,
      t: 0.09
    }, {
      x: s * 1.9,
      y: 0,
      z: 0.2,
      c: 0.38,
      t: 0.06
    }], mNv, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.20, s * 15.18, 1.88, 3.65);
  }
  g.add(loftWing([{
    x: 0,
    y: 1.05,
    z: 8.85,
    c: 3.45,
    t: 0.28,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 5.55,
    z: 11.05,
    c: 1.45,
    t: 0.12,
    rz: Math.PI / 2
  }], mNv, false, 0));
  const rp = new T.Group();
  rp.position.set(0, 3.25, 11.35);
  rp.add(loftWing([{
    x: 0,
    y: -1.8,
    z: 0,
    c: 0.78,
    t: 0.12,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 1.9,
    z: 0.45,
    c: 0.52,
    t: 0.08,
    rz: Math.PI / 2
  }], mW, false, 0));
  g.add(rp);
  ruds.push(rp);
  const el = new T.Group();
  el.position.set(0, 1.2, 10.55);
  el.add(loftWing([{
    x: 0.65,
    y: 0,
    z: 0,
    c: 1.85,
    t: 0.18,
    rz: 0.05
  }, {
    x: 4.65,
    y: 0.28,
    z: 1.25,
    c: 0.82,
    t: 0.08,
    rz: 0.05
  }], mW, true, 0));
  g.add(el);
  elevs.push(el);
  const stb = new T.Mesh(new T.SphereGeometry(0.2, 8, 8), B(0xffffff));
  stb.position.set(0, 5.62, 11.65);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-2.5, -0.8, 1.25, true], [2.5, -0.8, 1.25, true], [0, -8.9, 1.0, true]]);
  return {
    g,
    props,
    blurs: [],
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 15.1
  };
}

// 6) DEV JUMBO YOLCU & KARGO UÇAĞI (B747)
function buildJumbo747() {
  const g = new T.Group(),
    props = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mW = PhAero(0xf5f7fa, 88),
    mGold = PhAero(0xd97706, 85),
    mNv = PhAero(0x1e3a8a, 82);
  const fp = [[0.1, -15.2], [1.7, -12.5], [2.45, -7.0], [2.45, 6.5], [1.3, 13.5], [0.4, 16.0]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 30);
  fg.rotateX(Math.PI / 2);
  g.add(new T.Mesh(fg, mW));
  g.add(loftFuselage([{
    z: -12.8,
    y: 1.1,
    w: 0.45,
    ht: 0.35,
    hb: 0.1
  }, {
    z: -10.0,
    y: 1.55,
    w: 1.55,
    ht: 1.15,
    hb: 0.2
  }, {
    z: -4.2,
    y: 1.65,
    w: 1.72,
    ht: 1.22,
    hb: 0.2
  }, {
    z: 0.2,
    y: 1.1,
    w: 0.35,
    ht: 0.25,
    hb: 0.1
  }], mW, 20));
  // Kokpit camı: alt yarısı üst güvertenin içinde kalan tam elipsoit, böylece burunla arasında boşluk olmaz
  const cock = new T.Mesh(new T.SphereGeometry(1, 20, 14), mGlass);
  cock.scale.set(1.25, 0.76, 1.55);
  cock.position.set(0, 1.75, -11.0);
  g.add(cock);
  const winMat = new T.MeshLambertMaterial({
    color: 0x1a2d40,
    emissive: 0xffe4a0,
    emissiveIntensity: 0.45
  });
  for (const s of [-1, 1]) {
    for (let z = -9.5; z <= 9.5; z += 1.15) {
      const w = new T.Mesh(new T.CylinderGeometry(0.18, 0.18, 0.08, 8), winMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(s * 2.42, 0.55, z);
      g.add(w);
    }
    for (let z = -9.5; z <= -3.2; z += 1.15) {
      const w = new T.Mesh(new T.CylinderGeometry(0.15, 0.15, 0.08, 8), winMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(s * 1.65, 2.15, z);
      g.add(w);
    }
  }
  g.add(loftWing([{
    x: 2.0,
    y: -0.75,
    z: -3.2,
    c: 7.2,
    t: 0.68,
    rz: 0.06
  }, {
    x: 13.5,
    y: 0.15,
    z: 2.2,
    c: 3.2,
    t: 0.32,
    rz: 0.07
  }, {
    x: 19.4,
    y: 1.95,
    z: 5.6,
    c: 0.95,
    t: 0.10,
    rz: 1.15
  }], mW, true, 0.025));
  for (const s of [-1, 1]) {
    // [motor x, motor z, o noktadaki kanat y, kanat ön kenarı z]
    for (const [mx, mz, wy, wz] of [[6.8, -1.2, -0.37, -2.3], [12.2, 1.6, 0.05, 0.7]]) {
      const nac = new T.Group();
      nac.position.set(s * mx, -1.45, mz);
      const cow = new T.Mesh(new T.CylinderGeometry(1.02, 0.94, 3.9, 16), mGold);
      cow.rotation.x = Math.PI / 2;
      nac.add(cow);
      const lip = new T.Mesh(new T.TorusGeometry(0.98, 0.11, 8, 18), mChrome);
      lip.position.z = -1.95;
      nac.add(lip);
      const fan = makeFan(0.8, 0.8, 0.12, 12);
      fan.position.z = -1.98;
      nac.add(fan);
      props.push(fan);
      g.add(nac);
      addPylon(g, s * mx, {
        y: -0.7,
        front: mz - 1.5,
        chord: 3.2
      }, {
        y: wy,
        front: wz + 0.1,
        chord: 2.6
      }, 0.34, mW);
    }
    const ap = new T.Group();
    ap.position.set(s * 13.0, 0.1, 3.5);
    ap.add(loftWing([{
      x: s * -2.2,
      y: 0,
      z: 0,
      c: 0.65,
      t: 0.10
    }, {
      x: s * 2.2,
      y: 0,
      z: 0.5,
      c: 0.45,
      t: 0.06
    }], mNv, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.24, s * 19.4, 2.0, 5.6);
  }
  g.add(loftWing([{
    x: 0,
    y: 1.25,
    z: 11.0,
    c: 4.4,
    t: 0.34,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 7.2,
    z: 14.2,
    c: 1.75,
    t: 0.14,
    rz: Math.PI / 2
  }], mNv, false, 0));
  const rp = new T.Group();
  rp.position.set(0, 4.2, 14.5);
  rp.add(loftWing([{
    x: 0,
    y: -2.2,
    z: 0,
    c: 0.9,
    t: 0.13,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 2.4,
    z: 0.6,
    c: 0.6,
    t: 0.09,
    rz: Math.PI / 2
  }], mW, false, 0));
  g.add(rp);
  ruds.push(rp);
  const el = new T.Group();
  el.position.set(0, 1.4, 13.6);
  el.add(loftWing([{
    x: 0.8,
    y: 0,
    z: 0,
    c: 2.4,
    t: 0.22,
    rz: 0.05
  }, {
    x: 6.2,
    y: 0.4,
    z: 1.8,
    c: 0.95,
    t: 0.09,
    rz: 0.05
  }], mW, true, 0));
  g.add(el);
  elevs.push(el);
  const stb = new T.Mesh(new T.SphereGeometry(0.24, 8, 8), B(0xffffff));
  stb.position.set(0, 7.3, 14.9);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-3.2, -1.0, 1.45, true], [3.2, -1.0, 1.45, true], [0, -11.5, 1.2, true]]);
  return {
    g,
    props,
    blurs: [],
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 19.4
  };
}

// 7) SÜPERSONİK YOLCU UÇAĞI (Concorde)
function buildConcorde() {
  const g = new T.Group(),
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    burners = [],
    mW = PhAero(0xf8fafc, 95),
    mR = PhAero(0xdc2626, 80),
    mNv = PhAero(0x1e3a8a, 80);
  const fp = [[0.02, -17.5], [0.55, -14.0], [1.02, -9.5], [1.15, -2.0], [1.15, 7.0], [0.78, 13.5], [0.22, 16.5]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 28);
  fg.rotateX(Math.PI / 2);
  g.add(new T.Mesh(fg, mW));
  const st = new T.Mesh(new T.CylinderGeometry(1.16, 1.16, 19.0, 20, 1, true), mNv);
  st.rotation.x = Math.PI / 2;
  st.position.set(0, -0.25, 0);
  st.scale.set(1, 0.18, 1);
  g.add(st);
  const cock = new T.Mesh(new T.SphereGeometry(0.85, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.44), mGlass);
  cock.scale.set(1.0, 0.65, 1.6);
  cock.position.set(0, 0.45, -12.5);
  g.add(cock);
  g.add(loftWing([{
    x: 0.9,
    y: -0.25,
    z: -6.5,
    c: 16.5,
    t: 0.32
  }, {
    x: 4.5,
    y: -0.28,
    z: 2.5,
    c: 9.2,
    t: 0.22
  }, {
    x: 9.2,
    y: -0.32,
    z: 8.0,
    c: 3.6,
    t: 0.10
  }], mW, true, 0.01));
  for (const s of [-1, 1]) {
    box(1.9, 0.95, 6.2, mDark, s * 3.4, -0.82, 6.5, g);
    for (const ox of [2.9, 3.9]) {
      const bGrp = new T.Group();
      bGrp.position.set(s * ox, -0.82, 9.7);
      const outerF = new T.Mesh(new T.ConeGeometry(0.36, 3.8, 12), new T.MeshBasicMaterial({
        color: 0x38b6ff,
        transparent: true,
        opacity: 0.82
      }));
      outerF.rotation.x = Math.PI / 2;
      outerF.position.z = 1.8;
      bGrp.add(outerF);
      g.add(bGrp);
      burners.push(bGrp);
    }
    const ap = new T.Group();
    ap.position.set(s * 5.5, -0.28, 11.0);
    ap.add(loftWing([{
      x: s * -2.8,
      y: 0,
      z: 0,
      c: 0.75,
      t: 0.08
    }, {
      x: s * 2.8,
      y: 0,
      z: 0.4,
      c: 0.55,
      t: 0.06
    }], mW, false, 0));
    ap.userData.elevon = true;
    g.add(ap);
    ails.push(ap);
    elevs.push(ap);
    addNavLight(g, s, 0.18, s * 9.2, -0.3, 10.2);
  }
  g.add(loftWing([{
    x: 0,
    y: 0.7,
    z: 9.2,
    c: 4.5,
    t: 0.20,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 5.2,
    z: 14.8,
    c: 1.4,
    t: 0.10,
    rz: Math.PI / 2
  }], mR, false, 0));
  const rp = new T.Group();
  rp.position.set(0, 3.0, 14.8);
  rp.add(loftWing([{
    x: 0,
    y: -1.8,
    z: 0,
    c: 0.7,
    t: 0.09,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 1.8,
    z: 0.6,
    c: 0.45,
    t: 0.06,
    rz: Math.PI / 2
  }], mW, false, 0));
  g.add(rp);
  ruds.push(rp);
  const stb = new T.Mesh(new T.SphereGeometry(0.2, 8, 8), B(0xffffff));
  stb.position.set(0, 5.3, 15.4);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-2.6, -0.5, 1.25, true], [2.6, -0.5, 1.25, true], [0, -11.0, 1.0, true]]);
  return {
    g,
    props: [],
    blurs: [],
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners,
    wingSpan: 9.2
  };
}

// 8) DENİZ AMFİBİ UÇAĞI
function buildSeaplane() {
  const g = new T.Group(),
    props = [],
    blurs = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mRes = PhAero(0xf2be22, 78),
    mR = PhAero(0xd93829, 75);
  g.add(loftFuselage([{
    z: -6.95,
    y: -0.12,
    w: 0.04,
    ht: 0.04,
    hb: 0.04
  }, {
    z: -4.2,
    y: 0.02,
    w: 1.28,
    ht: 1.18,
    hb: 1.12,
    vhull: 0.88
  }, {
    z: -1.5,
    y: 0.05,
    w: 1.42,
    ht: 1.35,
    hb: 1.25,
    vhull: 0.92
  }, {
    z: 4.4,
    y: 0.18,
    w: 0.98,
    ht: 0.98,
    hb: 0.72,
    vhull: 0.45
  }, {
    z: 7.55,
    y: 0.62,
    w: 0.16,
    ht: 0.26,
    hb: 0.14
  }], mRes, 26));
  const can = new T.Mesh(new T.SphereGeometry(1.08, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), mGlass);
  can.scale.set(0.96, 0.82, 1.65);
  can.position.set(0, 0.92, -2.5);
  g.add(can);
  g.add(loftWing([{
    x: 0,
    y: 1.52,
    z: -1.15,
    c: 3.15,
    t: 0.40
  }, {
    x: 8.5,
    y: 1.64,
    z: -1.02,
    c: 2.45,
    t: 0.28
  }, {
    x: 11.05,
    y: 2.12,
    z: -0.85,
    c: 1.35,
    t: 0.13,
    rz: 0.68
  }], mRes, true, 0.032));
  for (const s of [-1, 1]) {
    const p = makeProp(g, s * 3.8, 1.52, -3.52, 0.92, 4);
    props.push(p.pg);
    blurs.push(p.bm);
    const pont = new T.Mesh(new T.SphereGeometry(0.45, 12, 10), mRes);
    pont.scale.set(1, 1, 4.5);
    pont.position.set(s * 7.8, -0.88, -0.3);
    g.add(pont);
    // Şamandıra taşıyıcısı
    addPylon(g, s * 7.8, {
      y: -0.6,
      front: -0.95,
      chord: 1.1
    }, {
      y: 1.62,
      front: -1.2,
      chord: 1.5
    }, 0.2, mRes);
    // Pervanenin arkasındaki motor gövdesi, kanadın içinde biter
    const nac = loftFuselage([{
      z: -3.42,
      y: 1.52,
      w: 0.42,
      ht: 0.42,
      hb: 0.42
    }, {
      z: -2.8,
      y: 1.52,
      w: 0.56,
      ht: 0.52,
      hb: 0.58
    }, {
      z: -1.0,
      y: 1.52,
      w: 0.56,
      ht: 0.5,
      hb: 0.6
    }, {
      z: 1.3,
      y: 1.52,
      w: 0.1,
      ht: 0.1,
      hb: 0.1
    }], mRes, 18);
    nac.position.x = s * 3.8;
    g.add(nac);
    const ap = new T.Group();
    ap.position.set(s * 7.2, 1.58, 0.95);
    ap.add(loftWing([{
      x: s * -1.8,
      y: 0,
      z: 0,
      c: 0.52,
      t: 0.08
    }, {
      x: s * 1.8,
      y: 0,
      z: 0.05,
      c: 0.42,
      t: 0.06
    }], mR, false, 0));
    g.add(ap);
    ails.push(ap);
    addNavLight(g, s, 0.18, s * 11.05, 2.14, -0.85);
  }
  g.add(loftWing([{
    x: 0,
    y: 0.55,
    z: 5.35,
    c: 2.25,
    t: 0.20,
    rz: Math.PI / 2
  }, {
    x: 0,
    y: 3.90,
    z: 6.25,
    c: 1.10,
    t: 0.10,
    rz: Math.PI / 2
  }], mR, false, 0));
  const el = new T.Group();
  el.position.set(0, 2.30, 6.15);
  el.add(loftWing([{
    x: 0.1,
    y: 0,
    z: 0,
    c: 1.25,
    t: 0.14
  }, {
    x: 3.45,
    y: 0,
    z: 0.25,
    c: 0.85,
    t: 0.09
  }], mRes, true, 0));
  g.add(el);
  elevs.push(el);
  const stb = new T.Mesh(new T.SphereGeometry(0.18, 8, 8), B(0xffffff));
  stb.position.set(0, 3.96, 6.85);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-1.45, -0.8, 0.88, false], [1.45, -0.8, 0.88, false], [0, -5.1, 0.72, false]]);
  return {
    g,
    props,
    blurs,
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 11.0
  };
}
// 9) TAARRUZ HELİKOPTERİ
function buildAttackHeli() {
  const g = new T.Group(),
    rotors = [],
    tailRotors = [],
    blurs = [],
    strobes = [],
    mMil = PhAero(0x3a4337, 68),
    mOlv = PhAero(0x4c5646, 62);
  g.add(loftFuselage([{
    z: -5.45,
    y: 0.02,
    w: 0.05,
    ht: 0.05,
    hb: 0.05
  }, {
    z: -2.8,
    y: 0.12,
    w: 0.94,
    ht: 0.78,
    hb: 0.72
  }, {
    z: 2.1,
    y: 0.24,
    w: 0.92,
    ht: 0.82,
    hb: 0.68
  }, {
    z: 9.55,
    y: 0.78,
    w: 0.24,
    ht: 0.32,
    hb: 0.24
  }], mMil, 20));
  g.add(loftFuselage([{
    z: -4.15,
    y: 0.52,
    w: 0.38,
    ht: 0.35,
    hb: 0.10
  }, {
    z: -1.75,
    y: 0.95,
    w: 0.62,
    ht: 0.82,
    hb: 0.15
  }, {
    z: 0.55,
    y: 0.72,
    w: 0.42,
    ht: 0.42,
    hb: 0.10
  }], mGlass, 14));
  g.add(loftWing([{
    x: 0.95,
    y: 0.05,
    z: -0.25,
    c: 1.45,
    t: 0.20
  }, {
    x: 3.85,
    y: 0.08,
    z: -0.05,
    c: 1.05,
    t: 0.14
  }], mOlv, true, 0));
  tailRotors.push(makeTailRotor(g, -0.48, 2.0, 9.85, 1.45));
  const gear = makeGear(g, [[-1.35, -1.2, 0.74, false], [1.35, -1.2, 0.74, false], [0, 7.4, 0.54, false]]);
  const mr = makeMainRotor(g, 0, 2.45, 0.2, 6.6, 4);
  rotors.push(mr.rg);
  blurs.push(mr.bm);
  const stb = new T.Mesh(new T.SphereGeometry(0.16, 8, 8), B(0xffffff));
  stb.position.set(0, 2.75, 9.75);
  g.add(stb);
  strobes.push(stb);
  return {
    g,
    props: [],
    rotors,
    tailRotors,
    tilts: [],
    blurs,
    ails: [],
    elevs: [],
    ruds: [],
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 3.9
  };
}

// 10) KURTARMA HELİKOPTERİ
function buildRescueHeli() {
  const g = new T.Group(),
    rotors = [],
    tailRotors = [],
    blurs = [],
    strobes = [],
    mCst = PhAero(0xf26422, 82);
  const fp = [[0.08, -4.55], [1.42, -2.4], [1.54, 0.0], [1.46, 2.2], [0.36, 4.7]].map(([r, z]) => new T.Vector2(r, z));
  const fg = new T.LatheGeometry(fp, 24);
  fg.rotateX(Math.PI / 2);
  const fuse = new T.Mesh(fg, mCst);
  fuse.scale.set(1.04, 1.16, 1);
  g.add(fuse);
  const cock = new T.Mesh(new T.SphereGeometry(1.26, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), mGlass);
  cock.scale.set(1.02, 0.88, 1.38);
  cock.position.set(0, 0.72, -2.35);
  g.add(cock);
  const boom = new T.Mesh(new T.CylinderGeometry(0.32, 0.54, 5.8, 14), mCst);
  boom.rotation.x = Math.PI / 2;
  boom.position.set(0, 0.68, 6.5);
  g.add(boom);
  tailRotors.push(makeTailRotor(g, -0.34, 1.88, 9.25, 1.25));
  const mr = makeMainRotor(g, 0, 2.65, 0.2, 6.4, 4);
  rotors.push(mr.rg);
  blurs.push(mr.bm);
  const stb = new T.Mesh(new T.SphereGeometry(0.16, 8, 8), B(0xffffff));
  stb.position.set(0, 2.55, 9.25);
  g.add(stb);
  strobes.push(stb);
  return {
    g,
    props: [],
    rotors,
    tailRotors,
    tilts: [],
    blurs,
    ails: [],
    elevs: [],
    ruds: [],
    strobes,
    gears: [],
    burners: [],
    wingSpan: 3.5
  };
}

// 11) TİLT-ROTOR VTOL
function buildTiltRotor() {
  const g = new T.Group(),
    rotors = [],
    tilts = [],
    blurs = [],
    ails = [],
    elevs = [],
    ruds = [],
    strobes = [],
    mTc = PhAero(0x4a525a, 80),
    mTcD = PhAero(0x282e35, 66);
  g.add(loftFuselage([{
    z: -7.55,
    y: 0.18,
    w: 0.04,
    ht: 0.04,
    hb: 0.04
  }, {
    z: -4.8,
    y: 0.42,
    w: 1.38,
    ht: 1.18,
    hb: 1.05
  }, {
    z: 2.8,
    y: 0.46,
    w: 1.45,
    ht: 1.28,
    hb: 1.15
  }, {
    z: 7.35,
    y: 0.98,
    w: 0.52,
    ht: 0.52,
    hb: 0.36
  }], mTc, 22));
  const cock = new T.Mesh(new T.SphereGeometry(1.22, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), mGlass);
  cock.scale.set(1.06, 0.76, 1.28);
  cock.position.set(0, 0.92, -4.85);
  g.add(cock);
  g.add(loftWing([{
    x: 0,
    y: 1.76,
    z: -0.85,
    c: 2.85,
    t: 0.36
  }, {
    x: 8.4,
    y: 1.90,
    z: -1.35,
    c: 2.55,
    t: 0.30
  }], mTc, true, 0.022));
  for (const s of [-1, 1]) {
    const tiltGrp = new T.Group();
    tiltGrp.position.set(s * 8.4, 1.9, -0.3);
    tiltGrp.add(new T.Mesh(new T.CylinderGeometry(0.65, 0.65, 3.2, 14), mTcD));
    const mr = makeMainRotor(tiltGrp, 0, 1.8, 0, 4.65, 3);
    rotors.push(mr.rg);
    blurs.push(mr.bm);
    g.add(tiltGrp);
    tilts.push(tiltGrp);
  }
  const el = new T.Group();
  el.position.set(0, 1.05, 6.75);
  el.add(loftWing([{
    x: 0.15,
    y: 0,
    z: 0,
    c: 1.45,
    t: 0.16
  }, {
    x: 3.35,
    y: 0,
    z: 0.15,
    c: 1.35,
    t: 0.14
  }], mTc, true, 0));
  g.add(el);
  elevs.push(el);
  const stb = new T.Mesh(new T.SphereGeometry(0.18, 8, 8), B(0xffffff));
  stb.position.set(3.25, 3.42, 7.3);
  g.add(stb);
  strobes.push(stb);
  const gear = makeGear(g, [[-1.8, -0.4, 0.98, false], [1.8, -0.4, 0.98, false], [0, -4.6, 0.82, true]]);
  return {
    g,
    props: [],
    rotors,
    tailRotors: [],
    tilts,
    blurs,
    ails,
    elevs,
    ruds,
    strobes,
    gears: [gear],
    burners: [],
    wingSpan: 8.8
  };
}
export { buildAirliner, buildAttackHeli, buildCaravan, buildConcorde, buildFighterJet, buildJumbo747, buildRegionalJet, buildRescueHeli, buildSeaplane, buildSportPlane, buildTiltRotor };
