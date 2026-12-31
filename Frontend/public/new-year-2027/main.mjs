import { soundtrack } from './score.mjs?v=2';
import icons from './icons.mjs';
import { encore } from './encore.mjs?v=2';
import { site } from './site.mjs';
import { cameraTime, crossing, leaveAt, loopAt, overture, ramp, wishAt } from './overture.mjs?v=3';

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
const studio = site.id === 'portfolio',
  school = site.id === 'school';
const tool = (id, name, icon) =>
  '<button id="' + id + '" aria-label="' + name + '" title="' + name + '">' + icons[icon] + '</button>';
const arrow = icons['arrow-up-right'];
const title = school
  ? 'Stay<br>curious.'
  : studio
    ? 'First<br>commit<span>.</span>'
    : 'Happy <span class="new-year">New Year</span><span class="sr"> 2027</span>';
// These frames come from the same camera timeline as the live WebGL scene.
// Only browsers without WebGL 2 request this path. Keep a short look-ahead
// window so a phone never has to decode the entire sequence at once.
async function framePlayer(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw Error('Canvas unavailable');
  const images = new Map();
  let tall = matchMedia('(max-aspect-ratio: 99/100)').matches;
  let previous = -1;
  function request(part) {
    if (!images.has(part)) {
      const img = new Image();
      img.decoding = 'async';
      img.src = href(
        part === 6 ? (tall ? 'portrait.webp' : 'landscape.webp') : (tall ? 'tall' : 'wide') + part + '.webp',
      );
      images.set(part, img);
    }
    return images.get(part);
  }
  const first = request(0);
  request(1);
  if (first.decode) await first.decode();
  else if (!first.complete)
    await new Promise((resolve, reject) => {
      first.onload = resolve;
      first.onerror = reject;
    });
  return {
    fallback: true,
    release() {
      images.clear();
    },
    render({ w, h, t, exit }) {
      const portrait = w < h * 0.99;
      if (tall !== portrait) {
        tall = portrait;
        images.clear();
        previous = -1;
      }
      const frame = exit > 0 ? 90 + Math.min(17, Math.floor(exit * 18)) : t >= 7.5 ? 108 : Math.floor(t * 12);
      if (frame === previous) return;
      const part = Math.floor(frame / 18);
      const needed = part === 6 ? [6, 5] : part === 5 ? [5] : part === 4 ? [4, 5, 6] : [part, part + 1];
      for (const key of images.keys()) if (!needed.includes(key)) images.delete(key);
      for (const key of needed) request(key);
      const img = images.get(part);
      if (!img.complete) return;
      if (!img.naturalWidth) throw Error('Frame missing');
      const cols = part === 6 ? 1 : tall ? 3 : 6,
        rows = part === 6 ? 1 : 18 / cols;
      const width = img.naturalWidth / cols,
        height = img.naturalHeight / rows;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const tile = frame % 18;
      context.drawImage(
        img,
        (tile % cols) * width,
        Math.floor(tile / cols) * height,
        width,
        height,
        0,
        0,
        width,
        height,
      );
      previous = frame;
    },
  };
}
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
    const minimal = () => {
      try {
        return studio && localStorage.getItem('portfolio-motion') === 'minimal';
      } catch (error) {
        return false;
      }
    };
    const low = television || navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 4;
    const prefersStill = () =>
      reduce.matches || minimal() || !!(navigator.connection && navigator.connection.saveData);
    root.innerHTML = `
 <link rel="stylesheet" href="${href('scene.css?v=3')}">
 <div id="dock" hidden><button id="start">${icons['rotate-clockwise']}<span>Replay 2027</span></button>${tool('dismiss', 'Hide celebration', 'x')}</div>
 <dialog aria-label="New Year 2027" class="${site.id}">
  <canvas aria-hidden="true"></canvas>
  <canvas id="overture" aria-hidden="true" hidden></canvas>
  <div id="surprise" aria-hidden="true"></div>
  <div class="bar">
    <div class="brand"><img alt="" src="${site.mark}"><span>${site.name}</span></div>
    <button id="skip" autofocus>Skip ${arrow}</button>
  </div>
  <div class="hero" hidden>
   ${school || studio ? '<p>' + (studio ? 'HAPPY NEW YEAR 2027' : 'Happy New Year 2027') + '</p>' : ''}
   <h1>${title}</h1>
   <button id="action">${site.cta} ${studio ? icons['corner-down-left'] : arrow}</button>
  </div>
  <div class="tools">${tool('pop', 'Celebrate', 'confetti')}${tool('again', 'Replay celebration', 'rotate-clockwise')}${tool('sound', 'Sound', 'volume-off')}${tool('pause', 'Pause animation', 'player-pause')}</div>
 </dialog>`;
    const $ = (s) => root.querySelector(s);
    const dialog = $('dialog'),
      canvas = $('canvas'),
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
    const veil = $('#overture');
    const prelude = overture(veil, $('.brand img'), low);
    const pops = encore($('#surprise'), site.id);
    let view = null,
      audio = null,
      raf = 0,
      t = 0,
      px = 0,
      py = 0,
      x = 0,
      y = 0,
      previous = 0,
      tap = null,
      exitAt = null,
      paused = false,
      automatic = false;
    let lineBox = null;
    function measure() {
      if (!school || hero.hidden || lineBox) return;
      const h = $('h1').getBoundingClientRect(),
        d = dialog.getBoundingClientRect();
      lineBox = {
        x: (h.left + h.width * 0.465) / d.width,
        y: (h.bottom + h.height * 0.056) / d.height,
        w: (h.width * 0.756) / d.width,
        h: (h.height * 0.105) / d.height,
      };
    }
    let timer,
      clock,
      quality = 1,
      serial = 0,
      opening = false,
      slow = 0;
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
      pops.clear();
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
      veil.width = veil.height = 1;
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
      const phone = dialog.clientWidth < dialog.clientHeight * 0.99;

      dialog.classList.toggle('mobile', phone);
    }
    function paint() {
      if (!dialog.open) return;
      const w = dialog.clientWidth,
        h = dialog.clientHeight;
      if (!w || !h) return;
      const exit = exitAt === null ? 0 : Math.min(1, (t - exitAt) / crossing);
      const shot = cameraTime(t);
      const loopFade = loop && exitAt === null ? ramp(loopAt - 0.62, loopAt, t) : 0;
      const visible = ramp(wishAt, wishAt + 0.85, t) * (1 - ramp(0, 0.38, exit)) * (1 - loopFade);
      const scale =
        Math.min(devicePixelRatio || 1, low ? 1.45 : 2, Math.sqrt((low ? 1100000 : 2050000) / (w * h))) *
        quality;

      brand.style.opacity = String(ramp(3.9, 4.7, t) * (1 - loopFade));
      hero.hidden = visible <= 0;
      hero.style.opacity = String(visible);
      hero.style.translate = '0 ' + (1 - visible) * 13 + 'px';
      if (visible >= 0.995) measure();
      if (view) {
        // Give WebGL time to compile behind the opening shot. TV frame playback
        // uses the same clock as the scene, including on pause and manual replay.
        prelude(t, w, h);
        if (t >= 3.2 && !view.pending) view.render({ w, h, scale, t: shot, x, y, exit, lineBox });
        canvas.style.opacity = String(1 - loopFade);
        pops.render(t, w, h, view.fallback && t > 12.65, exit || loopFade);
      }
      cta.disabled = visible < 0.94 || exitAt !== null;
      dialog.classList.toggle('bright', school && t > 4.4);
      dialog.classList.toggle('settled', t > wishAt || !view);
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
      pops.clear();
      if (view) view.release();
      view = null;
      cancelAnimationFrame(raf);
      t = wishAt + 1;
      veil.hidden = true;
      dialog.style.opacity = '';
      exitAt = null;
      paused = false;
      controls();
      setAudio();
      canvas.hidden = true;
      dialog.classList.add('still');
      const img = document.createElement('picture');
      img.innerHTML =
        '<source media="(max-aspect-ratio: 99/100)" srcset="' +
        href('portrait.webp') +
        '"><img alt="" src="' +
        href('landscape.webp') +
        '">';
      const poster = dialog.querySelector('picture');
      if (poster) poster.remove();
      dialog.prepend(img);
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
      if (previous && delta > 0.062 && exitAt === null && ++slow >= 4) {
        quality = Math.max(0.57, quality * 0.82);
        slow = 0;
      }
      previous = now;
      t += Math.min(0.55, delta);
      if (view.pending && t > 3.52) t = 3.52;
      const damping = 1 - Math.exp(-Math.max(0.01, delta) * 5);
      x += (px - x) * damping;
      y += (py - y) * damping;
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
      pops.clear();
      previous = t = px = py = x = y = 0;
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
          style.href = href('scene.css?v=3&retry=' + Date.now());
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
      quality = 1;
      slow = 0;
      dialog.style.opacity = '';
      dialog.classList.remove('still', 'leaving');
      dialog.classList.toggle('tv', television || loop);
      const poster = dialog.querySelector('picture');
      if (poster) poster.remove();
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
      // The visitor can skip, pause, or change sound while the city loads.
      view = { pending: true, release() {} };
      reset(true);
      if (television || loop) pause.focus({ preventScroll: true });
      timer = setTimeout(() => {
        if (current !== serial || !opening) return;
        ++serial;
        opening = false;
        still();
      }, 9000);
      let next = null;
      try {
        if (
          !television &&
          CSS.supports('width', '1cqw') &&
          canvas.getContext('webgl2', {
            alpha: false,
            antialias: true,
            powerPreference: 'default',
            preserveDrawingBuffer: false,
          })
        ) {
          const [{ stage }, { build }] = await Promise.all([
            import('./motion.mjs'),
            import('./scene.mjs?v=3'),
          ]);
          if (current !== serial) return;
          next = await stage(canvas, build, low);
        } else {
          next = await framePlayer(canvas);
        }
      } catch (error) {
        console.warn('Using the still celebration', error);
      }
      if (current !== serial || !connected()) {
        if (next) next.release();
        return;
      }
      clearTimeout(timer);
      opening = false;
      if (!next || prefersStill()) {
        if (next) next.release();
        still();
      } else {
        view = next;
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
    on(dialog, 'pointermove', (e) => {
      px = Math.max(-1, Math.min(1, (2 * e.clientX) / dialog.clientWidth - 1));
      py = Math.max(-1, Math.min(1, (2 * e.clientY) / dialog.clientHeight - 1));
    });
    on(dialog, 'pointerleave', () => {
      px = py = 0;
    });
    on(dialog, 'pointerup', (e) => {
      if (e.pointerType === 'touch') {
        px = py = 0;
      }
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
      pops.add(t, cx, cy);
      feedback(cx);
    }
    on($('#pop'), 'click', () => celebrate(Math.random() > 0.5 ? 0.78 : 0.22, 0.26 + Math.random() * 0.36));
    on(canvas, 'pointerdown', (e) => {
      down = [e.clientX, e.clientY];
    });
    on(canvas, 'pointerup', (e) => {
      if (!down || Math.hypot(down[0] - e.clientX, down[1] - e.clientY) > 12) return;
      down = null;
      if (studio && t < 1.1) t = 1.1;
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
        else if (studio && t < 1.1) t = 1.1;
      }
    });
    on(canvas, 'webglcontextlost', (e) => {
      e.preventDefault();
      if (dialog.open) still();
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
            () => cameraTime(t),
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
      lineBox = null;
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
