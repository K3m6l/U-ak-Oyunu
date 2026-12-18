// Ortak malzemeler ve box()/inst() yardımcıları (inst: binlerce aynı objeyi tek çizimde çizer).
import { C, S, T } from "./engine.js";

const L = c => new T.MeshLambertMaterial({
    color: c
  }),
  B = c => new T.MeshBasicMaterial({
    color: c
  });
const Ph = (c, s = 60, op = 1) => new T.MeshPhongMaterial({
  color: c,
  shininess: s,
  specular: 0x8899aa,
  transparent: op < 1,
  opacity: op
});
const mBody = Ph(0xf5f7fa, 80),
  mRed = Ph(0xd93829, 70),
  mDark = Ph(0x1f262e, 50),
  mChrome = Ph(0xcfd8e3, 130),
  mGlass = Ph(0x1a3852, 140, 0.72),
  mTire = L(0x181a1d);
const mNavy = Ph(0x1b5c9e, 75);
function box(w, h, d, m, x, y, z, parent = S) {
  const o = new T.Mesh(new T.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}

/* --- GERSTNER SU SHADER'I --- */

const unit = new T.BoxGeometry(1, 1, 1),
  cylUnit = new T.CylinderGeometry(1, 1, 1, 16),
  octUnit = new T.CylinderGeometry(0.86, 1, 1, 8),
  pitchRoof = new T.ConeGeometry(0.74, 1, 4);
pitchRoof.rotateY(Math.PI / 4);
const dummy = new T.Object3D();
function inst(geo, mat, list) {
  const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length));
  list.forEach((a, i) => {
    dummy.position.set(a[0], a[1], a[2]);
    dummy.rotation.set(a[7] || 0, a[8] || 0, a[9] || 0);
    dummy.scale.set(a[3], a[4], a[5]);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    if (a[6] !== undefined) m.setColorAt(i, C.set(a[6]));
  });
  if (list.length === 0) {
    dummy.scale.set(0, 0, 0);
    dummy.updateMatrix();
    m.setMatrixAt(0, dummy.matrix);
  }
  dummy.rotation.set(0, 0, 0);
  S.add(m);
  return m;
}
export { B, L, Ph, box, cylUnit, inst, mBody, mChrome, mDark, mGlass, mNavy, mRed, mTire, octUnit, pitchRoof, unit };
