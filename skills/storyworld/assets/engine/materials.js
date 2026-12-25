import * as T from 'three';
import { NOISE } from './glsl.js';

/** Replace a three.js shader chunk, and say so loudly if three.js has renamed it. Silent misses look like "the effect is weak". */
export function patch(source, chunk, code) {
  if (!source.includes(chunk)) throw new Error(`storyworld: this three.js has no "${chunk}". Install three@0.188.0, or update this patch.`);
  return source.replace(chunk, code);
}

/** Lamps in a dark studio. Without something to reflect, metal is black and glass is invisible. */
export function studio(gl, light, warm = '#ffc98a', cool = '#9fd0ff', rig = 'studio') {
  const scene = new T.Scene();
  const lamp = (c, power, w, h, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  scene.background = new T.Color(light ? '#b9c3cf' : '#141a26');
  /* what shiny things reflect. Your own: a list of [colour, power, width, height, x, y, z] */
  const RIGS = {
    studio: [['#fff3e2', light ? 5 : 8, 4, 2, 0, 7, 1], [warm, light ? 3 : 7, 0.9, 6, -7, 3, 2], [cool, light ? 3 : 7, 1.1, 7, 7, 3, -1], ['#ffffff', 4, 6, 0.3, 0, 4, -7], ['#c79cff', light ? 1.5 : 3, 0.5, 5, 4, 1, 7], ['#8fb0d0', light ? 1.5 : 0.8, 9, 2.5, 0, 1.6, 8]],
    softbox: [['#ffffff', light ? 4 : 6, 9, 7, 0, 7, 2], ['#ffffff', 2, 5, 6, -8, 1, 2], ['#ffffff', 1.2, 5, 6, 8, 1, 2]],
    strips: [['#ffffff', 9, 0.35, 9, -6, 1, 4], ['#ffffff', 9, 0.35, 9, 6, 1, 4], [warm, 8, 0.5, 9, -7, 1, -3], [cool, 8, 0.5, 9, 7, 1, -3], ['#ffffff', 6, 8, 0.25, 0, 6, 0]],
    dusk: [[warm, light ? 5 : 9, 14, 1.2, -5, 0.6, -6], [cool, 1.6, 12, 6, 0, 7, 3], [warm, 4, 1.5, 5, 7, 1, 2]],
    bare: [['#ffffff', 16, 1.6, 1.6, -5, 6, 4]],
  };
  for (const l of Array.isArray(rig) ? rig : (RIGS[rig] ?? RIGS.studio)) lamp(...l);
  const pm = new T.PMREMGenerator(gl);
  const target = pm.fromScene(scene, 0.015);
  pm.dispose();
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return target;
}

/** name: [physical settings, surface: [grain size, colour variation, bump, brushed 0..1]] */
const LOOKS = {
  plastic: [{ roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 }, [26, 0.05, 0.05, 0]],
  candy: [{ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4 }, [6, 0.1, 0.02, 0]],
  rubber: [{ roughness: 0.82 }, [70, 0.1, 0.25, 0]],
  clay: [{ roughness: 0.92, sheen: 0.4, sheenRoughness: 0.6 }, [9, 0.22, 0.5, 0]],
  paper: [{ roughness: 0.88, side: T.DoubleSide }, [60, 0.1, 0.22, 0]],
  velvet: [{ roughness: 1, sheen: 1, sheenRoughness: 0.35 }, [90, 0.22, 0.3, 0]],
  stone: [{ roughness: 0.9 }, [5, 0.5, 0.9, 0]],
  gold: [{ metalness: 1, roughness: 0.3, envMapIntensity: 1.4 }, [18, 0.12, 0.08, 0.35]],
  steel: [{ metalness: 1, roughness: 0.34, envMapIntensity: 1.2 }, [22, 0.1, 0.05, 1]],
  chrome: [{ metalness: 1, roughness: 0.05, envMapIntensity: 1.5 }, [5, 0, 0.02, 0]],
  holo: [{ metalness: 0.4, roughness: 0.16, clearcoat: 1, iridescence: 1, iridescenceIOR: 1.8, envMapIntensity: 1.5 }, [8, 0.1, 0.06, 0]],
  glow: [{ roughness: 0.4 }, [6, 0.25, 0, 0]],
  glass: [{ roughness: 0.04, transmission: 1, thickness: 0.8, ior: 1.32, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3, iridescence: 0.3 }, [5, 0, 0.02, 0]],
};
const DEFAULT_COLOR = { gold: '#eaa93a', steel: '#aab2bd', chrome: '#e8edf4', glass: '#f4faff', paper: '#f4efe4', stone: '#8c8a86', clay: '#d8785a', holo: '#9fb2ff' };

/**
 * The looks of one story: the built-in ones, and what its theme adds or exchanges.
 *   looks: { felt: { from: 'velvet', roughness: 0.95, color: '#c33', surface: [grain size, colour variation, bump, brushed] } }
 *   swap:  { plastic: 'felt' }   everything that would be plastic is felt
 *   looks: { linen: { from: 'paper', image: './linen.jpg', repeat: 2 } }   a real texture from a picture, laid on from all sides
 * pictures: the loaded textures, by the name of the look.
 */
export function lookbook({ looks = {}, swap = {} } = {}, pictures = new Map()) {
  const find = (name, seen = []) => {
    if (seen.includes(name)) { if (LOOKS[name]) return [name, ...LOOKS[name], DEFAULT_COLOR[name]]; throw new Error(`storyworld: the look "${name}" is made from itself.`); }
    const own = looks[name];
    if (!own) { if (!LOOKS[name]) throw new Error(`storyworld: unknown look "${name}". Use one of: ${[...Object.keys(looks), ...Object.keys(LOOKS)].join(', ')}.`); return [name, ...LOOKS[name], DEFAULT_COLOR[name]]; }
    const { from = 'plastic', color, surface, image, repeat, relief, ...settings } = own;
    const [root, s, grain, tone, pic] = find(from, [...seen, name]);
    const map = image && pictures.get(name);
    return [root, { ...s, ...settings }, surface ?? grain, color ?? (map ? '#ffffff' : tone), map ? { map, repeat: repeat ?? 1, relief: relief ?? 1 } : pic];
  };
  const known = (name) => find(swap[name] ?? name);
  return { look: (name = 'plastic', color, extra = {}) => material(known(name), color, extra), hasColor: (name = 'plastic') => known(name)[3] !== undefined };
}

/** A material with a real surface: grain, small dents and colour that is never quite even. All worked out in the shader. */
function material([name, settings, surface, own, pic], color, extra) {
  const c = new T.Color(color ?? own ?? '#ffffff');
  const mat = new T.MeshPhysicalMaterial({ color: c, ...settings, ...extra });
  if (settings.sheen) mat.sheenColor = c.clone().lerp(new T.Color('#fff'), 0.4);
  if (name === 'glow') { mat.emissive = c.clone(); mat.emissiveIntensity = extra.emissiveIntensity ?? settings.emissiveIntensity ?? 1.6; }
  if (name === 'glass') { mat.attenuationColor = c.clone(); mat.attenuationDistance = 2.5; }
  const u = { uSurf: { value: new T.Vector4(...surface) }, ...(pic ? { uPic: { value: pic.map }, uPicR: { value: new T.Vector2(pic.repeat, pic.relief * 0.02) } } : {}) };
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = patch(s.vertexShader, '#include <common>', `#include <common>\nvarying vec3 vSurf;${pic ? ' varying vec3 vSurfN;' : ''}`);
    s.vertexShader = patch(s.vertexShader, '#include <begin_vertex>', `#include <begin_vertex>\nvSurf = position;${pic ? ' vSurfN = normal;' : ''}`);
    s.fragmentShader = patch(s.fragmentShader, '#include <common>', `#include <common>\nvarying vec3 vSurf; uniform vec4 uSurf; ${NOISE}
      float grainAt(vec3 q){ return mix(vn3(q) * .65 + vn3(q * 2.7) * .35, vn3(q * vec3(.25, 5., 5.)), uSurf.w); }${pic ? `
      varying vec3 vSurfN; uniform sampler2D uPic; uniform vec2 uPicR;
      vec3 picAt(){ vec3 w = pow(abs(normalize(vSurfN)), vec3(4.)); w /= w.x + w.y + w.z; vec3 q = vSurf * uPicR.x; return texture2D(uPic, q.zy).rgb * w.x + texture2D(uPic, q.xz).rgb * w.y + texture2D(uPic, q.xy).rgb * w.z; }` : ''}`);
    s.fragmentShader = patch(s.fragmentShader, '#include <color_fragment>', /* glsl */ `#include <color_fragment>
      float gA = grainAt(vSurf * uSurf.x); diffuseColor.rgb *= 1. + (gA - .5) * 2. * uSurf.y;${pic ? ' vec3 picC = picAt(); diffuseColor.rgb *= picC; float picL = dot(picC, vec3(.3, .59, .11));' : ''}`);
    s.fragmentShader = patch(s.fragmentShader, '#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + (gA - .5) * uSurf.y * 1.2, .02, 1.);');
    s.fragmentShader = patch(s.fragmentShader, '#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
      { float e = .35 / uSurf.x; vec3 q = vSurf * uSurf.x; vec3 dn = vec3(grainAt(q + vec3(.35, 0., 0.)), grainAt(q + vec3(0., .35, 0.)), grainAt(q + vec3(0., 0., .35))) - gA; normal = normalize(normal - dn * uSurf.z); }${pic ? `
      { vec3 X = dFdx(-vViewPosition), Y = dFdy(-vViewPosition), a = cross(Y, normal), b = cross(normal, X); float det = dot(X, a) * (gl_FrontFacing ? 1. : -1.);
        normal = normalize(abs(det) * normal - sign(det) * (dFdx(picL) * a + dFdy(picL) * b) * uPicR.y); }` : ''}`);
  };
  mat.userData.key = pic ? '-pic' : '';
  mat.customProgramCacheKey = () => `sw-surface${mat.userData.key}`;
  return mat;
}

/**
 * A flat picture with a body: its grain catches the light, it bends, waves, and glows a little so it reads in the dark.
 * Works with cut-outs (transparent PNG, SVG) because the edge is alpha tested.
 */
export function makeSheet(map, w, h, time, o = {}) {
  const geo = new T.PlaneGeometry(w, h, 28, 28);
  const u = {
    uT: time, uWave: { value: o.wave ?? 0.025 }, uCurl: { value: new T.Vector2(...(o.curl ?? [0, 0])) }, uPh: { value: w * 3 + h }, uSelf: { value: o.glow ?? 0.12 }, uScan: { value: -9 }, uScanC: { value: new T.Color(o.scan ?? '#3fc0ff') },
  };
  const mat = new T.MeshPhysicalMaterial({
    map, bumpMap: o.bump === 0 ? null : map, bumpScale: o.bump ?? 1.2, roughness: o.rough ?? 0.6, clearcoat: o.coat ?? 0.2, clearcoatRoughness: 0.2,
    alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide, envMapIntensity: 0.75,
  });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = patch(s.vertexShader, '#include <common>', /* glsl */ `#include <common>
      uniform float uT, uWave, uPh; uniform vec2 uCurl;
      float bend(vec2 p){ return uCurl.x * p.x * p.x + uCurl.y * p.y * p.y + uWave * (sin(p.x * 1.9 + p.y * 1.1 + uT * 1.25 + uPh) + .6 * sin(p.y * 2.7 - uT * .9 + uPh * 2.)); }`);
    s.vertexShader = patch(s.vertexShader, '#include <beginnormal_vertex>', 'vec3 objectNormal; { float e = .02, z = bend(position.xy); objectNormal = normalize(vec3(z - bend(position.xy + vec2(e, 0.)), z - bend(position.xy + vec2(0., e)), e)); }');
    s.vertexShader = patch(s.vertexShader, '#include <begin_vertex>', 'vec3 transformed = vec3(position.xy, bend(position.xy));');
    s.fragmentShader = patch(s.fragmentShader, '#include <common>', '#include <common>\nuniform float uSelf, uScan; uniform vec3 uScanC;');
    s.fragmentShader = patch(s.fragmentShader, '#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * uSelf;
      { float q = vMapUv.y - uScan; totalEmissiveRadiance += uScanC * (exp(-q * q * 9000.) * 3. + smoothstep(.2, 0., q) * step(0., q) * .35) * step(-1., uScan); }`);
  };
  mat.customProgramCacheKey = () => 'sw-sheet';
  const mesh = new T.Mesh(geo, mat);
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return { mesh, u, mat };
}
