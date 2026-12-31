// For TVs without ES modules, shadow DOM or dialog support. Use the shared
// desk artwork, printed clock leaves, logo and music without touching the site's application.
(function (win, doc) {
  'use strict';
  var site = {
    id: 'company',
    name: 'KRAVIA PRIVATE LIMITED',
    mark: '/brand/kravia-logo.png',
    cta: 'Enter KRAVIA',
  };
  var prefix = '/new-year-2027/';
  var memory = false;
  var key = 'new-year-2027:' + site.id;
  var titles = {
    school: 'Stay<br>curious.',
    portfolio: 'First<br>commit<span>.</span>',
    company: 'Happy New Year',
  };
  win.openSimpleShow = function (host) {
    if (!doc.body.contains(host) || host.shadowRoot || host.stopShow) return;
    // Reserve a fixed layer before first focus, including while CSS is in flight.
    var mode = host.getAttribute('data-mode');
    var loop = host.getAttribute('data-tv') === 'true';
    var seen = memory;
    try {
      seen = seen || sessionStorage.getItem(key) === '1';
    } catch (err) {
      /* Storage is optional. */
    }
    var sheet = doc.createElement('link');
    sheet.rel = 'stylesheet';
    sheet.href = prefix + 'simple.css?v=5';
    doc.head.appendChild(sheet);
    var dock = doc.createElement('button');
    dock.id = 'simple-dock';
    dock.style.position = 'fixed';
    dock.textContent = 'Replay 2027';
    var box = doc.createElement('div');
    box.id = 'simple-show';
    box.style.position = 'fixed';
    box.className = site.id;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'New Year 2027');
    box.innerHTML =
      '<img class="ny-plate" alt=""><canvas></canvas><div class="ny-shade"></div>' +
      '<div class="ny-time" aria-hidden="true"><p>31 December 2026</p><strong></strong><p>India Standard Time</p></div>' +
      '<div class="ny-brand"><img alt="" src="' +
      site.mark +
      '">' +
      site.name +
      '</div><button class="ny-skip">Skip</button><div class="ny-message">' +
      '<p>01 January 2027</p>' +
      '<h1>' +
      titles[site.id] +
      '</h1><button>' +
      site.cta +
      ' ↗</button></div><div class="ny-tools"><button>Replay</button><button>Sound</button><button>Pause</button></div>';
    var buttons = box.querySelectorAll('button'),
      message = box.querySelector('.ny-message');
    var canvas = box.querySelector('canvas'),
      ctx = canvas.getContext && canvas.getContext('2d');
    var plate = box.querySelector('.ny-plate'),
      caption = box.querySelector('.ny-time'),
      readout = box.querySelector('.ny-time strong'),
      optics;
    function loadDesk() {
      if (win.KraviaDesk) {
        optics = win.KraviaDesk.make(plate, canvas, true);
        if (active) poster();
      }
    }
    var track,
      frame,
      clock,
      begin,
      elapsed,
      paused,
      automatic,
      index = 0,
      active = false;
    var still = !ctx || (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!win.KraviaDesk) {
      var script = doc.createElement('script');
      script.src = prefix + 'desk-optics.js?v=5';
      script.onload = loadDesk;
      script.onerror = function () {
        still = true;
        if (active) poster();
      };
      doc.head.appendChild(script);
    } else loadDesk();
    function poster() {
      if (!plate.src) plate.src = prefix + 'midnight-desk.webp';
      if (win.KraviaDesk) win.KraviaDesk.position(plate, win.innerWidth, win.innerHeight);
    }
    function paint() {
      if (!active || paused) return;
      var t = elapsed + (Date.now() - begin);
      if (automatic && !loop && t >= 15000) {
        close();
        return;
      }
      if (loop && !still && t > 24000) {
        start();
        return;
      }
      var settled = still || t >= 8200;
      box.style.opacity = automatic && !loop && !still && t > 13800 ? String((15000 - t) / 1200) : '1';
      canvas.style.display = still ? 'none' : 'block';
      if (optics) optics.draw(win.innerWidth, win.innerHeight, t / 1000, false, still);
      var seconds = Math.max(0, 8 - Math.floor(t / 1000));
      readout.textContent = seconds ? '23:59:' + (60 - seconds) : '00:00:00';
      caption.style.visibility = settled ? 'hidden' : 'visible';
      message.style.visibility = settled ? 'visible' : 'hidden';
      buttons[1].disabled = !settled;
      if (!still) frame = setTimeout(paint, t >= 7400 && t < 8300 ? 32 : 65);
      else if (!loop && automatic) frame = setTimeout(close, Math.max(50, 6500 - t));
    }
    function focus(i) {
      index = (i + buttons.length) % buttons.length;
      if (buttons[index].disabled) index = 2;
      buttons[index].focus({ preventScroll: true });
    }
    function playTrack() {
      var promise = track.play();
      if (promise && promise.catch)
        promise.catch(function () {
          buttons[3].textContent = 'Sound';
        });
    }
    function start(auto) {
      clearTimeout(frame);
      automatic = auto === true;
      if (optics) optics.clear();
      if (!active) {
        active = true;
        dock.style.display = 'none';
        host.appendChild(box);
        poster();
        if (mode === 'live') {
          memory = true;
          try {
            sessionStorage.setItem(key, '1');
          } catch (err) {
            /* Use memory. */
          }
        }
      }
      if (track) {
        track.currentTime = 0;
        playTrack();
      }
      begin = Date.now();
      var sinceMidnight = begin - Date.UTC(2026, 11, 31, 18, 30);
      elapsed = automatic && !still && mode === 'live' && sinceMidnight >= 0 && sinceMidnight < 30000 ? 8350 : 0;
      paused = false;
      buttons[4].textContent = 'Pause';
      paint();
      focus(0);
    }
    function close() {
      clearTimeout(frame);
      if (track) {
        track.pause();
        track = null;
        buttons[3].textContent = 'Sound';
      }
      active = false;
      if (optics) optics.clear();
      if (box.parentNode) host.removeChild(box);
      dock.style.display = 'block';
      dock.focus({ preventScroll: true });
    }
    function pause() {
      if (!paused) {
        elapsed += Date.now() - begin;
        paused = true;
        clearTimeout(frame);
        if (track) track.pause();
      } else {
        begin = Date.now();
        paused = false;
        paint();
        if (track) playTrack();
      }
      buttons[4].textContent = paused ? 'Play' : 'Pause';
    }
    function keys(event) {
      if (!active) return;
      var code = event.keyCode;
      if (code === 461 || code === 10009 || code === 8 || code === 27) close();
      else if ((code >= 37 && code <= 40) || code === 9) {
        var step = code === 37 || code === 38 || event.shiftKey ? -1 : 1;
        var next = (index + step + buttons.length) % buttons.length;
        if (buttons[next].disabled) next += step;
        focus(next);
      } else if (code === 13) buttons[index].click();
      else return;
      event.preventDefault();
      event.stopPropagation();
    }
    function visibility() {
      if (doc.hidden && active && !paused) pause();
    }
    function count() {
      var n = Math.max(0, Math.ceil((Date.UTC(2026, 11, 31, 18, 30) - Date.now()) / 1000));
      function pad(v) {
        return ('0' + v).slice(-2);
      }
      dock.textContent =
        '2027 · ' +
        (n <= 10 ? n : pad(Math.floor(n / 3600)) + ':' + pad(Math.floor(n / 60) % 60) + ':' + pad(n % 60));
    }
    canvas.onclick = function (event) {
      if (optics && active && !paused && !still) {
        var t = (elapsed + Date.now() - begin) / 1000;
        optics.add(t, event.clientX / win.innerWidth, event.clientY / win.innerHeight);
      }
    };
    buttons[0].onclick = buttons[1].onclick = close;
    buttons[2].onclick = start;
    buttons[3].onclick = function () {
      if (track) {
        track.pause();
        track = null;
        buttons[3].textContent = 'Sound';
        return;
      }
      track = new Audio(prefix + 'first-light.mp3');
      track.loop = true;
      buttons[3].textContent = 'Mute';
      if (!paused) playTrack();
    };
    buttons[4].onclick = pause;
    dock.onclick = start;
    host.appendChild(dock);
    win.addEventListener('resize', poster);
    doc.addEventListener('keydown', keys, true);
    doc.addEventListener('visibilitychange', visibility);
    host.stopShow = function () {
      close();
      clearInterval(clock);
      win.removeEventListener('resize', poster);
      doc.removeEventListener('keydown', keys, true);
      doc.removeEventListener('visibilitychange', visibility);
      if (dock.parentNode) host.removeChild(dock);
      if (sheet.parentNode) sheet.parentNode.removeChild(sheet);
      host.stopShow = null;
    };
    if (loop) start();
    else if (mode === 'countdown') {
      count();
      clock = setInterval(count, 1000);
    } else if (mode === 'review' || (mode === 'live' && !seen && !doc.hidden && win.pageYOffset < 80))
      start(true);
  };
})(window, document);
