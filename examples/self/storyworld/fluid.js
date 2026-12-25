import * as T from 'three';
import { FULL } from './glsl.js';

/**
 * A small real fluid, simulated on the graphics card. Whatever moves over the page stirs it, and it keeps turning after
 * the hand has gone. Speeds are in screen heights per second, so it behaves the same on every screen.
 *
 * `flow` holds the speed at every point. `dye` holds r: liquid, g: how clean the glass is wiped, b: a slower film.
 */
const SOURCES = 4;
const HEAD = /* glsl */ `varying vec2 vUv; uniform sampler2D uV, uP, uC, uD; uniform vec2 uPx; uniform float uDt, uAsp;`;
const SPLAT = /* glsl */ `
uniform vec4 uSeg[${SOURCES}]; uniform vec4 uPush[${SOURCES}]; uniform vec4 uBurst;
float seg(vec2 p, vec4 s){
  vec2 k = vec2(uAsp, 1.), a = s.xy * k, ab = s.zw * k - a; p -= a;
  return length(p - ab * clamp(dot(p, ab) / max(dot(ab, ab), 1e-7), 0., 1.));
}`;
const L = 'vUv - vec2(uPx.x, 0.)';
const R = 'vUv + vec2(uPx.x, 0.)';
const B = 'vUv - vec2(0., uPx.y)';
const U = 'vUv + vec2(0., uPx.y)';

const MOVE = HEAD + SPLAT + /* glsl */ `
void main(){
  vec2 k = vec2(uAsp, 1.), p = vUv * k;
  vec2 v = texture2D(uV, vUv - texture2D(uV, vUv).xy * uDt / k).xy * exp(-uDt * 2.);
  for (int i = 0; i < ${SOURCES}; i++) { float d = seg(p, uSeg[i]) / uPush[i].z; v = mix(v, uPush[i].xy, exp(-d * d) * uPush[i].w); }
  vec2 q = p - uBurst.xy * k; float l = length(q);
  v += q / max(l, 1e-4) * exp(-l * l / (uBurst.z * uBurst.z)) * l / uBurst.z * uBurst.w;
  vec2 e = smoothstep(vec2(0.), uPx * 3., vUv) * smoothstep(vec2(0.), uPx * 3., 1. - vUv);
  gl_FragColor = vec4(clamp(v, -7., 7.) * e.x * e.y, 0., 1.);
}`;
const CURL = HEAD + /* glsl */ `void main(){ gl_FragColor = vec4(.5 * (texture2D(uV, ${R}).y - texture2D(uV, ${L}).y - texture2D(uV, ${U}).x + texture2D(uV, ${B}).x), 0., 0., 1.); }`;
const SWIRL = HEAD + /* glsl */ `
void main(){
  float l = abs(texture2D(uC, ${L}).x), r = abs(texture2D(uC, ${R}).x), b = abs(texture2D(uC, ${B}).x), t = abs(texture2D(uC, ${U}).x);
  vec2 f = .5 * vec2(t - b, l - r); f /= length(f) + 1e-4;
  gl_FragColor = vec4(clamp(texture2D(uV, vUv).xy + f * texture2D(uC, vUv).x * 2. * uDt, -7., 7.), 0., 1.);
}`;
const DIVERGE = HEAD + /* glsl */ `void main(){ gl_FragColor = vec4(.5 * (texture2D(uV, ${R}).x - texture2D(uV, ${L}).x + texture2D(uV, ${U}).y - texture2D(uV, ${B}).y), 0., 0., 1.); }`;
const PRESSURE = HEAD + /* glsl */ `void main(){ gl_FragColor = vec4((texture2D(uP, ${R}).x + texture2D(uP, ${L}).x + texture2D(uP, ${U}).x + texture2D(uP, ${B}).x - texture2D(uC, vUv).x) * .25, 0., 0., 1.); }`;
const FREE = HEAD + /* glsl */ `void main(){ gl_FragColor = vec4(texture2D(uV, vUv).xy - .5 * vec2(texture2D(uP, ${R}).x - texture2D(uP, ${L}).x, texture2D(uP, ${U}).x - texture2D(uP, ${B}).x), 0., 1.); }`;
const DYE = HEAD + SPLAT + /* glsl */ `
void main(){
  vec2 k = vec2(uAsp, 1.), p = vUv * k, bk = vUv - texture2D(uV, vUv).xy * uDt / k;
  vec4 o = texture2D(uD, bk) * .76 + .06 * (texture2D(uD, bk + vec2(uPx.x, 0.)) + texture2D(uD, bk - vec2(uPx.x, 0.)) + texture2D(uD, bk + vec2(0., uPx.y)) + texture2D(uD, bk - vec2(0., uPx.y)));
  float g = max(0., texture2D(uD, vUv).g - uDt * .05); o.r *= exp(-uDt * 2.1); o.b *= exp(-uDt * 1.6);
  for (int i = 0; i < ${SOURCES}; i++) {
    float d = seg(p, uSeg[i]) / (uPush[i].z * .8), m = exp(-d * d) * uPush[i].w * min(1., length(uPush[i].xy) * .9);
    o.r += (1. - o.r) * m * .6; o.b += (1. - o.b) * m * .35; if (i == 0) g = max(g, m);
  }
  float l = length(p - uBurst.xy * k) / uBurst.z; o.r = max(o.r, min(.6, uBurst.w * .3) * exp(-l * l * 2.));
  gl_FragColor = vec4(o.r, g, o.b, 1.);
}`;

