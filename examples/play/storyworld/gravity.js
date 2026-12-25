import * as T from 'three';

/**
 * Zero gravity under the pointer. Everything has a place the story gives it. Touch it and it comes loose: it drifts off,
 * slowly turning, then is drawn back to where its place is by then.
 * how: 'float' comes loose and drifts, 'push' steps out of the way and springs back.
 */
export function makeGravity(how = 'float', strength = 1) {
  const DRIFT = how === 'push' ? 0.12 : 1.5; // seconds a thing stays weightless after the pointer has gone
  const FIRM = how === 'push' ? 9 : 1;
  const [ray, push, away, near, axis, right, up] = [new T.Ray(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const turn = new T.Quaternion();
  let [dt, on, sx, sy] = [0, false, 0, 0];
  return {
    /** r: size in the world. heavy: 0..1, moves less; for things you press or read. */
    body: (r = 0.5, heavy = 0) => ({ r, heavy, o: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3(), free: 0, awake: false, seed: 0 }),
    /** Once a frame. (vx, vy): how fast the pointer goes, in screen heights a second. */
    begin(camera, hand, step, active) {
      dt = Math.min(step, 0.05);
      on = active;
      ray.copy(hand.ray);
      const k = 2 * Math.tan((camera.fov * Math.PI) / 360);
      sx = hand.vx * 0.5 * camera.aspect * k;
      sy = hand.vy * 0.5 * k;
      right.setFromMatrixColumn(camera.matrixWorld, 0);
      up.setFromMatrixColumn(camera.matrixWorld, 1);
    },
    /** `p` is where the story has it. Moves p to where it really is; b.q is how far it has turned. */
    step(b, p, r = b.r) {
      if ((!on && !b.awake) || !dt) return;
      near.addVectors(p, b.o);
      if (on) {
        const far = ray.direction.dot(away.subVectors(near, ray.origin));
        if (far > 0.5 && far < 42) {
          away.addScaledVector(ray.direction, -far);
          const d = away.length();
          const R = r + 0.018 * far;
          if (d < R * (b.awake ? 1.45 : 1)) {
            const k = Math.max(0, 1 - d / (R * 1.45));
            const m = 1 - b.heavy * 0.72;
            if (!b.awake) { b.awake = true; b.seed = Math.sin(p.x * 91.7 + p.y * 47.3 + p.z * 13.1); }
            b.free = 1;
            if (d > 1e-4) away.divideScalar(d); else away.copy(up);
            push.copy(right).multiplyScalar(sx * far).addScaledVector(up, sy * far).clampLength(0, 9);
            b.v.addScaledVector(away, k * 2.4 * strength * (how === 'push' ? 7 : 1) * dt * (1 - b.heavy)).addScaledVector(push, k * 2.6 * dt * m).addScaledVector(ray.direction, k * 0.7 * dt * m).clampLength(0, 2.6 * m);
            axis.crossVectors(ray.direction, push).addScaledVector(up, b.seed * 0.9).addScaledVector(right, 0.5 - Math.abs(b.seed));
            b.w.addScaledVector(axis, k * 1.5 * dt * m * m).clampLength(0, 2.4 * m * m);
          }
        }
      }
      if (!b.awake) return;
      b.free = Math.max(0, b.free - dt / DRIFT);
      const f = b.free * (1 - b.heavy * 0.5);
      const stiff = (1.7 * (1 - f) + 0.03) * FIRM;
      const drag = Math.exp(-dt * (2.6 * (1 - f) + 0.3) * (how === 'push' ? 1.7 : 1));
      b.v.addScaledVector(b.o, -stiff * dt).multiplyScalar(drag);
      b.o.addScaledVector(b.v, dt).clampLength(0, b.heavy ? 0.9 : 1.6);
      if (b.q.w < 0) b.q.set(-b.q.x, -b.q.y, -b.q.z, -b.q.w);
      const h = Math.hypot(b.q.x, b.q.y, b.q.z);
      if (h > 1e-5) b.w.addScaledVector(axis.set(b.q.x, b.q.y, b.q.z).multiplyScalar((2 * Math.atan2(h, b.q.w)) / h), -stiff * dt);
      b.w.multiplyScalar(drag);
      const w = b.w.length();
      if (w > 1e-5) b.q.premultiply(turn.setFromAxisAngle(axis.copy(b.w).divideScalar(w), w * dt)).normalize();
      if (!b.free && b.o.lengthSq() < 1e-6 && b.v.lengthSq() < 1e-6 && h < 1e-3 && w < 1e-3) { b.awake = false; b.o.setScalar(0); b.v.setScalar(0); b.w.setScalar(0); b.q.identity(); return; }
      p.add(b.o);
    },
  };
}
