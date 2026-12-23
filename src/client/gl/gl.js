// A very small WebGL2 toolkit: just what the sand and the sea need.

export function context(canvas, options = {}) {
  return canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    powerPreference: 'high-performance',
    ...options,
  });
}

/** What went wrong in a shader, with the lines around it. */
function complain(gl, s, source) {
  const log = gl.getShaderInfoLog(s) || '';
  const line = +(log.match(/ERROR: \d+:(\d+)/) || [])[1];
  const near = source.split('\n').slice(Math.max(0, line - 3), line + 2).join('\n');
  throw new Error(`Shader did not compile: ${log}\n${near}`);
}

/**
 * Starts compiling a program and comes back at once. `done` tells whether it is finished without waiting for it.
 * `u` holds the uniform locations; asking for it too early waits, so look at `done` first.
 */
export function program(gl, vertex, fragment, attributes = {}) {
  const later = gl.getExtension('KHR_parallel_shader_compile');
  const p = gl.createProgram();
  const parts = [[gl.VERTEX_SHADER, `#version 300 es\n${vertex}`], [gl.FRAGMENT_SHADER, `#version 300 es\nprecision highp float;\n${fragment}`]].map(([type, source]) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    gl.attachShader(p, s);
    return [s, source];
  });
  for (const [name, index] of Object.entries(attributes)) gl.bindAttribLocation(p, index, name);
  gl.linkProgram(p);

  let locations = null;
  function check() {
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      for (const [s, source] of parts) if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) complain(gl, s, source);
      throw new Error(gl.getProgramInfoLog(p));
    }
    const u = {};
    const count = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const { name } = gl.getActiveUniform(p, i);
      u[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return u;
  }
  return {
    p,
    get u() { return (locations ??= check()); },
    get done() { return !later || !!locations || gl.getProgramParameter(p, later.COMPLETION_STATUS_KHR); },
  };
}

export const SCREEN_VERTEX = `
in vec2 a;
out vec2 vUv;
void main() { vUv = a * .5 + .5; gl_Position = vec4(a, 0., 1.); }`;

/** One triangle that covers the whole target. */
export function screen(gl) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  return () => {
    gl.bindVertexArray(vao);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

export function target(gl, width, height, { float = false, repeat = false, mipmaps = false } = {}) {
  const texture = gl.createTexture();
  const framebuffer = gl.createFramebuffer();
  const t = { texture, framebuffer, width: 0, height: 0 };
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  t.resize = (w, h) => {
    if (w === t.width && h === t.height) return;
    t.width = w;
    t.height = h;
    gl.bindTexture(gl.TEXTURE_2D, texture);
    if (float) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmaps ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  };
  t.bind = () => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
    gl.viewport(0, 0, t.width, t.height);
  };
  t.resize(width, height);
  return t;
}

/** A square texture that a program paints once, when `paint` is called for the first time. */
export function baked(gl, size, fragment, drawScreen) {
  const pass = program(gl, SCREEN_VERTEX, fragment, { a: 0 });
  const t = target(gl, size, size, { repeat: true, mipmaps: true });
  let painted = false;
  return {
    texture: t.texture,
    get done() { return painted || pass.done; },
    paint() {
      if (painted) return;
      painted = true;
      t.bind();
      gl.useProgram(pass.p);
      if (pass.u) drawScreen();
      gl.bindTexture(gl.TEXTURE_2D, t.texture);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.deleteProgram(pass.p);
    },
  };
}

export function bindTexture(gl, unit, texture, location) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.uniform1i(location, unit);
}

/** "oklch(…)", "#hex", any CSS colour → [r, g, b] in 0..1 sRGB. */
const probe = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d', { willReadFrequently: true });
export function rgb(css) {
  probe.clearRect(0, 0, 1, 1);
  probe.fillStyle = css;
  probe.fillRect(0, 0, 1, 1);
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}
