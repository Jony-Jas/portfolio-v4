// The beach. Every frame that needs it runs two passes:
//   1. relief: stick strokes, footprints and the dents objects make, drawn as height profiles
//   2. light:  grain, sun, shadow, damp sand and seawater standing in the grooves
import { baked, context, program, screen, target, bindTexture, SCREEN_VERTEX } from './gl.js';
import { NOISE, SHORE } from './noise.js';

const GRAIN = `
in vec2 vUv;
out vec4 o;
${NOISE}
float height(vec2 uv) {
  float grain = tnoise(uv * 512., 512.) * .6 + tnoise(uv * 340., 340.) * .4;
  float clump = tfbm(uv * 90., 90., 2);
  float swell = tfbm(uv * 7., 7., 2);
  return grain * .62 + clump * .12 + swell * .42;
}
void main() {
  float e = 1. / 1024.;
  float h = height(vUv);
  vec2 slope = vec2(height(vUv + vec2(e, 0.)) - h, height(vUv + vec2(0., e)) - h);
  float speck = hash12(floor(vUv * 1024.)) * .45 + tnoise(vUv * 512. + 31., 512.) * .55;
  float blotch = tfbm(vUv * 5. + 3., 5., 5);
  o = vec4(slope * 1.1 + .5, speck, blotch);
}`;

// ── strokes ───────────────────────────────────────────────────────────────────────────────
const STROKE_VERTEX = `
in vec2 a;
in vec4 aSeg;   // x0 y0 x1 y1, px inside the drawing
in vec4 aPen;   // half width at each end, time at each end
in float aKind; // reserved, always 0
uniform vec2 uView, uAt;
uniform float uScale;
out vec2 vP;
flat out vec4 vSeg, vPen;
flat out float vKind;
void main() {
  vec2 p0 = aSeg.xy, p1 = aSeg.zw;
  vec2 dir = p1 - p0;
  float len = length(dir);
  dir = len > 1e-4 ? dir / len : vec2(1., 0.);
  float r = max(aPen.x, aPen.y) * 2.2;
  vec2 p = mix(p0, p1, a.x * .5 + .5) + dir * a.x * r + vec2(-dir.y, dir.x) * a.y * r;
  vP = p; vSeg = aSeg; vPen = aPen; vKind = aKind;
  vec2 s = (uAt + p * uScale) / uView * 2. - 1.;
  gl_Position = vec4(s.x, -s.y, 0., 1.);
}`;

const STROKE_FRAGMENT = `
in vec2 vP;
flat in vec4 vSeg, vPen;
flat in float vKind;
uniform float uDrawn, uFill, uDepth;
out vec4 o;
void main() {
  if (uDrawn <= vPen.z || vKind > .5) discard;
  vec2 a = vSeg.xy, b = vSeg.zw;
  float k = clamp((uDrawn - vPen.z) / max(1e-5, vPen.w - vPen.z), 0., 1.);
  vec2 ab = (b - a) * k;
  float along = clamp(dot(vP - a, ab) / max(1e-5, dot(ab, ab)), 0., 1.);
  float half_ = mix(vPen.x, vPen.y, along * k);
  float q = length(vP - a - ab * along) / half_;
  float d = clamp(1. - q / 2.1, 0., 1.);
  float wet = step(vPen.z, uFill) * smoothstep(1.02, .8, q) * step(1e-4, uFill);
  o = vec4(d * uDepth, 0., d > 0. ? half_ / 16. : 0., wet * min(1., (uFill - vPen.z) * 14.));
}`;

// ── prints ────────────────────────────────────────────────────────────────────────────────
const PRINT_VERTEX = `
in vec2 a;
in vec4 aAt;    // x y angle size
in vec4 aWhat;  // kind, strength, seed, born
in vec4 aBox;   // half width, half height, corner, _
uniform vec2 uView, uCam;
uniform float uNow, uLife;
out vec2 vP;
flat out vec4 vWhat, vBox;
flat out float vSize, vStrength;
void main() {
  float kind = aWhat.x;
  vec2 half_ = kind < 1.5 ? vec2(.36, .6) * aAt.w + 10. : kind < 2.5 ? vec2(aAt.w + 5.) : aBox.xy + 16.;
  vec2 p = a * half_;
  float c = cos(aAt.z), s = sin(aAt.z);
  vec2 w = aAt.xy + vec2(c * p.x - s * p.y, s * p.x + c * p.y) - uCam;
  vP = p; vWhat = aWhat; vBox = aBox; vSize = aAt.w;
  vStrength = aWhat.y;
  if (kind > 1.5 && kind < 2.5) vStrength *= 1. - smoothstep(uLife * .35, uLife, uNow - aWhat.w);
  vec2 q = w / uView * 2. - 1.;
  gl_Position = vStrength < .004 ? vec4(2., 2., 0., 1.) : vec4(q.x, -q.y, 0., 1.);
}`;

