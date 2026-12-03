/* Rosia: the website. A scene that opens like a trailer, a conversation that plays itself, and things that arrive as you scroll. */

// Where the Download buttons lead: straight to the installer in the newest release on GitHub, so a click downloads it
// rather than opening the releases page. Until GitHub has answered (or if it cannot be reached), the releases page.
const RELEASES = 'https://github.com/xorosiaxo/xorosiaxo.github.io/releases/latest';
const LATEST = 'https://api.github.com/repos/xorosiaxo/xorosiaxo.github.io/releases/latest';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (const a of $$('[data-download]')) a.href = RELEASES;

/**
 * The installer's own download address from the newest release (the .exe attached to it). GitHub is asked on every
 * visit, so a new release is what downloads straight away; the last answer is kept only for when GitHub cannot be
 * reached (it allows each visitor about 60 questions an hour).
 */
async function installerLink() {
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem('rosia.installer') || 'null')?.url || '';
    } catch {
      return '';
    }
  };
  try {
    const res = await fetch(LATEST, { headers: { accept: 'application/vnd.github+json' }, cache: 'no-store' });
    if (!res.ok) return saved();
    const release = await res.json();
    const exe = (release.assets || []).find((a) => /setup.*\.exe$|\.exe$/i.test(a.name));
    if (!exe?.browser_download_url) return saved();
    try {
      localStorage.setItem('rosia.installer', JSON.stringify({ url: exe.browser_download_url, at: Date.now() }));
    } catch {
      /* private window: nothing to fall back on next time */
    }
    return exe.browser_download_url;
  } catch {
    return saved();
  }
}

installerLink().then((url) => {
  if (!url) return;
  for (const a of $$('[data-download]')) {
    a.href = url;
    a.setAttribute('download', '');
  }
});

/* After a click on Download: how to run the installer (as administrator), and what to do if Windows hesitates. */
const toast = $('#installToast');
for (const a of $$('[data-download]')) {
  a.addEventListener('click', () => {
    // a button that only scrolls to the download section (no installer address yet) has nothing to explain
    if (a.hasAttribute('download')) toast.hidden = false;
  });
}
$('#installToastClose')?.addEventListener('click', () => { toast.hidden = true; });

/* The newest version the app knows of, from the update channel that lives next to this page. */
fetch('updates/latest.json', { cache: 'no-store' })
  .then((r) => (r.ok ? r.json() : null))
  .then((info) => {
    const el = $('[data-version]');
    if (el && info?.version) el.textContent = `Version ${info.version} · Windows 10 and 11`;
  })
  .catch(() => { /* the line keeps saying Windows 10 and 11 */ });

/* "Try her now in your browser": the address is kept in try.json, so a new link is one small edit. While it is empty the
   buttons stay hidden and the page talks about the browser version as coming. */
async function tryLink() {
  let url = '';
  try {
    const res = await fetch('try.json', { cache: 'no-store' });
    if (res.ok) url = String((await res.json()).url || '').trim();
  } catch { /* no link today */ }
  if (!/^https:\/\//i.test(url)) return;
  for (const a of $$('[data-try]')) {
    a.href = url;
    a.hidden = false;
  }
  const note = $('[data-try-note]');
  if (note) note.textContent = 'Or meet her in your browser first, with nothing to install. Your chats come with you when you move to the app.';
}
tryLink();

/* ---------- the opening shot ---------- */

const hero = $('#top');
$$('.word i').forEach((el, i) => el.style.setProperty('--i', i));

async function open() {
  // wait for her picture so the title does not land on an empty scene (but never for more than a moment)
  const img = $('.herpic img');
  await Promise.race([img?.decode?.().catch(() => {}) ?? Promise.resolve(), wait(1600)]);
  requestAnimationFrame(() => hero.classList.add('go'));
}
open();

/* parallax: the layers move at different speeds as you scroll, and lean a little toward the pointer */
let ticking = false;
function frame() {
  ticking = false;
  const h = hero.offsetHeight;
  const y = window.scrollY;
  hero.style.setProperty('--s', Math.min(1, Math.max(0, y / h)).toFixed(4));
  $('#top-bar').classList.toggle('scrolled', y > h * 0.5);
  if (!calm) {
    const mid = window.innerHeight / 2;
    for (const el of $$('[data-drift]')) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > window.innerHeight + 200) continue;
      const offset = r.top + r.height / 2 - mid;
      el.style.transform = `translate3d(0, ${(offset * Number(el.dataset.drift)).toFixed(1)}px, 0)`;
    }
    scrub();
  }
}
const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
window.addEventListener('scroll', queue, { passive: true });
window.addEventListener('resize', queue);

