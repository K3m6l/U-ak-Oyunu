// Göller ve Gerstner dalgalı su shader'ı.
import { state } from "../core/state.js";
import { S, T, V, windUniform } from "../core/engine.js";
import { lakes } from "./data.js";
import { height } from "./terrain.js";

/* --- GERSTNER SU SHADER'I --- */
const WATER_Y = -14.0;
function waterWave(x, z, t) {
  const wAmp = typeof windUniform !== 'undefined' ? Math.min(2.1, 0.85 + windUniform.uWind.value * 0.25) : 1.0;
  return (Math.sin(x * 0.022 + t * 1.9) * 0.85 + Math.cos(z * 0.019 - t * 1.5) * 0.75 + Math.sin((x * 0.7 + z * 0.7) * 0.042 + t * 2.6) * 0.42) * wAmp;
}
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
   vec3 disp=gerstner(xz,normalize(vec2(0.82,0.57)),0.16*wScale,185.0,16.5,uTime)+gerstner(xz,normalize(vec2(-0.55,0.83)),0.13*wScale,120.0,13.0,uTime);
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
  const lg = new T.PlaneGeometry(lk[3] * 2.4, lk[3] * 2.4, 48, 48);
  lg.rotateX(-Math.PI / 2);
  const lp = lg.attributes.position,
    lgh = new Float32Array(lp.count);
  for (let i = 0; i < lp.count; i++) lgh[i] = height(lk[1] + lp.getX(i), lk[2] + lp.getZ(i));
  lg.setAttribute('aGroundH', new T.BufferAttribute(lgh, 1));
  const lm = new T.Mesh(lg, waterMat);
  lm.position.set(lk[1], lk[4], lk[2]);
  S.add(lm);
}
function waterSurfaceAt(x, z) {
  const th = height(x, z);
  if (th < WATER_Y) return {
    over: true,
    y: WATER_Y + waterWave(x, z, state.animT),
    isLake: false
  };
  for (const lk of lakes) {
    if (Math.hypot(x - lk[1], z - lk[2]) < lk[3] * 1.25 && th < lk[4] - 0.2) return {
      over: true,
      y: lk[4] + waterWave(x, z, state.animT) * 0.35,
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
