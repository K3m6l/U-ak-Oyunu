// Three.js renderer, sahne (S), kamera ve ortak yardımcılar ($, V, C, windUniform).
import * as THREE from "three";

const T = THREE,
  C = new T.Color(),
  $ = id => document.getElementById(id),
  V = (x, y, z) => new T.Vector3(x, y, z);
const R = new T.WebGLRenderer({
  antialias: true,
  logarithmicDepthBuffer: true
});
R.setPixelRatio(Math.min(devicePixelRatio, 1.5));
R.toneMapping = T.ACESFilmicToneMapping;
R.toneMappingExposure = 1.08;
document.body.appendChild(R.domElement);
const S = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.1, 75000); // yakın sınır 0.1: kokpit göze 1 m'den yakın
S.fog = new T.Fog(0x9cc8ee, 4000, 24000);
S.background = new T.Color();
const size = () => {
  R.setSize(innerWidth, innerHeight);
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
};
addEventListener('resize', size);
size();

/* --- TAM EKRAN YÖNETİMİ --- */
function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  } catch (e) {}
}

/* --- PROSEDÜREL WEB AUDIO SES MOTORU (MOTOR + RÜZGAR + GÖK GÜRÜLTÜSÜ) --- */

const windUniform = {
  uTime: {
    value: 0
  },
  uWind: {
    value: 1.0
  }
};
export { $, C, R, S, T, V, cam, toggleFullscreen, windUniform };
