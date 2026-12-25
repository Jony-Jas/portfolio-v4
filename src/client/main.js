import { $, beach, gsap, root } from './beach.js';
import { createStage } from './stage.js';
import { createPlainStage } from './plain.js';
import { createTide } from './tide.js';
import { createDrawings, createSticks } from './drawings.js';
import { createCrab } from './crab.js';
import { createSteps } from './steps.js';
import { createAdrift } from './parts/adrift.js';
import { createAfloat } from './parts/afloat.js';
import { createBall } from './parts/ball.js';
import { createBar } from './parts/bar.js';
import { createBigCard } from './parts/bigcard.js';
import { createBoards } from './parts/boards.js';
import { createCards } from './parts/cards.js';
import { createDents } from './parts/dents.js';
import { createEnding } from './parts/ending.js';
import { createFlags } from './parts/flags.js';
import { createKiosk } from './parts/kiosk.js';
import { createLift } from './parts/lift.js';
import { createMap } from './parts/map.js';
import { createNote } from './parts/note.js';
import { createPad } from './parts/pad.js';
import { createPortrait } from './parts/portrait.js';
import { createPostman } from './parts/postman.js';
import { createShade } from './parts/shade.js';
import { createSnaps } from './parts/snaps.js';
import { createSound } from './parts/sound.js';
import { createTreasure } from './parts/treasure.js';

/** The start is cut into small pieces, so that a slow phone can scroll and answer a tap in between. */
const breath = () => (window.scheduler?.yield ? scheduler.yield() : new Promise((go) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = go;
  port2.postMessage(0);
}));

/** One broken toy should not close the whole beach. */
const add = async (make) => {
  await breath();
  try {
    return make();
  } catch (error) {
    console.error(error);
    return null;
  }
};

// ── the beach itself ────────────────────────────────────────────────────────────────────────
// If the page has already helped itself with plain lines (see index.html), it stays that way.
const opening = root.classList.contains('flat') ? null : createStage();
// The sand needs a moment. What does not need the sand is set up meanwhile.
await add(() => createBigCard());
const shade = await add(() => createShade());
const stage = (await opening) || createPlainStage();
beach.flat = !!stage.plain;
await breath();
const tide = createTide(stage);
await breath();
const sticks = stage.plain ? null : createSticks(stage);
const drawings = stage.plain ? null : createDrawings(stage, sticks);
await breath();
const steps = createSteps(stage, tide);

// ── everything on it ────────────────────────────────────────────────────────────────────────
const crab = await add(() => createCrab(stage, { walker: steps.walker, near: steps.near, plan: tide.plan }));
const dents = await add(() => createDents(stage));
await add(() => createAfloat(stage));
await add(() => createPortrait(stage, drawings));
const ball = await add(() => createBall(stage, crab));
await add(() => createTreasure(stage, drawings));
await add(() => createKiosk(stage, tide));
await add(() => createBoards(stage));
await add(() => createFlags(stage, steps));
await add(() => createSnaps(stage));
await add(() => createCards(drawings));
await add(() => createPostman(stage, crab));
await add(() => createLift(stage, dents));
const pad = await add(() => createPad(stage, drawings, sticks));
await add(() => createNote(stage, tide));
await add(() => createEnding(stage, drawings));
await add(() => createAdrift(stage, crab));
await add(() => createBar(tide, stage));
await add(() => createMap(tide));
await add(() => createSound(stage));

// ── size ────────────────────────────────────────────────────────────────────────────────────
const measures = [() => tide.measure(), () => stage.resize(), () => drawings?.place(), () => steps.place(), () => beach.emit('layout')];
const layout = () => measures.forEach((part) => part());

for (const part of measures) {
  await breath();
  part();
}
await breath();
tide.begin();
drawings?.watch();

let width = innerWidth;
let height = innerHeight;
let timer;
addEventListener('resize', () => {
  beach.h = innerHeight;
  // On phones the address bar comes and goes. That is not a new beach.
  if (beach.coarse && innerWidth === width && Math.abs(innerHeight - height) < 160) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    width = innerWidth;
    height = innerHeight;
    tide.keep(layout);
  }, 140);
});
// Fonts arrive late and push things aside. Drawings belong to those things, so they are placed again.
document.fonts?.ready.then(() => tide.keep(layout));
new ResizeObserver(() => {
  if (Math.abs($('[data-walk]').offsetHeight - tide.plan.walk) > 1) tide.keep(layout);
}).observe($('[data-walk]'));

// ── time ────────────────────────────────────────────────────────────────────────────────────
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time) => {
  const dt = Math.min(0.05, Math.max(0.001, time - beach.now));
  beach.now = time;
  beach.dt = dt;
  if (!beach.calm && !beach.still) beach.time += dt;
  tide.lenis?.raf(time * 1000);
  tide.update(dt);
  beach.emit('tick', dt);
  stage.render(dt);
});

// On a very slow phone the page may have helped itself while all this was being set up.
if (root.classList.contains('flat') !== beach.flat) {
  root.classList.toggle('flat', beach.flat);
  root.classList.toggle('flows', beach.flows);
  tide.keep(layout);
}
window.beachReady = true;
root.classList.add('is-ready');
if (import.meta.env.DEV) Object.assign(window, { gsap, beach, stage, tide, drawings, crab, steps, ball, pad, shade, dents });
