import * as T from 'three';
import { BACK, DOWN, FINAL, FULL, SMUDGE, UP } from './glsl.js';
import { makeFluid } from './fluid.js';

/** Everything between the scene and the screen: backdrop, glow, focus, and a pane of glass with liquid on it. */
export function makeLens(gl, small, near, far) {
  const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, ...o });
  const main = rt({ depthBuffer: true, samples: small ? 2 : 4 });
  main.depthTexture = new T.DepthTexture(4, 4);
  const smoke = rt();
  const downs = Array.from({ length: 6 }, () => rt());
  const ups = Array.from({ length: 5 }, () => rt());
  const smudge = new T.WebGLRenderTarget(small ? 1024 : 1600, small ? 576 : 900, { depthBuffer: false, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });

  /** Uniforms any material may share: { ...lens.shared }. */
  const shared = {
    uT: { value: 0 }, uLight: { value: 0 }, uFlow: { value: null }, uDye: { value: null }, uStir: { value: 1 },
    uHand: { value: new T.Vector4() }, uReach: { value: 1 }, uGlow: { value: [new T.Vector4(), new T.Vector4()] }, uLampC: { value: new T.Color('#ffc46b') }, uPx: { value: 1 }, uAspect: { value: 1 },
  };
  const { uPx: _pointScale, ...screen } = shared;
  const mk = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: FULL, fragmentShader, uniforms, depthTest: false, depthWrite: false });
  const v2 = () => ({ value: new T.Vector2() });
  const num = (value) => ({ value });
  const col = (c = '#000') => ({ value: new T.Color(c) });
  const back = mk(BACK, {
    ...screen, uBase: col(), uA: col(), uB: col(), uSmoke: num(1), uRays: num(0), uSun: num(0), uStars: num(0), uAurora: num(0), uWash: num(0), uPaper: num(0), uGrid: num(0), uHalo: num(0), uBands: num(0),
    uDrift: v2(), uSunP: { value: new T.Vector2(0.68, 0.42) },
  });
  const down = mk(DOWN, { uMap: num(null), uPx: v2() });
  const up = mk(UP, { uMap: num(null), uAdd: num(null), uPx: v2() });
  const fin = mk(FINAL, {
    ...screen, uMap: num(main.texture), uDepth: num(main.depthTexture), uSoft: num(downs[0].texture), uBloom: num(ups[0].texture), uSmudge: num(smudge.texture),
    uNear: num(near), uFar: num(far), uFocus: num(5), uBlur: num(1), uGlowAmt: num(1), uDirt: num(0.6), uVel: num(0), uGrain: num(0.034), uDot: num(0), uPx: v2(), uVig: num(1), uDuo: num(0), uKeep: num(0), uKeepC: col(), uFade: num(0), uKind: num(0), uCell: num(6), uAmt: num(1), uGrade: { value: new T.Vector4(1, 1, 1, 0) }, uDuoA: col(), uDuoB: col('#fff'),
    uMaskMap: num(null), uMask: { value: new T.Vector4(0, 0, 1, 0) }, uMaskAt: { value: new T.Vector4(0.5, 0.5, 0.5, 0.5) }, uMaskPin: { value: new T.Vector4(0.5, 0.5, 1, 1) }, uMaskC: col(), uTorch: { value: new T.Vector4(0.5, 0.5, 0.3, 0) }, uTorchHow: num(0),
    uWords: num(null), uWBox: { value: new T.Vector4(0, 0, 1, 1) }, uWOn: num(0), uWInk: col(), uWDim: col(), uBg: col(), uShade: { value: new T.Vector4(1, 0, 0, 0) }, uText: { value: new T.Vector4(0, 0, 0, 0) }, uTextA: num(0), uTint: col(),
  });

  const quad = new T.Mesh(new T.PlaneGeometry(2, 2));
  const flat = new T.Scene();
  const eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  flat.add(quad);
  const draw = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(flat, eye); };
  const smudgeMat = mk(SMUDGE, {});
  draw(smudgeMat, smudge);
  smudgeMat.dispose();
  const fluid = makeFluid(gl, draw, small);
  shared.uFlow.value = fluid.flow;
  shared.uDye.value = fluid.dye;

  /* the backdrop is part of the scene, so glass and ice bend it too */
  const sky = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, .99999, 1.); }',
    fragmentShader: 'varying vec2 vUv; uniform sampler2D m; void main(){ gl_FragColor = vec4(texture2D(m, vUv).rgb, 1.); }',
    uniforms: { m: { value: smoke.texture } }, depthWrite: false, depthTest: false,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = -10;

  const px = (m, x, y) => m.uniforms.uPx.value.set(x, y);
  return {
    shared, smoke: smoke.texture, back: back.uniforms, fin: fin.uniforms, sky,
    size(aspect) {
      const q = gl.getDrawingBufferSize(new T.Vector2());
      let [w, h] = [q.x, q.y];
      main.setSize(w, h);
      smoke.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2));
      px(fin, 1 / w, 1 / h);
      shared.uAspect.value = aspect;
      shared.uPx.value = h / 400;
      downs.forEach((t, i) => { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); t.setSize(w, h); if (i < 5) ups[i].setSize(w, h); });
      fluid.size(aspect);
    },
    stir(dt, aspect, stirs, burst) {
      fluid.step(Math.min(dt, 0.033), aspect, stirs, burst);
      shared.uFlow.value = fluid.flow;
      shared.uDye.value = fluid.dye;
    },
    draw(scene, camera) {
      draw(back, smoke);
      gl.setRenderTarget(main);
      gl.render(scene, camera);
      let from = main;
      for (const t of downs) { down.uniforms.uMap.value = from.texture; px(down, 0.5 / from.width, 0.5 / from.height); draw(down, t); from = t; }
      for (let i = 4; i >= 0; i--) {
        const low = i === 4 ? downs[5] : ups[i + 1];
        up.uniforms.uMap.value = low.texture;
        up.uniforms.uAdd.value = downs[i].texture;
        px(up, 0.5 / low.width, 0.5 / low.height);
        draw(up, ups[i]);
      }
      draw(fin, null);
    },
    dispose() {
      fluid.dispose();
      for (const t of [main, smoke, smudge, ...downs, ...ups]) t.dispose();
      for (const m of [back, down, up, fin, sky.material]) m.dispose();
      quad.geometry.dispose();
      sky.geometry.dispose();
    },
  };
}
