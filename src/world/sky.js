// Bulutlar, yıldızlar, gökyüzü kubbesi, güneş/ay ve ışıklar.
import { S, T, V } from "../core/engine.js";
import { rnd } from "../core/math.js";
import { inst } from "../core/materials.js";
import { HALF } from "./data.js";

/* gökyüzü */
function makeCloudAtlas() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 12, 128, 128, 120);
  gr.addColorStop(0, 'rgba(255,255,255,0.95)');
  gr.addColorStop(0.55, 'rgba(240,245,255,0.65)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 256, 256);
  return new T.CanvasTexture(c);
}
const cloudMat = new T.MeshBasicMaterial({
  map: makeCloudAtlas(),
  transparent: true,
  opacity: 0.75,
  depthWrite: false,
  side: T.DoubleSide
});
const cloudPuffs = [];
for (let i = 0; i < 180; i++) {
  const cx = (rnd() - .5) * HALF * 2.0,
    cy = 1450 + rnd() * 900,
    cz = (rnd() - .5) * HALF * 2.0;
  cloudPuffs.push([cx, cy, cz, 420 + rnd() * 360, 160 + rnd() * 120, 420]);
}
const cloudMesh = inst(new T.PlaneGeometry(1, 1), cloudMat, cloudPuffs);
cloudMesh.frustumCulled = false;
const cloudMesh2 = inst(new T.PlaneGeometry(1, 1), cloudMat, cloudPuffs.map(c => [c[0], c[1], c[2], c[3], c[4], c[5], undefined, 0, Math.PI / 2, 0]));
cloudMesh2.frustumCulled = false;
const sp = [];
for (let i = 0; i < 1200; i++) {
  const v = V(rnd() - .5, rnd() * .5, rnd() - .5).normalize().multiplyScalar(36000);
  sp.push(v.x, v.y, v.z);
}
const sg = new T.BufferGeometry();
sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
const starMat = new T.PointsMaterial({
  color: 0xffffff,
  size: 2,
  sizeAttenuation: false,
  transparent: true,
  fog: false
});
const stars = new T.Points(sg, starMat);
S.add(stars);
const skyUniforms = {
  uSunDir: {
    value: V(0, 1, 0)
  },
  uZenith: {
    value: new T.Color(0x3a82d6)
  },
  uHorizon: {
    value: new T.Color(0xa6d2f5)
  },
  uSunsetCol: {
    value: new T.Color(0xff7733)
  },
  uSunset: {
    value: 0.0
  },
  uDay: {
    value: 1.0
  }
};
const skyDome = new T.Mesh(new T.SphereGeometry(42000, 28, 16), new T.ShaderMaterial({
  uniforms: skyUniforms,
  side: T.BackSide,
  depthWrite: false,
  fog: false,
  vertexShader: `varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader: `uniform vec3 uSunDir,uZenith,uHorizon,uSunsetCol;uniform float uSunset,uDay;varying vec3 vDir;void main(){vec3 d=normalize(vDir);float h=clamp(d.y,0.0,1.0);vec3 col=mix(uHorizon,uZenith,pow(h,0.52));vec3 sd=normalize(uSunDir);float horizSun=max(dot(normalize(vec3(d.x,0.0,d.z)),normalize(vec3(sd.x,0.0,sd.z))),0.0);col+=uSunsetCol*pow(horizSun,2.6)*exp(-h*4.2)*uSunset*1.1;gl_FragColor=vec4(col,1.0);}`
}));
S.add(skyDome);
const orb = (r, c) => {
  const o = new T.Mesh(new T.SphereGeometry(r, 16, 10), new T.MeshBasicMaterial({
    color: c,
    fog: false
  }));
  S.add(o);
  return o;
};
const sunBall = orb(1100, 0xffe9a8),
  moon = orb(560, 0xdfe8ff);
const sun = new T.DirectionalLight(0xffffff, 1.05),
  amb = new T.HemisphereLight(0xbfdcff, 0x445533, .62);
S.add(sun, amb);

/* --- YER GÖLGESİ --- */
export { amb, cloudMat, cloudMesh, cloudMesh2, moon, skyDome, skyUniforms, starMat, stars, sun, sunBall };
