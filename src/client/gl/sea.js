// The sea. A transparent canvas above the page, so water really does wash over whatever is lying there.
import { baked, context, program, screen, bindTexture, SCREEN_VERTEX } from './gl.js';
import { NOISE, SHORE } from './noise.js';

/** r and g: borders of big and small bubbles, b and a: soft and fine noise. */
export const FOAM = `
in vec2 vUv;
out vec4 o;
${NOISE}
void main() {
  vec2 warp = vec2(tfbm(vUv * 6., 6., 3), tfbm(vUv * 6. + 40., 6., 3)) - .5;
  vec2 big = tcells(vUv * 9. + warp * 1.6, 9.);
  vec2 small = tcells(vUv * 26. + warp * 2.4, 26.);
  o = vec4(big.y * 1.6, small.y * 1.6, tfbm(vUv * 7. + 5., 7., 5), tfbm(vUv * 24. + 11., 24., 3));
}`;

/** How far up the beach the water is, 0..1. Fast run up, slow drain. Also used in JS, keep both in step. */
const SWASH = `
float swashShape(float f) {
  return f < .34 ? sin(f / .34 * 1.5708) : .5 + .5 * cos((f - .34) / .66 * 3.14159);
}
float swash(float along, float t) {
  float drift = sin(along * .0031 + t * .11) * .06 + sin(along * .0077 - t * .07) * .03;
  float a = swashShape(fract(t / 7.4 + drift));
  float b = swashShape(fract(t / 7.4 + .47 + drift * 1.4)) * .72;
  return max(a, b);
}`;

export function swash(along, t) {
  const shape = (f) => (f < 0.34 ? Math.sin((f / 0.34) * 1.5708) : 0.5 + 0.5 * Math.cos(((f - 0.34) / 0.66) * Math.PI));
  const fract = (x) => x - Math.floor(x);
  const drift = Math.sin(along * 0.0031 + t * 0.11) * 0.06 + Math.sin(along * 0.0077 - t * 0.07) * 0.03;
  return Math.max(shape(fract(t / 7.4 + drift)), shape(fract(t / 7.4 + 0.47 + drift * 1.4)) * 0.72);
}

