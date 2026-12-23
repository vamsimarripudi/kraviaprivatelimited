import { site, scene } from './scene.mjs';
import { phase, clamp, sin, cos, tau } from './motion.mjs';

const tag = 'midnight-show-2027';
const midnight = Date.parse('2027-01-01T00:00:00+05:30');
const storage = 'new-year-2027:' + site.id;
let shown = false;
function alreadySeen() {
  try {
    return shown || sessionStorage.getItem(storage) === '1';
  } catch {
    return shown;
  }
}
function remember() {
  shown = true;
  try {
    sessionStorage.setItem(storage, '1');
  } catch {
    /* Private browsing. */
  }
}
const isPortfolio = site.id === 'portfolio',
  isSchool = site.id === 'school';
const url = (resource) => new URL(resource, import.meta.url).href;
const arrow =
  '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 19 19 5 M6 5h13v13"/></svg>';
const replay =
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/></svg>';
const speaker =
  '<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-5v16l-5-5H3z"/><path class="mute" d="M17 10l5 5m0-5-5 5"/><path class="waves" d="M16 8q4 4 0 8M19 5q7 7 0 14"/></svg>';

class NewYearShow extends HTMLElement {
  connectedCallback() {
    const root = this.shadowRoot || this.attachShadow({ mode: 'open' });
    const abort = new AbortController();
    const on = (node, type, fn) => node.addEventListener(type, fn, { signal: abort.signal });
    const mode = this.dataset.mode,
      reviewing = mode === 'review';
    const standalone = this.hasAttribute('data-standalone');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const portraitScreen = matchMedia('(max-aspect-ratio: 9/10)');
    function preference() {
      if (!isPortfolio) return '';
      try {
        return localStorage.getItem('portfolio-motion');
      } catch {
        return '';
      }
    }
    const lite = !!(
      navigator.connection?.saveData ||
      navigator.hardwareConcurrency <= 4 ||
      preference() === 'balanced'
    );
    const noMotion = () =>
      reduce.matches || navigator.connection?.saveData || preference() === 'minimal';
    root.innerHTML = `
   <link rel="stylesheet" href="${url('scene.css')}">
   <div id="dock" hidden><button id="start">${replay}<span>Replay 2027</span></button><button id="dismiss" aria-label="Hide celebration">×</button></div>
   <dialog class="${site.id}" aria-label="New Year 2027" aria-describedby="greeting">
    <div id="sky" aria-hidden="true"><picture><source media="(max-aspect-ratio: 9/10)" srcset="${url('portrait.webp')}"><img id="art" alt="" src="${url('landscape.webp')}"></picture><canvas></canvas></div>
    <div class="bar">
     <div class="brand"><img src="${site.mark}" alt=""><span>${site.name}</span></div>
     <button id="skip" autofocus>Skip intro ${arrow}</button>
    </div>
    <div id="content">
     <h1><span>Happy New Year</span><span class="sr"> 2027</span></h1>
     <p id="greeting">${site.message}</p>
     <button id="action" class="primary">${site.cta} ${arrow}</button>
    </div>
    <div class="tools"><button id="again" title="Replay" aria-label="Replay celebration">${replay}</button><button id="sound" title="Sound" aria-label="Sound" aria-pressed="false">${speaker}</button><button id="pause" aria-label="Pause animation" title="Pause animation">Ⅱ</button></div>
    <div id="panel" hidden></div><div id="notice" role="status"></div>
   </dialog>`;
    const $ = (s) => root.querySelector(s);
    const dock = $('#dock'),
      modal = $('dialog'),
      art = $('#art'),
      canvas = $('canvas'),
      ctx = canvas.getContext('2d'),
      panel = $('#panel'),
      cta = $('#action'),
      notice = $('#notice');
    const pause = $('#pause');
    let w = 0,
      h = 0,
      px = 0,
      py = 0,
      t = 0,
      last = 0,
      raf = 0,
      interval,
      auto = false,
      paused = false;
    let playing,
      active = false,
      portrait = false,
      chosen = 0,
      angle = 0,
      drag,
      expansion,
      releaseEnd = 0;
    let audio,
      notes = -1,
      keys = '',
      lastKey = 0,
      ready = false,
      still = false;
    let watchdog, timeout;
    const getHref = (path) => (standalone ? new URL(path, site.origin).href : path);
    const wipe = () => {
      clearTimeout(timeout);
      clearInterval(interval);
      clearTimeout(watchdog);
      cancelAnimationFrame(raf);
      if (audio) {
        audio.close().catch(() => {});
        audio = null;
      }
      if (modal.open) modal.close();
      playing = null;
      active = false;
    };
    this.cleanup = () => {
      abort.abort();
      wipe();
      root.replaceChildren();
    };
    function skip() {
      wipe();
      if (standalone) {
        location.assign(site.origin);
        return;
      }
      dock.hidden = false;
      if (mode !== 'countdown') $('#start').focus({ preventScroll: true });
    }
    function resize() {
      if (!modal.open) return;
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      portrait = portraitScreen.matches;
      const dpr = Math.min(
        devicePixelRatio || 1,
        lite ? 1.25 : 2,
        Math.sqrt(3500000 / Math.max(1, w * h)),
      );
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (playing) paint();
    }
    function paint() {
      if (!w || !h || !playing) return;
      ctx.clearRect(0, 0, w, h);
      const complete = still || !panel.hidden;
      const time = complete ? site.length : t;
      art.style.opacity = String(playing.background(time));
      ctx.save();
      playing.frame(ctx, { t: time, w, h, portrait, still: complete, px, py });
      ctx.restore();
      const opacity = phase(time, site.reveal - 0.8, site.reveal);
      $('#content').style.opacity = String(opacity);
      $('#content').style.transform = 'translateY(' + (1 - opacity) * 10 + 'px)';
      $('#content').hidden = opacity === 0;
      cta.disabled = opacity < 0.98;
    }
    function soundNote(frequency, delay = 0) {
      if (!audio || audio.state !== 'running') return;
      const osc = audio.createOscillator(),
        amp = audio.createGain(),
        start = audio.currentTime + delay;
      osc.connect(amp);
      amp.connect(audio.destination);
      osc.frequency.value = frequency;
      amp.gain.setValueAtTime(0.0001, start);
      amp.gain.exponentialRampToValueAtTime(0.038, start + 0.05);
      amp.gain.exponentialRampToValueAtTime(0.0001, start + 1.74);
      osc.start(start);
      osc.stop(start + 1.75);
      osc.onended = () => {
        osc.disconnect();
        amp.disconnect();
      };
    }
    function draw(now) {
      if (!active || document.hidden || paused || !panel.hidden || still) return;
      if (!last || now - last >= (lite ? 32 : 15)) {
        if (last) t += Math.min(0.125, (now - last) / 1000);
        last = now;
        if (Math.floor(t * 1.5) !== notes) {
          notes = Math.floor(t * 1.5);
          if (notes < 17) soundNote([261.63, 392, 493.88, 587.33, 659.25, 523.25, 440, 392][notes % 8]);
        }
        paint();
        if (releaseEnd && t > releaseEnd) {
          notice.textContent = '';
          releaseEnd = 0;
          cta.hidden = false;
        }
        if (auto && t > site.length + 5) {
          skip();
          return;
        }
      }
      raf = requestAnimationFrame(draw);
    }
    function run() {
      cancelAnimationFrame(raf);
      last = 0;
      if (!active || !playing) return;
      paint();
      if (!document.hidden && !paused && panel.hidden && !still) raf = requestAnimationFrame(draw);
    }
    function start(manual = false) {
      if (!ready || !thisHost.isConnected || !ctx) return;
      if (
        !manual &&
        mode === 'live' &&
        (document.hidden ||
          window.scrollY > 80 ||
          document.querySelector('dialog[open],input:focus,textarea:focus,[contenteditable]:focus'))
      ) {
        dock.hidden = false;
        return;
      }
      if (mode !== 'countdown' && !reviewing) remember();
      dock.hidden = true;
      auto = !reviewing && !manual && !standalone;
      still = !!noMotion();
      paused = false;
      last = 0;
      notes = -1;
      releaseEnd = 0;
      notice.textContent = '';
      cta.hidden = false;
      panel.hidden = true;
      panel.replaceChildren();
      modal.classList.remove('detail');
      t = 0;
      pause.textContent = 'Ⅱ';
      pause.hidden = still;
      pause.setAttribute('aria-label', 'Pause animation');
      $('#sound').setAttribute('aria-pressed', String(!!audio));
      $('#again').hidden = still;
      try {
        playing = scene(lite);
        if (!modal.open) modal.showModal();
        active = true;
        resize();
        run();
        if (still && auto) {
          auto = false;
          timeout = setTimeout(skip, 12000);
        }
      } catch (error) {
        wipe();
        console.warn('New Year scene could not start', error);
      }
    }
    function takeControl() {
      auto = false;
      clearTimeout(timeout);
    }
    function back() {
      panel.hidden = true;
      panel.replaceChildren();
      modal.classList.remove('detail');
      cta.focus({ preventScroll: true });
      run();
    }
    function showTopic(index) {
      if (!isSchool) index = (index + site.topics.length) % site.topics.length;
      chosen = index;
      const [title, description, link, href] = site.topics[index];
      $('#item').textContent = title;
      $('#body').textContent = description;
      $('#position').textContent = String(index + 1).padStart(2, '0') + ' / 0' + site.topics.length;
      if (isPortfolio) {
        $('#go').href = getHref(href);
        $('#go').textContent = link + ' ↗';
      } else {
        angle = (-chosen * tau) / site.topics.length;
        positionOrbit();
      }
    }
    function positionOrbit() {
      if (!expansion) return;
      [...expansion.children].forEach((node, i) => {
        const a = angle + (i * tau) / site.topics.length,
          z = cos(a);
        node.style.transform =
          'translate(-50%,-50%) translate(' +
          sin(a) * 112 +
          'px,' +
          z * 27 +
          'px) scale(' +
          (1 + z * 0.18) +
          ')';
        node.style.zIndex = String(Math.round(z * 10 + 12));
        node.setAttribute('aria-pressed', String(i === chosen));
      });
    }
    function openPanel() {
      takeControl();
      cancelAnimationFrame(raf);
      panel.hidden = false;
      modal.classList.add('detail');
      const title = isSchool ? 'Make a wish' : isPortfolio ? 'My 2026 in review' : 'Explore 2027';
      panel.innerHTML = `<section aria-label="${title}"><button id="back">← Back</button><h2>${title}</h2>${isSchool ? '<div id="wishes"></div>' : `${isPortfolio ? '' : '<div id="orbit" aria-label="Explore the five areas"></div>'}<div class="topic" aria-live="polite"><h3 id="item"></h3><p id="body"></p>${isPortfolio ? '<a id="go"></a>' : ''}</div><div class="nav"><button id="prev" aria-label="Previous">←</button><span id="position"></span><button id="next" aria-label="Next">→</button></div>`}</section>`;
      $('#back').onclick = back;
      if (isSchool) {
        for (const text of site.topics) {
          const button = document.createElement('button');
          button.textContent = text;
          $('#wishes').append(button);
          button.onclick = () => {
            back();
            notice.textContent = '✦  ' + text;
            if (!still) {
              paused = false;
              setPause();
              releaseEnd = t + 5.4;
              playing.release(t);
              cta.hidden = true;
              $('#skip').focus();
              run();
            } else {
              cta.hidden = true;
              timeout = setTimeout(() => {
                notice.textContent = '';
                cta.hidden = false;
              }, 3800);
            }
            soundNote(523);
            soundNote(784, 0.2);
          };
        }
      } else {
        if (!isPortfolio) {
          expansion = $('#orbit');
          site.topics.forEach(([title], i) => {
            const button = document.createElement('button');
            button.textContent = '0' + (i + 1);
            button.setAttribute('aria-label', title);
            button.onclick = () => showTopic(i);
            expansion.append(button);
          });
          expansion.onpointerdown = (e) => {
            if (e.target.closest('button')) return;
            drag = { x: e.clientX, a: angle };
            expansion.setPointerCapture(e.pointerId);
          };
          expansion.onpointermove = (e) => {
            if (!drag) return;
            angle = drag.a + (e.clientX - drag.x) * 0.013;
            positionOrbit();
          };
          expansion.onpointerup = () => {
            if (drag) showTopic(Math.round((-angle * site.topics.length) / tau) % site.topics.length);
            drag = null;
          };
          expansion.onpointercancel = () => {
            drag = null;
            showTopic(chosen);
          };
        }
        $('#prev').onclick = () => showTopic(chosen - 1);
        $('#next').onclick = () => showTopic(chosen + 1);
        showTopic(0);
      }
      $('#back').focus();
      paint();
    }
    function setPause() {
      pause.textContent = paused ? '▶' : 'Ⅱ';
      pause.title = paused ? 'Play animation' : 'Pause animation';
      pause.setAttribute('aria-label', pause.title);
    }
    function quietAudio() {
      if (audio) {
        const job = document.hidden || paused ? audio.suspend() : audio.resume();
        job.catch(() => {});
      }
    }
    const thisHost = this;
    on($('#skip'), 'click', skip);
    on($('#dismiss'), 'click', () => {
      dock.hidden = true;
      clearInterval(interval);
    });
    on($('#start'), 'click', () => start(true));
    on(modal, 'cancel', (e) => {
      e.preventDefault();
      if (panel.hidden) skip();
      else back();
    });
    on(modal, 'pointermove', (e) => {
      px = clamp(e.clientX / w) * 2 - 1;
      py = clamp(e.clientY / h) * 2 - 1;
    });
    on(pause, 'click', () => {
      takeControl();
      paused = !paused;
      setPause();
      quietAudio();
      run();
    });
    on($('#again'), 'click', () => {
      takeControl();
      start(true);
      quietAudio();
    });
    on(cta, 'click', openPanel);
    on($('#sound'), 'click', () => {
      takeControl();
      if (audio) {
        audio.close().catch(() => {});
        audio = null;
      } else {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audio = new AC();
        audio
          .resume()
          .then(() => {
            soundNote(392);
            soundNote(523, 0.19);
            soundNote(784, 0.45);
          })
          .catch(() => {});
      }
      $('#sound').setAttribute('aria-pressed', String(!!audio));
    });
    on(window, 'keydown', (e) => {
      if (e.key === 'Tab' && modal.open) takeControl();
      if (modal.open && !panel.hidden && !isSchool && ['ArrowRight', 'ArrowLeft'].includes(e.key))
        showTopic(chosen + (e.key === 'ArrowRight' ? 1 : -1));
      if (
        !isPortfolio ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.target.closest?.('input,textarea,select,[contenteditable]')
      )
        return;
      const now = performance.now();
      keys = ((now - lastKey < 1400 ? keys : '') + e.key).slice(-4);
      lastKey = now;
      if (keys === '2027') {
        takeControl();
        start(true);
      }
    });
    on(document, 'visibilitychange', () => {
      quietAudio();
      run();
    });
    on(window, 'resize', resize);
    on(art, 'load', resize);
    on(reduce, 'change', () => {
      still = !!noMotion();
      pause.hidden = still;
      $('#again').hidden = still;
      run();
    });
    function countdown() {
      const seconds = Math.max(0, Math.ceil((midnight - Date.now()) / 1000));
      const dig = (n) => String(n).padStart(2, '0');
      $('#start span').textContent =
        seconds <= 10
          ? '2027 · ' + seconds
          : '2027 · ' +
            [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(dig).join(':');
      dock.dataset.tick = String(seconds <= 10);
    }
    // Never hold the document hostage to a missing image, stylesheet or script.
    const css = $('link');
    const styleReady = css.sheet
      ? Promise.resolve()
      : new Promise((ok, fail) => {
          on(css, 'load', ok);
          on(css, 'error', fail);
        });
    watchdog = setTimeout(() => {
      if (!ready) this.cleanup();
    }, 10000);
    Promise.all([styleReady, art.decode()])
      .then(() => {
        if (abort.signal.aborted) return;
        ready = true;
        clearTimeout(watchdog);
        if (mode === 'countdown') {
          countdown();
          interval = setInterval(countdown, 1000);
          dock.hidden = false;
        } else if ((alreadySeen() && !reviewing && !standalone) || mode === 'quiet') dock.hidden = false;
        else start();
      })
      .catch(() => {
        if (!abort.signal.aborted) this.cleanup();
      });
  }
  disconnectedCallback() {
    this.cleanup?.();
  }
}
if (!customElements.get(tag)) customElements.define(tag, NewYearShow);