/** One thing that stirs: a stroke from (ax, ay) to (bx, by) in 0..1, moving at (vx, vy), radius r, strength k. */
export const makeStir = () => ({ ax: 0, ay: 0, bx: 0, by: 0, vx: 0, vy: 0, r: 0.05, k: 0 });

export function makeFluid(gl, draw, small) {
  const opts = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
  const target = () => new T.WebGLRenderTarget(4, 4, opts);
  let [va, vb, pa, pb, da, db] = Array.from({ length: 6 }, target);
  const curl = target();
  const div = target();
  const all = [va, vb, pa, pb, da, db, curl, div];
  const u = {
    uV: { value: null }, uP: { value: null }, uC: { value: null }, uD: { value: null },
    uPx: { value: new T.Vector2() }, uDt: { value: 0 }, uAsp: { value: 1 },
    uSeg: { value: Array.from({ length: SOURCES }, () => new T.Vector4()) },
    uPush: { value: Array.from({ length: SOURCES }, () => new T.Vector4(0, 0, 1, 0)) },
    uBurst: { value: new T.Vector4(0, 0, 1, 0) },
  };
  const mat = (fragmentShader) => new T.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms: u, depthTest: false, depthWrite: false });
  const M = { move: mat(MOVE), curl: mat(CURL), swirl: mat(SWIRL), div: mat(DIVERGE), pres: mat(PRESSURE), free: mat(FREE), dye: mat(DYE) };
  const H = small ? 72 : 96;
  const HD = small ? 120 : 176;
  const turns = small ? 9 : 14;
  let was = 0;
  const me = {
    flow: va.texture,
    dye: da.texture,
    size(asp) {
      if (Math.abs(asp - was) < 0.01) return;
      was = asp;
      for (const t of [va, vb, pa, pb, curl, div]) t.setSize(Math.round(H * asp), H);
      for (const t of [da, db]) t.setSize(Math.round(HD * asp), HD);
      u.uPx.value.set(1 / va.width, 1 / H);
      u.uAsp.value = asp;
      gl.setClearColor(0, 0);
      for (const t of all) { gl.setRenderTarget(t); gl.clear(); }
      gl.setRenderTarget(null);
    },
    step(dt, asp, stirs, burst) {
      u.uDt.value = dt;
      u.uAsp.value = asp;
      for (let i = 0; i < SOURCES; i++) {
        const s = stirs[i];
        if (s && s.k > 0) { u.uSeg.value[i].set(s.ax, s.ay, s.bx, s.by); u.uPush.value[i].set(s.vx, s.vy, s.r, s.k); }
        else u.uPush.value[i].set(0, 0, 1, 0);
      }
      u.uBurst.value.fromArray(burst);
      const flip = () => { [va, vb] = [vb, va]; u.uV.value = va.texture; };
      u.uV.value = va.texture;
      draw(M.move, vb); flip();
      draw(M.curl, curl); u.uC.value = curl.texture;
      draw(M.swirl, vb); flip();
      draw(M.div, div); u.uC.value = div.texture;
      for (let i = 0; i < turns; i++) { u.uP.value = pa.texture; draw(M.pres, pb); [pa, pb] = [pb, pa]; }
      u.uP.value = pa.texture;
      draw(M.free, vb); flip();
      u.uD.value = da.texture;
      draw(M.dye, db); [da, db] = [db, da];
      me.flow = va.texture;
      me.dye = da.texture;
    },
    dispose() { all.forEach((t) => t.dispose()); Object.values(M).forEach((m) => m.dispose()); },
  };
  return me;
}