const WATER = `
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex;
uniform vec2 uView, uScroll;
uniform float uTime, uReach, uTide, uSurge, uEbb;
uniform vec3 uFilm, uShallow, uMid, uDeep, uFoam;
uniform vec4 uRing[6];     // x, y, age, strength
${SHORE}
${SWASH}

// Swash climbs the beach in rounded lobes that meet in cusps.
float lobes(float along, float seed) {
  float f = along, i = floor(f), best = 9.;
  for (int k = -1; k <= 1; k++) {
    float c = i + float(k);
    float h = fract(sin(c * 127.1 + seed * 311.7) * 43758.5453);
    float d = (f - c - .18 - h * .64) * (1.05 - h * .3);
    best = min(best, d * d - h * .22);
  }
  return -best;
}
float lace(vec2 p, float cover, float scale) {
  vec4 a = texture(uTex, p / scale);
  vec4 b = texture(uTex, p / (scale * .43) + .31);
  float big = smoothstep(cover * .62, cover * .16, a.r + (b.b - .5) * .22);
  float small = smoothstep(cover * .46, cover * .06, b.g + (a.b - .5) * .2);
  return clamp(max(big, small * .72), 0., 1.);
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uView;
  vec2 w = p + uScroll;
  vec2 s = shore(p);
  float t = uTime;

  // the leading edge: swash, slow tongues, and a rougher front when it surges
  vec4 slow = texture(uTex, vec2(s.y / 1150. + t * .004, t * .006 + .2));
  vec4 fine = texture(uTex, w / 420. + vec2(t * .006, -t * .004));
  float lobe = mix(lobes(s.y / 330., 3.), lobes(s.y / 330., 7.), smoothstep(.2, .8, .5 + .5 * sin(t * .21)));
  float tongues = lobe * mix(46., 150., uSurge) + (slow.b - .5) * mix(60., 190., uSurge) + (fine.a - .5) * mix(16., 46., uSurge);
  float x = s.x + uReach * swash(s.y, t) + uTide + tongues;

  float trail = uEbb * smoothstep(-300., 0., x);
  if (x < -18. && trail < .004) { o = vec4(0.); return; }

  vec2 flow = vec2(-uShoreN.y, uShoreN.x) * sin(t * .3) * 5. - uShoreN * (uReach * swash(s.y, t) + uTide) * .55;

  // body of water
  float depth = max(x, 0.);
  float far = mix(1., .52, uSurge);
  vec3 c = mix(uFilm, uShallow, smoothstep(0., 74., depth));
  c = mix(c, uMid, smoothstep(56., 210., depth * far));
  c = mix(c, uDeep, smoothstep(190., 760., depth * far));
  float alpha = mix(.30, .74, smoothstep(0., 64., depth));
  alpha = mix(alpha, .94, smoothstep(50., 170., depth));
  alpha = mix(alpha, 1., smoothstep(150., 300., depth));

  // light through the surface
  vec2 wob = (vec2(fine.b, texture(uTex, w / 380. - vec2(t * .008, t * .005)).b) - .5) * 46.;
  float net1 = texture(uTex, (w + wob) / 540. + vec2(t * .009, t * .006)).r;
  float net2 = texture(uTex, (w * mat2(.8, -.6, .6, .8) - wob) / 610. - vec2(t * .008, -t * .007)).r;
  float net = min(net1, net2);
  float caustic = smoothstep(.17, .0, net) * .8 + smoothstep(.34, .0, net) * .35;
  float body = smoothstep(18., 120., depth);
  c = mix(c, vec3(.88, 1., .94), caustic * mix(.24, .30, uSurge) * body * mix(1., .5, smoothstep(300., 900., depth)));

  // slow swell, parallel to the shore
  float swell = sin(depth * .021 - t * .9 + (slow.b - .5) * 9. + (fine.b - .5) * 5.);
  c *= 1. + swell * .035 * body;
  c += smoothstep(.86, 1., swell) * .045 * smoothstep(110., 260., depth);

  // breakers behind the front, each with its own lip of foam
  float foam = 0.;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float gap = mix(112. + fi * 118., 150. + fi * 230., uSurge);
    float sway = sin(t * (.42 - fi * .07) + s.y * .0042 + fi * 2.1) * mix(24., 46., uSurge);
    float bx = x - gap - sway - (slow.b - .5) * (60. + fi * 90.) - (fine.a - .5) * 26.;
    float lip = smoothstep(-2.5, 0., bx) * smoothstep(mix(9., 20., uSurge), 0., bx);
    float back = smoothstep(0., 3., bx) * smoothstep(mix(58., 150., uSurge), 0., bx);
    float strength = mix(.82 - fi * .2, .95 - fi * .14, uSurge);
    foam = max(foam, lip * strength);
    foam = max(foam, back * lace(w + flow, mix(.30, .52, back), 330.) * strength * .85);
    c = mix(c, c * .90, smoothstep(-26., -1., bx) * step(bx, 0.) * .8 * step(0., x));   // the breaker's shadow
  }

  // the front itself
  float lip = smoothstep(0., 2.2, x) * smoothstep(mix(8., 26., uSurge) + fine.a * 12., 1., x);
  float reachFoam = mix(96., 330., uSurge);
  float behind = smoothstep(0., 3., x) * smoothstep(reachFoam, 0., x);
  foam = max(foam, lip * .97);
  foam = max(foam, lace(w + flow, mix(.16, mix(.62, .80, uSurge), behind * behind), 300.) * behind * .95);

  // rings around whoever is in the water
  for (int i = 0; i < 6; i++) {
    vec4 r = uRing[i];
    if (r.w <= .001) continue;
    float d = length(p - r.xy) - r.z * 62.;
    float k = r.w * (1. - r.z * .5);
    foam = max(foam, smoothstep(3.2, .4, abs(d)) * k * .7 * step(0., x));
  }

  // glitter
  float g = texture(uTex, w / vec2(520., 210.) + vec2(t * .021, t * .013)).a * texture(uTex, w / vec2(430., 180.) - vec2(t * .017, -t * .019)).a;
  c = mix(c, uFoam, smoothstep(.40, .52, g) * .5 * smoothstep(140., 420., depth));

  c = mix(c, uFoam, foam);
  alpha = max(alpha, foam * .98) * smoothstep(-.4, 1.2, x);

  // the edge has thickness, so it throws a little shade on the sand
  float shade = smoothstep(-16., 0., x) * step(x, .0) * .26;
  // and it leaves foam behind when it drains
  float left_ = trail * lace(w * vec2(1., 1.) + uShoreN * 9., .34, 280.) * step(x, 0.) * .74;

  vec3 rgb_ = c * alpha;
  float outA = alpha;
  rgb_ = mix(rgb_, vec3(.23, .15, .07) * shade, step(x, 0.));
  outA = mix(outA, shade, step(x, 0.));
  rgb_ = rgb_ * (1. - left_) + uFoam * left_;
  outA = outA * (1. - left_) + left_;
  o = vec4(rgb_, outA);
}`;

export function createSea(canvas, colors) {
  const gl = context(canvas, { alpha: true });
  if (!gl) return null;
  const drawScreen = screen(gl);
  const foam = baked(gl, 1024, FOAM, drawScreen);
  const waterPass = program(gl, SCREEN_VERTEX, WATER, { a: 0 });

  let view = [1, 1];
  const rings = new Float32Array(24);

  return {
    gl,
    rings,
    get ready() { return foam.done && waterPass.done; },
    open() {
      foam.paint();
      return waterPass.u;
    },
    resize(width, height, ratio) {
      view = [width, height];
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    },
    clear() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    /** tide: px the waterline has moved up the beach; surge and ebb: 0..1 character of the water */
    render({ shore, time, tide = 0, surge = 0, ebb = 0, scroll = [0, 0] }) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const { p, u } = waterPass;
      gl.useProgram(p);
      bindTexture(gl, 0, foam.texture, u.uTex);
      gl.uniform2fv(u.uView, view);
      gl.uniform2fv(u.uScroll, scroll);
      gl.uniform1f(u.uTime, time);
      gl.uniform1f(u.uReach, shore.reach);
      gl.uniform1f(u.uTide, tide);
      gl.uniform1f(u.uSurge, surge);
      gl.uniform1f(u.uEbb, ebb);
      gl.uniform2fv(u.uShoreO, shore.origin);
      gl.uniform2fv(u.uShoreN, shore.normal);
      gl.uniform4fv(u.uShoreWave, shore.wave);
      gl.uniform2fv(u.uShorePhase, shore.phase);
      gl.uniform3fv(u.uFilm, colors.film);
      gl.uniform3fv(u.uShallow, colors.shallow);
      gl.uniform3fv(u.uMid, colors.mid);
      gl.uniform3fv(u.uDeep, colors.deep);
      gl.uniform3fv(u.uFoam, colors.foam);
      gl.uniform4fv(u.uRing, rings);
      drawScreen();
    },
  };
}
