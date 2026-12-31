import { soundtrack } from './score.mjs?v=2';
import icons from './icons.mjs';
import './desk-optics.js?v=5';
import { site } from './site.mjs';
import { filmTime, crossing, leaveAt, loopAt, ramp, wishAt } from './overture.mjs?v=5';

const tag = 'midnight-show-2027',
  midnight = Date.parse('2027-01-01T00:00:00+05:30');
const storage = 'new-year-2027:' + site.id;
const href = (file) => new URL(file, import.meta.url).href;
// Explicit FontFace registration also makes type available on WebGL textures in Safari.
const face = new FontFace('NY27Display', 'url(' + href('display.woff2') + ')', { weight: '100 1000' });
const faces = [face];
if (site.id === 'company')
  faces.push(new FontFace('NY27Serif', 'url(' + href('serif.woff2') + ')', { weight: '300 700' }));
for (const font of faces) {
  font.load().then((face) => document.fonts.add(face)).catch(() => null);
}
let shown = false;
function seen() {
  try {
    return shown || sessionStorage.getItem(storage) === '1';
  } catch (error) {
    return shown;
  }
}
function remember() {
  shown = true;
  try {
    sessionStorage.setItem(storage, '1');
  } catch (error) {
    /* private browsing */
  }
}
const tool = (id, name, icon) =>
  '<button id="' + id + '" aria-label="' + name + '" title="' + name + '">' + icons[icon] + '</button>';
