// Deniz feneri ve sıcak hava balonları.
import { S, T } from "../core/engine.js";
import { rnd } from "../core/math.js";
import { Ph, box, mBody, mRed } from "../core/materials.js";
import { height } from "./terrain.js";
import { WATER_Y } from "./water.js";
import { solid } from "./collision.js";
import { mWood } from "./farms.js";

/* --- DENİZ FENERİ, BALONLAR & YANGIN --- */
const lighthouseBeam = new T.Group();
{
  const lx = -3400,
    lz = -1800,
    lh = Math.max(height(lx, lz), WATER_Y + 2);
  const lg = new T.Group();
  lg.position.set(lx, lh, lz);
  const baseT = new T.Mesh(new T.CylinderGeometry(7, 10, 48, 14), mBody);
  baseT.position.y = 24;
  lg.add(baseT);
  const band = new T.Mesh(new T.CylinderGeometry(7.9, 8.8, 14, 14), mRed);
  band.position.y = 24;
  lg.add(band);
  const glassC = new T.Mesh(new T.CylinderGeometry(6, 6, 8, 12), Ph(0xfff4a8, 140, 0.85));
  glassC.position.y = 54;
  lg.add(glassC);
  lighthouseBeam.position.set(0, 54, 0);
  const beamCone = new T.Mesh(new T.ConeGeometry(28, 190, 14, 1, true), new T.MeshBasicMaterial({
    color: 0xfff3a8,
    transparent: true,
    opacity: 0.22,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending
  }));
  beamCone.rotation.z = Math.PI / 2;
  beamCone.position.set(95, 0, 0);
  lighthouseBeam.add(beamCone);
  lg.add(lighthouseBeam);
  S.add(lg);
  solid(lx, lz, 18, 18, lh + 62);
}
const balloons = [];
const balSpecs = [[10600, 320, 6800, 0xe63946, 0xffbe0b], [10200, 380, 7200, 0x2a9d8f, 0xf4a261], [11000, 290, 6300, 0x457b9d, 0xf1faee], [1400, 340, -2400, 0xe63946, 0xffbe0b], [-5400, 310, 8200, 0x2a9d8f, 0xf4a261]];
for (const [bx, by, bz, c1, c2] of balSpecs) {
  const bg = new T.Group();
  bg.position.set(bx, by, bz);
  const env = new T.Mesh(new T.SphereGeometry(22, 16, 12), Ph(c1, 40));
  env.scale.set(1, 1.22, 1);
  env.position.y = 26;
  bg.add(env);
  const band = new T.Mesh(new T.CylinderGeometry(22.2, 21.5, 10, 16), Ph(c2, 40));
  band.position.y = 26;
  bg.add(band);
  box(9, 7, 9, mWood, 0, -6, 0, bg);
  S.add(bg);
  balloons.push({
    g: bg,
    by,
    ph: rnd() * 6.28
  });
}
export { balloons, lighthouseBeam };
