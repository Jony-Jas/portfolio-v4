// GLSL shared by the sand and the sea.

/** Tileable value noise, hashes and cells. Everything repeats every `period` lattice units. */
export const NOISE = `
float hash12(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
vec2 hash22(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  q += dot(q, q.yzx + 33.33);
  return fract((q.xx + q.yz) * q.zy);
}
float tnoise(vec2 p, float period) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  vec2 a = mod(i, period), b = mod(i + 1., period);
  return mix(mix(hash12(a), hash12(vec2(b.x, a.y)), f.x),
             mix(hash12(vec2(a.x, b.y)), hash12(b), f.x), f.y);
}
float tfbm(vec2 p, float period, int octaves) {
  float s = 0., a = .5, n = 0.;
  for (int i = 0; i < octaves; i++) {
    s += a * tnoise(p + float(i) * 17., period);
    n += a;
    p *= 2.; period *= 2.; a *= .5;
  }
  return s / n;
}
// x: distance to the nearest cell, y: distance to the border between cells
vec2 tcells(vec2 p, float period) {
  vec2 i = floor(p), f = fract(p);
  vec2 near = vec2(0.), toNear = vec2(0.);
  float best = 8.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 g = vec2(float(x), float(y));
    vec2 r = g + hash22(mod(i + g, period)) - f;
    float d = dot(r, r);
    if (d < best) { best = d; near = g; toNear = r; }
  }
  float edge = 8.;
  for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) {
    vec2 g = near + vec2(float(x), float(y));
    vec2 r = g + hash22(mod(i + g, period)) - f;
    if (dot(toNear - r, toNear - r) > 1e-5) edge = min(edge, dot(.5 * (toNear + r), normalize(r - toNear)));
  }
  return vec2(sqrt(best), edge);
}`;

/**
 * The waterline. Both canvases use this so the wet sand sits exactly where the water has been.
 * A shore is an origin, a direction that points out to sea, and a slow undulation along it.
 * Returns: x = distance out to sea from the resting waterline (px), y = position along the shore (px).
 */
export const SHORE = `
uniform vec2 uShoreO;      // a point on the resting waterline, px
uniform vec2 uShoreN;      // unit vector that points out to sea
uniform vec4 uShoreWave;   // amplitude 1, length 1, amplitude 2, length 2
uniform vec2 uShorePhase;
vec2 shore(vec2 p) {
  vec2 q = p - uShoreO;
  float along = dot(q, vec2(-uShoreN.y, uShoreN.x));
  float out_ = dot(q, uShoreN);
  float bend = uShoreWave.x * sin(along / uShoreWave.y * 6.2832 + uShorePhase.x)
             + uShoreWave.z * sin(along / uShoreWave.w * 6.2832 + uShorePhase.y);
  return vec2(out_ - bend, along);
}`;
