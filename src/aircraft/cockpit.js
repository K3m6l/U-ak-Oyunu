// FPS kokpit iç mekânı (gösterge, lövye, gaz kolu).
import { T } from "../core/engine.js";
import { B, Ph, mChrome, mDark } from "../core/materials.js";
import { loftFuselage } from "./geometry.js";
import { plane } from "./fleet.js";

/* 3D FPS KOKPİT */
const fpsCockpit = new T.Group();
let fpsHorizon3d, fpsStick, fpsThrottle;
{
  const mPanel = Ph(0x1b2128, 45),
    mFrame = Ph(0x11151a, 60),
    mScr = B(0x0c2e1c),
    mHudG = B(0x46ff96);
  fpsCockpit.add(loftFuselage([{
    z: -1.55,
    y: -0.52,
    w: 0.95,
    ht: 0.26,
    hb: 0.22,
    pw: 0.75,
    pt: 0.8
  }, {
    z: -0.72,
    y: -0.45,
    w: 1.18,
    ht: 0.30,
    hb: 0.26,
    pw: 0.75,
    pt: 0.8
  }], mPanel, 16));
  for (const mx of [-0.60, 0, 0.60]) {
    const scr = new T.Mesh(new T.PlaneGeometry(mx === 0 ? 0.48 : 0.38, 0.28), mx === 0 ? Ph(0x0d263d, 90) : mScr);
    scr.position.set(mx, -0.38, -0.705);
    fpsCockpit.add(scr);
  }
  fpsHorizon3d = new T.Group();
  fpsHorizon3d.position.set(0, -0.38, -0.695);
  fpsHorizon3d.add(new T.Mesh(new T.PlaneGeometry(0.40, 0.022), mHudG));
  fpsCockpit.add(fpsHorizon3d);
  fpsStick = new T.Group();
  fpsStick.position.set(0, -0.72, -0.65);
  // add() eklenen parçayı değil grubu döndürür; konum bu yüzden doğrudan parçaya verilir
  const stickMesh = new T.Mesh(new T.CylinderGeometry(0.026, 0.032, 0.28, 10), mDark);
  stickMesh.position.y = 0.22;
  fpsStick.add(stickMesh);
  fpsCockpit.add(fpsStick);
  fpsThrottle = new T.Group();
  fpsThrottle.position.set(-0.32, -0.62, -0.62);
  const throttleMesh = new T.Mesh(new T.CylinderGeometry(0.022, 0.025, 0.22, 8), mChrome);
  throttleMesh.position.y = 0.11;
  fpsThrottle.add(throttleMesh);
  fpsCockpit.add(fpsThrottle);
}
fpsCockpit.position.set(0, 1.44, -1.65); // göz (0, 1.48, -1.55): göstergeler ~0.8 m önde
fpsCockpit.visible = false;
plane.add(fpsCockpit);
export { fpsCockpit, fpsHorizon3d, fpsStick, fpsThrottle };
