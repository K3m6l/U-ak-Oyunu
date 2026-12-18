// Sahnedeki uçak grubu, tüm modellerin önceden kurulması, aktif modeli gösterme.
import { state } from "../core/state.js";
import { S, T } from "../core/engine.js";
import { AIRCRAFT } from "./catalog.js";

/* --- YER GÖLGESİ --- */
function makeShadowTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 3, 32, 32, 30);
  gr.addColorStop(0, 'rgba(0,0,0,0.58)');
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
}
const shadowBlob = new T.Mesh(new T.PlaneGeometry(18, 18), new T.MeshBasicMaterial({
  map: makeShadowTex(),
  transparent: true,
  depthWrite: false
}));
shadowBlob.rotation.x = -Math.PI / 2;
S.add(shadowBlob);

/* --- UÇAK MODELLERİ (MEVCUT 7 MODEL + YENİ YOLCU & KARGO UÇAKLARI) --- */
const plane = new T.Group();
plane.rotation.order = 'YXZ';
S.add(plane);
const planeGlow = new T.PointLight(0x99ccff, 1.2, 45);
planeGlow.position.set(0, 3.5, 0);
plane.add(planeGlow);
state.planeLightsOn = true;
let activeProps = [],
  activeBlurs = [],
  activeAils = [],
  activeElevs = [],
  activeRuds = [],
  activeStrobes = [],
  activeGears = [],
  activeBurners = [],
  activeRotors = [],
  activeTailRotors = [],
  activeTilts = [];
const builtPlanes = AIRCRAFT.map(a => {
  const m = a.build();
  const bb = new T.Box3().setFromObject(m.g);
  const cx = (bb.min.x + bb.max.x) * 0.5;
  if (Math.abs(cx) > 0.02) m.g.position.x -= cx;
  m.gearY = Math.max(2.2, -bb.min.y + 1.45);
  m.g.visible = false;
  plane.add(m.g);
  return m;
});
function showPlaneModel(idx) {
  builtPlanes.forEach((m, i) => m.g.visible = i === idx);
  const cur = builtPlanes[idx];
  activeProps = cur.props;
  activeBlurs = cur.blurs;
  activeAils = cur.ails;
  activeElevs = cur.elevs;
  activeRuds = cur.ruds;
  activeStrobes = cur.strobes;
  activeGears = cur.gears;
  activeBurners = cur.burners;
  activeRotors = cur.rotors || [];
  activeTailRotors = cur.tailRotors || [];
  activeTilts = cur.tilts || [];
}
export { activeAils, activeBlurs, activeBurners, activeElevs, activeGears, activeProps, activeRotors, activeRuds, activeStrobes, activeTailRotors, activeTilts, builtPlanes, plane, planeGlow, shadowBlob, showPlaneModel };
