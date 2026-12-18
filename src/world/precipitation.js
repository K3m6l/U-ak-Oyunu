// Kar ve yağmur parçacıkları.
import { S, T } from "../core/engine.js";

/* kar ve yağmur partikülleri */
const SNOW_N = 900,
  snowPos = new Float32Array(SNOW_N * 3);
for (let i = 0; i < SNOW_N; i++) {
  snowPos[i * 3] = (Math.random() - .5) * 700;
  snowPos[i * 3 + 1] = Math.random() * 320;
  snowPos[i * 3 + 2] = (Math.random() - .5) * 700;
}
const snowGeo = new T.BufferGeometry();
snowGeo.setAttribute('position', new T.BufferAttribute(snowPos, 3));
const snowPts = new T.Points(snowGeo, new T.PointsMaterial({
  color: 0xffffff,
  size: 3.2,
  transparent: true,
  opacity: 0.85,
  depthWrite: false
}));
snowPts.visible = false;
snowPts.frustumCulled = false;
S.add(snowPts);
const RAIN_N = 1200,
  rainPos = new Float32Array(RAIN_N * 3);
for (let i = 0; i < RAIN_N; i++) {
  rainPos[i * 3] = (Math.random() - .5) * 520;
  rainPos[i * 3 + 1] = Math.random() * 280;
  rainPos[i * 3 + 2] = (Math.random() - .5) * 520;
}
const rainGeo = new T.BufferGeometry();
rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3));
const rainPts = new T.Points(rainGeo, new T.PointsMaterial({
  color: 0xb8dcff,
  size: 2.2,
  transparent: true,
  opacity: 0.65,
  depthWrite: false
}));
rainPts.visible = false;
rainPts.frustumCulled = false;
S.add(rainPts);
export { RAIN_N, SNOW_N, rainGeo, rainPos, rainPts, snowGeo, snowPos, snowPts };
