import * as T from 'three';
import { FLOW, NOISE } from './glsl.js';
import { rng } from './util.js';

/**
 * One thread of spun yarn through the whole story. It is drawn as you scroll, its head lights the way to the next beat, and
 * the pointer can pluck it. Use it when the story has something that connects every step: a request, a trip, a debt, a day.
 */
export function makeThread(points, kit, color, width = 1) {
  const path = new T.CatmullRomCurve3(points, false, 'centripetal');
  const u = { ...kit.lens.shared, uHead: { value: 0 }, uLen: { value: path.getLength() }, uShow: { value: 1 }, uFrom: { value: 1.2 }, uC: { value: new T.Color(color) } };
  const line = new T.Mesh(new T.TubeGeometry(path, kit.small ? 900 : 1600, 0.026 * width, 9), new T.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `varying float vK, vA, vZ; varying vec3 vN, vV; ${FLOW}
      void main(){ vK = uv.x; vA = uv.y; vN = normalize(normalMatrix * normal); vec4 w = modelMatrix * vec4(position, 1.); vec3 f = flowWorld(projectionMatrix * viewMatrix * w); w.xyz += f / (1. + length(f) * .5) * .22;
        vec4 m = viewMatrix * w; vZ = -m.z; vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying float vK, vA, vZ; varying vec3 vN, vV; uniform float uHead, uLen, uT, uLight, uShow, uFrom; uniform vec3 uC; ${NOISE}
      void main(){
        float len = vK * uLen, ply = smoothstep(.02, 1., .5 + .5 * sin(vA * 18.85 + len * 24.)), fib = vn(vec2(vA * 40. + len * 55., len * 9.)) * .6 + vn(vec2(vA * 140. + len * 190., len * 31.)) * .5;
        float d = uHead - vK, lit = smoothstep(0., .0008, d), near = exp(-max(d, 0.) * uLen * .5) * lit, f = max(dot(vN, vV), 0.);
        vec3 h = mix(uC * uC * .55, uC * 1.25, ply * .7 + f * .3) * (.75 + .6 * fib) * (.75 + .25 * sin(len * 1.6 - uT * 5.));
        if (uLight > .5) h = uC * uC * (.8 + ply * .6);
        vec3 c = h + mix(uC, vec3(1.), .35) * near * (uLight > .5 ? .4 : 1.6);
        gl_FragColor = vec4(c, uShow * lit * smoothstep(uFrom, uFrom * 1.35 + 2.4, vZ) * smoothstep(26., 13., vZ)); }`,
  }));
  line.frustumCulled = false;

  const n = kit.small ? 130 : 260;
  const R = rng(9);
  const seed = Array.from({ length: n }, () => [R(), R(), R(), R()]);
  const pos = new Float32Array(n * 3);
  const alpha = new Float32Array(n);
  const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)).setAttribute('aA', new T.BufferAttribute(alpha, 1));
  const sparks = new T.Points(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { ...kit.lens.shared, uC: u.uC },
    vertexShader: 'attribute float aA; uniform float uPx; varying float vA; void main(){ vec4 m = viewMatrix * vec4(position, 1.); vA = aA * smoothstep(.8, 2.4, -m.z); gl_Position = projectionMatrix * m; gl_PointSize = min(uPx * (1.5 + aA * 4.5) * 5. / max(-m.z, .4), 14. * uPx); }',
    fragmentShader: 'varying float vA; uniform vec3 uC; uniform float uLight; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(mix(uC, vec3(1.), vA * .6) * (uLight > .5 ? 1. : 3.2), smoothstep(.5, .05, d) * vA * .8); }',
  }));
  sparks.frustumCulled = false;
  const P = new T.Vector3();
  return {
    line, sparks, u, path,
    step(t, amount) {
      sparks.visible = amount > 0.01;
      if (!sparks.visible) return;
      seed.forEach(([a, b, d, e], i) => {
        const life = (a + t * (0.14 + b * 0.22)) % 1;
        const back = d ** 2.2 * 3;
        path.getPointAt(Math.min(1, Math.max(0, u.uHead.value - back / u.uLen.value)), P);
        const an = e * 6.283 + t * (0.6 + b);
        const r = 0.05 + life * 0.55 * b;
        pos[i * 3] = P.x + Math.cos(an) * r;
        pos[i * 3 + 1] = P.y + Math.sin(an * 1.3) * r - life * life * 0.3;
        pos[i * 3 + 2] = P.z + Math.sin(an) * r;
        alpha[i] = Math.sin(life * 3.1416) * (0.25 + 0.75 * Math.exp(-back)) * amount * (0.3 + 0.7 * b);
      });
      geo.attributes.position.needsUpdate = true;
      geo.attributes.aA.needsUpdate = true;
    },
  };
}
