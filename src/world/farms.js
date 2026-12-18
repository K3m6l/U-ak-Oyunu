// Çiftlikler: ahır, silo, yel değirmeni, tarlalar.
import { S, T } from "../core/engine.js";
import { L, Ph, box, mBody, mChrome } from "../core/materials.js";
import { farms } from "./data.js";
import { height } from "./terrain.js";
import { solid } from "./collision.js";

/* çiftlikler */
const mBarn = L(0xb83528),
  mRoof = L(0x3a3d42),
  mWood = L(0x8c6239),
  mHay = L(0xd9b44a),
  mSilo = Ph(0xe8ecf0, 75);
const windmills = [];
for (const [, fx, fz] of farms) {
  const fh = height(fx, fz),
    fg = new T.Group();
  fg.position.set(fx, fh, fz);
  box(180, 0.5, 210, L(0x9a825c), -35, 0.25, 0, fg);
  box(44, 18, 64, mBarn, -68, 9, -35, fg);
  const roof = new T.Mesh(new T.CylinderGeometry(30, 30, 66, 3), mRoof);
  roof.rotation.x = Math.PI / 2;
  roof.scale.set(0.98, 1, 0.48);
  roof.position.set(-68, 23, -35);
  fg.add(roof);
  for (const sz of [-55, -32]) {
    const silo = new T.Mesh(new T.CylinderGeometry(9.5, 9.5, 42, 14), mSilo);
    silo.position.set(-34, 21, sz);
    fg.add(silo);
    solid(fx - 34, fz + sz, 19, 19, 46);
  }
  const wmBase = new T.Group();
  wmBase.position.set(-10, 0, -68);
  const wmt = new T.Mesh(new T.CylinderGeometry(1.2, 4.2, 32, 4), mChrome);
  wmt.position.y = 16;
  wmBase.add(wmt);
  const wmRot = new T.Group();
  wmRot.position.set(0, 31, 2.2);
  for (let b = 0; b < 6; b++) {
    const bl = box(1.4, 7.5, 0.2, mBody, 0, 0, 0, wmRot);
    bl.rotation.z = b * Math.PI / 3;
  }
  wmBase.add(wmRot);
  fg.add(wmBase);
  windmills.push(wmRot);
  for (let r = 0; r < 16; r++) box(170, 1.4, 8, r % 3 === 0 ? L(0xd4b046) : L(0x5c8f32), 95, 0.7, -120 + r * 14, fg);
  for (const [hx, hz] of [[45, 142], [62, 148], [88, 144], [105, 158]]) {
    const bale = new T.Mesh(new T.CylinderGeometry(3.8, 3.8, 6.2, 10), mHay);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(hx, 3.8, hz);
    fg.add(bale);
  }
  S.add(fg);
  solid(fx - 68, fz - 35, 46, 66, 30);
}

/* --- DÜZENLİ, HATASIZ AĞAÇ MODELLERİ, ORMAN BÖLGELERİ & DOĞA --- */
export { mWood, windmills };
