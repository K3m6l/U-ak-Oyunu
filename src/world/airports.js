// Havalimanları: pist, taksi yolları, terminal, kule, hangarlar.
import { S, T } from "../core/engine.js";
import { B, L, Ph, box, mBody, mChrome, mNavy, mRed } from "../core/materials.js";
import { fields } from "./data.js";
import { green, lamp, red } from "./roads.js";
import { solid } from "./collision.js";

const radars = [],
  beacons = [],
  windsocks = [],
  rabbitLights = [];
function makeTerminalFacadeTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#0f2236';
  g.fillRect(0, 0, 512, 256);
  for (let y = 0; y < 256; y += 32) {
    g.fillStyle = '#334155';
    g.fillRect(0, y, 512, 4);
    for (let x = 0; x < 512; x += 16) {
      g.fillStyle = '#1e293b';
      g.fillRect(x, y + 4, 2, 28);
      const lit = Math.random() < 0.68;
      g.fillStyle = lit ? Math.random() < 0.55 ? '#38bdf8' : '#bae6fd' : '#16324f';
      g.fillRect(x + 2, y + 5, 13, 26);
      if (lit) {
        g.fillStyle = 'rgba(255,245,205,0.28)';
        g.fillRect(x + 3, y + 16, 11, 14);
      }
    }
  }
  g.fillStyle = '#cbd5e1';
  g.fillRect(0, 226, 512, 30);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(3, 1);
  return t;
}
function makeHangarTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#cbd5e1';
  g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    g.fillStyle = x % 16 === 0 ? '#b8c4d0' : '#dbe3ec';
    g.fillRect(x, 0, 4, 256);
  }
  g.fillStyle = '#0284c7';
  g.fillRect(0, 0, 256, 24);
  g.fillStyle = '#1e293b';
  g.fillRect(0, 224, 256, 32);
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(2, 1);
  return t;
}
const termFacadeMat = new T.MeshLambertMaterial({
  map: makeTerminalFacadeTex()
});
const hangarWallMat = new T.MeshLambertMaterial({
  map: makeHangarTex()
});
function buildControlTower(tx, tz) {
  const tg = new T.Group(),
    mConc = Ph(0xe2e8f0, 25),
    mDark = Ph(0x1e293b, 45),
    mSteel = Ph(0x64748b, 80);
  const mCabGlass = Ph(0x0c243c, 160, 0.78),
    mGlow = B(0x7dd3fc);
  // Katlı beton taban binası + giriş kanopisi
  box(54, 13, 46, mConc, 0, 6.5, 0, tg);
  box(56, 2.0, 48, mDark, 0, 13.8, 0, tg);
  box(18, 7, 20, mDark, -26, 3.5, 0, tg);
  box(22, 1.2, 14, mSteel, -32, 7.5, 0, tg);
  // Şaft + dikey mimari kanatçıklar
  const shaft = new T.Mesh(new T.CylinderGeometry(9.2, 13.0, 62, 12), mConc);
  shaft.position.set(0, 44, 0);
  tg.add(shaft);
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3,
      fin = new T.Mesh(new T.BoxGeometry(1.8, 60, 3.2), mSteel);
    fin.position.set(Math.cos(a) * 11.2, 44, Math.sin(a) * 11.2);
    fin.rotation.y = -a;
    tg.add(fin);
  }
  // Ara servis balkonu & korkuluk
  const midBal = new T.Mesh(new T.CylinderGeometry(14.5, 12.5, 2.4, 12), mDark);
  midBal.position.set(0, 52, 0);
  tg.add(midBal);
  // Çift katlı gözlem güvertesi & korkuluklu yürüme platformu
  const subDeck = new T.Mesh(new T.CylinderGeometry(17.5, 13.5, 5.0, 14), mDark);
  subDeck.position.set(0, 75, 0);
  tg.add(subDeck);
  const catwalk = new T.Mesh(new T.CylinderGeometry(23.5, 22.5, 1.8, 16), mSteel);
  catwalk.position.set(0, 78.5, 0);
  tg.add(catwalk);
  const rail = new T.Mesh(new T.CylinderGeometry(23.6, 23.6, 1.4, 16, 1, true), mSteel);
  rail.position.set(0, 80.1, 0);
  tg.add(rail);
  // Eğimli çok camlı kule kabini + pencere kayıtları
  const cabGlow = new T.Mesh(new T.CylinderGeometry(17.2, 15.0, 8.0, 14), mGlow);
  cabGlow.position.set(0, 84.5, 0);
  tg.add(cabGlow);
  const cab = new T.Mesh(new T.CylinderGeometry(23.2, 17.8, 11.8, 14), mCabGlass);
  cab.position.set(0, 85.2, 0);
  tg.add(cab);
  for (let k = 0; k < 14; k++) {
    const a = k * (Math.PI * 2 / 14),
      mul = new T.Mesh(new T.BoxGeometry(0.65, 12.2, 0.85), mDark);
    mul.position.set(Math.cos(a) * 20.5, 85.2, Math.sin(a) * 20.5);
    mul.rotation.y = -a;
    mul.rotation.z = -0.42;
    tg.add(mul);
  }
  // Çatı + Radar + Radom Kubbe + İkaz Işığı
  const roof1 = new T.Mesh(new T.CylinderGeometry(25.2, 24.0, 2.4, 14), mDark);
  roof1.position.set(0, 92.2, 0);
  tg.add(roof1);
  const radome = new T.Mesh(new T.SphereGeometry(3.8, 12, 10), Ph(0xf8fafc, 90));
  radome.position.set(-8, 95.8, 6);
  tg.add(radome);
  const mast = new T.Mesh(new T.CylinderGeometry(0.8, 1.3, 9, 8), mChrome);
  mast.position.set(0, 97.5, 0);
  tg.add(mast);
  const radGrp = new T.Group();
  radGrp.position.set(0, 99.5, 0);
  const dish = new T.Mesh(new T.BoxGeometry(17, 3.2, 1.6), Ph(0xf8fafc, 100));
  radGrp.add(dish);
  radGrp.add(new T.Mesh(new T.BoxGeometry(18, 0.6, 2.2), mRed));
  tg.add(radGrp);
  radars.push(radGrp);
  const bcn = new T.Mesh(new T.SphereGeometry(1.4, 10, 10), B(0xff3322));
  bcn.position.set(9, 102, -5);
  tg.add(bcn);
  beacons.push(bcn);
  tg.position.set(tx, 0, tz);
  S.add(tg);
  solid(tx, tz, 56, 50, 104);
}
function makeRunwayTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 2048;
  const g = c.getContext('2d');
  g.fillStyle = '#24282e';
  g.fillRect(0, 0, 512, 2048);
  for (let i = 0; i < 14000; i++) {
    const v = 26 + Math.random() * 24 | 0;
    g.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    g.fillRect(Math.random() * 512, Math.random() * 2048, 2 + Math.random() * 3, 2 + Math.random() * 4);
  }
  g.fillStyle = 'rgba(15,18,22,0.35)';
  for (let y = 0; y < 2048; y += 64) g.fillRect(0, y, 512, 2);
  for (const tzY of [270, 1520]) {
    for (let k = 0; k < 48; k++) {
      const lx = 145 + Math.random() * 222,
        ly = tzY + Math.random() * 260,
        len = 40 + Math.random() * 140;
      g.fillStyle = `rgba(12,14,17,${0.12 + Math.random() * 0.22})`;
      g.fillRect(lx, ly, 3 + Math.random() * 4, len);
    }
  }
  g.fillStyle = '#eef2f6';
  g.fillRect(16, 12, 9, 2024);
  g.fillRect(487, 12, 9, 2024);
  g.fillStyle = '#f59e0b';
  for (const ey of [480, 1024, 1560]) {
    g.fillRect(496, ey - 18, 16, 36);
  }
  g.fillStyle = '#f8fafc';
  for (let i = 0; i < 12; i++) {
    const px = 42 + i * 38;
    if (Math.abs(px - 256) < 22) continue;
    g.fillRect(px, 34, 18, 96);
    g.fillRect(px, 1918, 18, 96);
  }
  g.font = 'bold 74px sans-serif';
  g.textAlign = 'center';
  g.fillText('18', 256, 225);
  g.save();
  g.translate(256, 1825);
  g.rotate(Math.PI);
  g.fillText('36', 0, 0);
  g.restore();
  g.fillRect(104, 310, 44, 128);
  g.fillRect(364, 310, 44, 128);
  g.fillRect(104, 1610, 44, 128);
  g.fillRect(364, 1610, 44, 128);
  for (const [dy, cnt] of [[475, 2], [590, 1], [1445, 1], [1540, 2]]) {
    for (let s = 0; s < cnt; s++) {
      g.fillRect(132 + s * 22, dy, 13, 68);
      g.fillRect(367 - s * 22, dy, 13, 68);
    }
  }
  for (let y = 260; y < 1760; y += 92) g.fillRect(249, y, 14, 52);
  const t = new T.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}