if (!calm && window.matchMedia('(hover: hover)').matches) {
  window.addEventListener('pointermove', (e) => {
    if (window.scrollY > hero.offsetHeight) return;
    hero.style.setProperty('--px', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
    hero.style.setProperty('--py', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
  }, { passive: true });
}

/* ---------- the opening statement: words light up as you read ---------- */

const scrubEl = $('[data-scrub]');
const words = [];
if (scrubEl && !calm) {
  const text = scrubEl.textContent.trim();
  scrubEl.setAttribute('aria-label', text);
  scrubEl.textContent = '';
  for (const part of text.split(/\s+/)) {
    const w = document.createElement('span');
    w.className = 'w';
    w.setAttribute('aria-hidden', 'true');
    w.textContent = `${part} `;
    scrubEl.appendChild(w);
    words.push(w);
  }
}
function scrub() {
  if (!words.length) return;
  const r = scrubEl.getBoundingClientRect();
  const vh = window.innerHeight;
  // from the block's top reaching 80% of the screen to its bottom reaching 45%
  const p = Math.min(1, Math.max(0, (vh * 0.8 - r.top) / (r.height + vh * 0.35)));
  const lit = p * words.length;
  words.forEach((w, i) => w.style.setProperty('--on', Math.min(1, Math.max(0, lit - i)).toFixed(2)));
}

/* ---------- her face, and the conversation beside it ---------- */

const roundel = $('#roundel');
function setMood(mood) {
  if (roundel) roundel.src = `assets/her/${mood}.webp`;
}

const SCRIPT = [
  { who: 'day', text: 'Thursday' },
  { who: 'me', text: "driving test's tomorrow. i'm dead" },
  { who: 'her', text: "you've parallel parked in your head forty times, you're fine", mood: 'thinking' },
  { who: 'her', text: 'text me after', mood: 'winking' },
  { who: 'day', text: 'Saturday' },
  { who: 'her', text: 'so. did you pass or do i need to be nice to you', mood: 'happy' },
  { who: 'me', text: 'passed. two minors' },
  { who: 'her', text: 'KNEW it', mood: 'surprised' },
  { who: 'her', text: "i'm claiming the first lift", mood: 'laughing' }
];

const thread = $('#demoThread');
const status = $('#demoStatus');

function bubble(who, html, asText) {
  const el = document.createElement('div');
  el.className = `msg ${who}`;
  if (asText) el.textContent = html; else el.innerHTML = html;
  thread.appendChild(el);
  while (thread.children.length > 7) thread.firstElementChild.remove();
  return el;
}

async function play() {
  if (calm) {
    // no motion: the conversation is simply there
    for (const line of SCRIPT.slice(4)) bubble(line.who, line.text, true);
    setMood('laughing');
    return;
  }
  // it only plays while it is on screen
  await new Promise((resolve) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); resolve(); } }, { threshold: 0.35 });
    io.observe(thread);
  });
  for (;;) {
    thread.replaceChildren();
    for (const line of SCRIPT) {
      if (document.hidden) await wait(600);
      if (line.who === 'her') {
        status.textContent = 'typing';
        const el = bubble('her', '<span class="dots"><i></i><i></i><i></i></span>');
        await wait(Math.min(1700, 520 + line.text.length * 22));
        el.textContent = line.text;
        status.textContent = 'online';
        if (line.mood) setMood(line.mood);
        await wait(1150);
      } else if (line.who === 'me') {
        await wait(700);
        bubble('me', line.text, true);
        await wait(850);
      } else {
        await wait(500);
        bubble('day', line.text, true);
        await wait(450);
      }
    }
    await wait(4200);
    setMood('happy');
  }
}

/* ---------- arriving on scroll, and the light under the pointer ---------- */

function reveal() {
  const items = $$('.reveal, .frame');
  if (calm || !('IntersectionObserver' in window)) {
    for (const el of items) el.classList.add('in');
    return;
  }
  const seen = new IntersectionObserver((entries) => {
    // things that come into view together arrive one after another
    entries.filter((e) => e.isIntersecting).forEach((e, i) => {
      e.target.style.setProperty('--d', `${Math.min(i, 5) * 90}ms`);
      e.target.classList.add('in');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  for (const el of items) seen.observe(el);
  // if the observer never fires (a background tab), what is on screen is not left hidden
  setTimeout(() => items.filter((el) => el.getBoundingClientRect().top < window.innerHeight).forEach((el) => el.classList.add('in')), 1500);
}

for (const card of $$('[data-spot]')) {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
}

reveal();
frame();
play();
