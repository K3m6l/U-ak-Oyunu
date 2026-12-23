// Göller ve Gerstner dalgalı su shader'ı.
import { state } from "../core/state.js";
import { S, T, V, windUniform } from "../core/engine.js";
import { clamp } from "../core/math.js";
import { lakeRadiusAt, lakes } from "./data.js";
import { groundAt } from "./terrain.js";

/* --- GERSTNER SU SHADER'I --- */
const WATER_Y = -14.0;
// Dalgalar tek yerde tanımlı: hem shader hem fizik bunları kullanır, yoksa uçak görünen suya gömülür.
const WAVES = [{
  dx: 0.82,
  dz: 0.57,
  steep: 0.016,
  len: 185,
  spd: 16.5
}, {
  dx: -0.55,
  dz: 0.83,
  steep: 0.013,
  len: 120,
  spd: 13
}].map(w => {
  const l = Math.hypot(w.dx, w.dz);
  return {
    ...w,
    dx: w.dx / l,
    dz: w.dz / l
  };
});
const waveScale = () => clamp(0.85 + windUniform.uWind.value * 0.28, 0.85, 2);
// x, z: göl merkezine göre konum
function waterWave(x, z, t) {
  const s = waveScale();
  let y = 0;
  for (const w of WAVES) {
    const k = Math.PI * 2 / w.len;
    y += w.steep * s / k * Math.sin(k * (w.dx * x + w.dz * z - w.spd * t));
  }
  return y;
}
const glf = v => v.toFixed(5);
const wavesGlsl = WAVES.map(w => `gerstner(xz,vec2(${glf(w.dx)},${glf(w.dz)}),${glf(w.steep)}*wScale,${glf(w.len)},${glf(w.spd)},uTime)`).join('+');
const waterUniforms = {
  uTime: {
    value: 0
  },
  uSunDir: {
    value: V(0.5, 0.6, 0.3).normalize()
  },
  uSunColor: {
    value: new T.Color(0xffffff)
  },
  uSkyColor: {
    value: new T.Color(0x8fc4f0)
  },
  uHorizonColor: {
    value: new T.Color(0xb8dcf5)
  },
  uFogColor: {
    value: new T.Color(0x8fc4f0)
  },
  uFogNear: {
    value: 4200
  },
  uFogFar: {
    value: 24000
  },
  uCamPos: {
    value: V(0, 0, 0)
  },
  uDayFactor: {
    value: 1.0
  },
  uSunset: {
    value: 0.0
  },
  uWind: {
    value: 1.0
  },
  uPlanePos: {
    value: V(0, 50, 0)
  },
  uPlaneSpd: {
    value: 0.0
  },
  uIsHeli: {
    value: 0.0
  },
  uSplashPos: {
    value: V(0, -999, 0)
  },
  uSplashTime: {
    value: -10.0
  }
};
const waterMat = new T.ShaderMaterial({
  uniforms: waterUniforms,
  transparent: true,
  vertexShader: `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute float aGroundH;
  uniform float uTime,uWind;
  varying vec3 vWorldPos;varying float vGroundH,vWave,vSteep;
  vec3 gerstner(vec2 pos,vec2 dir,float steep,float wl,float spd,float t){
   float k=6.28318/wl,a=steep/k,f=k*(dot(dir,pos)-spd*t);
   return vec3(dir.x*a*cos(f),a*sin(f),dir.y*a*cos(f));
  }
  void main(){
   vec3 p=position;float wScale=clamp(0.85+uWind*0.28,0.85,2.0);vec2 xz=p.xz;
   vec3 disp=${wavesGlsl};
   p+=disp;vec4 wp=modelMatrix*vec4(p,1.0);vWorldPos=wp.xyz;vGroundH=aGroundH;vWave=disp.y;vSteep=clamp(disp.y*0.25+0.35,0.0,1.0);
   gl_Position=projectionMatrix*viewMatrix*wp;
   #include <logdepthbuf_vertex>
  }
 `,
  fragmentShader: `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float uTime,uFogNear,uFogFar,uDayFactor,uSunset,uWind,uPlaneSpd,uIsHeli,uSplashTime;
  uniform vec3 uSunDir,uSunColor,uSkyColor,uHorizonColor,uFogColor,uCamPos,uPlanePos,uSplashPos;
  varying vec3 vWorldPos;varying float vGroundH,vWave,vSteep;
  float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vnoise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),u.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),u.x),u.y);}
  void main(){
   float depth=max(0.0,vWorldPos.y-vGroundH);vec2 wp=vWorldPos.xz;float dist=length(uCamPos-vWorldPos);
   float detailFade=1.0-smoothstep(250.0,3200.0,dist);
   float r1=vnoise(wp*0.18+vec2(uTime*0.85,uTime*0.42)),r2=vnoise(wp*0.44+vec2(-uTime*1.15,uTime*0.78));
   vec3 N=normalize(vec3(-(r1-0.5)*0.12*detailFade,1.0,-(r2-0.5)*0.12*detailFade));vec3 V=normalize(uCamPos-vWorldPos);
   vec3 waterCol=mix(vec3(0.06,0.72,0.74),vec3(0.02,0.22,0.45),smoothstep(2.0,30.0,depth))*mix(0.24,1.0,uDayFactor);
   float fresnel=pow(1.0-max(dot(N,V),0.0),4.0);
   waterCol=mix(waterCol,mix(uSkyColor*0.82,uHorizonColor*1.1,fresnel),clamp(fresnel*0.85+0.06,0.0,0.9));
   float sunUp=smoothstep(-0.08,0.14,uSunDir.y);vec3 H=normalize(uSunDir+V);float ndh=max(dot(N,H),0.0);
   waterCol+=uSunColor*(pow(ndh,260.0)*2.0+pow(ndh,48.0)*0.4)*sunUp;
   float foamMask=(1.0-smoothstep(0.0,5.0,depth))*0.7;
   vec3 foamCol=vec3(0.94,0.98,1.0)*mix(0.42,1.0,uDayFactor);
   waterCol=mix(waterCol,foamCol,clamp(foamMask,0.0,0.9));
   float fogF=smoothstep(uFogNear,uFogFar,dist);
   gl_FragColor=vec4(mix(waterCol,uFogColor,fogF),mix(0.84,1.0,fogF));
   #include <logdepthbuf_fragment>
  }
 `
});
for (const lk of lakes) {
  // Su yüzeyi gölün kıyı çizgisini izler (kare olsaydı alçak arazinin üstünde havada kalırdı)
  const RINGS = 24,
    SEGS = 96,
    lpos = [0, 0, 0],
    lgh = [groundAt(lk[1], lk[2])],
    lidx = [];
  for (let r = 1; r <= RINGS; r++) for (let s = 0; s < SEGS; s++) {
    const a = s / SEGS * Math.PI * 2,
      rad = lakeRadiusAt(lk[1] + Math.cos(a), lk[2] + Math.sin(a), lk) * 1.04 * r / RINGS,
      px = Math.cos(a) * rad,
      pz = Math.sin(a) * rad;
    lpos.push(px, 0, pz);
    lgh.push(groundAt(lk[1] + px, lk[2] + pz));
    const n = (s + 1) % SEGS,
      cur = 1 + (r - 1) * SEGS;
    if (r === 1) lidx.push(0, cur + n, cur + s);else {
      const prev = cur - SEGS;
      lidx.push(prev + s, prev + n, cur + s, prev + n, cur + n, cur + s);
    }
  }
  const lg = new T.BufferGeometry();
  lg.setAttribute('position', new T.Float32BufferAttribute(lpos, 3));
  lg.setAttribute('aGroundH', new T.Float32BufferAttribute(lgh, 1));
  lg.setIndex(lidx);
  const lm = new T.Mesh(lg, waterMat);
  lm.position.set(lk[1], lk[4], lk[2]);
  S.add(lm);
}
function waterSurfaceAt(x, z) {
  const th = groundAt(x, z);
  for (const lk of lakes) {
    const d = Math.hypot(x - lk[1], z - lk[2]);
    if (d < lk[3] * 1.25 && th < lk[4] - 0.2 && d < lakeRadiusAt(x, z, lk)) return {
      over: true,
      y: lk[4] + waterWave(x - lk[1], z - lk[2], state.animT),
      isLake: true
    };
  }
  return {
    over: false,
    y: th,
    isLake: false
  };
}

/* --- YOLLAR, KAVŞAKLAR & TRAFİK --- */
export { WATER_Y, waterSurfaceAt, waterUniforms };