const PRINT_FRAGMENT = `
in vec2 vP;
flat in vec4 vWhat, vBox;
flat in float vSize, vStrength;
out vec4 o;
float ell(vec2 p, vec2 c, vec2 r, float t) {
  p -= c; float k = cos(t), s = sin(t); p = vec2(k * p.x + s * p.y, -s * p.x + k * p.y);
  float l = length(p / r); return (l - 1.) * min(r.x, r.y);
}
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
// A bare right foot, one unit long, toes up. x: distance to the edge, y: how hard that part presses.
vec2 foot(vec2 p) {
  float heel = ell(p, vec2(.015, .345), vec2(.128, .145), 0.);
  float edge = ell(p, vec2(.072, .10), vec2(.074, .27), -.06);
  float ball = ell(p, vec2(-.012, -.155), vec2(.182, .118), .24);
  float sole = smin(smin(heel, edge, .13), ball, .12);
  float toes = ell(p, vec2(-.122, -.352), vec2(.062, .08), .12);
  toes = min(toes, ell(p, vec2(-.018, -.386), vec2(.041, .056), .05));
  toes = min(toes, ell(p, vec2(.056, -.368), vec2(.036, .048), 0.));
  toes = min(toes, ell(p, vec2(.119, -.330), vec2(.032, .042), -.1));
  toes = min(toes, ell(p, vec2(.170, -.278), vec2(.028, .036), -.2));
  float press = .66 + .34 * smoothstep(.02, -.1, min(heel, ball));
  return toes < sole ? vec2(toes, .85) : vec2(sole, press);
}
float profile(float d, float rim, float wall) {
  return d > 0. ? max(0., .4 - d * .4 / rim) : min(1., .4 - d * .6 / wall);
}
void main() {
  float kind = vWhat.x, d;
  if (kind < 1.5) {
    vec2 p = vP / vSize; if (kind < .5) p.x = -p.x;
    vec2 f = foot(p);
    float v = profile(f.x * vSize, 9., 6.5);
    d = v > .4 ? .4 + (v - .4) * f.y : v;
  } else if (kind < 2.5) {
    d = profile(ell(vP, vec2(0.), vec2(vSize, vSize * .62), 0.), 3.4, 2.6);
  } else if (kind < 3.5) {
    d = profile(ell(vP, vec2(0.), vBox.xy, 0.), 14., 6.);
  } else {
    vec2 q = abs(vP) - vBox.xy + vBox.z;
    d = profile(length(max(q, 0.)) + min(max(q.x, q.y), 0.) - vBox.z, 12., 6.);
  }
  o = vec4(0., d * vStrength, 0., 0.);
}`;

