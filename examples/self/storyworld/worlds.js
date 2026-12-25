import * as T from 'three';
import { FLOW, NOISE } from './glsl.js';
import { clamp, rng, ss } from './util.js';
import { patch } from './materials.js';
import { GROUNDS, SCENERY } from './names.js';
import { SHAPES } from './objects.js';

/** Things that can hang in the air. Any shape name works too. */
const DRIFTS = {
  bubble: ['ball', 'glass', '#dff4ff', 0.16], splinter: ['shard', 'holo', '#cfe9ff', 0.2], rock: ['gem', 'stone', '#6d6a75', 0.24], paper: ['paper', 'paper', '#f4efe4', 0.28],
  leaf: ['paper', 'clay', '#7fae5a', 0.2], petal: ['paper', 'velvet', '#ffc2d4', 0.18], coin: ['coin', 'gold', null, 0.3], pixel: ['cube', 'glow', null, 0.09], bead: ['ball', 'candy', null, 0.13],
  snow: ['ball', 'paper', '#ffffff', 0.05], ember: ['ball', 'glow', '#ff8a3c', 0.045],
};

/** Many small things in a box that travels with the camera, so there is always something passing close by. */
export function makeDrift(spec, kit, seed = 11) {
  const o = typeof spec === 'string' ? { kind: spec } : spec;
  const [shape, look, color, size] = DRIFTS[o.kind] ?? [o.kind, 'plastic', null, 0.2];
  if (!SHAPES[o.shape ?? shape]) throw new Error(`storyworld: unknown drift "${o.kind}". Use one of: ${[...Object.keys(DRIFTS), ...Object.keys(SHAPES)].join(', ')}.`);
  const n = Math.round((o.count ?? 60) * (kit.small ? 0.55 : 1));
  const mat = look === 'glass'
    ? new T.MeshPhysicalMaterial({ color: '#dff4ff', transparent: true, opacity: 0.28, roughness: 0.03, clearcoat: 1, iridescence: 1, envMapIntensity: 1.8, depthWrite: false })
    : kit.look(o.look ?? look, o.colors || !(o.color ?? color) ? '#fff' : (o.color ?? color), /gem|shard/.test(o.shape ?? shape) ? { flatShading: true } : { side: T.DoubleSide });
  const m = new T.InstancedMesh(SHAPES[o.shape ?? shape](), mat, n);
  m.frustumCulled = false;
  const R = rng(seed);
  const colors = o.colors ?? ((o.color ?? color) ? null : kit.palette.colors);
  if (colors) for (let i = 0; i < n; i++) m.setColorAt(i, new T.Color(colors[Math.floor(R() * colors.length)]));
  const [BX, BY, BZ] = [19, 13, 26];
  const items = Array.from({ length: n }, () => ({ x: R() * BX, y: R() * BY, z: R() * BZ, r: R() * 6.28, w: 0.15 + R() * 0.5, s: 0.5 + R() * R() * 1.3, o: new T.Vector3(), v: new T.Vector3() }));
  const [V, Q, E, S, M] = [new T.Vector3(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Matrix4()];
  const wrap = (x, b) => ((x % b) + b) % b;
  const up = o.rise ?? { bubble: 0.35, ember: 0.7, snow: -0.6 }[o.kind] ?? 0;
  return {
    mesh: m,
    step(t, dt, eye, look3, hand, amount, clear) {
      m.visible = amount > 0.01;
      if (!m.visible) return;
      items.forEach((q, i) => {
        V.set(wrap(q.x - eye.x, BX) - BX / 2 + eye.x, wrap(q.y + t * up * q.w - eye.y, BY) - BY / 2 + eye.y, wrap(q.z - eye.z, BZ) - BZ * 0.86 + eye.z);
        V.x += Math.sin(t * q.w * 0.5 + q.r) * 0.35 + q.o.x;
        V.y += Math.sin(t * q.w + q.r * 2) * 0.22 + q.o.y;
        const d = eye.z - V.z;
        if (hand.on) { const h = Math.max(0, 1 - Math.sqrt(hand.ray.distanceSqToPoint(V)) / 1.1); q.v.x += hand.vx * h * dt * 5; q.v.y += hand.vy * h * dt * 5; }
        q.v.addScaledVector(q.o, -6 * dt).multiplyScalar(Math.exp(-dt * 1.8));
        q.o.addScaledVector(q.v, dt);
        /* keep the middle, where the props are, and the side with the words free */
        const ex = Math.abs(V.x - look3.x) / 2.9;
        const ey = Math.abs(V.y - look3.y) / 2.3;
        const core = V.z > look3.z - 3 ? ss(0.75, 1.2, Math.hypot(ex, ey)) : ss(0.2, 0.7, Math.hypot(ex, ey));
        const edge = ss(0, 1.5, BX / 2 - Math.abs(V.x - q.o.x - eye.x)) * ss(0, 1.5, BY / 2 - Math.abs(V.y - q.o.y - eye.y));
        E.set(q.r + t * q.w + q.v.y, q.r * 2 + t * q.w * 0.7 + q.v.x, q.r * 3);
        const k = q.s * size * (o.size ?? 1) * core * edge * clear(V, d) * ss(1.6, 3.6, d) * ss(22, 17, d) * amount;
        m.setMatrixAt(i, M.compose(V, Q.setFromEuler(E), S.setScalar(k + 1e-5)));
      });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/** One terrain for floors, hills, peaks, terraces and drawn grids. Every value can be set by a theme or a beat. */
const TERRAIN = {
  floor: { shape: 0, height: 0, gloss: 0.55 }, grid: { shape: 0, height: 0, lines: 'grid', gloss: 0.12 }, hills: { shape: 1, height: 1.1 }, peaks: { shape: 2, height: 3.4 },
  steps: { shape: 3, height: 1.7 }, snow: { shape: 1, height: 0.7, color: '#f4f8ff', color2: '#9db4d8' }, contours: { shape: 1, height: 1.5, lines: 'contour' },
};

/** What stands under the props: a name, or { kind, color, color2, … }. Each returns { object, set(amount 0..1) }. */
export function makeGround(spec, kit) {
  const o = typeof spec === 'string' ? { kind: spec } : spec;
  const name = o.kind;
  const tone = (c, d) => ({ value: new T.Color(c ?? d) });
  const { shared } = kit.lens;
  const u = { ...shared, uGrow: { value: 0 }, uKey: kit.keyColor, uBase: kit.lens.back.uBase, uA: kit.lens.back.uA, uB: kit.lens.back.uB };
  const g = new T.Group();
  const done = (set) => ({ object: g, set(k) { g.visible = k > 0.004; u.uGrow.value = k; set?.(k); } });
  if (name === 'grass') {
    const n = Math.round((kit.small ? 4200 : 9000) * Math.min(1.6, o.density ?? 1));
    const tall = o.height ?? 1;
    Object.assign(u, { uTip: tone(o.color, '#000'), uRoot: tone(o.color2 ?? o.color, '#000'), uOwn: { value: o.color ? 1 : 0 } });
    const R = rng(3);
    const a = new Float32Array(n * 4);
    const h = new Float32Array(n);
    for (let i = 0; i < n; i++) { const an = R() * 6.283; const r = Math.sqrt(R()); a.set([Math.cos(an) * r * 3.6, Math.sin(an) * r * 2.2, R() * 6.283, R()], i * 4); h[i] = tall * (0.2 + R() * 0.36) * (1 - 0.55 * r * r); }
    const blade = new T.PlaneGeometry(1, 1, 1, 5).translate(0, 0.5, 0);
    const geo = new T.InstancedBufferGeometry();
    geo.index = blade.index;
    geo.setAttribute('position', blade.attributes.position);
    geo.setAttribute('uv', blade.attributes.uv);
    geo.setAttribute('aG', new T.InstancedBufferAttribute(a, 4));
    geo.setAttribute('aH', new T.InstancedBufferAttribute(h, 1));
    geo.instanceCount = n;
    const blades = new T.Mesh(geo, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: /* glsl */ `
      attribute vec4 aG; attribute float aH; uniform float uT, uGrow; ${FLOW} varying float vY, vR, vG; varying vec3 vP;
      float hill(vec2 p){ vec2 q = p / vec2(3.6, 2.2); return -.75 * dot(q, q) + .05 * sin(p.x * 3.) * cos(p.y * 4.); }
      void main(){
        float y = uv.y, gr = smoothstep(0., 1., clamp(uGrow * 1.9 - length(aG.xy) * .25, 0., 1.)), h = aH * gr;
        vec3 root = vec3(aG.x, hill(aG.xy), aG.y); float w = .036 * (1. - y * y) * (.7 + aG.w * .6) * gr;
        float wind = sin(aG.x * 1.6 + uT * 1.2) * .5 + sin(aG.y * 2.1 + uT * 1.8 + aG.x) * .3;
        vec3 lean = vec3(cos(aG.z * 3.) * .4 + wind * .32 + aG.x * .16, 0., sin(aG.z * 3.) * .4 + wind * .14 + aG.y * .2) * h * y * y;
        vec3 fw = flowWorld(projectionMatrix * viewMatrix * modelMatrix * vec4(root + vec3(0., h * .6, 0.), 1.)); fw /= 1. + length(fw) * .5;
        vec2 pr = vec2(fw.x, -fw.y * .5) * .3; vG = min(1., length(pr));
        vec3 p = root + vec3(cos(aG.z), 0., sin(aG.z)) * position.x * w + vec3(0., h * y, 0.) + lean + vec3(pr.x, 0., pr.y) * y * y; p.y -= vG * vG * h * y * .5;
        vP = p; vY = y; vR = aG.w; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(p, 1.);
      }`, fragmentShader: /* glsl */ `
      varying float vY, vR, vG; varying vec3 vP; uniform vec3 uKey, uTip, uRoot; uniform float uLight, uOwn;
      void main(){
        vec3 c = mix(vec3(.008, .04, .022), mix(vec3(.07, .32, .10), vec3(.46, .50, .10), vR * vR), vY);
        if (uLight > .5) c = mix(vec3(.10, .24, .10), mix(vec3(.30, .58, .24), vec3(.66, .70, .28), vR), vY);
        c = mix(c, mix(uRoot * uRoot * .35, uTip * (.75 + .5 * vR), vY), uOwn);
        float patchy = .5 + .5 * sin(vP.x * 2.1 + sin(vP.z * 1.9) * 1.8) * sin(vP.z * 2.6 + vP.x);
        c *= (.5 + .7 * patchy) * (.7 + .9 * uKey); c += mix(vec3(1., .72, .25), uTip, uOwn) * vY * vY * vY * .22 * vR; c += vec3(.9, .8, .4) * vG * vY * .2;
        gl_FragColor = vec4(c * (smoothstep(-1.1, -.35, vP.y) * .85 + .15), 1.);
      }` }));
    blades.frustumCulled = false;
    const e = new T.RingGeometry(0.001, 1, 72, 26).rotateX(-Math.PI / 2).scale(3.72, 1, 2.3);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) { const [x, z] = [p.getX(i), p.getZ(i)]; p.setY(i, -0.75 * ((x / 3.6) ** 2 + (z / 2.2) ** 2) + 0.05 * Math.sin(x * 3) * Math.cos(z * 4) - 0.03); }
    e.computeVertexNormals();
    const earth = new T.Mesh(e, new T.MeshStandardMaterial({ color: o.color2 ?? (o.color ? new T.Color(o.color).multiplyScalar(0.25) : '#0c1c10'), roughness: 1 }));
    earth.receiveShadow = true;
    g.add(earth, blades);
    g.position.y = -1.55;
    return done((k) => earth.scale.setScalar(ss(0, 0.6, k)));
  }
  if (name === 'crystals') {
    const R = rng(5);
    const N = 42;
    const geo = new T.CylinderGeometry(0.72, 1, 1, 6, 1).translate(0, 0.5, 0);
    const tip = geo.attributes.position;
    for (let i = 0; i < tip.count; i++) if (tip.getY(i) > 0.9 && Math.hypot(tip.getX(i), tip.getZ(i)) < 0.01) tip.setY(i, 1.25);
    const flat = geo.toNonIndexed();
    flat.computeVertexNormals();
    const mat = new T.MeshPhysicalMaterial({ color: o.color ?? '#8fd0f8', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.7, iridescenceIOR: 1.5, envMapIntensity: 1.5, flatShading: true });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uTone = { value: new T.Color(o.color2 ?? kit.palette.accent) };
      s.uniforms.uTip = tone(o.color, '#9edbff');
      s.uniforms.uDeep = o.color ? { value: new T.Color(o.color).multiplyScalar(0.18) } : { value: new T.Color().setRGB(0.02, 0.10, 0.24) };
      s.vertexShader = patch(patch(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vQ;'), '#include <begin_vertex>', '#include <begin_vertex>\nvQ = position;');
      s.fragmentShader = patch(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vQ; uniform vec3 uTone, uTip, uDeep; ${NOISE}`);
      s.fragmentShader = patch(s.fragmentShader, '#include <color_fragment>', `#include <color_fragment>\n{ float c = smoothstep(.05, .0, abs(vn3(vec3(vQ.xz * 2., vQ.y * 7.)) - .5)), h = smoothstep(.1, 1., vQ.y); diffuseColor.rgb = mix(uDeep, mix(${o.color ? 'uTip' : 'vec3(.62, .86, 1.)'}, uTone, .15), h * h) * (.7 + .5 * vn3(vec3(vQ.xz * 3., vQ.y * 11.))) + c * .22; }`);
      s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>\ntotalEmissiveRadiance += ${o.color ? 'uTip * uTip' : 'vec3(.10, .42, .80)'} * pow(1. - abs(dot(normalize(vViewPosition), normal)), 2.) * .55;`);
    };
    mat.customProgramCacheKey = () => (o.color ? 'sw-crystal-own' : 'sw-crystal');
    const m = new T.InstancedMesh(flat, mat, N);
    m.frustumCulled = false;
    const [M, Q, S, P, Y, D] = [new T.Matrix4(), new T.Quaternion(), new T.Vector3(), new T.Vector3(), new T.Vector3(0, 1, 0), new T.Vector3()];
    const at = [[-2.7, -2.7, -1.3], [3, -2.8, -1.5], [0.5, -3.1, -1.9]];
    const list = Array.from({ length: N }, (_, i) => { const c = at[i % 3]; const a = R() * 6.28; const f = 0.12 + R() * 0.75; const near = 1 - f; return { p: [c[0] + Math.cos(a) * f * 0.35, c[1], c[2] + Math.sin(a) * f * 0.3], q: new T.Quaternion().setFromUnitVectors(Y, D.set(Math.cos(a) * f, 1, Math.sin(a) * f * 0.7).normalize()), h: 0.6 + near * 1.6 + R() * 0.6, w: 0.07 + near * 0.13 + R() * 0.05, late: R() * 0.4 }; });
    g.add(m);
    return done((k) => { if (k <= 0.004) return; list.forEach((q, i) => { const e = 1 - (1 - clamp((k - q.late) / 0.6)) ** 3; m.setMatrixAt(i, M.compose(P.set(...q.p), Q.copy(q.q), S.set(q.w * (0.4 + 0.6 * e), Math.max(0.001, q.h * e), q.w * (0.4 + 0.6 * e)))); }); m.instanceMatrix.needsUpdate = true; });
  }
  if (name === 'dunes' || name === 'water') {
    const water = name === 'water';
    const geo = new T.PlaneGeometry(56, 34, kit.small ? 120 : 220, kit.small ? 80 : 150).rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: { ...u, uSky: { value: kit.lens.smoke }, uSand: tone(o.color, '#000'), uHi: { value: o.height ?? 1 } }, transparent: true, depthWrite: !water,
      vertexShader: /* glsl */ `varying vec3 vP, vN; varying vec4 vC; varying vec2 vF; uniform float uT, uHi; ${NOISE} ${FLOW}
        float dune(vec2 p){ p += vec2(fbm(p * .12) * 5., 0.); float r = 1. - abs(sin(p.x * .32 + p.y * .13)); return (r * r * 1.5 * smoothstep(2., 9., abs(p.x) + max(-p.y, 0.) * .8) + fbm(p * .5) * .5) * uHi; }
        void main(){ vec3 p = position; ${water ? 'vN = vec3(0., 1., 0.);' : 'float h = dune(p.xz); vN = vec3(h - dune(p.xz + vec2(.12, 0.)), .12, h - dune(p.xz + vec2(0., .12))); p.y += h - .35;'} vP = p; vec4 w = modelMatrix * vec4(p, 1.); vC = projectionMatrix * viewMatrix * w; vF = flowAt(vC); gl_Position = vC; }`,
      fragmentShader: water ? /* glsl */ `
        varying vec3 vP; varying vec4 vC; varying vec2 vF; uniform sampler2D uSky; uniform vec3 uKey, uA, uB, uBase, uSand; uniform float uT, uGrow, uLight; ${NOISE}
        float wave(vec2 p){ return vn(p * 1.3 + uT * vec2(.25, .4)) * .6 + vn(p * vec2(2.1, 4.7) - uT * vec2(.3, .2)) * .4; }
        void main(){ vec2 p = vP.xz; vec2 d = vec2(wave(p + vec2(.1, 0.)) - wave(p), wave(p + vec2(0., .1)) - wave(p)) + vF * .05;
          vec2 u = vC.xy / vC.w * .5 + .5; vec3 sky = texture2D(uSky, clamp(vec2(u.x + d.x * .5, 1. - u.y * .8 + d.y * 1.3), .01, .99)).rgb;
          float far = smoothstep(4., 24., vC.w); vec3 c = sky * mix(.75, 1.05, far) + mix(uA, uB, .5) * .10${o.color ? '; c = mix(c, uSand * (.35 + length(sky) * .6), .45)' : ''};
          c += uKey * pow(max(0., d.y * 6. + .08), 5.) * .9 * (1. - far * .6) * (1. - uLight * .6); float a = smoothstep(17., 9., abs(vP.z)) * smoothstep(28., 15., abs(vP.x)) * uGrow;
          gl_FragColor = vec4(c, a * smoothstep(1., 4., vC.w)); }` : /* glsl */ `
        varying vec3 vP, vN; varying vec4 vC; varying vec2 vF; uniform vec3 uKey, uA, uB, uBase, uSand; uniform float uT, uGrow, uLight; ${NOISE}
        void main(){ vec3 n = normalize(vN); float rip = sin((vP.z * 1.2 + vP.x * .35 + fbm(vP.xz * .7) * 3.) * 9. + length(vF) * 3.);
          n = normalize(n + vec3(rip * .06, 0., rip * .10)); float d = max(dot(n, normalize(vec3(-.55, .5, -.35))), 0.), grain = h21(floor(vP.xz * 90.));
          vec3 sand = ${o.color ? 'uSand' : 'mix(vec3(.78, .50, .30), uB, .35)'}; vec3 c = mix(sand * .16 + uA * .10, sand * (.75 + .25 * uKey), d) * (.9 + .2 * grain); if (uLight > .5) c = mix(sand * .75, sand * 1.35, d) + .06;
          c += uKey * step(.994, grain) * d * .8; float fog = smoothstep(7., 24., vC.w); c = mix(c, uLight > .5 ? uB : mix(uBase, uB, .55), fog * .8);
          float a = smoothstep(17., 10., abs(vP.z)) * smoothstep(28., 17., abs(vP.x)) * uGrow; gl_FragColor = vec4(c, a * smoothstep(.6, 2.5, vC.w)); }`,
    }));
    m.frustumCulled = false;
    m.renderOrder = -5;
    g.add(m);
    g.position.y = -1.75;
    return done();
  }
  if (TERRAIN[name]) {
    const q = { ...TERRAIN[name], scale: 1, ...o };
    const [w, d] = [60, 40];
    const geo = new T.PlaneGeometry(w, d, q.height ? (kit.small ? 130 : 230) : 60, q.height ? (kit.small ? 90 : 160) : 40).rotateX(-Math.PI / 2);
    const m = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: {
        ...u, uSky: { value: kit.lens.smoke }, uC: tone(q.color, '#000'), uC2: tone(q.color2 ?? q.color, '#000'), uL: tone(q.line, kit.palette.accent),
        uHi: { value: q.height }, uSc: { value: q.scale }, uGloss: { value: q.gloss ?? 0 },
      },
      transparent: true, depthWrite: true,
      vertexShader: /* glsl */ `varying vec3 vP, vN; varying vec4 vC; uniform float uT, uHi, uSc; uniform vec4 uGlow[2]; ${NOISE} ${FLOW}
        /* flat in the middle, where the props stand, and higher towards the edges */
        float land(vec2 p){ float open = smoothstep(1.6, 9., length(p * vec2(1., 1.25)) - max(p.y, 0.) * .5); vec2 q = p * .16 * uSc;
          ${['return 0.;', 'return (fbm(q + 3.) * 1.7 - .35) * open;', 'float n = 0., a = .6; for (int i = 0; i < 5; i++) { n += a * (1. - abs(vn(q) * 2. - 1.)); q = q * 2.05 + 7.; a *= .48; } return (pow(max(n - .28, 0.), 1.7) * 1.35) * smoothstep(3., 13., length(p) - max(p.y, 0.));', 'float n = fbm(q * .8 + 5.) * 1.7 * open * 5.; return (floor(n) + smoothstep(.72, 1., fract(n))) / 5.;'][q.shape]} }
        void main(){ vec3 p = position; float h = land(p.xz), e = .16; vN = vec3((h - land(p.xz + vec2(e, 0.))) * uHi, e, (h - land(p.xz + vec2(0., e))) * uHi); p.y = h * uHi; vP = p;
          vec4 w = modelMatrix * vec4(p, 1.); vC = projectionMatrix * viewMatrix * w; w.y += length(flowAt(vC)) * .05; vC = projectionMatrix * viewMatrix * w; gl_Position = vC; }`,
      fragmentShader: /* glsl */ `varying vec3 vP, vN; varying vec4 vC; uniform sampler2D uSky; uniform vec3 uKey, uA, uB, uBase, uC, uC2, uL; uniform float uT, uGrow, uLight, uHi, uSc, uGloss; ${NOISE}
        float line(float x, float w){ float f = fwidth(x); return 1. - smoothstep(w, w + 1.2, abs(fract(x - .5) - .5) / max(f, 1e-4)); }
        void main(){ vec3 n = normalize(vN); float sun = max(dot(n, normalize(vec3(-.5, .75, .35))), 0.), k = clamp(vP.y / max(uHi, .3), 0., 1.), far = smoothstep(8., 27., vC.w);
          vec3 low = ${q.color2 || q.color ? 'uC2' : 'mix(uBase, uA, .35)'}, high = ${q.color ? 'uC' : 'mix(uA, uB, .5)'};
          vec3 c = mix(low, high, clamp(k * 1.5 + n.y * .25 - .1, 0., 1.)) * mix(mix(.16, .62, uLight), 1.06, sun) * (.6 + .4 * uKey) * (.93 + .14 * vn(vP.xz * 9.));
          vec2 s = vC.xy / vC.w * .5 + .5; vec3 sky = texture2D(uSky, clamp(vec2(s.x, 1. - s.y * .85), .01, .99)).rgb; c = mix(c, sky * (.8 + .3 * uLight), uGloss * mix(.55, 1., far) * n.y);
          ${q.lines === 'grid' ? 'float g = max(max(line(vP.x * uSc, .7), line(vP.z * uSc, .7)) * .8, max(line(vP.x * uSc / 5., 1.3), line(vP.z * uSc / 5., 1.3))); c = mix(c, uL * mix(1.5, 1., uLight), g * (1. - far * .75));' : q.lines === 'contour' ? 'float g = max(line(vP.y * 7. / max(uHi, .1), .55) * .7, line(vP.y * 1.4 / max(uHi, .1), 1.2)) * step(.015, vP.y); c = mix(c, uL * mix(1.25, 1., uLight), g * (1. - far * .6));' : ''}
          c = mix(c, uLight > .5 ? mix(uB, uBase, .35) : mix(uBase, uA, .4), far * .8);
          float a = smoothstep(20., 12., abs(vP.z)) * smoothstep(30., 18., abs(vP.x)) * uGrow; gl_FragColor = vec4(c, a * smoothstep(.5, 2.5, vC.w)); }`,
    }));
    m.frustumCulled = false;
    m.renderOrder = -5;
    g.add(m);
    g.position.y = o.y ?? -1.75;
    return done();
  }
  throw new Error(`storyworld: unknown ground "${name}". Use one of: ${GROUNDS.join(', ')}.`);
}

/* ---- what stands around the place: many of one thing, as one draw call. About 1 wide and 1 tall, foot at 0. ---- */
const join = (...parts) => {
  const all = parts.map((p) => (p.index ? p.toNonIndexed() : p));
  const g = new T.BufferGeometry();
  for (const name of ['position', 'normal']) { const a = new Float32Array(all.reduce((s, p) => s + p.attributes[name].array.length, 0)); let i = 0; for (const p of all) { a.set(p.attributes[name].array, i); i += p.attributes[name].array.length; } g.setAttribute(name, new T.BufferAttribute(a, 3)); }
  return g;
};
const turned = (rows, n = 28) => new T.LatheGeometry(rows.map(([r, y]) => new T.Vector2(r, y)), n);
/** name: [shape, look, how tall [from, to], how wide] */
const BUILD = {
  pillar: [() => join(new T.CylinderGeometry(0.4, 0.46, 0.9, 20).translate(0, 0.5, 0), new T.BoxGeometry(1.15, 0.05, 1.15).translate(0, 0.025, 0), new T.BoxGeometry(1.1, 0.05, 1.1).translate(0, 0.975, 0)), 'stone', [5, 5], 1],
  block: [() => new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), 'plastic', [1.2, 6], 1.3],
  pine: [() => join(new T.CylinderGeometry(0.07, 0.09, 0.3, 7).translate(0, 0.1, 0), new T.ConeGeometry(0.5, 0.5, 9).translate(0, 0.42, 0), new T.ConeGeometry(0.38, 0.42, 9).translate(0, 0.64, 0), new T.ConeGeometry(0.24, 0.34, 9).translate(0, 0.83, 0)), 'clay', [1.8, 4.6], 1.5],
  stone: [() => { const g = new T.IcosahedronGeometry(0.55, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.22 * Math.sin(p.getX(i) * 9 + p.getY(i) * 5) * Math.cos(p.getZ(i) * 8); p.setXYZ(i, p.getX(i) * k, (p.getY(i) * k + 0.3) * 0.9, p.getZ(i) * k); } g.computeVertexNormals(); return g; }, 'stone', [0.3, 1.5], 1.2],
  arch: [() => { const s = new T.Shape(); s.moveTo(-0.5, 0); s.lineTo(-0.5, 0.55); s.absarc(0, 0.55, 0.5, Math.PI, 0, true); s.lineTo(0.5, 0); s.lineTo(0.34, 0); s.lineTo(0.34, 0.55); s.absarc(0, 0.55, 0.34, 0, Math.PI, false); s.lineTo(-0.34, 0); return new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -0.12); }, 'clay', [4, 4], 3.6],
  reed: [() => join(new T.CylinderGeometry(0.02, 0.035, 1, 6).translate(0, 0.5, 0), new T.CapsuleGeometry(0.075, 0.16, 6, 10).translate(0, 0.92, 0)), 'clay', [1.2, 3], 0.8],
  plinth: [() => new T.BoxGeometry(0.9, 1, 0.9).translate(0, 0.5, 0), 'plastic', [0.5, 1.9], 0.9],
  monolith: [() => new T.BoxGeometry(0.62, 1, 0.16).translate(0, 0.5, 0), 'rubber', [2.6, 6], 1.7],
  dome: [() => turned([[0.5, 0], [0.5, 0.18], [0.47, 0.34], [0.38, 0.5], [0.24, 0.61], [0.09, 0.66], [0, 0.67]], 36), 'clay', [1.2, 3.2], 2.4],
};

/** Scenery of a world. It never stands where the props, the camera or the words are. */
export function makeScenery(spec, kit, seed = 21) {
  const o = typeof spec === 'string' ? { kind: spec } : spec;
  const shape = SHAPES[o.kind] ? [() => { const g = SHAPES[o.kind](); return o.layout === 'sky' ? g : g.translate(0, 0.5, 0); }, 'plastic', [0.5, 1.4], 1] : BUILD[o.kind];
  if (!shape) throw new Error(`storyworld: unknown scenery "${o.kind}". Use one of: ${[...SCENERY, ...Object.keys(SHAPES)].join(', ')}.`);
  const [make, look, tall, wide] = shape;
  const layout = o.layout ?? 'field';
  const n = Math.min(160, Math.max(1, Math.round((o.count ?? 28) * (kit.small ? 0.6 : 1))));
  const R = rng((o.seed ?? 1) * 97 + seed);
  const colors = o.colors ?? (o.color ? [o.color] : null);
  const m = new T.InstancedMesh(make(), kit.look(o.look ?? look, colors ? '#fff' : kit.shade(kit.palette.colors[0], -0.35), { flatShading: /stone|pine|gem|shard/.test(o.kind) }), n);
  m.frustumCulled = false;
  m.castShadow = false;
  if (colors) for (let i = 0; i < n; i++) m.setColorAt(i, new T.Color(colors[Math.floor(R() * colors.length)]));
  const clear = o.clear ?? 3.6;
  const far = o.far ?? 15;
  const [lo, hi] = Array.isArray(o.size) ? o.size : o.size ? [o.size, o.size] : tall;
  const spots = Array.from({ length: n }, (_, i) => {
    const k = (i + 0.5) / n;
    const side = i % 2 ? 1 : -1;
    let [x, y, z] = [0, 0, 0];
    if (layout === 'avenue') [x, z] = [side * (clear + 0.5), 1.4 - Math.floor(i / 2) * ((far + 1.4) / Math.max(1, Math.ceil(n / 2) - 1 || 1))];
    else if (layout === 'skyline') [x, z] = [(k - 0.5) * 40 + (R() - 0.5) * 2, -far * (0.62 + R() * 0.38)];
    else if (layout === 'ring') { const a = Math.PI * (1 + k); [x, z] = [Math.cos(a) * (clear + 2.4), Math.sin(a) * (clear + 1)]; }
    else if (layout === 'sky') { const a = R() * 6.283; const r = clear + R() * 6; [x, y, z] = [Math.cos(a) * r, 1.6 + Math.sin(a) * r * 0.6, -2 - R() * far]; }
    else { const a = Math.PI * (0.94 + R() * 1.12); const r = clear + Math.sqrt(R()) * (far - clear); [x, z] = [Math.cos(a) * r * 1.25, Math.sin(a) * r]; }
    const h = lo + (hi - lo) * R() ** 1.4;
    return { p: new T.Vector3(x, y, z), h, w: (o.width ?? wide) * (Array.isArray(o.size) || layout === 'field' ? 0.75 + R() * 0.5 : 1) * (SHAPES[o.kind] ? h : 1), a: layout === 'avenue' ? 0 : /arch|monolith/.test(o.kind) ? (R() - 0.5) * 0.7 : R() * 6.283, t: (R() - 0.5) * (o.lean ?? 0), late: Math.min(0.5, Math.hypot(x, z) / 40) };
  });
  const [M, Q, E, S, P] = [new T.Matrix4(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Vector3()];
  let was = -1;
  return {
    object: m,
    set(amount) {
      m.visible = amount > 0.004;
      if (!m.visible || amount === was) return;
      was = amount;
      spots.forEach((q, i) => { const e = 1 - (1 - clamp((amount - q.late) / 0.5)) ** 3; m.setMatrixAt(i, M.compose(P.copy(q.p).setY(q.p.y + (o.y ?? (layout === 'sky' ? 0 : -1.8))), Q.setFromEuler(E.set(q.t, q.a, q.t * 0.7)), S.set(q.w * (0.3 + 0.7 * e), Math.max(1e-4, q.h * e), q.w * (0.3 + 0.7 * e)))); });
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Clouds you fly through. Returns { object, set(amount) }. */
export function makeClouds(kit, seed = 9) {
  const K = kit.small ? 16 : 26;
  const R = rng(seed);
  const plane = new T.PlaneGeometry(1, 1);
  const geo = new T.InstancedBufferGeometry();
  geo.index = plane.index;
  geo.setAttribute('position', plane.attributes.position);
  geo.setAttribute('uv', plane.attributes.uv);
  const c = new Float32Array(K * 4);
  for (let i = 0; i < K; i++) { const a = R() * 6.28; const r = 1.9 + R() * 3.4; c.set([Math.cos(a) * r * 1.5, Math.sin(a) * r * 0.8 - 1, -1.5 - (i / K) * 13, 2.4 + R() * 3.4], i * 4); }
  geo.setAttribute('aC', new T.InstancedBufferAttribute(c, 4));
  geo.instanceCount = K;
  const u = { ...kit.lens.shared, uAmt: { value: 0 }, uSun: { value: new T.Color() }, uShadow: { value: new T.Color() } };
  const m = new T.Mesh(geo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 aC; varying vec2 vUv; varying float vS, vZ; ${FLOW} void main(){ vUv = uv; vS = aC.z * 7. + aC.x; vec4 w = modelMatrix * vec4(aC.xyz, 1.); w.xyz += flowWorld(projectionMatrix * viewMatrix * w) * .12; vec4 m = viewMatrix * w; m.xy += position.xy * aC.w * vec2(1.5, 1.); vZ = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: /* glsl */ `varying vec2 vUv; varying float vS, vZ; uniform float uT, uAmt, uLight; uniform vec3 uSun, uShadow; ${NOISE}
      void main(){ vec2 p = vUv - .5; float r = length(p * vec2(1., 1.25)) * 2.; vec2 q = vUv * 3. + vS + vec2(uT * .03, 0.); float n = fbm(q);
        float d = smoothstep(.0, .55, n * 1.35 - r * .72) * smoothstep(1., .7, length(p) * 2.), l = clamp(.55 + (n - fbm(q + vec2(-.16, .2))) * 3.2 + p.y * .6, 0., 1.);
        vec3 c = uLight > .5 ? mix(mix(vec3(.72, .80, .90), uShadow, .3), vec3(1.), l) : mix(uShadow, uSun * 1.25, l); gl_FragColor = vec4(c, d * uAmt * smoothstep(.5, 2.6, vZ) * .92); }`,
  }));
  m.frustumCulled = false;
  m.renderOrder = 3;
  return { object: m, u, set(k) { m.visible = k > 0.004; u.uAmt.value = k; } };
}

/** Fine dust that the liquid carries. Always there: it is what makes empty air look like air. */
export function makeDust(kit) {
  const n = kit.small ? 260 : 620;
  const R = rng(17);
  const u = { ...kit.lens.shared, uCam: { value: new T.Vector3() }, uTint: kit.keyColor, uAmt: { value: 1 } };
  const m = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3).map(() => R()), 3)), new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: u,
    vertexShader: /* glsl */ `${FLOW} uniform vec3 uCam; uniform float uT, uPx; varying float vA;
      void main(){ vec3 b = vec3(16., 10., 16.); vec3 p = position * b + vec3(sin(uT * .2 + position.y * 9.), uT * .12, cos(uT * .17 + position.x * 9.)) * .7; p = mod(p - uCam, b) - b * .5 + uCam;
        vec3 fw = flowWorld(projectionMatrix * viewMatrix * vec4(p, 1.)); p += fw / (1. + length(fw) * .25) * (.16 + .2 * position.y); vec4 m = viewMatrix * vec4(p, 1.); float d = -m.z;
        vA = smoothstep(.6, 1.8, d) * smoothstep(8., 5., d) * (.3 + .7 * fract(position.x * 91.)); gl_Position = projectionMatrix * m; float f = abs(d - 6.) * .3; gl_PointSize = uPx * (2. + f * 6.) * 2.2 / max(d, .8); vA /= 1. + f * f * 7.; }`,
    fragmentShader: 'varying float vA; uniform vec3 uTint; uniform float uLight, uAmt; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uTint * (uLight > .5 ? .4 : 2.4), smoothstep(.5, .36, d) * vA * .5 * uAmt); }',
  }));
  m.frustumCulled = false;
  return { mesh: m, u };
}
