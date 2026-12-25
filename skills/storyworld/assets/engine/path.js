import * as T from 'three';
import { FLOW, NOISE } from './glsl.js';
import { SHAPES } from './objects.js';
import { clamp, curve, mix, rng, ss } from './util.js';

const UP = new T.Vector3(0, 1, 0);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

/**
 * The way through the story. It runs under every beat, and between two beats the camera comes down and travels along it.
 * It is never a real road: a ribbon, lines of light, a stream of dots, or steps made of any shape and look.
 * eyes: where the camera stands at each beat, so that it joins the way close to where it is.
 */
export function makePath(places, list, eyes, kit, spec, color) {
  const o = { width: 1, bend: 1, height: 1.35, y: -1.5, ride: 1, speed: 1, ...spec };
  const kind = o.kind ?? 'lines';
  /* ---- where it goes: straight under a beat, in a bow on the way to the next one ---- */
  const at = (p, x = 0, y = 0, z = 0) => p.clone().add(V(x, o.y + y, z));
  const own = places.filter((_, i) => !i || !list[i].stay);
  const pts = [at(own[0], -0.9, 0, 20), at(own[0], 0.7, 0, 10)];
  own.forEach((p, n) => {
    pts.push(at(p));
    const q = own[n + 1];
    if (!q) return;
    const d = q.clone().sub(p);
    const side = d.clone().cross(UP);
    if (side.lengthSq() < 0.01) side.set(1, 0, 0);
    side.normalize().multiplyScalar(Math.min(2.4, d.length() * 0.16) * o.bend * (n % 2 ? -1 : 1) * Math.hypot(d.x, d.z) / d.length());
    pts.push(at(p.clone().lerp(q, 0.34).add(side)), at(p.clone().lerp(q, 0.7).addScaledVector(side, -0.7)));
  });
  pts.push(at(own.at(-1), 1.4, 0.3, -11), at(own.at(-1), -1.5, 1.6, -26));
  const line = new T.CatmullRomCurve3(pts, false, 'centripetal');
  line.arcLengthDivisions = 1200;
  const len = line.getLength();
  const N = clamp(Math.round(len * 6), 200, kit.small ? 900 : 1800);
  const P = line.getSpacedPoints(N);
  /* at every point: along, to the right, up */
  const D = P.map((_, i) => P[Math.min(N, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize());
  let last = V(1, 0, 0);
  const R = D.map((d) => { const r = d.clone().cross(UP); if (r.lengthSq() > 0.02) last = r.normalize(); return last; });
  const U = D.map((d, i) => R[i].clone().cross(d).normalize());
  const put = (all, u, to) => { const x = clamp(u) * N; const i = Math.min(N - 1, Math.floor(x)); return to.copy(all[i]).lerp(all[i + 1], x - i); };

  /* where the camera is on it at each beat: the nearest point, and never backwards */
  let from = 0;
  const marks = eyes.map((e, i) => {
    if (i && list[i].stay) return from / N;
    const n = own.indexOf(places[i]);
    const to = Math.max(from, nearest(P, at(own[Math.max(0, n)]), from, N));
    from = Math.max(from, nearest(P, e.clone().add(V(0, o.y, 0)), from, to));
    return from / N;
  });
  const along = curve(marks);

  /* ---- what it looks like ---- */
  const u = { ...kit.lens.shared, uHead: { value: 0 }, uTail: { value: 0 }, uLen: { value: len }, uFrom: { value: 1 }, uBox: { value: new T.Vector4() }, uBoxA: { value: 0 }, uW: { value: o.width }, uSpeed: { value: o.speed }, uC: { value: new T.Color(color) }, uC2: { value: new T.Color(o.color2 ?? kit.palette.colors?.[1] ?? color) } };
  const SEEN = 'float seen(float k, float z){ return smoothstep(uFrom, uFrom * 1.5 + .8, z) * smoothstep(36., 17., z) * smoothstep(uHead, uHead - 5. / uLen, k) * smoothstep(uTail - 5. / uLen, uTail, k); }';
  /* the words stay readable: nothing of the way runs behind them */
  const FREE = 'uniform vec4 uBox; uniform float uBoxA; float free(vec4 p){ vec2 q = max(abs(p.xy / max(p.w, .01) * .5 + .5 - uBox.xy) - uBox.zw, 0.); return p.w < .01 ? 1. : 1. - uBoxA * (1. - smoothstep(.01, .10, length(q))); }';
  let object = null;
  let steps = null;
  if (kind === 'ribbon' || kind === 'lines') {
    const X = 10;
    const [pos, side, up, uv, index] = [[], [], [], [], []];
    P.forEach((p, i) => { for (let j = 0; j <= X; j++) { pos.push(p.x, p.y, p.z); side.push(R[i].x, R[i].y, R[i].z); up.push(U[i].x, U[i].y, U[i].z); uv.push(i / N, j / X); if (i < N && j < X) { const a = i * (X + 1) + j; index.push(a, a + X + 1, a + 1, a + 1, a + X + 1, a + X + 2); } } });
    const geo = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pos, 3)).setAttribute('aS', new T.Float32BufferAttribute(side, 3)).setAttribute('aU', new T.Float32BufferAttribute(up, 3)).setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    object = new T.Mesh(geo, new T.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
      vertexShader: /* glsl */ `attribute vec3 aS, aU; uniform float uW, uT, uLen, uSpeed; varying float vK, vX, vZ, vF, vH, vO; ${FLOW} ${FREE}
        void main(){
          vK = uv.x; vX = uv.y * 2. - 1.; float len = vK * uLen;
          float w = sin(len * .75 - uT * .7 * uSpeed + vX * 1.4) * .10 + sin(len * 1.9 + uT * .5 * uSpeed - vX * 2.) * .035;
          vH = cos(len * .75 - uT * .7 * uSpeed + vX * 1.4) * .7 + cos(len * 1.9 + uT * .5 * uSpeed - vX * 2.) * .3;
          vec3 p = position + aS * vX * uW * .62 + aU * w;
          ${kind === 'ribbon' ? `/* silk: it turns over slowly and is never the same width */
          float tw = sin(len * .31 - uT * .12 * uSpeed) * .95, wd = uW * (.40 + .13 * sin(len * .47 + 1.)); vec3 S = aS * cos(tw) + aU * sin(tw), W = aU * cos(tw) - aS * sin(tw);
          p = position + S * vX * wd + W * w * 1.5; vH = vH * .6 + sin(tw) * .4;` : ''}
          vec4 q = modelMatrix * vec4(p, 1.); vec3 f = flowWorld(projectionMatrix * viewMatrix * q); q.xyz += f / (1. + length(f) * .5) * .16;
          vec4 m = viewMatrix * q; vZ = -m.z; vF = abs(dot(normalize(m.xyz), normalize((viewMatrix * vec4(${kind === 'ribbon' ? 'W' : 'aU'}, 0.)).xyz))); gl_Position = projectionMatrix * m; vO = free(gl_Position);
        }`,
      fragmentShader: kind === 'ribbon' ? /* glsl */ `varying float vK, vX, vZ, vF, vH, vO; uniform float uHead, uTail, uLen, uFrom, uT, uLight, uSpeed; uniform vec3 uC, uC2; ${NOISE} ${SEEN}
        void main(){
          float len = vK * uLen, e = abs(vX), soft = smoothstep(1., .9, e);
          float fib = vn(vec2(vX * 46., len * 1.3)) * .6 + vn(vec2(vX * 120., len * 3.1)) * .4;
          vec3 c = mix(uC, uC2, .5 + .5 * sin(len * .16 + vX * .5));
          float fold = .62 + .30 * vH + .16 * fib, rim = smoothstep(.80, .97, e) * soft, run = pow(.5 + .5 * sin(len * .55 - uT * 1.6 * uSpeed), 14.);
          float thr = .5 + .5 * sin(vX * 60. + fib * 3.), edge = pow(1. - vF, 3.);
          vec3 h = uLight > .5 ? c * (.70 + .36 * fold) + rim * .12 : c * c * fold * .8 + c * (rim * .9 + run * (.2 + .5 * fib) + edge * .5) + mix(c, vec3(1.), .4) * pow(max(vH, 0.), 6.) * .28 * (.5 + thr * .5);
          gl_FragColor = vec4(h, soft * mix(uLight > .5 ? .72 : .55, .96, max(edge, max(rim, fib * .8))) * vO * seen(vK, vZ));
        }` : /* glsl */ `varying float vK, vX, vZ, vF, vH, vO; uniform float uHead, uTail, uLen, uFrom, uT, uLight, uSpeed; uniform vec3 uC, uC2; ${NOISE} ${SEEN}
        void main(){
          float len = vK * uLen, a = 0.; vec3 c = vec3(0.);
          for (int i = 0; i < 7; i++) {
            float k = float(i), x = (k - 3.) * .27 + sin(len * (.35 + k * .05) + k * 1.9) * .11;
            float d = abs(vX - x), w = max(fwidth(vX) * .9, uLight > .5 ? .016 : .008);
            float l = smoothstep(w * 1.8, w * .4, d) * min(1., (uLight > .5 ? .03 : .012) / w + (uLight > .5 ? .6 : .25)), hz = exp(-d * 26.) * .22;
            float run = pow(.5 + .5 * sin(len * .7 - uT * (1.5 + k * .23) * uSpeed + k * 2.4), 18.);
            float v = l * (.55 + 1.6 * run) + hz * (.35 + run); a += v; c += mix(uC, uC2, k / 6.) * v;
          }
          c /= max(a, 1e-3);
          gl_FragColor = vec4(uLight > .5 ? c * c * .8 : c * (1.1 + a * .7), min(uLight > .5 ? a * 1.7 : a, 1.) * vO * smoothstep(1., .93, abs(vX)) * seen(vK, vZ));
        }`,
    }));
  } else if (kind === 'stream') {
    const n = Math.min(Math.round(len * (kit.small ? 60 : 190) * (o.amount ?? 1)), kit.small ? 9000 : 32000);
    const rand = rng(17);
    const [pos, dir, seed, ks] = [new Float32Array(n * 3), new Float32Array(n * 3), new Float32Array(n * 2), new Float32Array(n)];
    const [p, d, r, up] = [V(), V(), V(), V()];
    for (let i = 0; i < n; i++) {
      const k = rand();
      /* thick in the middle, a few far out */
      const a = rand() * 6.283;
      const x = Math.sqrt(-2 * Math.log(rand() + 1e-6)) * 0.27 * o.width;
      put(P, k, p); put(D, k, d); put(R, k, r); put(U, k, up);
      p.addScaledVector(r, Math.cos(a) * x).addScaledVector(up, Math.sin(a) * x * 0.22);
      pos.set([p.x, p.y, p.z], i * 3); dir.set([d.x, d.y, d.z], i * 3); seed.set([rand(), rand()], i * 2); ks[i] = k;
    }
    const geo = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(pos, 3)).setAttribute('aD', new T.BufferAttribute(dir, 3)).setAttribute('aR', new T.BufferAttribute(seed, 2)).setAttribute('aK', new T.BufferAttribute(ks, 1));
    object = new T.Points(geo, new T.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `attribute vec3 aD; attribute vec2 aR; attribute float aK; uniform float uT, uPx, uHead, uTail, uLen, uFrom, uSpeed; varying float vA, vR; ${FLOW} ${SEEN} ${FREE}
        void main(){
          float f = fract(aR.x + uT * (.10 + .16 * aR.y) * uSpeed); vec3 p = position + aD * (f - .5) * 2.4; p.y += sin(aK * uLen * 1.3 + uT * .8 + aR.x * 6.) * .05;
          vec3 g = flowWorld(projectionMatrix * viewMatrix * vec4(p, 1.)); p += g / (1. + length(g) * .4) * .4;
          vec4 m = viewMatrix * vec4(p, 1.); vR = aR.y; vA = sin(f * 3.1416) * seen(aK, -m.z); gl_Position = projectionMatrix * m; vA *= free(gl_Position);
          gl_PointSize = vA < .004 ? 0. : clamp(uPx * (.8 + pow(aR.y, 7.) * 5.) * 7. / max(-m.z, .4), 1.2 * uPx, 11. * uPx);
        }`,
      fragmentShader: 'varying float vA, vR; uniform vec3 uC, uC2; uniform float uLight; void main(){ float d = length(gl_PointCoord - .5); vec3 c = mix(uC, uC2, smoothstep(.2, .9, vR)); gl_FragColor = vec4(uLight > .5 ? c * .8 : c * (1. + 1.2 * vR), smoothstep(.5, .22, d) * vA); }',
    }));
  } else {
    const shape = o.shape ?? 'slab';
    if (!SHAPES[shape]) throw new Error(`there is no shape "${shape}" for the steps. Use one of: ${Object.keys(SHAPES).join(', ')}.`);
    const geo = SHAPES[shape]();
    geo.computeBoundingBox();
    const box = geo.boundingBox.getSize(V());
    /* lay it flat: the thinnest side looks up */
    const thin = box.z <= box.x && box.z <= box.y ? 'z' : box.x < box.y ? 'x' : 'y';
    if (thin === 'z') geo.rotateX(-Math.PI / 2); else if (thin === 'x') geo.rotateZ(Math.PI / 2);
    geo.computeBoundingBox();
    geo.boundingBox.getSize(box);
    const gap = 0.92 / (o.amount ?? 1);
    const n = Math.min(500, Math.floor(len / gap));
    /* as wide as asked, and never deeper than the gap to the next one */
    const wide = (1.25 * o.width) / box.x;
    const S = V(wide, wide, wide).multiply(V(1, 1, Math.min(1, (gap * 0.78) / (box.z * wide))));
    object = new T.InstancedMesh(geo, kit.look(o.look ?? 'plastic', spec.color ?? (kit.hasColor(o.look) ? undefined : color), { side: T.DoubleSide }), n);
    object.receiveShadow = object.castShadow = true;
    const rand = rng(5);
    const all = Array.from({ length: n }, (_, i) => ({ k: (i + 0.5) / n, r: rand(), q: rand() }));
    const [M, Q, E, p, s, x, y, z] = [new T.Matrix4(), new T.Quaternion(), new T.Quaternion(), V(), V(), V(), V(), V()];
    const axis = V();
    steps = (t, eye, free) => {
      all.forEach((w, i) => {
        put(P, w.k, p);
        const far = p.distanceTo(eye);
        const rise = ss(u.uHead.value + 1 / len, u.uHead.value - 6 / len, w.k + (w.r * 1.6) / len);
        const stay = ss(u.uTail.value - 4 / len, u.uTail.value, w.k + w.r / len);
        const on = rise * stay * ss(u.uFrom.value * 0.8, u.uFrom.value * 1.25 + 0.4, far) * ss(38, 27, far) * free(p);
        if (on < 0.002) { M.makeScale(0, 0, 0); object.setMatrixAt(i, M); return; }
        put(R, w.k, x).normalize(); put(U, w.k, y).normalize(); z.crossVectors(x, y);
        Q.setFromRotationMatrix(M.makeBasis(x, y, z));
        /* each comes up from below, turning into its place, and floats a little */
        E.setFromAxisAngle(axis.set(w.r - 0.5, 0.3, w.q - 0.5).normalize(), (1 - rise) * 2.4 * (w.q > 0.5 ? 1 : -1) + Math.sin(t * 0.7 + w.r * 6.3) * 0.035);
        p.addScaledVector(y, -((1 - rise) ** 2) * 3.4 - (1 - stay) * 1.2 + Math.sin(t * 0.9 + i * 0.55) * 0.035 - 0.05);
        object.setMatrixAt(i, M.compose(p, Q.multiply(E), s.copy(S).multiplyScalar(Math.min(1, on * 1.4))));
      });
      object.instanceMatrix.needsUpdate = true;
    };
  }
  object.frustumCulled = false;

  const [a, b, c, d] = [V(), V(), V(), V()];
  return {
    object, u, len,
    /** Where to stand and where to look at story position s, and how much the way bends there (-1..1). */
    ride(s) {
      const k = along(s);
      put(P, k, a).addScaledVector(put(U, k, d), o.height);
      put(P, k + 6.5 / len, b).addScaledVector(put(U, k + 6.5 / len, d), o.height * 0.45);
      /* never a steep look down or up: it should stay a journey, not a fall */
      const reach = Math.hypot(b.x - a.x, b.z - a.z);
      b.y = a.y + clamp(b.y - a.y, -1.25 * Math.max(reach, 3), 1.25 * Math.max(reach, 3));
      const bend = clamp(put(D, k + 3 / len, c).dot(put(R, k, d)), -1, 1);
      return { eye: a, to: b, bend, amount: o.ride };
    },
    step(t, s, eye, near, box, words, free) {
      u.uBox.value.set(...box);
      u.uBoxA.value = words;
      const k = along(s);
      u.uFrom.value = near;
      u.uHead.value = k + (s > list.length - 1.02 ? 34 : mix(21, 15, Math.abs(Math.sin(s * Math.PI)))) / len;
      u.uTail.value = k - 3 / len;
      steps?.(t, eye, free);
    },
  };
}

function nearest(P, q, from, to) {
  let [best, at] = [Infinity, from];
  for (let i = from; i <= to; i++) { const d = P[i].distanceToSquared(q); if (d < best) { best = d; at = i; } }
  return at;
}
