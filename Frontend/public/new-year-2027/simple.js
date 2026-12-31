// For TVs without ES modules, shadow DOM or dialog support. Use the approved
// camera frames, logo, title and music without touching the site's application.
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
    sheet.href = prefix + 'simple.css?v=4';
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
      '<canvas></canvas><div class="ny-brand"><img alt="" src="' +
      site.mark +
      '">' +
      site.name +
      '</div><button class="ny-skip">Skip</button><div class="ny-message">' +
      (site.id === 'company' ? '' : '<p>Happy New Year 2027</p>') +
      '<h1>' +
      titles[site.id] +
      '</h1><button>' +
      site.cta +
      ' ↗</button></div><div class="ny-tools"><button>Replay</button><button>Sound</button><button>Pause</button></div>';
    var buttons = box.querySelectorAll('button'),
      message = box.querySelector('.ny-message');
    var canvas = box.querySelector('canvas'),
      ctx = canvas.getContext && canvas.getContext('2d');
    var track,
      frame,
      clock,
      begin,
      elapsed,
      paused,
      images = {},
      tall,
      index = 0,
      active = false;
    var still = !ctx || (win.matchMedia && win.matchMedia('(prefers-reduced-motion: reduce)').matches);
    function poster() {
      tall = win.innerWidth < win.innerHeight;
      box.style.backgroundImage = 'url(' + prefix + (tall ? 'portrait' : 'landscape') + '.webp)';
      images = {};
    }
    function paint() {
      if (!active || paused) return;
      if (tall !== win.innerWidth < win.innerHeight) poster();
      var t = elapsed + (Date.now() - begin);
      if (!loop && t > 15000 && mode === 'live') {
        close();
        return;
      }
      var n = Math.floor(t * 0.012),
        part = Math.floor(n / 18),
        col = tall ? 3 : 6;
      var keep = {};
      if (!still && n < 90) {
        for (var j = part; j <= Math.min(part + 1, 4); j++) {
          var img = images[j] || new Image();
          if (!images[j]) img.src = prefix + (tall ? 'tall' : 'wide') + j + '.webp';
          keep[j] = img;
        }
        var page = keep[part];
        if (page.complete && page.naturalWidth) {
          var w = page.naturalWidth / col,
            h = page.naturalHeight / (18 / col);
          if (canvas.width !== w || canvas.height !== h) {
            canvas.width = w;
            canvas.height = h;
          }
          ctx.drawImage(page, (n % col) * w, Math.floor((n % 18) / col) * h, w, h, 0, 0, w, h);
        }
      }
      images = keep;
      canvas.style.display = still || n >= 90 ? 'none' : 'block';
      message.style.visibility = still || t >= 5400 ? 'visible' : 'hidden';
      buttons[1].disabled = message.style.visibility === 'hidden';
      if (!still && n < 90) frame = setTimeout(paint, 80);
      else if (loop && !still) frame = setTimeout(start, Math.max(50, 24000 - t));
      else if (mode === 'live') frame = setTimeout(close, Math.max(50, 15000 - t));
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
    function start() {
      clearTimeout(frame);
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
      elapsed = 0;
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
      images = {};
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
    doc.addEventListener('keydown', keys, true);
    doc.addEventListener('visibilitychange', visibility);
    host.stopShow = function () {
      close();
      clearInterval(clock);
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
      start();
  };
})(window, document);
