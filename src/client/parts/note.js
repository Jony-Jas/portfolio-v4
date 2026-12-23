// The note at the end. It checks what you wrote, hands it to Web3Forms, and sends the bottle out to sea.
// When Web3Forms does not take it, or there is no key in site.json, your mail app opens with the same note instead.
import { $, $$, beach, config, gsap, root } from '../beach.js';

const SERVICE = 'https://api.web3forms.com/submit';
const PATIENCE = 10000; // ms to wait for an answer
const MAIL_ROOM = 1900; // longer mail links do not open on every system

const say = config.words.form;
const SAY = { name: say.needsName, email: say.needsEmail, message: say.needsNote };

export function createNote(stage, tide) {
  const form = $('[data-note]');
  if (!form) return null;
  const status = $('[data-note-status]', form);
  const rescue = $('[data-note-rescue]', form);
  const mail = $('[data-note-mail]', form);
  const copy = $('[data-note-copy]', form);
  const bottle = $('[data-bottle]');
  const paper = $('.note-paper', form);
  const help = status.textContent;
  const fields = $$('.field input, .field textarea', form);
  let busy = false;

  const wrong = (field) => (!field.value.trim() || (field.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(field.value.trim())) ? SAY[field.name] : '');
  function mark(field, message) {
    const id = `${field.id}-error`;
    let el = document.getElementById(id);
    if (!message) {
      el?.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      return;
    }
    if (!el) {
      el = document.createElement('span');
      el.id = id;
      el.className = 'field-error';
      field.after(el);
    }
    el.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', id);
  }
  for (const field of fields) {
    field.addEventListener('blur', () => field.value && mark(field, wrong(field)));
    field.addEventListener('input', () => field.hasAttribute('aria-invalid') && mark(field, wrong(field)));
  }

  // ── two ways out ────────────────────────────────────────────────────────────────────────────
  const read = () => Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, String(value).trim()]));
  const subject = (data) => say.subject.replace('{name}', () => data.name);
  const letter = (data, text = data.message) => `${text}\n\n${data.name}\n${data.email}`;

  /** Throws when the note was not accepted, whatever the reason: no network, no answer, a wrong key, too many notes. */
  async function post(data) {
    const reply = await fetch(SERVICE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...data, access_key: config.web3formsKey, subject: subject(data), from_name: data.name }),
      signal: AbortSignal.timeout(PATIENCE),
    });
    const answer = await reply.json().catch(() => ({}));
    if (!reply.ok || !answer.success) throw new Error(answer.message || answer.body?.message || `status ${reply.status}`);
  }

  /** Opens the mail app with the note in it. Not everyone has one, so the address and the note stay within reach. */
  function openMail(data, message) {
    const letters = [...data.message];
    const link = (count) => `mailto:${config.email}?subject=${encodeURIComponent(subject(data))}&body=${encodeURIComponent(letter(data, letters.slice(0, count).join('')).replace(/\r?\n/g, '\r\n'))}`;
    let fits = letters.length;
    while (fits > 0 && link(fits).length > MAIL_ROOM) fits = Math.floor(fits * 0.95);
    status.textContent = fits < letters.length ? `${message} ${say.tooLong}` : message;
    mail.href = link(fits);
    rescue.hidden = false;
    location.href = mail.href;
  }

  copy?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(letter(read()));
      status.textContent = say.copied;
    } catch {
      fields.at(-1).select(); // the browser keeps us out, so at least it is ready for Ctrl+C
    }
  });

  // ── what it looks like ──────────────────────────────────────────────────────────────────────
  /** The paper flies into the bottle, and the bottle leaves. You are taken along to see it go. */
  function sail() {
    if (beach.still || !bottle) return;
    const from = paper.getBoundingClientRect();
    const to = bottle.getBoundingClientRect();
    const down = Math.max(0, root.scrollHeight - innerHeight - scrollY);
    to.y -= down;
    if (down > 4) tide.lenis?.scrollTo(root.scrollHeight - innerHeight, { duration: 1.25, easing: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2) });
    const ghost = document.createElement('div');
    ghost.className = 'note-ghost';
    ghost.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
    document.body.append(ghost);
    gsap.timeline()
      .to(ghost, { scaleX: 0.16, duration: 0.42, ease: 'power2.inOut' })
      .to(ghost, { x: to.left + to.width * 0.34 - from.left - from.width / 2, y: to.top + to.height / 2 - from.top - from.height / 2, scale: 0.05, rotation: 260, duration: 0.8, ease: 'power2.in' })
      .add(() => {
        ghost.remove();
        stage.fx.splash(to.left + to.width / 2, to.top + to.height / 2, 'screen', { count: 22 });
        stage.ripple(to.left + to.width / 2, to.top + to.height / 2, 1);
        beach.emit('kick');
      })
      .add(() => stage.launch?.());
  }

  /** The sea hands the paper back, dripping. */
  function washBack() {
    if (beach.still) return;
    const box = paper.getBoundingClientRect();
    stage.fx.splash(box.left + box.width * 0.3, box.bottom, 'screen', { count: 16, power: 170 });
    stage.fx.splash(box.left + box.width * 0.7, box.bottom, 'screen', { count: 16, power: 170 });
    gsap.fromTo(form, { y: 30 }, { y: 0, duration: 0.9, ease: 'back.out(2.2)', clearProps: 'y' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy) return;
    const bad = fields.filter((f) => {
      const message = wrong(f);
      mark(f, message);
      return message;
    });
    if (bad.length) {
      status.textContent = bad.length === 1 ? say.oneMissing : say.someMissing;
      bad[0].focus();
      if (!beach.still) gsap.fromTo(form, { x: 0 }, { keyframes: { x: [0, -7, 6, -4, 0] }, duration: 0.36, clearProps: 'x' });
      return;
    }
    const data = read();
    if (data.botcheck) { // a box nobody can see, so nobody ticked it
      status.textContent = say.sent;
      return;
    }
    if (!config.web3formsKey) {
      if (!config.email) {
        status.textContent = say.noAddress;
        return;
      }
      sail();
      openMail(data, say.mailOpened);
      return;
    }
    busy = true;
    if (rescue) rescue.hidden = true;
    form.setAttribute('aria-busy', 'true');
    status.textContent = say.sending;
    try {
      await post(data);
      sail();
      status.textContent = say.sent;
      form.reset();
    } catch (error) {
      console.warn('Web3Forms did not take the note:', error.message);
      washBack();
      if (config.email) openMail(data, say.sentBack);
      else status.textContent = say.failed;
    } finally {
      busy = false;
      form.removeAttribute('aria-busy');
    }
  });
  form.addEventListener('input', () => {
    if (status.textContent !== help) status.textContent = help;
    if (rescue) rescue.hidden = true;
  });
  return form;
}