// ── light ─────────────────────────────────────────────────────────────────────────────────
const LIGHT = `
in vec2 vUv;
out vec4 o;
uniform sampler2D uGrain, uRelief;
uniform vec2 uView, uCam;
uniform float uTile, uTime, uWarmth, uGrit;
uniform vec3 uSandA, uSandB, uDamp, uSea, uFoam;
uniform vec4 uWet;        // everything wet 0..1, reach of the waves px, shore on/off, _
uniform vec2 uGlint;
uniform sampler2D uPicture;
uniform vec4 uPictureAt;  // centre and radius px, how much of it shows 0..1
uniform float uPictureLod; // below zero when there is no picture
${SHORE}

float groove(float d) { return smoothstep(.40, .84, d); }
float rim(float d) { return smoothstep(.0, .34, d) * (1. - smoothstep(.36, .58, d)); }
float veil = 1.; // strokes around the portrait fade in with it
float relief(vec2 p) {
  vec2 uv = p / uView;
  vec4 t = texture(uRelief, vec2(uv.x, 1. - uv.y));
  // A wide stroke is dug deeper than a thin one.
  float dig = min(t.b * 2.5, 1.5);
  return (rim(t.r) * 1.7 - groove(t.r) * 5.8) * dig * veil + rim(t.g) * 1.5 - groove(t.g) * 3.9;
}
void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uView;
  vec2 w = p + uCam;
  vec4 g1 = texture(uGrain, w / uTile);
  vec4 g2 = texture(uGrain, mat2(.8, -.6, .6, .8) * w / (uTile * 3.1) + .37);
  vec4 g3 = texture(uGrain, mat2(.6, .8, -.8, .6) * w / (uTile * 11.) + .71);

  vec2 face = (p - uPictureAt.xy) / uPictureAt.z; // 1 is the ring, its rays end before 1.24
  if (length(face) < 1.24) veil = uPictureAt.w;

  // crumbly edges: look the relief up slightly off target
  vec2 crumble = (g1.xy - .5) * 5. + (g2.zw - .5) * 3.4;
  vec2 q = p + crumble;
  float e = 1.1;
  float h = relief(q);
  vec2 slope = vec2(relief(q + vec2(e, 0.)) - h, relief(q + vec2(0., e)) - h) / e;
  vec2 quv = q / uView; quv.y = 1. - quv.y;
  vec4 cut = texture(uRelief, quv);
  float dug = groove(cut.r) * veil, trod = groove(cut.g);
  float heap = max(rim(cut.r) * veil, rim(cut.g) * .8);

  // how wet is it here
  float patchy = g3.a * .65 + g2.a * .35;
  float wet = smoothstep(1. - uWet.x * 1.25, 1.3 - uWet.x * 1.25, patchy + .12) * step(.001, uWet.x);
  if (uWet.z > .5) {
    float sd = shore(p).x;
    wet = max(wet, smoothstep(-uWet.y - 46., -uWet.y + 6., sd + (g2.a - .5) * 70.));
  }
  float damp = max(dug * .92, trod * .42);

  // A picture pressed into the sand. Only its light and shadow are used, so it takes on the colour of this beach.
  vec3 pressed = vec3(1.);
  float inside = 0.;
  if (uPictureLod >= 0.) {
    inside = uPictureAt.w * smoothstep(1., .94, length(face));
    if (inside > 0.) {
      vec3 light = textureLod(uPicture, face * .5 + .5, uPictureLod).rgb / textureLod(uPicture, vec2(.5), 12.).rgb;
      float bright = dot(light, vec3(.3, .59, .11));
      vec3 hue = mix(vec3(1.), light / max(bright, .02), .55);
      // This sand is pale already, so light has little room to rise, and shadows fall towards brown.
      bright = bright > 1. ? 1. + (bright - 1.) * .42 : bright;
      pressed = mix(vec3(1.), pow(vec3(bright * .95), vec3(.9, 1.15, 1.5)) * hue, inside);
    }
  }

  // surface
  float loose = mix(1., .32, wet) * mix(1., .55, damp) * mix(1., .5, inside);
  vec2 n = slope;
  n += (g1.xy - .5) * (uGrit * loose + heap * 1.3);
  n += (g2.xy - .5) * .26 * loose;
  n += (g3.xy - .5) * .34 * mix(1., .6, wet);
  vec3 N = normalize(vec3(-n, 1.));
  vec3 L = normalize(vec3(-.62, -.66, .80));
  float sun = max(dot(N, L), 0.) / L.z;

  // short shadows: is something between here and the sun taller than the ray
  vec2 toSun = normalize(L.xy);
  float block = 0.;
  block = max(block, relief(q + toSun * 3.) - h - 2.6);
  block = max(block, relief(q + toSun * 6.) - h - 5.2);
  float shade = smoothstep(.0, 2.6, block);

  // colour
  vec3 sand = mix(uSandB, uSandA, smoothstep(.22, .74, patchy));
  float speck = g1.z - .5;
  sand *= 1. + speck * .15;
  float rare = fract(g1.z * 57.31 + g1.w * 3.7);
  sand *= rare > .982 ? vec3(.80, .74, .68) : rare < .03 ? vec3(1.1) : vec3(1.);
  sand = mix(sand, sand * uDamp, damp);
  sand = mix(sand, sand * mix(uDamp, vec3(1.), .46), wet * mix(.94, .62, damp));
  sand *= (1. + heap * .07) * pressed;

  // Light bounces around inside a pile of warm grains, so shadows go brown, never grey.
  float lum = 1. + (sun - 1.) * .84;
  vec3 tone = lum < 1. ? mix(vec3(.50, .37, .27), vec3(1.), smoothstep(-.12, 1., lum)) : 1. + (lum - 1.) * vec3(.46, .44, .38);
  tone *= mix(vec3(1.), vec3(.60, .49, .41), shade * .8);
  vec3 lit = sand * tone * mix(vec3(1.), vec3(1.06, .975, .88), uWarmth);

  // wet sand catches the sky
  float sheen = wet * (1. - damp) * (.07 + .22 * smoothstep(.42, .78, g3.a * .7 + g2.a * .3) + .12 * smoothstep(.5, .9, sun - .55));
  lit = mix(lit, vec3(.90, .96, .94), sheen);

  // a few grains flash as you move
  float flash = step(.9935, fract(g1.z * 91.7 + g1.a * 13.3)) * smoothstep(.75, 1., sin(dot(w, vec2(.021, .034)) + uGlint.x) * .5 + .5);
  lit += flash * .42 * (1. - damp) * (1. - shade);

  // seawater standing in the grooves
  float water = cut.a * dug;
  if (water > .003) {
    float ripple = texture(uGrain, w / (uTile * .9) + vec2(uTime * .018, -uTime * .013)).a;
    float ripple2 = texture(uGrain, w / (uTile * .6) - vec2(uTime * .015, uTime * .02)).a;
    vec3 sea = mix(uSea * 1.12, uSea * .72, dug * .7);
    sea += uFoam * smoothstep(.56, .70, ripple * .5 + ripple2 * .5) * .55;
    sea *= 1. - shade * .25;
    lit = mix(lit, sea, water * .94);
  }

  // light falls off away from the sun
  vec2 c = vUv - vec2(.34, .72);
  lit *= 1.035 - dot(c, c) * .17;
  o = vec4(lit, 1.);
}`;

