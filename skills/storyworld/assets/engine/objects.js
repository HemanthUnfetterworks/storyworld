import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { makeLook } from './materials.js';
import { rng } from './util.js';

/**
 * Small things built from simple shapes: recognisable at a glance, about 2 units tall, nothing to download.
 * Each gets (o, kit) and returns an Object3D. `o.color` is the main colour, `o.look` the material (see materials.js).
 */
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const group = (...parts) => { const g = new T.Group(); g.add(...parts); return g; };
const box = (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
const rod = (r, h, n = 40, r2 = r) => new T.CylinderGeometry(r2, r, h, n);

/** Single shapes for `shape` props and for swarms. All about 1 unit across. */
export const SHAPES = {
  ball: () => new T.SphereGeometry(0.5, 64, 40),
  cube: () => box(0.9, 0.9, 0.9, 0.1),
  slab: () => box(1.4, 0.9, 0.12, 0.06),
  pill: () => new T.CapsuleGeometry(0.28, 0.6, 12, 32),
  coin: () => rod(0.5, 0.1, 64).rotateX(Math.PI / 2),
  disc: () => rod(0.5, 0.16, 64),
  ring: () => new T.TorusGeometry(0.42, 0.13, 28, 80),
  knot: () => new T.TorusKnotGeometry(0.36, 0.12, 200, 24),
  gem: () => new T.OctahedronGeometry(0.55, 0).scale(1, 1.25, 1).toNonIndexed(),
  shard: () => new T.OctahedronGeometry(0.5, 0).scale(0.45, 1.4, 0.35).toNonIndexed(),
  cone: () => new T.ConeGeometry(0.5, 1, 64),
  card: () => box(0.72, 1, 0.03, 0.05),
  paper: () => { const g = new T.PlaneGeometry(0.75, 1, 8, 8); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4 + p.getY(i) * 2) * 0.05); g.computeVertexNormals(); return g; },
  drop: () => new T.LatheGeometry(Array.from({ length: 30 }, (_, i) => { const k = i / 29; return new T.Vector2(Math.sin(k * Math.PI) ** 0.8 * 0.42 * (1 - k * 0.55), k * 1.25 - 0.5); }), 48),
};
const FACETED = new Set(['gem', 'shard']);
export const makeShape = (name, look, color, extra) => {
  if (!SHAPES[name]) throw new Error(`storyworld: unknown shape "${name}". Use one of: ${Object.keys(SHAPES).join(', ')}.`);
  return mesh(SHAPES[name](), makeLook(look, color, FACETED.has(name) ? { flatShading: true, ...extra } : extra));
};