function makeApronTex() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 1024;
  const g = c.getContext('2d');
  g.fillStyle = '#4a5058';
  g.fillRect(0, 0, 512, 1024);
  g.strokeStyle = 'rgba(30,35,40,0.38)';
  g.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 1024);
    g.stroke();
  }
  for (let y = 0; y <= 1024; y += 64) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(512, y);
    g.stroke();
  }
  for (const py of [140, 340, 540, 740, 900]) {
    g.strokeStyle = 'rgba(239,68,68,0.65)';
    g.lineWidth = 3;
    g.strokeRect(18, py - 55, 210, 110);
    g.fillStyle = '#facc15';
    g.fillRect(40, py - 3, 170, 6);
    g.fillRect(180, py - 26, 6, 52);
  }
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
function makeBlastPadTex() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#1f2328';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#facc15';
  g.lineWidth = 14;
  for (let y = 20; y <= 240; y += 56) {
    g.beginPath();
    g.moveTo(20, y + 40);
    g.lineTo(128, y);
    g.lineTo(236, y + 40);
    g.stroke();
  }
  return new T.CanvasTexture(c);
}
const runwayMat = new T.MeshLambertMaterial({
  map: makeRunwayTex()
});
const apronMat = new T.MeshLambertMaterial({
  map: makeApronTex()
});
const blastPadMat = new T.MeshLambertMaterial({
  map: makeBlastPadTex()
});
function buildHangar(hx, hz, openDoor = false) {
  const hg = new T.Group(),
    mTrim = Ph(0x0284c7, 70),
    mDoor = Ph(0x1e293b, 40),
    mRoofH = Ph(0x64748b, 85),
    mDark = Ph(0x0f172a, 20);
  box(98, 28, 104, hangarWallMat, 0, 14, 0, hg);
  box(100, 3.2, 106, mTrim, 0, 28.5, 0, hg);
  const arch = new T.Mesh(new T.CylinderGeometry(52, 52, 98, 20, 1, false, 0, Math.PI), mRoofH);
  arch.rotation.z = Math.PI / 2;
  arch.scale.set(0.32, 1, 1);
  arch.position.set(0, 29.5, 0);
  hg.add(arch);
  // Çatı havalandırma üniteleri
  for (const dz of [-24, 24]) box(12, 3.5, 14, mChrome, 0, 46.5, dz, hg);
  // Sürgülü hangar kapıları
  if (openDoor) {
    box(3, 23, 28, mDoor, -49.2, 11.5, -34, hg);
    box(3, 23, 28, mDoor, -49.2, 11.5, 34, hg);
    box(4, 22, 40, mDark, -48.2, 11, 0, hg);
  } else {
    for (const dz of [-28, 0, 28]) box(3.2, 23, 26, mDoor, -49.2, 11.5, dz, hg);
  }
  for (const dz of [-32, 0, 32]) box(1.8, 1.5, 4.5, lamp, -50.6, 26, dz, hg);
  // Yan ofis bloğu
  box(28, 12, 48, Ph(0xe2e8f0, 40), 0, 6, 64, hg);
  box(29, 4, 40, Ph(0x1e3a5f, 120), 0, 7, 64, hg);
  hg.position.set(hx, 0, hz);
  S.add(hg);
  solid(hx, hz, 100, 108, 46);
}

