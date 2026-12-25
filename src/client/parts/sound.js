// The sound of the sea, made of filtered noise. Off until someone asks for it.
import { $, beach, gsap } from '../beach.js';

export function createSound(stage) {
  const button = $('[data-sound]');
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!button || !Context) return;
  button.hidden = false;
  let ctx = null;
  let main;
  let noise;
  const waves = [];

  function build() {
    ctx = new Context();
    main = ctx.createGain();
    main.gain.value = 0;
    main.connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.03 * white) / 1.03;
      data[i] = brown * 2.6 + white * 0.16;
    }
    // Three waves that never quite line up.
    for (const [pan, rate, tone] of [[-0.5, 0.9, 620], [0.45, 1.13, 900], [0, 0.72, 380]]) {
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      source.playbackRate.value = rate;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = tone;
      const gain = ctx.createGain();
      gain.gain.value = 0.2;
      const side = ctx.createStereoPanner();
      side.pan.value = pan;
      source.connect(filter).connect(gain).connect(side).connect(main);
      source.start(0, Math.random() * 3);
      waves.push({ filter, gain, tone, rate });
    }
  }

  /** A short burst of filtered noise: a step, a snap, a thud. */
  function burst(frequency, length, volume, type = 'bandpass', q = 1.1) {
    if (!ctx || !on || ctx.state !== 'running') return;
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = q;
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
    source.connect(filter).connect(gain).connect(main);
    source.start(t, Math.random() * 3, length + 0.05);
  }
  function tick(frequency, length, volume) {
    if (!ctx || !on || ctx.state !== 'running') return;
    const o = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    o.type = 'triangle';
    o.frequency.setValueAtTime(frequency, t);
    o.frequency.exponentialRampToValueAtTime(frequency * 0.6, t + length);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + length);
    o.connect(gain).connect(main);
    o.start(t);
    o.stop(t + length + 0.02);
  }

  let on = false;
  const level = { v: 0 };
  button.addEventListener('click', async () => {
    if (!ctx) build();
    on = !on;
    button.setAttribute('aria-pressed', String(on));
    if (on) await ctx.resume();
    gsap.to(level, { v: on ? 0.62 : 0, duration: on ? 1.4 : 0.4, overwrite: true, onUpdate: () => { main.gain.value = level.v; }, onComplete: () => { if (!on) ctx.suspend(); } });
  });
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend();
    else ctx.resume();
  });

  beach.on('tick', () => {
    if (!on) return;
    // Louder and brighter the closer the water is.
    const near = stage.water ? 1 : 0.42;
    const surge = stage.water?.surge || 0;
    waves.forEach((w, i) => {
      const swell = 0.5 + 0.5 * Math.sin(beach.time * (0.62 + i * 0.13) * w.rate + i * 2.2);
      w.gain.gain.value += ((0.1 + swell * swell * 0.34 + surge * 0.5) * near - w.gain.gain.value) * 0.04;
      w.filter.frequency.value += (w.tone * (0.6 + swell * 0.9 + surge * 1.6) - w.filter.frequency.value) * 0.05;
    });
  });

  beach.on('step', () => burst(1500 + Math.random() * 500, 0.13, 0.3));
  beach.on('snap', () => { tick(1900, 0.035, 0.16); setTimeout(() => tick(2300, 0.03, 0.12), 60); });
  beach.on('kick', () => { tick(190, 0.2, 0.5); burst(700, 0.12, 0.2); });
  beach.on('paper', () => burst(3400, 0.24, 0.16, 'highpass'));
  beach.on('thud', () => { tick(120, 0.16, 0.55); burst(420, 0.12, 0.3); });
  beach.on('dig', () => burst(1100, 0.3, 0.4));
  beach.on('chalk', () => burst(3000 + Math.random() * 1700, 0.05, 0.09, 'bandpass', 2.4));
  beach.on('wipe', () => { burst(760, 0.26, 0.24, 'lowpass'); setTimeout(() => burst(620, 0.3, 0.22, 'lowpass'), 210); });
}
