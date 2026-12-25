import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { FLOW, NOISE } from './glsl.js';
import { clamp, mix, rng, ss, stirBy } from './util.js';
import { cutOut } from './cut.js';
import { makeSheet, patch } from './materials.js';
import { DRAWS, DRAW_SIZE } from './draws.js';
import { FORMS, makeForm, roomIn, sample } from './forms.js';
import { makeShape, OBJECTS, SHAPES } from './objects.js';

const shadowed = (o) => { o.traverse((q) => { if (q.isMesh) q.castShadow = q.receiveShadow = true; }); return o; };
/** Centre an object and scale it so its tallest or widest side is `size`. */
export function fit(object, size) {
  const b = new T.Box3().setFromObject(object);
  const c = b.getCenter(new T.Vector3());
  const d = b.getSize(new T.Vector3());
  const g = new T.Group();
  const k = size / Math.max(d.x, d.y, d.z, 1e-4);
  object.position.sub(c);
  g.add(object);
  g.scale.setScalar(k);
  const out = new T.Group();
  out.add(g);
  return out;
}

/** A picture from a file (`image`), or drawn on a canvas (`draw`: a name from draws.js, or your own (c, w, h, options, theme) => {}). */
async function pictureOf(o, kit) {
  if (o.image) return kit.texture(o.image);
  const painter = typeof o.draw === 'function' ? o.draw : DRAWS[o.draw];
  if (!painter) throw new Error(`storyworld: a "${o.kind}" needs image: 'path' or draw: one of ${Object.keys(DRAWS).join(', ')}.`);
  let [w, h] = o.pixels ?? { phone: [600, 1272], laptop: [1120, 700] }[o.on] ?? DRAW_SIZE[o.draw] ?? [1024, 1024];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  /* a chat is as tall as what is said in it */
  if (o.draw === 'chat' && !o.on && !o.pixels) h = c.height = Math.min(1500, Math.max(300, painter(c.getContext('2d'), w, h, o, kit.drawTheme, true)));
  const spots = painter(c.getContext('2d'), w, h, o, kit.drawTheme);
  const t = kit.canvasTexture(c);
  t.userData.spots = spots;
  return t;
}
const ratio = (t) => { const i = t.image; return (i.naturalWidth || i.width || 1) / (i.naturalHeight || i.height || 1); };

/** Gives any cut-out picture real thickness by stacking many thin layers of it. Works with every font, logo and SVG. */
function relief(kit, map, w, h, depth, side, look) {
  const g = new T.Group();
  const n = 26;
  const plane = new T.PlaneGeometry(w, h);
  const edge = kit.look(look ?? 'plastic', side);
  edge.map = map;
  edge.alphaTest = 0.5;
  edge.side = T.DoubleSide;
  const before = edge.onBeforeCompile;
  edge.onBeforeCompile = (s) => { before(s); s.fragmentShader = patch(s.fragmentShader, '#include <map_fragment>', 'diffuseColor.a *= texture2D(map, vMapUv).a;'); };
  edge.customProgramCacheKey = () => `sw-relief${edge.userData.key}`;
  const layers = new T.InstancedMesh(plane, edge, n);
  const m = new T.Matrix4();
  for (let i = 0; i < n; i++) layers.setMatrixAt(i, m.makeTranslation(0, 0, -depth / 2 + (depth * i) / n));
  layers.castShadow = true;
  const front = new T.Mesh(plane, new T.MeshPhysicalMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, roughness: 0.4, clearcoat: 0.5, emissive: '#fff', emissiveMap: map, emissiveIntensity: 0.1 }));
  front.position.z = depth / 2 + 0.002;
  g.add(layers, front);
  return g;
}

