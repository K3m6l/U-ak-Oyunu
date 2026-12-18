// Kaza tetikleme ve kaza sonrası fizik.
import { state } from "../core/state.js";
import { $, V } from "../core/engine.js";
import { Sound } from "../core/audio.js";
import { waterSurfaceAt } from "../world/water.js";
import { plane } from "../aircraft/fleet.js";
import { EXP_N, crashVel, debris, expCol, expGeo, expLife, expMax, expPos, expVel, spawnExplosion } from "../fx/particles.js";
import { pos, speed } from "./flight.js";

function triggerCrash(reason) {
  if (state.dead) return;
  state.dead = true;
  state.note = '';
  state.shake = 1.6;
  state.burnTimer = 5.5;
  Sound.crash();
  if ($('stallWarn')) $('stallWarn').style.display = 'none';
  $('wxWarn').style.display = 'none';
  if ($('deadReason')) $('deadReason').textContent = reason.replace(/\s*Piste dönmek için R\.?/gi, '').trim();
  if ($('deadOverlay')) $('deadOverlay').style.display = 'flex';
  const fwd = V(0, 0, -speed).applyEuler(plane.rotation);
  crashVel.copy(fwd).multiplyScalar(0.38);
  crashVel.y = Math.max(4, Math.min(18, Math.abs(crashVel.y) * 0.35 + 6));
  spawnExplosion(pos.x, pos.y, pos.z, fwd, 150);
  for (const d of debris) {
    d.active = true;
    d.m.visible = true;
    d.m.position.copy(pos);
    d.vel.set(fwd.x * 0.4 + (Math.random() - .5) * 40, 8 + Math.random() * 22, fwd.z * 0.4 + (Math.random() - .5) * 40);
    d.ang.set((Math.random() - .5) * 8, (Math.random() - .5) * 8, (Math.random() - .5) * 8);
  }
}
function updateCrashPhysics(dt) {
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 1.9);
  for (let i = 0; i < EXP_N; i++) {
    if (expLife[i] > 0) {
      expLife[i] -= dt;
      const t = 1 - expLife[i] / expMax[i];
      expVel[i].x *= 1 - dt * 0.9;
      expVel[i].z *= 1 - dt * 0.9;
      expVel[i].y += 10 * dt;
      expPos[i * 3] += expVel[i].x * dt;
      expPos[i * 3 + 1] += expVel[i].y * dt;
      expPos[i * 3 + 2] += expVel[i].z * dt;
      if (t > 0.28) {
        const s = 0.18 + 0.12 * (1 - t);
        expCol[i * 3] = s;
        expCol[i * 3 + 1] = s;
        expCol[i * 3 + 2] = s;
      }
      if (expLife[i] <= 0) expPos[i * 3 + 1] = -9999;
    }
  }
  expGeo.attributes.position.needsUpdate = true;
  expGeo.attributes.color.needsUpdate = true;
  if (!state.dead) return;
  crashVel.y -= 26 * dt;
  pos.addScaledVector(crashVel, dt);
  const wsP = waterSurfaceAt(pos.x, pos.z),
    gh = wsP.y + 1.2;
  if (pos.y <= gh) {
    pos.y = gh;
    crashVel.y = 0;
    const damp = Math.exp(-4.2 * dt);
    crashVel.x *= damp;
    crashVel.z *= damp;
  }
  for (const d of debris) {
    if (!d.active) continue;
    d.vel.y -= 28 * dt;
    d.m.position.addScaledVector(d.vel, dt);
    d.m.rotation.x += d.ang.x * dt;
    d.m.rotation.y += d.ang.y * dt;
    const dh = waterSurfaceAt(d.m.position.x, d.m.position.z).y + 0.4;
    if (d.m.position.y <= dh) {
      d.m.position.y = dh;
      d.vel.y = 0;
      d.vel.x *= 0.9;
      d.vel.z *= 0.9;
      d.ang.multiplyScalar(0.9);
    }
  }
  if (state.burnTimer > 0) {
    state.burnTimer -= dt;
    if (Math.random() < 0.45) spawnExplosion(pos.x, pos.y + 0.4, pos.z, V(0, 7, 0), 2);
  }
}

/* --- UÇUŞ FİZİĞİ --- */
export { triggerCrash, updateCrashPhysics };