const arrow = icons['arrow-up-right'];
class Show extends HTMLElement {
  connectedCallback() {
    const mode = this.dataset.mode,
      review = mode === 'review',
      external = this.dataset.external === 'true';
    let loop = this.dataset.tv === 'true',
      enabled = this.dataset.sound === 'true',
      showing = false,
      ready = false,
      waiting = false;
    function signal(name, detail) {
      if (external) window.dispatchEvent(new CustomEvent('kravia:' + name, { detail }));
    }
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    if (this.stopShow) this.stopShow();
    const television = document.documentElement.hasAttribute('data-tv');
    const connected = () => this.isConnected;
    const removers = [];
    // Embedded Chromium versions can ignore the signal option on addEventListener.
    const on = (el, type, fn) => {
      if (el.addEventListener) {
        el.addEventListener(type, fn);
        removers.push(() => el.removeEventListener(type, fn));
      } else if (type === 'change' && el.addListener) {
        el.addListener(fn);
        removers.push(() => el.removeListener(fn));
      }
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const low = television || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
    const prefersStill = () =>
      reduce.matches || !!(navigator.connection && navigator.connection.saveData);
    root.innerHTML = `
 <link rel="stylesheet" href="${href('scene.css?v=5')}">
 <div id="dock" hidden><button id="start">${icons['rotate-clockwise']}<span>Replay 2027</span></button>${tool('dismiss', 'Hide celebration', 'x')}</div>
 <dialog aria-label="New Year 2027" class="${site.id}">
  <div class="shot" aria-hidden="true">
   <div class="plate"><img alt="" decoding="async"></div>
   <canvas id="optics"></canvas>
   <canvas id="counter" hidden></canvas>
   <div class="shade"></div>
  </div>
  <div class="bar">
    <div class="brand"><img alt="" src="${site.mark}"><span>${site.name}</span></div>
    <button id="skip" autofocus>Skip ${arrow}</button>
  </div>
  <div class="before" aria-hidden="true" hidden>
   <p>31 December 2026</p>
   <strong>23:59:52</strong>
   <span>India Standard Time</span>
  </div>
  <div class="hero" hidden>
   <p>01 January 2027</p>
   <h1>Happy <em>New Year</em><span class="sr"> 2027</span></h1>
   <button id="action">${site.cta} ${arrow}</button>
  </div>
  <div class="tools">${tool('pop', 'Celebrate', 'confetti')}${tool('again', 'Replay celebration', 'rotate-clockwise')}${tool('sound', 'Sound', 'volume-off')}${tool('pause', 'Pause animation', 'player-pause')}</div>
 </dialog>`;
    const $ = (s) => root.querySelector(s);
    const dialog = $('dialog'),
      shot = $('.shot'),
      plate = $('.plate'),
      photograph = $('.plate img'),
      before = $('.before'),
      digits = $('.before strong'),
      canvas = $('#optics'),
      counter = $('#counter'),
      hero = $('.hero'),
      cta = $('#action'),
      dock = $('#dock'),
      snd = $('#sound'),
      pause = $('#pause');
    if (television) {
      dialog.classList.add('tv');
      dock.classList.add('tv');
    }
    const style = $('link');
    let styleFailed = false;
    const brand = $('.brand');
    const optics = window.KraviaDesk.make(plate, canvas, low);
    let view = null,
      audio = null,
      raf = 0,
      t = 0,
      cue = 0,
      startTime = 0,
      previous = 0,
      tap = null,
      exitAt = null,
      paused = false,
      automatic = false;
    let timer,
      clock,
      serial = 0,
      opening = false;
    function feedback(position) {
      if (!external) {
        if (audio) audio.hit(position);
        return;
      }
      // The page owns its music. Reuse only the short approved tap effect.
      if (!enabled || paused || document.hidden) return;
      if (!tap) {
        tap = new Audio(href('step.mp3'));
        tap.volume = 0.26;
      }
      tap.currentTime = 0;
      const playing = tap.play();
      if (playing) playing.catch(() => {});
    }
    function offerReplay() {
      dock.hidden = external;
    }
    function close() {
      optics.clear();
      ++serial;
      opening = false;
      clearTimeout(timer);
      cancelAnimationFrame(raf);
      if (view) view.release();
      view = null;
      if (audio) audio.close();
      audio = null;
      if (tap) tap.pause();
      tap = null;
      // Release the full-screen backing stores while the controller waits for replay.
      counter.width = counter.height = 1;
      canvas.width = canvas.height = 1;
      if (dialog.open) dialog.close();
      pagePaused = false;
      if (showing) {
        showing = false;
        signal('enter');
      }
    }
    this.cleanup = () => {
      removers.forEach((remove) => remove());
      clearInterval(clock);
      close();
      root.textContent = '';
    };
    function skip() {
      close();
      offerReplay();
      if (!external && mode !== 'countdown') $('#start').focus({ preventScroll: true });
    }
    function take() {
      automatic = false;
      if (!opening) clearTimeout(timer);
    }
    let pagePaused = false;
    function setAudio() {
      if (pagePaused !== paused) {
        pagePaused = paused;
        signal('pause', paused);
      }
      if (audio) audio.pause(document.hidden || paused);
      if (tap && (document.hidden || paused)) tap.pause();
    }
    function controls() {
      pause.innerHTML = icons[paused ? 'player-play' : 'player-pause'];
      pause.title = paused ? 'Play animation' : 'Pause animation';
      pause.setAttribute('aria-label', pause.title);
      const audible = external ? enabled : !!audio;
      snd.setAttribute('aria-pressed', String(audible));
      snd.innerHTML = icons[audible ? 'volume' : 'volume-off'];
    }
    function layout() {
      const phone = dialog.clientWidth < dialog.clientHeight * 1.04;

      dialog.classList.toggle('mobile', phone);
    }
    function paint() {
      if (!dialog.open) return;
      const w = dialog.clientWidth,
        h = dialog.clientHeight;
      if (!w || !h) return;
      const exit = exitAt === null ? 0 : Math.min(1, (t - exitAt) / crossing);
      const loopFade = loop && exitAt === null ? ramp(loopAt - 0.64, loopAt, t) : 0;
      const visible = ramp(wishAt, wishAt + 0.9, t) * (1 - ramp(0, 0.48, exit)) * (1 - loopFade);
      const pending = !photograph.naturalWidth;
      const brightness = view ? ramp(0, 1.03, t) * (1 - loopFade) : 1;
      shot.style.opacity = String(pending ? 0 : brightness);
      brand.style.opacity = String(1 - loopFade);
      const initial = ramp(0.75, 1.79, t) * (1 - ramp(7.99, 8.46, t));
      before.hidden = initial <= 0;
      before.style.opacity = String(initial);
      const caption = filmTime(t);
      if (digits.textContent !== caption) digits.textContent = caption;
      hero.hidden = visible <= 0;
      hero.style.opacity = String(visible);
      hero.style.translate = '0 ' + (1 - visible) * 10 + 'px';
      const active = view && view.render;
      const frame = optics.draw(w, h, t, !!active, !view);
      if (active) view.render(frame, t);
      cta.disabled = visible < 0.94 || exitAt !== null;

      dialog.classList.toggle('leaving', exitAt !== null);
      if (exit > 0) dialog.style.opacity = String(1 - ramp(0.26, 1, exit));
    }
    function still() {
      if (opening) {
        opening = false;
        ++serial;
      }
      clearTimeout(timer);
      if (audio) audio.close();
      audio = null;
      optics.clear();
      if (view) view.release();
      view = null;
      cancelAnimationFrame(raf);
      t = wishAt + 1;
      counter.hidden = true;
      dialog.style.opacity = '';
      exitAt = null;
      paused = false;
      controls();
      setAudio();
      canvas.hidden = true;
      dialog.classList.add('still');
      layout();
      paint();
      if (automatic) timer = setTimeout(skip, 6500);
    }
    function tick(now) {
      if (!view || !dialog.open || document.hidden || paused) return;
      const delta = previous ? (now - previous) / 1000 : 0;
      if (previous && delta < (low || (t > 12 && exitAt === null) ? 0.031 : 0.015)) {
        raf = requestAnimationFrame(tick);
        return;
      }
      previous = now;
      const previousTime = t;
      t += Math.min(0.55, delta);
      if (!photograph.naturalWidth && !photograph.complete && now - startTime < 2400) t = cue;
      if (previousTime < 8 && t >= 8) feedback(0.8);
      if (loop && exitAt === null && t >= loopAt) {
        reset();
        return;
      }
      if (automatic && exitAt === null && t >= leaveAt) {
        exitAt = leaveAt;
        if (audio) audio.leave();
      }
      if (exitAt !== null && t >= exitAt + crossing) {
        skip();
        return;
      }
      try {
        paint();
      } catch (e) {
        console.warn('Using the still celebration', e);
        still();
        return;
      }
      raf = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(raf);
      previous = 0;
      setAudio();
      if (!document.hidden && view && !paused) raf = requestAnimationFrame(tick);
    }
    function reset(initial = false) {
      if (!initial) signal('reset');
      optics.clear();
      // The site already counted down in real time. Replays still show the entire film.
      const elapsed = Date.now() - midnight;
      cue = initial && automatic && mode === 'live' && elapsed >= 0 && elapsed < 30000 ? 8.35 : 0;
      previous = 0;
      t = cue;
      startTime = performance.now();
      previousPop = -1;
      canvas.style.opacity = '';
      if (loop && root.activeElement === cta) pause.focus({ preventScroll: true });
      if (audio) audio.restart();
      exitAt = null;
      paused = false;
      dialog.style.opacity = '';
      controls();
      layout();
      paint();
      resume();
    }
    async function play(manual = false) {
      if (opening || !connected() || dialog.open) return;
      if (!ready) {
        waiting = manual;
        if (styleFailed) {
          styleFailed = false;
          style.href = href('scene.css?v=5&retry=' + Date.now());
        }
        return;
      }
      if (
        !manual && !review && !loop &&
        (document.hidden || scrollY > 80 ||
          document.querySelector('dialog[open],input:focus,textarea:focus,[contenteditable]:focus'))
      ) {
        offerReplay();
        return;
      }
      const current = ++serial;
      opening = true;
      automatic = !manual && !loop;
      if (!review && mode === 'live') remember();
      dock.hidden = true;
      if (!photograph.getAttribute('src') || (photograph.complete && !photograph.naturalWidth)) {
        photograph.src = href('midnight-desk.webp');
      }
      dialog.style.opacity = '';
      dialog.classList.remove('still', 'leaving');
      dialog.classList.toggle('tv', television || loop);
      counter.hidden = true;
      canvas.hidden = false;
      dialog.showModal();
      dialog.tabIndex = -1;
      dialog.focus({ preventScroll: true });
      showing = true;
      signal('opened');
      if (prefersStill()) {
        opening = false;
        still();
        return;
      }
      // Start with the lightweight renderer, then substitute the 3D mechanism
      // when its WebGL context is ready. Nothing waits on a GPU to show the desk.
      view = { release() {} };
      reset(true);
      if (television || loop) pause.focus({ preventScroll: true });
      opening = false;
      if (television || !window.WebGL2RenderingContext) return;
      try {
        const { mechanism } = await import('./scene.mjs?v=5');
        if (current !== serial || !connected() || !view || prefersStill()) return;
        const next = mechanism(counter, low);
        if (next) {
          view = next;
          paint();
        }
      } catch (error) {
        if (current !== serial || !connected() || !view) return;
        console.warn('Using the low-power counter', error);
        if (view) view.release();
        view = { release() {} };
        counter.hidden = true;
      }
    }
    function launch(manual) {
      play(manual).catch(() => {
        if (connected()) skip();
      });
    }
    function enter() {
      if (exitAt !== null) return;
      if (!view || prefersStill()) {
        skip();
        return;
      }
      take();
      paused = false;
      exitAt = t;
      controls();
      if (audio) audio.leave();
      resume();
    }
    on(photograph, 'load', () => { if (dialog.open && !view) paint(); });
    on(photograph, 'error', () => {
      // Keep the greeting and controls usable even if the backdrop is unavailable.
      if (dialog.open) still();
    });
    on($('#skip'), 'click', skip);
    on($('#dismiss'), 'click', () => {
      dock.hidden = true;
      clearInterval(clock);
    });
    on($('#start'), 'click', () => launch(true));
    if (external) {
      on(window, 'kravia:show', (event) => {
        if (dialog.open) return;
        loop = !!(event.detail && event.detail.tv);
        launch(true);
      });
      on(window, 'kravia:sound', (event) => {
        enabled = event.detail === true;
        if (!enabled && tap) tap.pause();
        controls();
      });
      signal('sound-state');
    }
    on(dialog, 'cancel', (e) => {
      e.preventDefault();
      skip();
    });
    let down,
      previousPop = -1;
    function celebrate(cx, cy) {
      if (!view || exitAt !== null || prefersStill() || (t >= previousPop && t - previousPop < 0.12)) return;
      take();
      if (paused) {
        paused = false;
        controls();
        resume();
      }
      previousPop = t;
      optics.add(t, cx, cy);
      feedback(cx);
    }
    on($('#pop'), 'click', () => celebrate(Math.random() > 0.5 ? 0.78 : 0.22, 0.26 + Math.random() * 0.36));
    on(canvas, 'pointerdown', (e) => {
      down = [e.clientX, e.clientY];
    });
    on(canvas, 'pointerup', (e) => {
      if (!down || Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 12) return;
      down = null;
      celebrate(e.clientX / dialog.clientWidth, e.clientY / dialog.clientHeight);
    });
    on(dialog, 'keydown', (e) => {
      if (e.key === 'Tab') take();
      const code = e.keyCode;
      const arrowKey = ['ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'].indexOf(e.key);
      if (
        code === 461 ||
        code === 10009 ||
        e.key === 'GoBack' ||
        e.key === 'BrowserBack' ||
        ((television || loop) && code === 8)
      ) {
        e.preventDefault();
        skip();
        return;
      }
      if ((e.key === 'MediaPlayPause' || code === 415 || code === 19) && view) {
        e.preventDefault();
        if (e.key === 'MediaPlayPause' || (code === 415) === paused) pause.click();
        return;
      }
      if (arrowKey !== -1 || (code >= 37 && code <= 40)) {
        e.preventDefault();
        take();
        const buttons = ['skip', 'action', 'pop', 'again', 'sound', 'pause']
          .map((id) => $('#' + id))
          .filter((b) => !b.disabled && b.getClientRects().length);
        if (!buttons.length) return;
        const current = buttons.indexOf(root.activeElement);
        const direction = (arrowKey === -1 ? code - 37 : arrowKey) < 2 ? -1 : 1;
        const index =
          current < 0
            ? direction > 0
              ? 0
              : buttons.length - 1
            : (current + direction + buttons.length) % buttons.length;
        buttons[index].focus();
        return;
      }
      if (e.key === 'Enter' && !television && !loop && e.target !== dialog) return;
      if ((e.key === 'Enter' || code === 13) && e.target !== dialog && e.target.tagName === 'BUTTON') {
        e.preventDefault();
        if (!e.repeat) e.target.click();
        return;
      }
      if (e.key === ' ' && e.target === dialog) {
        e.preventDefault();
        celebrate(0.5, 0.45);
      }
      if ((e.key === 'Enter' || code === 13) && e.target === dialog) {
        e.preventDefault();
        if (!cta.disabled) enter();
        else if (television || loop) $('#sound').focus();
      }
    });
    on(counter, 'webglcontextlost', (e) => {
      e.preventDefault();
      if (!dialog.open || !view) return;
      view.release();
      view = { release() {} };
      counter.hidden = true;
      paint();
    });
    on(pause, 'click', () => {
      take();
      paused = !paused;
      controls();
      resume();
    });
    on($('#again'), 'click', () => {
      take();
      reset();
    });
    on(snd, 'click', () => {
      take();
      if (external) {
        signal('toggle-sound');
        return;
      }
      if (audio) {
        audio.close();
        audio = null;
      } else {
        try {
          const track = soundtrack(
            site.id,
            () => t,
            () => {
              if (audio !== track) return;
              track.close();
              audio = null;
              controls();
            },
          );
          audio = track;
          if (paused || document.hidden) setAudio();
        } catch (error) {
          audio = null;
        }
      }
      controls();
    });
    on(cta, 'click', enter);
    on(document, 'visibilitychange', resume);
    on(window, 'resize', () => {
      if (dialog.open) {
        layout();
        paint();
      }
    });
    on(reduce, 'change', () => {
      if (!dialog.open) return;
      take();
      if (prefersStill()) still();
      else {
        close();
        launch(true);
      }
    });
    function countdown() {
      const n = Math.max(0, Math.ceil((midnight - Date.now()) / 1000));
      $('#start span').textContent =
        '2027 · ' +
        (n <= 10
          ? n
          : [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60]
              .map((z) => String(z).padStart(2, '0'))
              .join(':'));
    }
    function init() {
      if (!connected()) return;
      ready = true;
      if (waiting) {
        waiting = false;
        launch(true);
      } else if (mode === 'countdown') {
        if (external) return;
        countdown();
        clock = setInterval(countdown, 1000);
        offerReplay();
      } else if (review || (mode === 'live' && (loop || !seen()))) {
        launch(false);
      } else offerReplay();
    }
    if (style.sheet) init();
    else {
      on(style, 'load', init);
      on(style, 'error', () => {
        styleFailed = true;
        signal('enter');
        signal('unavailable', 'film');
      });
    }
  }
  disconnectedCallback() {
    if (this.cleanup) this.cleanup();
  }
}
if (!customElements.get(tag)) customElements.define(tag, Show);
