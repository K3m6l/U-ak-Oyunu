// Orman yangını görevinin alevleri ve konumu.
import { S, T } from "../core/engine.js";
import { rnd } from "../core/math.js";
import { height } from "./terrain.js";

const FIRE_LOC = {
  x: -2600,
  z: -2200,
  y: height(-2600, -2200)
};
const fireGroup = new T.Group();
fireGroup.position.set(FIRE_LOC.x, FIRE_LOC.y, FIRE_LOC.z);
fireGroup.visible = false;
S.add(fireGroup);
const fireFlames = [];
for (let i = 0; i < 16; i++) {
  const ang = rnd() * 6.28,
    dist = rnd() * 95;
  const fm = new T.Mesh(new T.ConeGeometry(8 + rnd() * 10, 26 + rnd() * 24, 8), new T.MeshBasicMaterial({
    color: i % 2 === 0 ? 0xff5511 : 0xffaa22,
    transparent: true,
    opacity: 0.85
  }));
  fm.position.set(Math.cos(ang) * dist, 12, Math.sin(ang) * dist);
  fireGroup.add(fm);
  fireFlames.push(fm);
}
const fireMarker = new T.Mesh(new T.RingGeometry(85, 95, 32), new T.MeshBasicMaterial({
  color: 0xff4422,
  side: T.DoubleSide,
  transparent: true,
  opacity: 0.65
}));
fireMarker.rotation.x = -Math.PI / 2;
fireMarker.position.y = 2.5;
fireGroup.add(fireMarker);

/* --- DİNAMİK BÖLGESEL HAVA CEPHELERİ (VOLÜMETRİK FIRTINA + ÇATALLI YILDIRIM + KASIRGA HUNİSİ + KAR) --- */
export { FIRE_LOC, fireFlames, fireGroup };