export const OBJECTS = {
  paperplane(o) {
    const v = [0, 0, 1.4, -1, 0.08, -0.9, -0.16, 0, -0.9, 0, 0, 1.4, -0.16, 0, -0.9, 0, -0.42, -0.9, 0, 0, 1.4, 0, -0.42, -0.9, 0.16, 0, -0.9, 0, 0, 1.4, 0.16, 0, -0.9, 1, 0.08, -0.9];
    const g = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(v), 3));
    g.computeVertexNormals();
    return group(mesh(g, makeLook('paper', o.color ?? '#f6f3ea', { flatShading: true })));
  },
  parcel(o, kit) {
    const card = makeLook('clay', o.color ?? '#c99a63', { roughness: 0.85 });
    const tape = makeLook('plastic', o.trim ?? kit.palette.accent);
    return group(mesh(box(1.8, 1.4, 1.4, 0.04), card), mesh(box(0.26, 1.42, 1.42, 0.02), tape), mesh(box(0.7, 0.42, 0.02, 0.01), makeLook('paper'), 0.42, 0.2, 0.71));
  },
  server(o, kit) {
    const body = makeLook(o.look ?? 'steel', o.color ?? '#3a4250');
    const face = makeLook('plastic', '#12161e');
    const g = group(mesh(box(1.5, 2.2, 1.1, 0.08), body));
    const lights = [];
    for (let i = 0; i < 5; i++) {
      const y = 0.82 - i * 0.41;
      g.add(mesh(box(1.32, 0.34, 0.05, 0.03), face, 0, y, 0.55));
      for (let k = 0; k < 3; k++) { const l = mesh(new T.SphereGeometry(0.028, 12, 8), makeLook('glow', k ? '#6ee7a8' : kit.palette.accent, { emissiveIntensity: 3 }), 0.55 - k * 0.1, y, 0.585); l.castShadow = false; lights.push(l); g.add(l); }
      for (let k = 0; k < 9; k++) g.add(mesh(box(0.035, 0.2, 0.02, 0.01), body, -0.56 + k * 0.075, y, 0.58));
    }
    g.userData.step = ({ t }) => lights.forEach((l, i) => { l.material.emissiveIntensity = Math.sin(t * (2 + (i % 5)) + i * 2.4) > -0.3 ? 3 : 0.4; });
    return g;
  },
  key(o) {
    const m = makeLook(o.look ?? 'gold', o.color);
    return group(mesh(new T.TorusGeometry(0.42, 0.13, 24, 64), m, 0, 0.72, 0), mesh(rod(0.1, 1.4), m, 0, -0.35, 0), mesh(box(0.42, 0.14, 0.14, 0.03), m, 0.24, -0.95, 0), mesh(box(0.3, 0.14, 0.14, 0.03), m, 0.18, -0.68, 0));
  },
  lock(o) {
    const m = makeLook(o.look ?? 'gold', o.color);
    const dark = makeLook('plastic', '#15181f');
    const arch = new T.TorusGeometry(0.48, 0.12, 20, 48, Math.PI);
    const bow = group(mesh(arch, makeLook('steel'), 0, 0.5, 0), mesh(rod(0.12, 0.5), makeLook('steel'), -0.48, 0.26, 0), mesh(rod(0.12, 0.5), makeLook('steel'), 0.48, 0.26, 0));
    const g = group(mesh(box(1.5, 1.25, 0.55, 0.16), m, 0, -0.4, 0), mesh(rod(0.14, 0.04).rotateX(Math.PI / 2), dark, 0, -0.32, 0.28), mesh(box(0.1, 0.36, 0.04, 0.02), dark, 0, -0.5, 0.28), bow);
    /* pose value `open`: 0 closed, 1 open */
    g.userData.step = ({ pose }) => { bow.position.set(0, (pose.open ?? 0) * 0.34, 0); bow.rotation.y = (pose.open ?? 0) * 0.7; };
    return g;
  },
  gear(o) {
    const s = new T.Shape();
    const n = o.teeth ?? 12;
    for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * Math.PI * 2; const r = i % 4 < 2 ? 1 : 0.79; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    s.holes.push(new T.Path().absarc(0, 0, 0.34, 0, Math.PI * 2, true));
    const g = group(mesh(new T.ExtrudeGeometry(s, { depth: 0.26, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 48 }).translate(0, 0, -0.13), makeLook(o.look ?? 'steel', o.color)));
    g.userData.step = ({ s: at }) => { g.children[0].rotation.z = at * 2.2 * (o.dir ?? 1); };
    return g;
  },
  bulb(o, kit) {
    const glass = new T.LatheGeometry([[0.001, 1], [0.36, 0.9], [0.6, 0.58], [0.62, 0.3], [0.48, -0.06], [0.3, -0.36], [0.27, -0.52]].map(([x, y]) => new T.Vector2(x, y)), 56);
    glass.computeVertexNormals();
    const wire = makeLook('glow', o.color ?? '#ffcf70', { emissiveIntensity: 4 });
    const g = group(mesh(glass, new T.MeshPhysicalMaterial({ color: '#fff', roughness: 0.03, transparent: true, opacity: 0.22, clearcoat: 1, envMapIntensity: 2, side: T.DoubleSide, depthWrite: false })), mesh(new T.TorusKnotGeometry(0.13, 0.016, 80, 8, 2, 5), wire, 0, 0.3, 0));
    for (let i = 0; i < 4; i++) g.add(mesh(new T.TorusGeometry(0.25, 0.05, 14, 40).rotateX(Math.PI / 2), makeLook('steel'), 0, -0.58 - i * 0.09, 0));
    /* pose value `on`: how bright it burns */
    g.userData.step = ({ pose }) => { wire.emissiveIntensity = 0.1 + (pose.on ?? 1) * 5; };
    g.userData.glow = ({ pose }) => pose.on ?? 1;
    return g;
  },
  book(o, kit) {
    const cover = makeLook(o.look ?? 'clay', o.color ?? kit.palette.accent);
    return group(mesh(box(1.5, 2, 0.08, 0.04), cover, 0, 0, 0.2), mesh(box(1.5, 2, 0.08, 0.04), cover, 0, 0, -0.2), mesh(box(0.08, 2, 0.44, 0.04), cover, -0.72, 0, 0), mesh(box(1.4, 1.88, 0.32, 0.01), makeLook('paper'), 0.02, 0, 0));
  },
  house(o, kit) {
    const wall = makeLook('clay', o.color ?? '#e8dfcf');
    const roof = makeLook('clay', o.trim ?? kit.palette.accent);
    const lit = makeLook('glow', '#ffd58a', { emissiveIntensity: 1.8 });
    const s = new T.Shape([new T.Vector2(-1.05, 0), new T.Vector2(1.05, 0), new T.Vector2(0, 0.78)]);
    return group(mesh(box(1.7, 1.2, 1.3, 0.04), wall, 0, -0.4, 0), mesh(new T.ExtrudeGeometry(s, { depth: 1.5, bevelSize: 0.03, bevelThickness: 0.03 }).translate(0, 0.2, -0.75), roof), mesh(box(0.36, 0.66, 0.06, 0.03), makeLook('clay', '#6b4a35'), -0.38, -0.66, 0.65), mesh(box(0.42, 0.38, 0.06, 0.02), lit, 0.36, -0.36, 0.65), mesh(box(0.2, 0.55, 0.2, 0.02), wall, 0.55, 0.72, 0.1));
  },
  tree(o) {
    const R = rng(o.seed ?? 5);
    const g = group(mesh(rod(0.12, 0.9, 10, 0.08), makeLook('stone', '#6b4b34'), 0, -0.75, 0));
    const leaf = makeLook('clay', o.color ?? '#4f9a5b', { flatShading: true });
    for (let i = 0; i < 7; i++) { const m = mesh(new T.IcosahedronGeometry(0.42 + R() * 0.25, 1), leaf, (R() - 0.5) * 0.9, 0.1 + R() * 0.8, (R() - 0.5) * 0.9); m.rotation.set(R() * 6, R() * 6, 0); g.add(m); }
    return g;
  },
};