function wordTexture(text, o, kit) {
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const f = `${o.weight ?? 800} 260px ${o.font ?? kit.drawTheme.heading}`;
  g.font = f;
  /* cut close around the ink, so `size` is really how tall the word is */
  const m = g.measureText(text);
  const [l, r, u, d] = [m.actualBoundingBoxLeft, m.actualBoundingBoxRight, m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
  c.width = Math.min(4000, Math.ceil(l + r) + 24);
  c.height = Math.ceil(u + d) + 24;
  g.font = f;
  g.fillStyle = o.color ?? kit.palette.accent;
  g.fillText(text, 12 + l, 12 + u, c.width - 24);
  return kit.canvasTexture(c);
}

/**
 * The glass of a phone or laptop. It can hold several screens (one for each pose) and shows one, or two while it changes.
 * focus: [x, y, zoom] goes closer to one place of the picture. mark: [x, y, width, height] keeps one part bright and dims the rest.
 * tap: [x, y] a finger presses there, just before the screen changes. scroll: 0 to 1 moves down a picture taller than the glass.
 * All places are 0 to 1, from the top left. Drawn screens know the names of their parts: mark: 'row 2', tap: 'button', focus: 'big'.
 */
function glass(w, h, r, maps, poses, bright = 0.85) {
  const s = new T.Shape();
  s.moveTo(-w / 2 + r, -h / 2);
  s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
  s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
  s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
  s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
  const g = new T.ShapeGeometry(s, 10);
  const uv = g.attributes.uv;
  const p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  /* like CSS `object-fit: cover; object-position: top`; `scroll` goes down from there */
  const cover = (map, scroll = 0) => { const k = ratio(map) / (w / h); return k > 1 ? [1 / k, 1, 0.5 - 0.5 / k, 0] : [1, k, 0, (1 - k) * (1 - clamp(scroll))]; };
  const u = { uMapA: { value: maps[0] }, uMapB: { value: maps[0] }, uCovA: { value: new T.Vector4(...cover(maps[0])) }, uCovB: { value: new T.Vector4(...cover(maps[0])) }, uSwap: { value: 0 }, uFocus: { value: new T.Vector3(0.5, 0.5, 1) }, uMark: { value: new T.Vector4(0.5, 0.5, 0.5, 0.5) }, uMarkA: { value: 0 }, uTap: { value: new T.Vector3(0.5, 0.5, 0) }, uAsp: { value: h / w } };
  const m = new T.MeshPhysicalMaterial({ color: '#000', emissive: '#fff', emissiveMap: maps[0], emissiveIntensity: bright, roughness: 0.06, clearcoat: 1, envMapIntensity: 0.5 });
  m.onBeforeCompile = (q) => {
    Object.assign(q.uniforms, u);
    q.fragmentShader = `uniform sampler2D uMapA, uMapB; uniform vec4 uCovA, uCovB, uMark; uniform vec3 uFocus, uTap; uniform float uSwap, uMarkA, uAsp;\n${patch(q.fragmentShader, '#include <emissivemap_fragment>', `
      { vec2 q0 = uFocus.xy + (vEmissiveMapUv - 0.5) / uFocus.z;
        vec3 shown = mix(texture2D(uMapA, q0 * uCovA.xy + uCovA.zw).rgb, texture2D(uMapB, q0 * uCovB.xy + uCovB.zw).rgb, uSwap);
        vec2 away = (abs(q0 - uMark.xy) - uMark.zw + 0.012) * vec2(1.0, uAsp);
        shown *= mix(1.0, 0.34, uMarkA * smoothstep(0.0, 0.022, length(max(away, 0.0)) + min(max(away.x, away.y), 0.0)));
        float far = length((q0 - uTap.xy) * vec2(1.0, uAsp)) * uFocus.z;
        float ink = dot(shown, vec3(0.3, 0.6, 0.1)) > 0.4 ? 0.0 : 1.0;
        float finger = smoothstep(0.085, 0.07, far) * 0.5 * smoothstep(0.0, 0.35, uTap.z) * smoothstep(1.0, 0.75, uTap.z);
        float ring = smoothstep(0.02, 0.0, abs(far - 0.07 - 0.2 * smoothstep(0.4, 1.0, uTap.z))) * smoothstep(0.4, 0.5, uTap.z) * smoothstep(1.0, 0.6, uTap.z);
        shown = mix(shown, vec3(ink), clamp(finger + ring * 0.8, 0.0, 0.85));
        totalEmissiveRadiance *= shown; }`)}`;
  };
  m.customProgramCacheKey = () => 'sw-glass';
  const mesh = new T.Mesh(g, m);
  const centre = ([x, y, z] = [0.5, 0.5, 1]) => { const e = 0.5 / Math.max(1, z); return [clamp(x, e, 1 - e), 1 - clamp(y, e, 1 - e), Math.max(1, z)]; };
  /** from: the pose it is in, f: how far it is on its way to the next one */
  mesh.userData.show = (from = 0, f = 0) => {
    const [a, b] = [poses[Math.min(from, poses.length - 1)], poses[Math.min(from + 1, poses.length - 1)]];
    const change = a.map !== b.map;
    u.uMapA.value = maps[a.map];
    u.uMapB.value = maps[b.map];
    const to = change ? ss(0.42, 0.66, f) : f;
    u.uSwap.value = change ? to : 0;
    u.uCovA.value.set(...cover(maps[a.map], change ? a.scroll : mix(a.scroll, b.scroll, f)));
    u.uCovB.value.set(...cover(maps[b.map], b.scroll));
    const [F0, F1] = [centre(a.focus), centre(b.focus)];
    u.uFocus.value.set(mix(F0[0], F1[0], f), mix(F0[1], F1[1], f), mix(F0[2], F1[2], f));
    const [M0, M1] = [a.mark ?? b.mark, b.mark ?? a.mark];
    if (M0) { const at = [0, 1, 2, 3].map((i) => mix(M0[i], M1[i], f)); u.uMark.value.set(at[0] + at[2] / 2, 1 - at[1] - at[3] / 2, at[2] / 2, at[3] / 2); }
    u.uMarkA.value = mix(a.mark ? 1 : 0, b.mark ? 1 : 0, f);
    if (a.tap) u.uTap.value.set(a.tap[0], 1 - a.tap[1], ss(0, 1, clamp(f / 0.6))); else u.uTap.value.z = 0;
  };
  mesh.userData.show();
  return mesh;
}
const onScreen = (o, screen, kit) => pictureOf({ kind: o.kind, on: o.kind, ...(typeof screen === 'string' ? { image: screen } : (screen ?? { draw: 'window', title: ' ', rows: [] })) }, kit);
/** Every screen this device will show, loaded before the story starts, and which one each pose has. */
async function screensOf(o, kit) {
  const maps = [];
  const known = new Map();
  let was = { screen: o.screen, focus: undefined, mark: undefined, scroll: 0 };
  const poses = [];
  for (const q of [o, ...(o.then ?? [])]) {
    /* a new screen starts at its top, with nothing marked; the finger belongs to one pose only */
    was = { ...was, ...(q.screen !== undefined && q !== o ? { focus: undefined, mark: undefined, scroll: 0 } : {}), ...Object.fromEntries(['screen', 'focus', 'mark', 'scroll'].filter((k) => q[k] !== undefined).map((k) => [k, q[k] || undefined])), tap: q.tap };
    if (!known.has(was.screen)) { known.set(was.screen, maps.length); maps.push(await onScreen(o, was.screen, kit)); }
    const map = maps[known.get(was.screen)];
    const spot = (v, how) => {
      if (typeof v !== 'string') return v;
      const at = map.userData.spots?.[v];
      if (!at) throw new Error(`there is no "${v}" on this screen. ${map.userData.spots ? `Its parts: ${Object.keys(map.userData.spots).join(', ')}.` : 'Only drawn screens have named parts; use numbers, 0 to 1 from the top left.'}`);
      const [x, y, w, h] = at;
      return how === 'mark' ? at : how === 'tap' ? [x + w / 2, y + h / 2] : [x + w / 2, y + h / 2, 1.7];
    };
    const of = { focus: spot(was.focus, 'focus'), mark: spot(was.mark, 'mark'), tap: spot(was.tap, 'tap') };
    poses.push({ ...was, ...of, scroll: was.scroll ?? 0, map: known.get(was.screen) });
  }
  return [maps, poses];
}

/**
 * The kinds of prop. Each maker gets (options, kit) and returns { object, r, step?, glow? }:
 *   object  a THREE.Object3D, centred on its own origin
 *   r       how big it is to the pointer
 *   step    called every frame with { d, s, t, dt, enter, exit, pose, hand } to animate inside the object
 */
export const KINDS = {
  /** Picture or drawing you could pick up. `thick` gives a cut-out real depth. */
  async picture(o, kit) {
    const whole = await pictureOf(o, kit);
    const map = o.cut ? kit.canvasTexture(cutOut(whole.image, o.cut, kit.drawTheme.heading)) : whole;
    const h = o.cut?.text ? Math.min(o.size ?? 1.3, 4.6 / ratio(map)) : o.size ?? 2.6;
    const w = h * ratio(map);
    if (o.thick) return { object: relief(kit, map, w, h, o.thick, o.side ?? kit.palette.accent, o.look), r: Math.max(w, h) / 2 };
    const s = makeSheet(map, w, h, kit.time, { curl: o.curl ?? [0.03, 0.015], wave: o.wave, glow: o.glow ?? (/^(terminal|code)$/.test(o.draw) || (o.draw && o.dark) ? 0.24 : undefined), /* screens give light */ coat: o.coat, bump: o.bump ?? (o.draw ? 0.5 : 1.2), scan: kit.palette.accent });
    /* pose value `scan`: a line of light runs down the picture, 0 to 1 */
    return { object: s.mesh, r: Math.max(w, h) / 2.4, step: ({ pose }) => { s.u.uScan.value = pose.scan > 0.001 && pose.scan < 0.999 ? 1.1 - pose.scan * 1.2 : -9; } };
  },
  /** A photo print with a white border. */
  async print(o, kit) {
    const map = await pictureOf(o, kit);
    const c = document.createElement('canvas');
    const W = 900;
    const b = 46;
    c.width = W;
    c.height = Math.round((W - b * 2) / ratio(map)) + b * 2 + 40;
    const g = c.getContext('2d');
    g.fillStyle = '#f6f2ea';
    g.fillRect(0, 0, W, c.height);
    g.drawImage(map.image, b, b, W - b * 2, c.height - b * 2 - 40);
    const h = o.size ?? 2.4;
    const cut = o.cut ? cutOut(c, o.cut, kit.drawTheme.heading) : c;
    const s = makeSheet(kit.canvasTexture(cut), (h * cut.width) / cut.height, h, kit.time, { rough: 0.4, coat: 0.7, bump: 0.4, curl: [0.05, 0.02], wave: 0.018 });
    return { object: s.mesh, r: h / 2 };
  },
  /** Solid 3D words in the site's own font. */
  async word(o, kit) {
    const map = wordTexture(o.text ?? '?', o, kit);
    const h = Math.min(o.size ?? 1.3, 4.6 / ratio(map));
    const w = h * ratio(map);
    return { object: relief(kit, map, w, h, o.thick ?? 0.3, o.side ?? kit.shade(o.color ?? kit.palette.accent, -0.35), o.look), r: h * 0.6 };
  },
  async phone(o, kit) {
    const g = new T.Group();
    const body = new T.Mesh(new RoundedBoxGeometry(1, 2.12, 0.1, 6, 0.048), kit.look('steel', o.color ?? '#a3a7ad', { roughness: 0.22 }));
    const face = glass(0.94, 2.044, 0.11, ...(await screensOf(o, kit)));
    face.position.z = 0.0515;
    g.add(body, face);
    return { object: shadowed(fit(g, o.size ?? 3)), r: 1.1, step: ({ from, f }) => face.userData.show(from, f) };
  },
  /** pose value `open`: 0 shut, 1 open. It opens by itself as it arrives. */
  async laptop(o, kit) {
    const metal = kit.look('steel', o.color ?? '#b4b8bf', { roughness: 0.3 });
    const base = new T.Group();
    const keys = new T.InstancedMesh(new RoundedBoxGeometry(0.17, 0.02, 0.15, 2, 0.01), kit.look('plastic', '#14171d'), 52);
    const m = new T.Matrix4();
    for (let i = 0; i < 52; i++) keys.setMatrixAt(i, m.makeTranslation(-1.2 + (i % 13) * 0.2, 0.052, 0.4 + Math.floor(i / 13) * 0.18));
    const pad = new T.Mesh(new RoundedBoxGeometry(0.9, 0.02, 0.55, 2, 0.01), kit.look('steel', '#9ba0a8'));
    pad.position.set(0, 0.046, 1.42);
    const slab = new T.Mesh(new RoundedBoxGeometry(3, 0.1, 2, 4, 0.05), metal);
    slab.position.z = 0.95;
    base.add(slab, keys, pad);
    const lid = new T.Group();
    const back = new T.Mesh(new RoundedBoxGeometry(3, 1.95, 0.07, 4, 0.034), metal);
    const face = glass(2.86, 1.8, 0.05, ...(await screensOf(o, kit)));
    back.position.y = face.position.y = 0.98;
    face.position.z = 0.037;
    lid.add(back, face);
    lid.position.y = 0.04;
    const g = new T.Group();
    g.add(base, lid);
    g.position.y = -0.75;
    const out = new T.Group();
    out.add(g);
    out.scale.setScalar((o.size ?? 2.6) / 2.4);
    return { object: shadowed(out), r: 1.5, step: ({ enter, pose, from, f }) => { lid.rotation.x = mix(Math.PI / 2 - 0.02, -0.2, pose.open ?? enter); face.userData.show(from, f); } };
  },
  /** One shape: { shape: 'ball', look: 'gold', color } */
  async shape(o, kit) {
    const g = new T.Group();
    g.add(makeShape(kit, o.shape ?? 'ball', o.look ?? 'plastic', o.color ?? (kit.hasColor(o.look) ? undefined : kit.palette.accent)));
    g.scale.setScalar(o.size ?? 1.8);
    return { object: g, r: (o.size ?? 1.8) * 0.55 };
  },
  /** A thing from objects.js: { name: 'key' } */
  async object(o, kit) {
    const make = OBJECTS[o.name];
    if (!make) throw new Error(`storyworld: unknown object "${o.name}". Use one of: ${Object.keys(OBJECTS).join(', ')}.`);
    const made = make(o, kit);
    return { object: fit(made, o.size ?? 2.2), r: (o.size ?? 2.2) * 0.5, step: made.userData.step, glow: made.userData.glow };
  },
  /** Something kept inside a block of ice. { inside: { kind: … }, size } pose value `melt`: 0..1 */
  async ice(o, kit) {
    const size = o.size ?? 2.2;
    const geo = new RoundedBoxGeometry(size, size, size, 14, size * 0.12);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [x, y, z] = [p.getX(i) / size, p.getY(i) / size, p.getZ(i) / size];
      const k = 1 + 0.045 * Math.sin(x * 9 + y * 6) * Math.cos(z * 8 - y * 7) + 0.02 * Math.sin(x * 23) * Math.sin(y * 21) * Math.sin(z * 19);
      p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k);
    }
    geo.computeVertexNormals();
    const u = { uMelt: { value: 0 }, uHalf: { value: size / 2 } };
    const mat = new T.MeshPhysicalMaterial({ color: '#f2faff', roughness: 0.04, transmission: 1, thickness: size * 0.7, ior: 1.24, attenuationColor: new T.Color(o.color ?? '#9ad6ff'), attenuationDistance: 4, envMapIntensity: 1.5, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 0.35 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = patch(patch(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vI;'), '#include <begin_vertex>', '#include <begin_vertex>\nvI = position;');
      s.fragmentShader = patch(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vI; uniform float uMelt, uHalf; float gC; ${NOISE}`);
      s.fragmentShader = patch(s.fragmentShader, '#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
        { vec3 q = vI * 3.1, a = abs(vI) / uHalf; float ed = smoothstep(.72, 1., max(min(a.x, a.y), min(max(a.x, a.y), a.z)));
          float n = vn3(q * 2.), cr = smoothstep(.030, .0, abs(vn3(q + n * 1.2) - .5)) * .8 + smoothstep(.02, .0, abs(vn3(q * 1.7 + 9.) - .5)) * .5;
          float fr = smoothstep(.30, 1.05, fbm(q.xy * 2.6 + q.z) * .55 + fbm(q.yz * 7. + q.x) * .35 + ed * .55);
          gC = clamp(cr * .55 + fr * .75, 0., 1.) * (1. - uMelt); roughnessFactor = mix(roughnessFactor, .62, gC * .8); }`);
      s.fragmentShader = patch(s.fragmentShader, '#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal + .13 * (vec3(vn3(vI * 7.), vn3(vI * 7. + 5.), vn3(vI * 7. + 11.)) - .5));');
      s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.42, .76, 1.) * (.05 + gC * .30 + pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.) * .35);');
    };
    mat.customProgramCacheKey = () => 'sw-ice';
    const g = new T.Group();
    const block = new T.Mesh(geo, mat);
    g.add(block);
    const inner = o.inside ? await makeProp({ size: size * 0.62, ...o.inside }, kit) : null;
    if (inner) g.add(inner.object);
    return { object: g, r: size * 0.6, step: (l) => { const m = l.pose.melt ?? 0; u.uMelt.value = m; block.scale.setScalar(1 - m * 0.75); block.visible = m < 0.98; inner?.step?.(l); } };
  },
  /** A small world: seas, land, thin air. { color, land } */
  async planet(o, kit) {
    const size = o.size ?? 2.8;
    const u = { ...kit.lens.shared, uSea: { value: new T.Color(o.color ?? '#1f4fd8') }, uLand: { value: new T.Color(o.land ?? kit.palette.accent) }, uKey: { value: new T.Vector3(-0.5, 0.6, 0.65).normalize() } };
    const vertexShader = 'varying vec3 vO, vN, vV; void main(){ vO = position; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
    const ball = new T.Mesh(new T.SphereGeometry(size / 2, 96, 64), new T.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader: /* glsl */ `
      varying vec3 vO, vN, vV; uniform vec3 uSea, uLand, uKey; uniform float uT; ${NOISE}
      float land(vec3 p){ return vn3(p * 2.) * .55 + vn3(p * 4.3) * .28 + vn3(p * 9.) * .17; }
      void main(){ vec3 p = vO * ${(3.2 / size).toFixed(3)}; float h = land(p); float l = smoothstep(.49, .53, h);
        float cl = smoothstep(.55, .75, vn3(p * 3. + vec3(uT * .03, 0., 0.)) * .6 + vn3(p * 8. + 4.) * .4);
        vec3 n = normalize(vN + (vec3(vn3(p * 9.), vn3(p * 9. + 4.), vn3(p * 9. + 8.)) - .5) * .5 * l);
        float d = max(dot(n, uKey), 0.), f = 1. - max(dot(vN, vV), 0.);
        vec3 c = mix(uSea * (.6 + h), mix(uLand * .6, uLand * 1.25, smoothstep(.53, .72, h)), l); c = mix(c, vec3(.95), cl * .7);
        c = c * (.10 + 1.25 * d) + (1. - l) * pow(max(dot(reflect(-uKey, n), vV), 0.), 40.) * .7 + mix(uSea, vec3(.6, .8, 1.), .6) * pow(f, 2.6) * (.25 + d) * 1.3;
        gl_FragColor = vec4(c, 1.); }` }));
    const air = new T.Mesh(new T.SphereGeometry(size * 0.56, 64, 48), new T.ShaderMaterial({ uniforms: u, vertexShader, side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fragmentShader: 'varying vec3 vO, vN, vV; uniform vec3 uSea; void main(){ float f = max(dot(-vN, vV), 0.); gl_FragColor = vec4(mix(uSea, vec3(.7, .85, 1.), .4), pow(f, 2.5) * 1.6); }' }));
    const g = new T.Group();
    g.add(ball, air);
    return { object: g, r: size / 2, step: ({ t, s }) => { ball.rotation.y = t * 0.08 + s * 0.9; } };
  },
  /** Many of one thing, changing arrangement. { shape, count, form, colors, look, itemSize } and { form } in later poses. */
  async swarm(o, kit) {
    const n = Math.round((o.count ?? 90) * (kit.small ? 0.65 : 1));
    if (!SHAPES[o.shape ?? 'cube']) throw new Error(`storyworld: unknown shape "${o.shape}".`);
    const mat = kit.look(o.look ?? 'plastic', '#ffffff', o.shape === 'gem' || o.shape === 'shard' ? { flatShading: true } : {});
    if (o.look === 'glow') mat.emissiveIntensity = 0.9;
    if (o.image || o.draw) { mat.map = await pictureOf(o, kit); mat.side = T.DoubleSide; }
    const m = new T.InstancedMesh(SHAPES[o.shape ?? 'cube'](), mat, n);
    m.frustumCulled = false;
    m.castShadow = true;
    const colors = (o.colors ?? kit.palette.colors).map((c) => new T.Color(c));
    const R = rng(11);
    const items = Array.from({ length: n }, (_, i) => { m.setColorAt(i, o.map ? new T.Color('#fff') : colors[Math.floor(R() * colors.length)]); return { r: R(), w: 0.3 + R() * 0.7, o: new T.Vector3(), v: new T.Vector3() }; });
    const forms = {};
    const form = (name) => (forms[name] ??= makeForm(name, n));
    const names = [o.form ?? 'scatter', ...(o.then ?? []).map((p, i, all) => { for (let j = i; j >= 0; j--) if (all[j].form) return all[j].form; return o.form ?? 'scatter'; })];
    names.forEach(form);
    const size = o.itemSize ?? 0.32;
    m.geometry.computeBoundingBox();
    const wide = Math.max(...m.geometry.boundingBox.getSize(new T.Vector3()).toArray().slice(0, 2));
    const [M, P, Q, Q2, E, S, A] = [new T.Matrix4(), new T.Vector3(), new T.Quaternion(), new T.Quaternion(), new T.Euler(), new T.Vector3(), new T.Vector3()];
    const g = new T.Group();
    g.add(m);
    g.scale.setScalar(o.size ?? 1);
    const ray = new T.Ray();
    const inv = new T.Matrix4();
    return {
      object: g, r: 0, still: true,
      step({ from, f, t, dt, enter, hand, calm }) {
        const a = form(names[Math.min(from, names.length - 1)]);
        const b = form(names[Math.min(from + 1, names.length - 1)]);
        if (hand.on) ray.copy(hand.ray).applyMatrix4(inv.copy(g.matrixWorld).invert());
        const [sa, sb] = [from, from + 1].map((j) => Math.min(1, (roomIn(names[Math.min(j, names.length - 1)], n) * 0.84) / (size * wide)));
        items.forEach((q, i) => {
          const k = ss(0, 1, clamp(f * 1.5 - q.r * 0.5));
          const [x, y, z, rx, ry, rz] = a[i];
          const [X, Y, Z, RX, RY, RZ] = b[i];
          const arc = Math.sin(k * Math.PI) * (a === b ? 0 : 0.7) * q.w;
          P.set(mix(x, X, k), mix(y, Y, k) + arc, mix(z, Z, k) + arc * 0.5);
          if (!calm) P.y += Math.sin(t * q.w + i) * 0.035;
          if (hand.on && !calm) {
            const h = stirBy(hand, ray, A.copy(P).add(q.o), q.v, dt, 0.95, 7);
            if (h) q.v.z += Math.hypot(hand.vx, hand.vy) * h * dt * 3 * (q.r - 0.5);
          }
          q.v.addScaledVector(q.o, -9 * dt).multiplyScalar(Math.exp(-dt * 2.6));
          q.o.addScaledVector(q.v, dt);
          P.add(q.o);
          Q.setFromEuler(E.set(rx, ry, rz)).slerp(Q2.setFromEuler(E.set(RX, RY, RZ)), k);
          Q.multiply(Q2.setFromEuler(E.set(q.o.y * 1.6, -q.o.x * 1.6, arc)));
          const e = clamp(enter * 1.6 - q.r * 0.6);
          m.setMatrixAt(i, M.compose(P, Q, S.setScalar(size * mix(sa, sb, k) * e * e * (3 - 2 * e) + 1e-5)));
        });
        m.instanceMatrix.needsUpdate = true;
      },
    };
  },
  /**
   * Thousands of dots that make words, a picture or a form, and turn into the next one. The pointer parts them.
   * { text } or { image } or { form }, and any of those again in later poses.
   */
  async dots(o, kit) {
    const n = Math.round((o.count ?? 9000) * (kit.small ? 0.5 : 1));
    const load = async (p) => {
      if (p.text) return sample((c, w, h) => { let s = 300; do { s -= 6; c.font = `800 ${s}px ${kit.drawTheme.heading}`; } while (c.measureText(p.text).width > w - 40); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(p.text, w / 2, h / 2); }, n, 1100, 420);
      if (p.image) { const t = await kit.texture(p.image); const k = ratio(t); return sample((c, w, h) => c.drawImage(t.image, 0, 0, w, h), n, 560, Math.round(560 / k)); }
      const name = p.form ?? 'sphere';
      const base = makeForm(name, n);
      const R = rng(5);
      return base.map(([x, y, z]) => [x + (R() - 0.5) * 0.08, y + (R() - 0.5) * 0.08, z + (R() - 0.5) * 0.08, 1, 1, 1]);
    };
    const own = (p) => p.text || p.image || p.form;
    const poses = [o, ...(o.then ?? [])];
    const clouds = [];
    /* every cloud fits beside the words, whatever it shows */
    const fit = (c) => { const w = Math.max(...[0, 1].map((a) => c.reduce((m, r) => Math.max(m, Math.abs(r[a])), 0))); const q = Math.min(1, 1.7 / w); return c.map(([x, y, z, ...rest]) => [x * q, y * q, z * q, ...rest]); };
    for (let i = 0; i < poses.length; i++) clouds.push(i && !own(poses[i]) ? clouds[i - 1] : fit(await load(poses[i])));
    const flat = (c) => new Float32Array(c.flatMap((r) => r.slice(0, 3)));
    const tint = (c, p) => new Float32Array(c.flatMap((r) => (p.image && !p.color ? r.slice(3) : [1, 1, 1])));
    const data = clouds.map((c, i) => ({ p: flat(c), c: tint(c, poses[i]) }));
    const R = rng(9);
    const geo = new T.BufferGeometry();
    const attr = (name, array, size) => geo.setAttribute(name, new T.BufferAttribute(array.slice(), size));
    attr('position', data[0].p, 3); attr('aTo', data[0].p, 3); attr('aCa', data[0].c, 3); attr('aCb', data[0].c, 3);
    attr('aR', new Float32Array(n * 3).map(R), 3);
    const pal = (o.colors ?? [kit.palette.accent, '#ffffff', ...kit.palette.colors]).slice(0, 3).map((c) => new T.Color(c));
    while (pal.length < 3) pal.push(pal[0]);
    const u = { ...kit.lens.shared, uK: { value: 0 }, uEnter: { value: 0 }, uSize: { value: o.dot ?? 1 }, uPal: { value: pal } };
    const mat = new T.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false,
      vertexShader: /* glsl */ `
        attribute vec3 aTo, aCa, aCb, aR; uniform float uK, uEnter, uT, uPx, uSize; uniform vec3 uPal[3]; varying vec3 vC; varying float vA; ${FLOW} ${NOISE}
        void main(){
          float k = smoothstep(0., 1., clamp(uK * 1.6 - aR.x * .6, 0., 1.)), go = sin(k * 3.1416), e = smoothstep(0., 1., clamp(uEnter * 1.7 - aR.y * .7, 0., 1.));
          vec3 p = mix(position, aTo, k), q = p * .9 + aR * 3.;
          vec3 curl = vec3(vn3(q + uT * .2) - .5, vn3(q + 7. - uT * .2) - .5, vn3(q + 13.) - .5);
          p += curl * (go * 1.8 + (1. - e) * 6. + .05);
          vec4 w = modelMatrix * vec4(p, 1.); vec3 fw = flowWorld(projectionMatrix * viewMatrix * w); w.xyz += fw / (1. + length(fw) * .4) * (.22 + aR.z * .35);
          vec4 m = viewMatrix * w; gl_Position = projectionMatrix * m;
          vC = mix(aCa, aCb, k) * (aR.z < .72 ? uPal[0] : aR.z < .9 ? uPal[1] : uPal[2]); vA = e * smoothstep(.6, 2., -m.z);
          gl_PointSize = uPx * uSize * (.9 + aR.x * 1.1) * 7.5 / max(-m.z, .6); }`,
      fragmentShader: 'varying vec3 vC; varying float vA; uniform float uLight; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(uLight > .5 ? mix(vC * .72, vec3(.10, .11, .14), step(.8, min(vC.r, min(vC.g, vC.b)))) : vC * 1.35, smoothstep(.5, .3, d) * vA); }',
    });
    const pts = new T.Points(geo, mat);
    pts.frustumCulled = false;
    const g = new T.Group();
    g.add(pts);
    g.scale.setScalar(o.size ?? 1);
    let was = -1;
    return {
      object: g, r: 0, still: true,
      step({ from, f, enter }) {
        const i = Math.min(from, data.length - 1);
        if (i !== was) {
          was = i;
          const b = data[Math.min(i + 1, data.length - 1)];
          for (const [name, src] of [['position', data[i].p], ['aCa', data[i].c], ['aTo', b.p], ['aCb', b.c]]) { geo.attributes[name].array.set(src); geo.attributes[name].needsUpdate = true; }
        }
        u.uK.value = f;
        u.uEnter.value = enter;
      },
    };
  },
  /** Spun yarn in a tangle that pulls itself into a clean line. pose value `tidy`: 0 tangle, 1 straight. */
  async rope(o, kit) {
    const n = 420;
    const sides = 9;
    const R = rng(o.seed ?? 21);
    const knot = [new T.Vector3(-2.6, 0, 0)];
    for (let i = 0; i < 26; i++) { const a = i * 2.05 + R() * 0.7; const b = Math.acos(1 - 2 * ((i * 0.618) % 1)); const r = 1 + R() * 0.35; knot.push(new T.Vector3(Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r, Math.sin(b) * Math.sin(a) * r)); }
    knot.push(new T.Vector3(2.6, 0, 0));
    const neat = o.path?.map((p) => new T.Vector3(...p)) ?? [new T.Vector3(-2.6, -0.15, 0), new T.Vector3(-0.9, 0.18, 0.1), new T.Vector3(0.9, -0.18, -0.1), new T.Vector3(2.6, 0.15, 0)];
    const lay = (pts) => {
      const c = new T.CatmullRomCurve3(pts, false, 'centripetal');
      const [center, normal] = [[], []];
      const nor = new T.Vector3(0, 1, 0.01);
      const tan = new T.Vector3();
      const bin = new T.Vector3();
      for (let i = 0; i <= n; i++) {
        const p = c.getPointAt(i / n);
        c.getTangentAt(i / n, tan);
        nor.addScaledVector(tan, -nor.dot(tan)).normalize();
        bin.crossVectors(tan, nor);
        for (let j = 0; j <= sides; j++) { const a = (j / sides) * Math.PI * 2; center.push(p.x, p.y, p.z); normal.push(nor.x * Math.cos(a) + bin.x * Math.sin(a), nor.y * Math.cos(a) + bin.y * Math.sin(a), nor.z * Math.cos(a) + bin.z * Math.sin(a)); }
      }
      return { center: new Float32Array(center), normal: new Float32Array(normal), length: c.getLength() };
    };
    const A = lay(knot);
    const B = lay(neat);
    const uv = [];
    const ix = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= sides; j++) { uv.push(i / n, j / sides); if (i < n && j < sides) { const k = i * (sides + 1) + j; ix.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1); } }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(A.center, 3));
    geo.setAttribute('normal', new T.BufferAttribute(A.normal, 3));
    geo.setAttribute('aB', new T.BufferAttribute(B.center, 3));
    geo.setAttribute('aBn', new T.BufferAttribute(B.normal, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ix);
    const c = new T.Color(o.color ?? kit.palette.accent);
    const u = { uTidy: { value: 0 }, uR: { value: o.radius ?? 0.045 }, uLen: { value: A.length }, uT: kit.time };
    const mat = new T.MeshPhysicalMaterial({ color: c, roughness: 0.85, sheen: 1, sheenRoughness: 0.5, sheenColor: c });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = patch(s.vertexShader, '#include <common>', '#include <common>\nattribute vec3 aB, aBn; uniform float uTidy, uR, uT; varying vec2 vK;');
      s.vertexShader = patch(s.vertexShader, '#include <beginnormal_vertex>', 'vK = uv; float tk = smoothstep(0., 1., clamp(uTidy * 1.7 - (1. - uv.x) * .7, 0., 1.)); vec3 objectNormal = normalize(mix(normal, aBn, tk) + 1e-4);');
      s.vertexShader = patch(s.vertexShader, '#include <begin_vertex>', 'vec3 transformed = mix(position, aB, tk) + objectNormal * uR + .03 * vec3(0., sin(uv.x * 30. + uT * 1.6), cos(uv.x * 24. - uT * 1.3)) * sin(uv.x * 3.1416);');
      s.fragmentShader = patch(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec2 vK; uniform float uLen; ${NOISE}`);
      s.fragmentShader = patch(s.fragmentShader, '#include <color_fragment>', /* glsl */ `#include <color_fragment>
        { float len = vK.x * uLen, ply = smoothstep(.02, 1., .5 + .5 * sin(vK.y * 18.85 + len * 24.)), fib = vn(vec2(vK.y * 40. + len * 55., len * 9.)) * .6 + vn(vec2(vK.y * 140. + len * 190., len * 31.)) * .5; diffuseColor.rgb *= (.22 + .9 * ply) * (.55 + .8 * fib); }`);
      s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .4;');
    };
    mat.customProgramCacheKey = () => 'sw-rope';
    const m = new T.Mesh(geo, mat);
    m.frustumCulled = false;
    const g = new T.Group();
    g.add(m);
    g.scale.setScalar(o.size ?? 0.84);
    return { object: g, r: 1, step: ({ pose }) => { u.uTidy.value = pose.tidy ?? 0; } };
  },
  /** A GLB file. { src, clip: true } scrubs its first animation with the scroll. */
  async model(o, kit) {
    const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { MeshoptDecoder } = await import('three/addons/libs/meshopt_decoder.module.js');
    const file = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(kit.url(o.src));
    const mixer = o.clip && file.animations[0] ? new T.AnimationMixer(file.scene) : null;
    mixer?.clipAction(file.animations[0]).play();
    const span = file.animations[0]?.duration ?? 1;
    const last = o.then?.length ?? 0;
    return { object: shadowed(fit(file.scene, o.size ?? 3)), r: (o.size ?? 3) * 0.45, step: ({ d }) => mixer?.setTime(clamp((d + 0.6) / (last + 1.1), 0, 0.999) * span) };
  },
};

/** How a thing stands when the story does not say: turned a little, so it shows its depth. */
export const RESTING = {
  paperplane: [0.5, 0.9, -0.2], parcel: [0.3, -0.55, 0], server: [0.12, -0.5, 0], key: [0, -0.35, -0.35], lock: [0.05, -0.35, 0], gear: [0.1, -0.45, 0], book: [0.15, -0.6, 0.08], house: [0.16, -0.5, 0], tree: [0.05, 0, 0],
  laptop: [0.14, -0.42, 0], phone: [0.04, -0.38, 0.05], cube: [0.45, 0.6, 0], coin: [0.1, -0.5, 0], ring: [0.3, -0.4, 0], disc: [1.1, 0, 0.3], slab: [0.2, -0.4, 0],
};
/** Make one prop from its description, or from your own `build(kit)` function. */
export async function makeProp(o, kit) {
  if (typeof o.build === 'function') {
    const made = await o.build(kit, o);
    return made.isObject3D ? { object: made, r: o.r ?? 0.8 } : { r: 0.8, ...made };
  }
  /* { kind: 'key' } is short for { kind: 'object', name: 'key' }, and the same for shapes and drawings */
  const kind = KINDS[o.kind] ? o.kind : OBJECTS[o.kind] ? 'object' : DRAWS[o.kind] ? 'picture' : SHAPES[o.kind] ? 'shape' : null;
  if (!kind) throw new Error(`storyworld: unknown prop "${o.kind}". Kinds: ${[...Object.keys(KINDS), ...Object.keys(OBJECTS), ...Object.keys(DRAWS), ...Object.keys(SHAPES)].join(', ')}.`);
  const given = { ...o };
  if (kind === 'object') given.name ??= o.kind;
  if (kind === 'shape' && SHAPES[o.kind]) given.shape ??= o.kind;
  if (kind === 'picture' && DRAWS[o.kind]) given.draw ??= o.kind;
  return KINDS[kind](given, kit);
}
export const PROP_NAMES = { kinds: Object.keys(KINDS), objects: Object.keys(OBJECTS), drawings: Object.keys(DRAWS), shapes: Object.keys(SHAPES), forms: Object.keys(FORMS) };
