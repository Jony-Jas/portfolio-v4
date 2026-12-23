// Your portrait: a picture pressed into the sand, with a sun around it. No stick here, both simply fade in together.
import { $, beach, gsap, placeIn } from '../beach.js';

const RING = 0.402; // the ring's radius, measured on the whole drawing with its rays
const RAYS = 1.25; // how far the rays reach, measured from the ring

export function createPortrait(stage, drawings) {
  const box = $('.hero-portrait');
  const sun = box && drawings?.of($('.hero-ring', box));
  if (!sun) return; // a line drawing is the stick's own work, see drawings.js
  const img = $('img', box);
  const photo = img.classList.contains('hero-photo');
  const face = stage.pressed;

  beach.on('layout', () => {
    const { x, y, w, h } = placeIn(box, box.closest('[data-world]'));
    Object.assign(face, { x: x + w / 2, y: y + h / 2, r: Math.min(w, h) * RING });
  });

  // Unpacked in the background, so the writing does not stutter while it arrives.
  const press = () => fetch(img.src)
    .then((reply) => reply.blob())
    .then((file) => createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
    .then((picture) => stage.sand.picture(picture));
  const ready = img.decode().then(() => (photo ? null : press())).catch(() => {
    // A picture from another site may be shown but not read. Then it simply lies on the sand.
    img.classList.add('is-loose');
    console.warn(`The portrait could not be pressed into the sand: ${img.getAttribute('src')}`);
  });

  function show(k) {
    face.show = k;
    if (photo) img.style.opacity = k;
    const reach = face.r * RAYS;
    stage.patch('hero', face.x - reach, face.y - reach, reach * 2, reach * 2);
  }

  let turn = 0; // counts the waves, so a late picture never appears on a beach that has been wiped
  beach.on('cover', () => {
    const mine = ++turn;
    Promise.all([ready, new Promise((done) => setTimeout(done, beach.still ? 0 : 450))]).then(() => {
      if (mine !== turn) return;
      show(0);
      drawings.draw(sun, { whole: true });
      gsap.to({ k: 0 }, { k: 1, duration: beach.still ? 0.01 : 2.4, ease: 'sine.inOut', onUpdate() { if (mine === turn) show(this.targets()[0].k); } });
    });
  });
  beach.on('turn', () => {
    turn += 1;
    show(0);
  });
}