const FLOATS_STROKE = 9;
const FLOATS_PRINT = 12;

export function createSand(canvas, colors) {
  // The last frame is kept, so a hover or a crab track only repaints the few pixels it touches.
  const gl = context(canvas, { preserveDrawingBuffer: true });
  if (!gl) return null;
  const float = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');

  const drawScreen = screen(gl);
  const grain = baked(gl, 1024, GRAIN, drawScreen);
  const strokePass = program(gl, STROKE_VERTEX, STROKE_FRAGMENT, { a: 0, aSeg: 1, aPen: 2, aKind: 3 });
  const printPass = program(gl, PRINT_VERTEX, PRINT_FRAGMENT, { a: 0, aAt: 1, aWhat: 2, aBox: 3 });
  const lightPass = program(gl, SCREEN_VERTEX, LIGHT, { a: 0 });

  let relief = target(gl, 4, 4, { float });
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) relief = target(gl, 4, 4);

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  function instances(floats, layout) {
    const vao = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, corners);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    let offset = 0;
    layout.forEach((size, i) => {
      gl.enableVertexAttribArray(i + 1);
      gl.vertexAttribPointer(i + 1, size, gl.FLOAT, false, floats * 4, offset * 4);
      gl.vertexAttribDivisor(i + 1, 1);
      offset += size;
    });
    gl.bindVertexArray(null);
    return {
      vao,
      count: 0,
      upload(data, usage = gl.STATIC_DRAW) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, usage);
        this.count = data.length / floats;
      },
      draw() {
        if (!this.count) return;
        gl.bindVertexArray(vao);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
      },
      dispose() {
        gl.deleteBuffer(buffer);
        gl.deleteVertexArray(vao);
      },
    };
  }

  let view = [1, 1];
  let dpr = 1;
  let picture = null;

  return {
    gl,
    /** All programs have been compiled, so opening it will not make anyone wait. */
    get ready() { return [grain, strokePass, printPass, lightPass].every((x) => x.done); },
    /** Paints the grain. Throws if the graphics card did not take one of the programs. */
    open() {
      grain.paint();
      [strokePass, printPass, lightPass].forEach((pass) => pass.u);
    },
    /** The picture that can be pressed into the sand: a square image, lit from the top left like everything here. */
    picture(image) {
      picture = { texture: gl.createTexture(), size: image.width };
      gl.bindTexture(gl.TEXTURE_2D, picture.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    /** Strokes of one drawing. `data`: x0 y0 x1 y1 w0 w1 t0 t1 kind, per segment. */
    strokes: () => instances(FLOATS_STROKE, [4, 4, 1]),
    /** Footprints, crab tracks and dents. `data`: x y angle size, kind strength seed born, hw hh r _ */
    prints: () => instances(FLOATS_PRINT, [4, 4, 4]),

    resize(width, height, ratio) {
      view = [width, height];
      dpr = ratio;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      relief.resize(canvas.width, canvas.height);
    },

    /**
     * drawings: [{ strokes, x, y, scale, drawn, fill, depth }] with x and y relative to the canvas
     * prints:   [{ set, cam }] where cam is the world position of the canvas's top-left corner
     * pressed:  { x, y, r, show } where the portrait and its ring lie, x and y relative to the canvas
     * rect:     [x, y, width, height] to repaint only that part, or nothing for the whole canvas
     */
    render({ cam, rect, drawings, prints, pressed, now, life = 6, wet, shore, warmth = 0, time = 0, ripple = time }) {
      if (rect) {
        const x = Math.max(0, Math.floor(rect[0] * dpr));
        const y = Math.max(0, Math.floor(rect[1] * dpr));
        const w = Math.min(canvas.width, Math.ceil((rect[0] + rect[2]) * dpr)) - x;
        const h = Math.min(canvas.height, Math.ceil((rect[1] + rect[3]) * dpr)) - y;
        if (w <= 0 || h <= 0) return;
        gl.enable(gl.SCISSOR_TEST);
        gl.scissor(x, canvas.height - y - h, w, h);
      }
      relief.bind();
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendEquation(gl.MAX);

      if (prints.length) {
        gl.useProgram(printPass.p);
        gl.uniform2fv(printPass.u.uView, view);
        gl.uniform1f(printPass.u.uNow, now);
        gl.uniform1f(printPass.u.uLife, life);
        for (const p of prints) {
          gl.uniform2fv(printPass.u.uCam, p.cam);
          p.set.draw();
        }
      }

      if (drawings.length) {
        const { p, u } = strokePass;
        gl.useProgram(p);
        gl.uniform2fv(u.uView, view);
        for (const d of drawings) {
          gl.uniform2f(u.uAt, d.x, d.y);
          gl.uniform1f(u.uScale, d.scale ?? 1);
          gl.uniform1f(u.uDrawn, d.drawn);
          gl.uniform1f(u.uFill, d.fill ?? 0);
          gl.uniform1f(u.uDepth, d.depth ?? 1);
          d.strokes.draw();
        }
      }
      gl.disable(gl.BLEND);
      gl.blendEquation(gl.FUNC_ADD);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const { p, u } = lightPass;
      gl.useProgram(p);
      bindTexture(gl, 0, grain.texture, u.uGrain);
      bindTexture(gl, 1, relief.texture, u.uRelief);
      bindTexture(gl, 2, (picture || grain).texture, u.uPicture);
      if (pressed) gl.uniform4f(u.uPictureAt, pressed.x, pressed.y, pressed.r, pressed.show);
      else gl.uniform4f(u.uPictureAt, -9999, -9999, 1, 1);
      gl.uniform1f(u.uPictureLod, pressed && picture ? Math.max(0, Math.log2(picture.size / (2 * pressed.r * dpr))) : -1);
      gl.uniform2fv(u.uView, view);
      gl.uniform2fv(u.uCam, cam);
      gl.uniform1f(u.uTile, 1024 / Math.min(2, Math.max(1, dpr)) );
      gl.uniform1f(u.uGrit, dpr > 1.4 ? 1.05 : 0.62);
      gl.uniform1f(u.uTime, ripple);
      gl.uniform1f(u.uWarmth, warmth);
      gl.uniform2f(u.uGlint, cam[1] * 0.012 + time * 0.6, 0);
      gl.uniform3fv(u.uSandA, colors.sandLight);
      gl.uniform3fv(u.uSandB, colors.sandDark);
      gl.uniform3fv(u.uDamp, colors.damp);
      gl.uniform3fv(u.uSea, colors.sea);
      gl.uniform3fv(u.uFoam, colors.foam);
      gl.uniform4f(u.uWet, wet?.all ?? 0, shore?.reach ?? 0, shore ? 1 : 0, 0);
      if (shore) {
        gl.uniform2fv(u.uShoreO, shore.origin);
        gl.uniform2fv(u.uShoreN, shore.normal);
        gl.uniform4fv(u.uShoreWave, shore.wave);
        gl.uniform2fv(u.uShorePhase, shore.phase);
      }
      drawScreen();
      if (rect) gl.disable(gl.SCISSOR_TEST);
    },
  };
}
