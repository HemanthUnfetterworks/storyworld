# Going further

The data file is the floor, not the ceiling. The beat that carries the story deserves something no list of props can give. Make **one** great scene before you make three good ones.

## Your own scene in a beat

```js
{
  title: 'Every request finds its way.',
  world: { smoke: 0.4, stars: 1 },
  async build({ T, look, group, palette, small }) {
    this.bars = Array.from({ length: small ? 40 : 80 }, (_, i) => {
      const bar = new T.Mesh(new T.BoxGeometry(0.07, 1, 0.07), look('glow', palette.colors[i % 3]));
      const a = (i / (small ? 40 : 80)) * Math.PI * 2;
      bar.position.set(Math.cos(a) * 1.7, 0, Math.sin(a) * 1.7);
      group.add(bar);
      return bar;
    });
  },
  step({ group, t, d, enter, exit, hand }) {
    this.bars.forEach((b, i) => { b.scale.y = enter * (1 - exit) * (1 + 0.8 * Math.sin(t * 2 + i * 0.4)) + 0.001; });
    group.rotation.y = d * 0.8;          // the scroll turns it
  },
}
```

A theme's place can be made the same way: `worlds: { mine: { smoke: 0.4, build(kit) {…}, step(now) {…} } }`.

`build` runs once, `step` every frame from the moment `enter` leaves 0 until `exit` is over. Use both, or your scene pops in and out. `group` sits at the beat's place; the camera looks at its middle. A visible room of about 5 × 4 × 4.

`step` gets everything `build` gets, and:

| | |
|---|---|
| `d` | how far the story is from this beat: -1 to 0 arriving, 0 there, 0 to 1 leaving |
| `s` | position in the whole story: 3.4 is between beats 3 and 4 |
| `enter`, `exit` | 0 to 1, already eased |
| `t`, `dt` | seconds; for things that move by themselves |
| `hand` | the pointer: `on`, `x`, `y` (-1 to 1), `vx`, `vy`, `ray` (a `THREE.Ray`) |
| `calm` | the visitor asked for less motion: leave out what moves by itself |

**Two rules keep it from breaking.** What tells the story comes from `d` or `s`, never from adding up scroll events, so that scrolling back plays it backwards. What only lives comes from `t`.

## Your own prop

The same, but placed, entered and touched like every other prop:

```js
props: [{
  size: 1, enter: 'near', then: [{ open: 1 }],
  build: ({ T, look }) => {
    const box = new T.Group();
    const lid = new T.Mesh(new T.BoxGeometry(1.4, 0.1, 1.4), look('gold'));
    box.add(new T.Mesh(new T.BoxGeometry(1.4, 1, 1.4), look('clay', '#7a4dff')), lid);
    return { object: box, r: 1, step: ({ pose }) => { lid.position.y = 0.55 + (pose.open ?? 0) * 0.8; lid.rotation.z = (pose.open ?? 0) * 0.6; } };
  },
}]
```

Give it with `build` instead of `kind`. Return an `Object3D`, or `{ object, r, step, glow }`: `r` is its size for the pointer, `glow({ pose })` returns 0 to 1. For the numbers a pose can carry use `open`, `on`, `tidy`, `melt`, `scan`, `tilt` or `spin`.

## The kit

| | |
|---|---|
| `T` | three.js |
| `look(name, color, extra)` | a material with real grain (names in `story-file.md`); `extra` goes to `MeshPhysicalMaterial` |
| `sheet(texture, w, h, { curl, wave, glow })` | a bending piece of paper: `.mesh` |
| `texture(path)` | promise of a picture; `canvasTexture(canvas)` for one you drew |
| `prop({ kind: … })` | promise of any built-in prop, to use inside your scene: `.object`, `.step` |
| `fit(object, size)` | centres an object and gives it a size |
| `patch(source, from, to)` | changes a three.js shader and fails loudly if the line is not there |
| `lens.shared` | uniforms for your own shaders: `uT` time, `uFlow` how the liquid moves, `uDye`, `uLight` 0 dark or 1 light |
| `palette`, `small`, `calm`, `time`, `cam`, `scene`, `gl` | |
| `ss(a, b, x)`, `mix(a, b, t)`, `clamp(x)` | smoothstep, blend, 0 to 1 |

## Your own shader that belongs in the world

```js
import { FLOW, NOISE } from './storyworld/glsl.js';

build({ T, group, lens }) {
  const mat = new T.ShaderMaterial({
    uniforms: { ...lens.shared, uD: { value: 0 } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; uniform float uT; ${FLOW}
      void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.);
        w.xyz += flowWorld(projectionMatrix * viewMatrix * w) * .4;   // the pointer pushes it
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec2 vUv; uniform float uT, uD; ${NOISE}
      void main(){ float n = fbm(vUv * 5. + uT * .1); gl_FragColor = vec4(mix(vec3(.02,.05,.4), vec3(.6,.15,.04), n), smoothstep(.5 + uD, .3 + uD, length(vUv - .5))); }`,
  });
  group.add(new T.Mesh(new T.PlaneGeometry(4, 4, 80, 80), mat));
  this.u = mat.uniforms;
},
step({ d }) { this.u.uD.value = Math.max(0, d) * -0.5; }
```

Colours you write are light, before the glow and the tone curve: values above 1 shine. Keep inputs of `pow`, `sqrt` and `normalize` away from zero and below, or black squares appear. `NOISE` has `h21`, `vn` (2D), `vn3` (3D), `fbm`.

## Ideas worth the work

- **The turn as an event.** The knot tightens, holds its breath, then goes. Use a stay beat and drive a scene of yours with `d`.
- **The logo made of the thing.** `dots` with `image: 'logo.png'` from a swarm-like scatter; or your own instances placed by `sample()` in `storyworld/forms.js`.
- **Real data as a landscape.** Heights from a file in the project: commits a week, prices, distances. Say in the text what it shows.
- **Two scales.** A `planet` far behind (`at: [2, 1.4, -6]`) and a small thing close up.
- **Something to press.** `onPress(world)` on the object the story is about: it opens, and `world.go(…)` moves on.
- **A quiet beat.** One object, no drift, no thread, long `d`. Contrast makes the loud beat loud.

Techniques from sites you admire are fair to learn from. Their models, code, words and look are not yours to copy.

## Cost

Budget on a laptop: under 250 draw calls and 500,000 triangles a frame (`window.__storyworld.engine.probe()` has both). Glass, ice and shadows cost most. Use `InstancedMesh` for more than 30 of anything. Free what you make outside `group`; everything inside is freed for you.

## From outside

```js
const world = mount(el, story, { base, wait });   // wait: load 3D only after the first move or scroll
await world.ready;                                  // null if there is no WebGL
world.go(3); world.dispose();
el.addEventListener('storybeat', (e) => console.log(e.detail.index, e.detail.id));
window.__storyworld.engine.jump(2.5);               // the exact middle of a move, for looking
```