/* HER ŞEHİRDE GERÇEKÇİ MODERN ULUSLARARASI HAVALİMANI */
function buildAirport(fx, fz) {
  const mShoulder = L(0x1b1e23),
    mYellow = B(0xfacc15),
    mTax = L(0x282d34);
  box(114, 0.85, 2680, mShoulder, fx, 0.72, fz);
  const rwy = new T.Mesh(new T.BoxGeometry(86, 1.25, 2400), runwayMat);
  rwy.position.set(fx, 0.98, fz);
  S.add(rwy);
  const bp1 = new T.Mesh(new T.BoxGeometry(86, 1.1, 130), blastPadMat);
  bp1.position.set(fx, 0.92, fz + 1268);
  S.add(bp1);
  const bp2 = new T.Mesh(new T.BoxGeometry(86, 1.1, 130), blastPadMat);
  bp2.position.set(fx, 0.92, fz - 1268);
  bp2.rotation.y = Math.PI;
  S.add(bp2);
  for (let z = -1160; z <= 1160; z += 100) {
    for (const s of [-47, 47]) box(2.2, 2.2, 2.2, z > 650 || z < -650 ? B(0xfbbf24) : lamp, fx + s, 2.1, fz + z);
  }
  for (let x = -38; x <= 38; x += 9.5) {
    box(2.8, 1.8, 2.8, green, fx + x, 2.1, fz + 1203);
    box(2.8, 1.8, 2.8, red, fx + x, 2.1, fz - 1203);
  }
  for (const pz of [980, -980]) {
    for (let k = 0; k < 4; k++) box(2.8, 2.0, 2.8, k < 2 ? red : B(0xffffff), fx - 56 - k * 6.5, 2.2, fz + pz);
  }
  // ALS Yaklaşma Işık Köprüsü + ILS Localizer Anten Dizisi
  for (let i = 0; i < 8; i++) {
    const az = fz + 1350 + i * 62;
    box(34, 0.8, 1.4, mChrome, fx, 4.2, az);
    for (const ax of [-14, -7, 0, 7, 14]) box(1.8, 1.8, 1.8, B(0xfffbeb), fx + ax, 5.0, az);
    const rl = new T.Mesh(new T.SphereGeometry(2.4, 8, 8), B(0xffffff));
    rl.position.set(fx, 5.6, az);
    S.add(rl);
    rabbitLights.push({
      m: rl,
      i
    });
  }
  box(58, 1.2, 2.2, mRed, fx, 5.5, fz - 1355);
  for (let ix = -26; ix <= 26; ix += 6.5) box(0.8, 5.5, 0.8, mChrome, fx + ix, 2.8, fz - 1355);

  // Paralel Taksi Yolu & 45 Derecelik Hızlı Çıkışlar
  box(38, 0.85, 2340, mTax, fx + 116, 0.85, fz);
  box(2.0, 0.2, 2320, mYellow, fx + 116, 1.35, fz);
  for (let tz = -1100; tz <= 1100; tz += 140) {
    box(1.4, 1.6, 1.4, B(0x38bdf8), fx + 96, 1.7, fz + tz);
    box(1.4, 1.6, 1.4, B(0x38bdf8), fx + 136, 1.7, fz + tz);
  }
  for (const tz of [-1040, -480, 0, 480, 1040]) {
    box(112, 0.80, 32, mTax, fx + 96, 0.82, fz + tz);
    box(110, 0.18, 2.0, mYellow, fx + 96, 1.28, fz + tz);
  }
  for (const hz of [-260, 260]) {
    const hs = new T.Mesh(new T.BoxGeometry(118, 0.8, 28), mTax);
    hs.position.set(fx + 82, 0.81, fz + hz);
    hs.rotation.y = hz > 0 ? 0.62 : -0.62;
    S.add(hs);
  }

  // Beton Apron & Yüksek LED Projektör Direkleri
  const apronMesh = new T.Mesh(new T.BoxGeometry(260, 0.78, 1580), apronMat);
  apronMesh.position.set(fx + 265, 0.78, fz + 80);
  S.add(apronMesh);
  for (const lz of [-540, -210, 120, 450, 740]) {
    box(1.6, 38, 1.6, mChrome, fx + 155, 19, fz + lz);
    box(12, 2.8, 4.5, B(0xfef9c3), fx + 155, 38.5, fz + lz);
  }

  // Gerçekçi Çok Katlı Uluslararası Terminal Kompleksi
  const mTerm = Ph(0xf1f5f9, 45),
    mTRoof = Ph(0x334155, 80),
    mSign = B(0x0284c7),
    mDarkSteel = Ph(0x1e293b, 70);
  const tx = fx + 342,
    tz = fz - 210;
  box(94, 28, 330, termFacadeMat, tx, 14, tz);
  // Çatı konsol kanopisi + V-şekilli çelik taşıyıcı kolonlar
  const roofArc = new T.Mesh(new T.CylinderGeometry(64, 64, 358, 22, 1, false, -0.88, 1.76), mTRoof);
  roofArc.rotation.x = Math.PI / 2;
  roofArc.scale.set(1.22, 0.28, 1);
  roofArc.position.set(tx - 6, 30.5, tz);
  S.add(roofArc);
  box(4.5, 5.0, 260, mSign, tx - 50, 27.5, tz);
  for (let cz = -145; cz <= 145; cz += 58) {
    const colL = new T.Mesh(new T.CylinderGeometry(1.1, 1.5, 31, 8), mChrome);
    colL.position.set(tx - 56, 15, tz + cz);
    colL.rotation.z = -0.22;
    S.add(colL);
    const colR = new T.Mesh(new T.CylinderGeometry(1.1, 1.5, 31, 8), mChrome);
    colR.position.set(tx - 56, 15, tz + cz);
    colR.rotation.z = 0.18;
    S.add(colR);
  }
  // Kara tarafı yolcu indirme kanopisi & otopark + araçlar
  box(42, 1.8, 240, mTRoof, tx + 66, 11, tz);
  box(95, 0.6, 280, L(0x333840), tx + 112, 0.6, tz);
  for (let px = 0; px < 3; px++) for (let pz = -95; pz <= 95; pz += 38) {
    box(8, 2.6, 4.2, Ph([0xe11d48, 0x2563eb, 0xf8fafc, 0x475569, 0xf59e0b][(px + Math.abs(pz)) % 5], 70), tx + 86 + px * 22, 1.8, tz + pz);
  }

  // 4 Hareketli Körük (Jetbridge) + Detaylı Park Halinde Yolcu Uçakları + Yer Hizmet Araçları
  for (const jz of [-112, -38, 38, 112]) {
    box(48, 5.6, 7.2, mTerm, tx - 68, 12.8, tz + jz);
    box(18, 5.2, 6.4, mDarkSteel, tx - 96, 11.2, tz + jz);
    box(3.2, 11.5, 3.2, mChrome, tx - 94, 5.8, tz + jz);
    // Park halindeki yolcu uçağı
    const sp = new T.Group();
    sp.position.set(fx + 216, 3.8, tz + jz);
    sp.rotation.y = Math.PI / 2;
    const fuse = new T.Mesh(new T.CylinderGeometry(1.85, 1.75, 30, 14), mBody);
    fuse.rotation.x = Math.PI / 2;
    sp.add(fuse);
    const nose = new T.Mesh(new T.SphereGeometry(1.85, 12, 10), mBody);
    nose.scale.set(1, 1, 1.8);
    nose.position.z = -15;
    sp.add(nose);
    box(32, 0.45, 4.6, mBody, 0, -0.35, 1, sp);
    box(2.4, 1.8, 3.8, mChrome, -6.5, -1.3, -1.2, sp);
    box(2.4, 1.8, 3.8, mChrome, 6.5, -1.3, -1.2, sp);
    box(0.4, 5.8, 3.2, mNavy, 0, 3.1, 12.5, sp);
    box(10, 0.35, 2.2, mBody, 0, 0.4, 13.0, sp);
    S.add(sp);
    // Sarı yer hizmet aracı (pushback / bagaj traktörü)
    box(6.5, 2.2, 3.4, mYellow, fx + 192, 1.6, tz + jz + 10);
    box(8.5, 2.8, 3.2, Ph(0xf8fafc, 40), fx + 232, 1.9, tz + jz - 11);
  }
  solid(tx, tz, 106, 340, 36);

  // Kontrol Kulesi, İtfaiye İstasyonu (ARFF), Yakıt Çiftliği & Hangarlar
  buildControlTower(fx + 215, fz - 475);
  // Havaalanı İtfaiye İstasyonu (3 garaj kapılı + 2 kırmızı itfaiye aracı)
  const ffx = fx + 295,
    ffz = fz - 615;
  box(48, 14, 68, Ph(0xf8fafc, 40), ffx, 7, ffz);
  box(50, 3.2, 70, mRed, ffx, 14.5, ffz);
  for (const dz of [-18, 0, 18]) box(2.5, 9.5, 12, mRed, ffx - 24.2, 5, ffz + dz);
  for (const dz of [-14, 14]) {
    box(14, 4.8, 5.2, mRed, ffx - 36, 2.8, ffz + dz);
    box(4, 1.6, 4.8, B(0x38bdf8), ffx - 41, 4.2, ffz + dz);
  }
  solid(ffx, ffz, 52, 72, 17);

  // 3 Modern Bakım Hangarı (biri açık kapılı)
  for (let i = 0; i < 3; i++) buildHangar(fx + 320, fz + 195 + i * 170, i === 1);

  // Havacılık Yakıt Çiftliği (3 tank + güvenlik duvarı + boru hattı)
  const fuelX = fx + 290,
    fuelZ = fz - 745;
  box(56, 3.2, 86, L(0x64748b), fuelX, 1.6, fuelZ);
  for (const fzOff of [-26, 0, 26]) {
    const tank = new T.Mesh(new T.CylinderGeometry(12.5, 12.5, 19, 20), Ph(0xf8fafc, 70));
    tank.position.set(fuelX, 10, fuelZ + fzOff);
    S.add(tank);
    const stripe = new T.Mesh(new T.CylinderGeometry(12.7, 12.7, 3.0, 20), mRed);
    stripe.position.set(fuelX, 12, fuelZ + fzOff);
    S.add(stripe);
  }
  solid(fuelX, fuelZ, 58, 88, 21);

  // VOR/DME Seyrüsefer Radom İstasyonu
  const vorX = fx - 115,
    vorZ = fz - 680;
  const vorBase = new T.Mesh(new T.CylinderGeometry(14, 16, 4, 16), Ph(0xe2e8f0, 30));
  vorBase.position.set(vorX, 2, vorZ);
  S.add(vorBase);
  const vorCone = new T.Mesh(new T.ConeGeometry(7.5, 10, 16), Ph(0xf8fafc, 80));
  vorCone.position.set(vorX, 9, vorZ);
  S.add(vorCone);

  // Rüzgar Tulumu
  const wsGrp = new T.Group();
  wsGrp.position.set(fx - 70, 0, fz + 750);
  box(0.8, 17, 0.8, mChrome, 0, 8.5, 0, wsGrp);
  const sock = new T.Mesh(new T.ConeGeometry(1.5, 7.0, 10, 1, true), L(0xff5522));
  sock.rotation.z = Math.PI / 2;
  sock.position.set(3.6, 16.5, 0);
  wsGrp.add(sock);
  S.add(wsGrp);
  windsocks.push(wsGrp);
}
for (const [fx, fz] of fields) buildAirport(fx, fz);

/* --- ŞEHİRLER --- */
export { beacons, rabbitLights, radars, windsocks };
