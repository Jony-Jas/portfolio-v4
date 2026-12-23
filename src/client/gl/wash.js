// Water around the things that float at the end of the beach. It lies over them on a canvas of its own:
// foam along their outline, rings that leave them, and their shadow on the sea.
import { baked, context, program, screen, bindTexture, SCREEN_VERTEX } from './gl.js';
import { FOAM } from './sea.js';

const WASH = `
in vec2 vUv;
out vec4 o;
uniform sampler2D uTex, uMap;   // uMap: how far it is to the outline of a thing
uniform vec2 uView, uMapSize;
uniform float uTime;
uniform int uCount;
uniform vec4 uAt[3];     // where the middle of a thing is, px, then the cosine and sine of its turn
uniform vec4 uPart[3];   // its place on the map: left, top, half width, half height, px
uniform vec3 uFoam, uInk;

float look(int i, vec2 p) {
  vec2 q = p - uAt[i].xy;
  q = vec2(uAt[i].z * q.x + uAt[i].w * q.y, uAt[i].z * q.y - uAt[i].w * q.x);
  if (abs(q.x) > uPart[i].z - 1. || abs(q.y) > uPart[i].w - 1.) return 99.;
  return (texture(uMap, (uPart[i].xy + uPart[i].zw + q) / uMapSize).r * 255. - 128.) * .5;
}

void main() {
  vec2 p = vec2(vUv.x, 1. - vUv.y) * uView;
  float t = uTime, near = 99., under = 99.;
  for (int i = 0; i < uCount; i++) {
    near = min(near, look(i, p));
    under = min(under, look(i, p - vec2(9., 13.)));
  }
  if (near > 60. && under > 8.) { o = vec4(0.); return; }

  vec4 wob = texture(uTex, p / 230. + vec2(t * .011, -t * .016));
  vec4 lace = texture(uTex, p / 150. + vec2(-t * .013, t * .009));
  vec4 web = texture(uTex, p / 300. + vec2(t * .006, -t * .008));
  float breath = sin(t * .85 + p.x * .012) + .45 * sin(t * 1.9 - p.x * .021 + p.y * .03);
  float d = near - breath * .8 - (wob.b - .5) * 5.;

  // the shadow on the sea
  float shade = smoothstep(7., -9., under) * smoothstep(-2., 1., near) * .30;
  vec4 c = vec4(uInk * .5 * shade, shade);   // premultiplied

  // a broken line of foam, lace that trails off, and slow rings
  float lap = smoothstep(.30, .66, lace.b * .7 + web.b * .5 - .06);
  float line_ = smoothstep(1.2 + lap * 3.4, .2, abs(d - .6)) * mix(.30, 1., lap);
  float froth = smoothstep(.40, .06, web.r + (wob.b - .5) * .3) * smoothstep(7. + lap * 19., 0., max(d, 0.)) * lap;
  float ring = smoothstep(.80, 1., sin(near * .30 - t * 1.5 + (wob.b - .5) * 7.)) * smoothstep(56., 8., near) * smoothstep(5., 12., near) * smoothstep(.3, .6, lace.b);
  float foam = max(max(line_ * .95, froth * .82), ring * .34) * smoothstep(-3.2, -1.2, d);
  o = c * (1. - foam) + vec4(uFoam, 1.) * foam;
}`;

export function createWash(canvas, colors) {
  const gl = context(canvas, { alpha: true });
  if (!gl) return null;
  const drawScreen = screen(gl);
  const noise = baked(gl, 512, FOAM, drawScreen);
  const pass = program(gl, SCREEN_VERTEX, WASH, { a: 0 });

  const map = gl.createTexture();
  let mapSize = [1, 1];
  let view = [1, 1];
  const [at, part] = [new Float32Array(12), new Float32Array(12)];

  // Its programs compile while someone walks. A graphics card that does not take them leaves the wood without foam.
  let state = 'compiling';
  function open() {
    if (state === 'compiling' && noise.done && pass.done) {
      try {
        noise.paint();
        state = pass.u && 'open';
      } catch (error) {
        console.warn('The water around the wood could not be drawn.', error);
        state = 'broken';
      }
    }
    return state === 'open';
  }

  return {
    resize(width, height, dpr) {
      view = [width, height];
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    },
    /** One picture with a part for every thing, see parts/adrift.js. */
    chart(pixels, width, height) {
      mapSize = [width, height];
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, width, height, 0, gl.RED, gl.UNSIGNED_BYTE, pixels);
      for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value);
    },
    /** things: [{ x, y, turn, part: [left, top, half width, half height] }] */
    render(things, time) {
      if (!open()) return;
      things.forEach((s, i) => {
        const a = (s.turn * Math.PI) / 180;
        at.set([s.x, s.y, Math.cos(a), Math.sin(a)], i * 4);
        part.set(s.part, i * 4);
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      const { p, u } = pass;
      gl.useProgram(p);
      bindTexture(gl, 0, noise.texture, u.uTex);
      bindTexture(gl, 1, map, u.uMap);
      gl.uniform2fv(u.uView, view);
      gl.uniform2fv(u.uMapSize, mapSize);
      gl.uniform1f(u.uTime, time);
      gl.uniform1i(u.uCount, things.length);
      gl.uniform4fv(u.uAt, at);
      gl.uniform4fv(u.uPart, part);
      gl.uniform3fv(u.uFoam, colors.foam);
      gl.uniform3fv(u.uInk, colors.ink);
      drawScreen();
    },
  };
}
