/** Shared shader code. GLSL ES 3 through three.js (varying / texture2D are translated by three). */

/** Hash, value noise in 2D and 3D, fractal noise. */
export const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float h31(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
}
float vn3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; } return s; }
`;

/**
 * Lets anything in the world be pushed by the liquid the pointer stirs. In a vertex shader:
 *   vec4 clip = projectionMatrix * viewMatrix * vec4(world, 1.);
 *   world += flowWorld(clip) * .2;
 */
export const FLOW = /* glsl */ `
uniform sampler2D uFlow; uniform float uStir, uReach; uniform vec4 uHand; // where the pointer is (x in screen heights), how much of it, and what it does: 0 only stirs, 1 parts, 2 pulls, 3 swirls, -1 nothing
vec2 flowAt(vec4 clip){
  if (clip.w < .05) return vec2(0.);
  vec2 u = clip.xy / clip.w * .5 + .5;
  vec2 e = smoothstep(vec2(-.02), vec2(.03), u) * smoothstep(vec2(-.02), vec2(.03), 1. - u);
  vec2 f = uHand.w < 0. ? vec2(0.) : texture2D(uFlow, u).xy * e.x * e.y * uStir;
  if (uHand.w > .5 && uHand.z > .001) {
    vec2 d = vec2(u.x * projectionMatrix[1][1] / projectionMatrix[0][0], u.y) - uHand.xy; float l = max(length(d), 1e-4), g = exp(-l * l * 22. / (uReach * uReach)) * uHand.z;
    f += uHand.w < 1.5 ? d / l * g * .85 : uHand.w < 2.5 ? -d * g * 9. : vec2(-d.y, d.x) / l * g * .9 * smoothstep(0., .05, l);
  }
  return f;
}
vec3 flowWorld(vec4 clip){
  vec2 f = flowAt(clip);
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  return (right * f.x + up * f.y) * clip.w * 2. / projectionMatrix[1][1];
}
`;

export const FULL = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/** The backdrop: coloured lamps in smoke, and on request rays, a sky with a sun, stars, or bands of light. */
export const BACK = /* glsl */ `
varying vec2 vUv;
uniform vec3 uBase, uA, uB, uLampC;
uniform float uT, uAspect, uLight, uStir, uSmoke, uRays, uSun, uStars, uAurora, uWash, uPaper, uGrid, uHalo, uBands;
uniform vec2 uDrift, uSunP;
uniform sampler2D uFlow, uDye;
uniform vec4 uGlow[2];
${NOISE}
float stars(vec2 p, float k){
  vec2 g = p * k, id = floor(g); float r = h21(id);
  vec2 o = vec2(h21(id + 3.7), h21(id + 9.1)) * .7 + .15;
  float tw = .6 + .4 * sin(uT * (1. + r * 3.) + r * 40.);
  return step(.86, r) * smoothstep(.09 * r, .0, length(fract(g) - o)) * tw;
}
void main(){
  vec2 fl = texture2D(uFlow, vUv).xy * uStir;
  float ink = texture2D(uDye, vUv).r * uStir;
  vec2 p = (vUv - .5) * vec2(uAspect, 1.) + uDrift;
  vec2 pw = p - fl * .10;
  float n = fbm(pw * 1.7 + vec2(uT * .02, -uT * .012));
  float m = fbm(pw * 3.1 - n * 1.4 + 4.);
  float sm = fbm(pw * 2.3 + vec2(n, m) * 2.2 + vec2(-uT * .015, uT * .02));
  // two washes of light, like coloured lamps on a studio wall
  float a = smoothstep(1.15, .0, length((p - vec2(-.62 * uAspect * .7, .12)) * vec2(.85, 1.)));
  float b = smoothstep(1.2, .0, length((p - vec2(.55 * uAspect * .7, .2)) * vec2(.8, 1.)));
  vec3 c = uBase;
  c = mix(c, uA, a * (.45 + n * .75));
  c = mix(c, uB, b * (.35 + m * .9));
  float body = mix(.5, smoothstep(.30, .72, sm), uSmoke);
  if (uLight < .5) { c *= mix(.42, 1.55, body); c += (uA + uB) * .16 * ink * (.4 + body); }
  else { c = mix(c, vec3(1.), body * .28); c = mix(c, uB, ink * .22); }
  // graphic grounds: a clean run of two colours, flat paper, a drawn grid, flat strips, one big disc behind the subject
  if (uWash > .01) c = mix(c, mix(uB, uA, smoothstep(-.05, 1.05, vUv.y + p.x * .12)) * mix(.8, 1., uLight), uWash);
  if (uBands > .01) {
    float y = vUv.y + (vn(vec2(p.x * 1.1 + 3., floor(vUv.y * 7.) * 5.)) - .5) * .16, k = clamp(floor(y * 7.) / 6., 0., 1.);
    c = mix(c, mix(uB, uA, k) * mix(.35 + .65 * k, 1., uLight), uBands);
  }
  if (uPaper > .01) { float f = vn(vUv * vec2(uAspect, 1.) * 420.) * .5 + vn(vUv * vec2(uAspect * 90., 700.)) * .5; c = mix(c, mix(uBase, uA, .10) * (.965 + .07 * f), uPaper); }
  if (uHalo > .01) {
    vec2 q = (vUv - uSunP) * vec2(uAspect, 1.); float d = length(q + fl * .03), e = fwidth(d);
    c = mix(c, mix(uB, uLampC, .15) * mix(1.15, 1., uLight), smoothstep(.30 + e, .30 - e, d) * uHalo);
  }
  if (uGrid > .01) {
    vec2 q = (vUv - .5) * vec2(uAspect, 1.) * 16. + uDrift * 22. - fl * 1.2, w = fwidth(q);
    vec2 f1 = abs(fract(q - .5) - .5) / w, f5 = abs(fract(q / 5. - .5) - .5) / w * 5.;
    float g = max((1. - smoothstep(.4, 1.3, min(f1.x, f1.y))) * .28, (1. - smoothstep(.6, 1.7, min(f5.x, f5.y))) * .6);
    c = mix(c, mix(uB, vec3(1.), .25 * (1. - uLight)), g * uGrid * .55);
  }
  // light carried by things in the scene: the head of the thread, a glowing prop
  for (int i = 0; i < 2; i++) {
    float d = length((vUv - uGlow[i].xy) * vec2(uAspect, 1.));
    float g = (exp(-d * 3.1) * .55 + exp(-d * 9.) * .5) * uGlow[i].z * (.35 + 1.1 * body);
    c += uLampC * g * (uLight > .5 ? .05 : .30) * (1. - uSun * .75);
  }
  if (uStars > .01) {
    vec2 q = p * .8 + fl * .02;
    float s = stars(q, 13.) + stars(q * 1.3 + 7., 24.) * .8 + stars(q * 1.7 + 21., 46.) * .5;
    float band = smoothstep(.55, .0, abs(p.y * .8 + p.x * .35 - .1 + (n - .5) * .5));
    c += uLight > .5 ? vec3(0.) : (vec3(1.6, 1.7, 1.9) * s * (.5 + band) + mix(uA, uB, m) * band * sm * .35) * uStars;
  }
  if (uAurora > .01) {
    float x = p.x * 1.3 + n * .8, w = .0;
    for (int i = 0; i < 3; i++) {
      float k = float(i), y0 = .02 + k * .13 + .12 * sin(x * (1.6 + k * .5) + uT * (.10 + k * .04) + k * 2.);
      float d = p.y - y0; float ray = .55 + .45 * vn(vec2(x * (9. + k * 4.) + uT * .2, k));
      w += smoothstep(.0, .03, d) * exp(-max(d, 0.) * (4.5 + k)) * ray;
    }
    c = uLight > .5 ? mix(c, mix(uA, uB, clamp(p.y + .4, 0., 1.)), min(w, 1.) * .35 * uAurora) : c + mix(uA, uB, clamp(p.y * 1.4 + .35, 0., 1.)) * w * 1.1 * uAurora;
  }
  if (uSun > .0) {
    float y = vUv.y - uSunP.y;
    vec3 sky = mix(uB, uA, smoothstep(-.05, .42, y));
    sky = mix(sky, uBase, smoothstep(.3, 1.1, y));
    float cl = smoothstep(.45, .8, fbm(vec2(p.x * 1.6 + uT * .006, y * 7.) + 3.));
    sky = mix(sky, uB * 1.25, cl * .4 * smoothstep(.55, .0, y));
    float d = length((vUv - uSunP) * vec2(uAspect, 1.));
    sky += mix(uLampC, vec3(1.), .3) * (exp(-d * 4.5) * .6 + smoothstep(.062, .05, d) * 2.2 * (1. - uLight * .5));
    c = mix(c, sky, smoothstep(.0, .55, uSun));
  }
  if (uRays > .01) {
    vec2 q = p - vec2(.12, .95);
    float an = atan(q.x, -q.y);
    float r = vn(vec2(an * 9. + uT * .08, 1.)) * vn(vec2(an * 21. - uT * .12, 4.));
    c += mix(mix(uA, vec3(.6, .8, 1.), .4), vec3(.5), uLight) * r * smoothstep(1.7, .1, length(q)) * uRays * (uLight > .5 ? .25 : .7);
  }
  float v = smoothstep(1.25, .25, length(p * vec2(.75, 1.)));
  c *= mix(mix(.22, .9, uLight), 1., max(v, uSun * .8));
  gl_FragColor = vec4(c, 1.);
}`;

/** Glow: a dual filter, down six halves and back up. */
export const DOWN = /* glsl */ `
varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uPx;
void main(){
  vec2 h = uPx; vec4 s = texture2D(uMap, vUv) * 4.;
  s += texture2D(uMap, vUv - h) + texture2D(uMap, vUv + h);
  s += texture2D(uMap, vUv + vec2(h.x, -h.y)) + texture2D(uMap, vUv - vec2(h.x, -h.y));
  gl_FragColor = min(max(s / 8., 0.), vec4(24.));
}`;
export const UP = /* glsl */ `
varying vec2 vUv; uniform sampler2D uMap, uAdd; uniform vec2 uPx;
void main(){
  vec2 h = uPx;
  vec4 s = texture2D(uMap, vUv + vec2(-h.x * 2., 0.)) + texture2D(uMap, vUv + vec2(h.x * 2., 0.)) + texture2D(uMap, vUv + vec2(0., h.y * 2.)) + texture2D(uMap, vUv - vec2(0., h.y * 2.));
  s += 2. * (texture2D(uMap, vUv + h) + texture2D(uMap, vUv - h) + texture2D(uMap, vUv + vec2(h.x, -h.y)) + texture2D(uMap, vUv - vec2(h.x, -h.y)));
  gl_FragColor = mix(texture2D(uAdd, vUv), s / 12., .62);
}`;

/** Drawn once: finger marks, scratches and dust on the glass in front of the world. Light catches them. */
export const SMUDGE = /* glsl */ `
varying vec2 vUv; ${NOISE}
float fingerprint(vec2 p, float a, float s){
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p / s; p.y *= .72;
  float w = fbm(p * 2.2 + a * 9.) * 1.5, r = length(p + vec2(0., .18));
  float l = .5 + .5 * sin(r * 30. + w * 5. + atan(p.x, p.y + .2) * .6);
  return l * smoothstep(1., .62, length(p)) * smoothstep(.22, .55, fbm(p * 3. + a * 3.));
}
void main(){
  vec2 p = vUv * vec2(16., 9.) / 9.; float s = 0., sc = 0.;
  for (int i = 0; i < 12; i++) {
    float k = float(i); vec2 c = vec2(h21(vec2(k, 1.3)) * 1.78, h21(vec2(k, 7.1)));
    s += fingerprint(p - c, (h21(vec2(k, 3.)) - .5) * 1.6, .075 + .05 * h21(vec2(k, 5.))) * (.35 + .65 * h21(vec2(k, 9.)));
  }
  for (int i = 0; i < 16; i++) {
    float k = float(i) + 50.; vec2 c = vec2(h21(vec2(k, 1.)) * 1.78, h21(vec2(k, 2.))); float a = h21(vec2(k, 3.)) * 3.14;
    vec2 q = p - c; q = vec2(q.x * cos(a) + q.y * sin(a), -q.x * sin(a) + q.y * cos(a)); q.y += q.x * q.x * .5;
    sc += smoothstep(.0011, .0, abs(q.y)) * smoothstep(.13 + .1 * h21(vec2(k, 6.)), .0, abs(q.x));
  }
  vec2 g = p * 70., id = floor(g);
  float du = step(.93, h21(id)) * smoothstep(.22, .0, length(fract(g) - .5 - (vec2(h21(id + 3.), h21(id + 5.)) - .5) * .5));
  gl_FragColor = vec4(s * .7, sc, du, fbm(p * 2.4 + 7.));
}`;

/** The last step: world, liquid, focus, glow, glass, tone, grain, and the words that the liquid bends. */
export const FINAL = /* glsl */ `
varying vec2 vUv;
uniform sampler2D uMap, uDepth, uSoft, uBloom, uSmudge, uFlow, uDye, uWords;
uniform float uStir, uNear, uFar, uFocus, uBlur, uGlowAmt, uT, uAspect, uLight, uDirt, uVel, uGrain, uDot, uWOn, uVig, uDuo, uFade, uKind, uCell, uAmt;
uniform vec4 uGrade; // exposure, contrast, saturation, warmth
uniform vec3 uDuoA, uDuoB, uKeepC; uniform float uKeep;
uniform vec2 uPx;
uniform float uTextA;
uniform sampler2D uMaskMap; uniform vec4 uMask, uMaskAt, uMaskPin; uniform vec3 uMaskC; uniform vec4 uTorch; uniform float uTorchHow;
uniform vec3 uWInk, uWDim, uBg, uTint;
uniform vec4 uWBox, uText, uShade; // uText: the box of the words (centre, half size). uShade: how dark the ground behind the words is, at the left, right, top and bottom
${NOISE}
vec2 wordAt(vec2 u){ vec2 q = (u - uWBox.xy) / uWBox.zw; vec2 k = step(0., q) * step(q, vec2(1.)); return texture2D(uWords, q).rg * k.x * k.y; }
float zAt(vec2 u){ float d = texture2D(uDepth, u).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
vec3 tone(vec3 x){ x = max(x, 0.); return clamp(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0., 1.); }
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
float bayer8(vec2 a){ return bayer2(a * .25) * .0625 + bayer2(a * .5) * .25 + bayer2(a); }
/* outlines: the raw depth of a flat surface is a straight line on the screen, so only real edges and corners are left */
float edgeAt(vec2 u, float w){ vec2 e = uPx * w; float m = texture2D(uDepth, u).x;
  float d = abs(texture2D(uDepth, u + vec2(e.x, 0.)).x + texture2D(uDepth, u - vec2(e.x, 0.)).x - 2. * m) + abs(texture2D(uDepth, u + vec2(0., e.y)).x + texture2D(uDepth, u - vec2(0., e.y)).x - 2. * m);
  return smoothstep(.0004, .0022, d) * (1. - smoothstep(16., 30., zAt(u))); }
/* one ink as round dots in a turned grid; v is how much of it there is */
float dotsOf(float v, float a, float size){ vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * gl_FragCoord.xy / size; float d = length(fract(q) - .5), r = sqrt(clamp(v, 0., 1.)) * .74, e = .9 / size; return smoothstep(r + e, r - e, d); }
/* how much of the picture a mask leaves open here. uMask: shape, how far it is closed, zoom, window 0..1. uMaskAt: centre, half size in screen heights. uMaskPin: the point of the letters we fly through, their width by height */
float openAt(vec2 u){
  float k = uMask.y; if (k <= 0.) return 1.;
  vec2 p = (u - uMaskAt.xy) * vec2(uAspect, 1.); float e = uPx.y * 1.5, far = length(vec2(uAspect, 1.)) * .56 + length((uMaskAt.xy - .5) * vec2(uAspect, 1.));
  if (uMask.x < 1.5) { float r = (1. - k) * far; return smoothstep(r + e, r - e, length(p)) * step(k, .999); }
  if (uMask.x < 2.5) { float r = (1. - k) * far * 1.42; return smoothstep(r + e, r - e, abs(p.x) + abs(p.y)) * step(k, .999); }
  if (uMask.x < 3.5) { float f = fract(u.y * 9.), w = uPx.y * 9.; return smoothstep(k - w, k + w, f) * step(k, .999); }
  if (uMask.x < 4.5) { float n = max(4., floor(uAspect * 5.)), c = floor(u.x * n), q = clamp(k * 1.7 - h21(vec2(c, 3.)) * .7, 0., 1.); return smoothstep(q - e, q + e, mod(c, 2.) < 1. ? u.y : 1. - u.y) * step(k, .999); }
  if (uMask.x < 5.5) { vec2 g = u * vec2(uAspect, 1.) * 11., c = floor(g), f = abs(fract(g) - .5); float q = clamp(k * 2. - (c.x / uAspect + c.y) / 22., 0., 1.), w = e * 11.; return q <= 0. ? 1. : smoothstep(q - w, q + w, f.x + f.y) * step(k, .999); }
  if (uMask.x < 6.5) { float n = vn(p * 3.1 + 4.) * .55 + vn(p * 8.3) * .3 + vn(p * 23.) * .15, q = mix(.16, .84, k); return k > .999 ? 0. : smoothstep(q - .012, q + .012, n * .8 + .1); }
  /* letters, or the shape of a picture */
  vec2 at = p / (uMaskAt.zw * 2.) + .5; vec2 t = uMaskPin.xy + (at - uMaskPin.xy) / max(uMask.z, 1e-3);
  vec2 dx = dFdx(t), dy = dFdy(t); float w = clamp((abs(dx.x) + abs(dy.x)) * float(textureSize(uMaskMap, 0).x) * .6, .02, .5);
  vec2 inside = step(0., t) * step(t, vec2(1.)); vec2 q = .7 / vec2(textureSize(uMaskMap, 0)); // four looks close together: a smooth edge however far it is enlarged
  float a = (texture2D(uMaskMap, t + q).r + texture2D(uMaskMap, t - q).r + texture2D(uMaskMap, t + vec2(q.x, -q.y)).r + texture2D(uMaskMap, t + vec2(-q.x, q.y)).r) * .25 * inside.x * inside.y;
  return max(smoothstep(.5 - w, .5 + w, a) * uMask.w, smoothstep(k - e, k + e, u.y) * step(k, .999));
}
float side(float x){ return x < .28 ? mix(.62, .38, x / .28) : .38 * (1. - clamp((x - .28) / .26, 0., 1.)); }
float ends(float y){ return .70 * (1. - clamp((y - .20) / .32, 0., 1.)); }
void main(){
  vec2 uv0 = uDot > 0. ? (floor(gl_FragCoord.xy / uDot) + .5) * uDot * uPx : vUv;
  vec4 w = texture2D(uDye, uv0);
  vec2 v = texture2D(uFlow, uv0).xy * uStir; float sp = length(v);
  vec2 e = .9 / vec2(textureSize(uDye, 0));
  vec4 dl = texture2D(uDye, uv0 - vec2(e.x * 2., 0.)), dr = texture2D(uDye, uv0 + vec2(e.x * 2., 0.));
  vec4 db = texture2D(uDye, uv0 - vec2(0., e.y * 2.)), dt = texture2D(uDye, uv0 + vec2(0., e.y * 2.));
  vec2 g = vec2(dr.r - dl.r, dt.r - db.r) * uStir, gf = vec2(dr.b - dl.b, dt.b - db.b) * uStir;
  float ink = w.r * uStir;

  // the picture is seen through the liquid: dragged along with it, bent at its edges, and split into its colours
  vec2 push = -v * .075 * smoothstep(0., .35, ink + sp * .2) - g * .13; push *= .42; push /= 1. + length(push) * 9.;
  vec2 zoom = (uv0 - .5) * -min(uVel, 2.6) * .020 * (1. - uLight * .4);
  vec2 u = clamp(uv0 + push, .001, .999);
  float split = min(1., length(push) * 26.);
  vec3 c = vec3(0.), tw3 = vec3(0.);
  float j0 = h21(uv0 * 771. + fract(uT)) - .5;
  for (int i = 0; i < 9; i++) {
    float k = (float(i) + j0 * .8) / 4. - 1.;
    vec3 q = texture2D(uMap, clamp(u + push * k * .42 + zoom * (k + 1.) + (uv0 - .5) * k * .0022, .001, .999)).rgb;
    vec3 hue = vec3(smoothstep(.1, -1., k) * 1.6 + smoothstep(.75, 1., k) * .35, 1. - smoothstep(0., .62, abs(k)), smoothstep(-.1, 1., k) * 1.6);
    vec3 sw = mix(vec3(1.), hue, max(split, .25));
    c += min(q, vec3(14.)) * sw; tw3 += sw;
  }
  c /= tw3;

  // focus
  float z = zAt(u); float coc = clamp(abs(z - uFocus) / max(z, .3) * uBlur * 1.15 - .06, 0., 1.); if (z < uFocus) coc *= .8;
  vec3 s = vec3(0.); float tw = 0., rr = coc * .011, a0 = h21(uv0 * 917.) * 6.28;
  for (int i = 0; i < 12; i++) {
    float fi = float(i) + .5, r = sqrt(fi / 12.) * rr, a = fi * 2.39996 + a0 * .15;
    vec3 q = texture2D(uSoft, u + vec2(cos(a) / uAspect, sin(a)) * r).rgb; float k = 1. + min(dot(q, vec3(.33)), 6.) * .8;
    s += q * k; tw += k;
  }
  c = mix(c, s / tw, smoothstep(.05, .45, coc));

  // glow
  vec3 bl = texture2D(uBloom, u).rgb;
  c += max(bl - c * .25, 0.) * (uLight > .5 ? .05 : .40) * uGlowAmt; c = mix(c, bl, (uLight > .5 ? .03 : .07) * uGlowAmt);

  // oil on water: thin bands of colour where the film changes thickness
  float th = w.b * uStir * 2.1 + sp * .16 + dot(gf, vec2(.7, -.4)) * 2.;
  vec3 film = .5 + .5 * cos(6.2832 * (th * vec3(1., 1.21, 1.46) + vec3(.02, .35, .66)));
  float ridge = smoothstep(.012, .16, length(g) + length(gf) * .8) * smoothstep(.03, .3, ink + w.b * .5 * uStir) * .45;
  float lb = dot(max(bl, c), vec3(.3, .5, .2));
  if (uLight > .5) c = mix(c, c * (.62 + .62 * film), ridge * .85);
  else {
    c *= 1. - ink * .14 * (1. - min(lb, 1.) * .5);
    vec3 fc = mix(vec3(dot(film, vec3(.34))), film, .72);
    c += fc * fc * ridge * (min(lb, 1.1) * .95 + .022) * (.45 + .55 * smoothstep(.0, .25, lb)); c += film * bl * ink * .08;
  }
  vec3 ln = normalize(vec3(-(g * 3.2 + gf * 2.), .55));
  float gl = pow(max(dot(ln, normalize(vec3(.5, .62, .6))), 0.), 26.) - .0028;
  c += max(gl, 0.) * (lb * .9 + .10) * smoothstep(.02, .2, ink) * (uLight > .5 ? .18 : .38);

  // the glass, wiped clean where the pointer has been
  vec4 sm = texture2D(uSmudge, (uv0 - .5) * vec2(min(1., uAspect * .5625), min(1., 1.7778 / uAspect)) + .5);
  float dirt = (1. - w.g * uStir) * uDirt, lum = dot(bl, vec3(.3, .5, .2));
  c += bl * smoothstep(.10, .55, lum) * sm.r * dirt * (uLight > .5 ? -.05 : .42);
  c += bl * sm.b * dirt * (uLight > .5 ? -.1 : .9);
  c += (bl + .02) * sm.g * uDirt * (uLight > .5 ? -.2 : .7);
  c = mix(c, bl, sm.a * dirt * .10);

  float vg = dot(uv0 - .5, uv0 - .5); c *= 1. - vg * uVig * (uLight > .5 ? .28 : .95);
  c = tone(c * (uLight > .5 ? 1.02 : 1.1)); c = pow(c, vec3(1. / 2.2));

  // the theme's grade: before the ground behind the words, so words stay readable in every style
  c = (c * uGrade.x - .5) * uGrade.y + .5;
  float gy = dot(c, vec3(.299, .587, .114)); 
  { /* less colour, but the one that matters may stay */
    vec3 q = c - gy, w = uKeepC - dot(uKeepC, vec3(.299, .587, .114));
    float same = smoothstep(.86, .96, dot(q, w) / (length(q) * length(w) + 1e-4)) * smoothstep(.07, .2, length(q));
    c = mix(vec3(gy), c, mix(uGrade.z, max(1., uGrade.z), same * uKeep)); }
  c = clamp(c * vec3(1. + uGrade.w * .14, 1. + uGrade.w * .02, 1. - uGrade.w * .16), 0., 1.);
  if (uDuo > 0.) c = mix(c, mix(uDuoA, uDuoB, clamp(gy, 0., 1.)), uDuo);
  c = mix(c, uBg, uFade);
  if (uKind > .5) {
    vec3 was = c; float y = dot(c, vec3(.299, .587, .114));
    if (uKind < 1.5) { // print: three inks, each with its own grid
      vec3 v = uLight > .5 ? 1. - c / max(uBg, .2) : c;
      vec3 m = vec3(dotsOf(v.r, .26, uCell), dotsOf(v.g, 1.31, uCell), dotsOf(v.b, .785, uCell));
      c = uLight > .5 ? uBg * (1. - m * .92) : max(uBg, m * mix(vec3(y), c, .5) * 1.7);
    } else if (uKind < 2.5) { // poster: a few flat tones and an outline
      float n = max(uCell, 2.), q = (floor(y * n) + smoothstep(.35, .65, fract(y * n))) / n; c = clamp(c * (q + .04) / max(y, .04), 0., 1.);
      c = mix(c, uLight > .5 ? uWInk : uBg, edgeAt(u, 1.6) * .85);
    } else if (uKind < 3.5) { // ink: a drawing, with a wash of the colour that was there
      float t = uLight > .5 ? 1. - y : y; vec2 h = gl_FragCoord.xy / uCell;
      float a1 = smoothstep(.16, .0, abs(fract((h.x + h.y) * .5) - .5) - t * .26 + .06) * step(.34, t), a2 = smoothstep(.16, .0, abs(fract((h.x - h.y) * .5) - .5) - t * .2 + .08) * step(.62, t);
      c = mix(uBg, c, .26); c = mix(c, uWInk, max(a1, a2) * .32); c = mix(c, uWInk, edgeAt(u, 1.4) * .95);
    } else { // scan: a glass tube
      float r = fract(gl_FragCoord.y / uCell), x = mod(gl_FragCoord.x / uCell * 3., 3.);
      vec3 tri = vec3(step(x, 1.), step(1., x) * step(x, 2.), step(2., x)); c *= (.62 + .62 * sin(r * 3.1416)) * mix(vec3(1.), tri * 2.1 + .25, .32); c += was * .05;
    }
    c = mix(was, clamp(c, 0., 1.), uAmt);
  }

  if (uDot > 0.) {
    // ordered dither: every cell is either ground or ink, and the ink keeps the colour of the light
    float y = dot(c, vec3(.3, .55, .15)), t = bayer8(gl_FragCoord.xy / uDot) / 1.3125 + .008;
    vec3 hue = c / max(max(c.r, max(c.g, c.b)), .06);
    c = uLight > .5 ? mix(mix(uWInk, c, .35), uBg, step(t, y * 1.05)) : mix(uBg, mix(hue, vec3(1.), .15), step(t, y * 1.15));
  }
  if (uTorch.w > 0.) { // only what the pointer shines on
    float d = length((vUv - uTorch.xy) * vec2(uAspect, 1.)), on = smoothstep(uTorch.z, uTorch.z * .35, d), y = dot(c, vec3(.299, .587, .114));
    vec3 off = uTorchHow < 1.5 ? mix(uBg, c, uLight > .5 ? .22 : .14) : vec3(y) * .92; c = mix(c, off, (1. - on) * uTorch.w);
  }
  float seen = openAt(vUv); c = mix(uMaskC, c, seen);
  float gr = h21(vUv * vec2(1931., 1097.) + fract(uT) * 61.) - .5; c += gr * uGrain * (uLight > .5 ? .7 : 1.);

  // a soft ground behind the words, then the words themselves: carried by the same liquid, split into colours
  float sh = max(max(side(vUv.x) * uShade.x, side(1. - vUv.x) * uShade.y), max(ends(1. - vUv.y) * uShade.z, ends(vUv.y) * uShade.w)) * mix(uTextA * uMaskPin.w, 1., seen); // on a plate only when the words need it
  c = mix(c, uBg, sh);
  // whatever is behind the words, hold its light at a level the ink can be read on. The colour stays.
  vec2 far = max(abs(vUv - uText.xy) - uText.zw, 0.) / mix(vec2(.34, .46), vec2(.30, .15), max(uShade.z, uShade.w)) / (uLight > .5 ? .5 : 1.);
  float hold = (1. - smoothstep(.02, 1., length(far))) * uTextA;
  if (hold > 0.) {
    float L = dot(pow(max(c, 0.), vec3(2.2)), vec3(.2126, .7152, .0722));
    if (uLight > .5) c = mix(c, vec3(1.), hold * clamp((.56 - L) / max(1. - L, .01) * 1.25, 0., .92));
    else { float k = pow(min(1., .075 / max(L, .001)), .4545); c = mix(c, mix(uTint, c * k, .4 + .6 * k), hold); }
  }
  if (uWOn > 0.) {
    float wet = smoothstep(.006, .24, w.b * uStir); vec2 ax = vUv * vec2(uAspect, 1.);
    vec2 wave = vec2(sin(ax.y * 34. + uT * 2.6) + .6 * sin(ax.y * 61. - uT * 3.4 + ax.x * 9.), cos(ax.x * 27. - uT * 2.2) + .6 * sin(ax.x * 49. + uT * 3.1 + ax.y * 13.));
    vec2 wp = -v * .12 * smoothstep(0., .3, ink + sp * .2) - g * .24 + wet * .0075 * wave;
    float wl = length(wp); wp /= 1. + wl * 13.; wp.x /= uAspect; float am = smoothstep(.0005, .02, wl);
    vec3 hd = vec3(0.), tx = vec3(0.), sw = vec3(0.);
    for (int i = 0; i < 9; i++) {
      float k = (float(i) + j0) / 4. - 1.;
      vec3 b = vec3(max(0., 1. - abs(k + .62) * 1.7), max(0., 1. - abs(k) * 1.7), max(0., 1. - abs(k - .62) * 1.7));
      hd += wordAt(vUv + wp * (1. + k * .55)).r * b; tx += wordAt(vUv + wp * (1. + k * .6) * .34).g * b; sw += b;
    }
    vec3 sheen = (film - .5) * am * (uLight > .5 ? .75 : .55);
    c = mix(c, clamp(uWInk + sheen, 0., 1.), pow(clamp(hd / sw, 0., 1.), vec3(1.15)) * uWOn);
    c = mix(c, clamp(uWDim + sheen * .6, 0., 1.), pow(clamp(tx / sw, 0., 1.), vec3(1.35)) * uWOn);
  }
  gl_FragColor = vec4(c, 1.);
}`;
