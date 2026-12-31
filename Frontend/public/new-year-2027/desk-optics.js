// Classic script, also imported by the module player. One camera registration for
// the real-time renderer, low-power TV renderer and the still composition.
(function (win) {
  'use strict';
  var pi = Math.PI;
  var shutter = 7.53;
  var strike = 8;
  function ease(a, b, t) {
    var u = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  }
  function angle(t) {
    if (t < shutter) return 0;
    if (t <= strike) {
      var u = (t - shutter) / (strike - shutter);
      // A sprung detent lets go, then gravity accelerates the printed leaf.
      return pi * (0.13 * u + 0.87 * u * u);
    }
    var dt = t - strike;
    return pi - 0.135 * Math.abs(Math.sin(dt * 36)) * Math.exp(-dt * 14);
  }
  function frame(w, h) {
    var narrow = w < h * 1.04;
    var k = narrow ? Math.min(w / 864, h / 876) : Math.min(w / 1600, h / 900);
    return {
      k: k, w: 1672 * k, h: 941 * k, narrow: narrow,
      x: narrow ? w / 2 - 1210 * k : w - 1672 * k,
      y: narrow ? h * (0.615 - 0.07 * ease(0.74, 1.04, w / h)) - 548 * k : (h - 941 * k) * 0.5,
    };
  }
  function place(element, x, y, w, h) {
    var css = element.style;
    css.left = x + 'px';
    css.top = y + 'px';
    css.width = w + 'px';
    css.height = h + 'px';
  }
  function position(plate, w, h) {
    var f = frame(w, h);
    place(plate, f.x, f.y, f.w, f.h);
    return f;
  }
  function rng(seed) {
    return function () {
      seed = (1664525 * seed + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  // A printed, condensed 6 with the same stroke weight as the desk counter.
  // Both renderers use this ink mask. The original 7 is revealed behind it.
  function face(digit, bottom) {
    var paper = document.createElement('canvas'), c = paper.getContext('2d');
    paper.width = 560;
    paper.height = 404;
    c.scale(4, 4);
    if (bottom) c.translate(0, -106);
    var layer = c.createLinearGradient(0, 0, 34, 207);
    layer.addColorStop(0, '#0a0b0c');
    layer.addColorStop(0.28, '#151516');
    layer.addColorStop(0.5, '#111112');
    layer.addColorStop(1, '#101112');
    c.fillStyle = layer;
    c.fillRect(0, 0, 140, 207);
    var gold = c.createLinearGradient(4, 13, 100, 184);
    gold.addColorStop(0, '#dfbd8b');
    gold.addColorStop(0.4, '#f2cc98');
    gold.addColorStop(1, '#dfc091');
    c.fillStyle = gold;
    c.beginPath();
    if (digit === 6) {
      c.moveTo(109, 66);
      c.bezierCurveTo(109, 32, 96, 17, 71, 17);
      c.bezierCurveTo(42, 17, 30, 33, 30, 69);
      c.lineTo(30, 143);
      c.bezierCurveTo(30, 175, 43, 190, 70, 190);
      c.bezierCurveTo(98, 190, 110, 173, 110, 142);
      c.lineTo(110, 124);
      c.bezierCurveTo(110, 93, 100, 80, 81, 80);
      c.bezierCurveTo(71, 80, 64, 84, 58, 91);
      c.lineTo(58, 61);
      c.bezierCurveTo(58, 47, 62, 42, 70, 42);
      c.bezierCurveTo(79, 42, 82, 47, 82, 66);
      c.closePath();
      c.moveTo(58, 124);
      c.bezierCurveTo(58, 110, 62, 104, 70, 104);
      c.bezierCurveTo(79, 104, 82, 111, 82, 124);
      c.lineTo(82, 145);
      c.bezierCurveTo(82, 160, 79, 165, 70, 165);
      c.bezierCurveTo(62, 165, 58, 160, 58, 145);
      c.closePath();
    } else {
      c.moveTo(34, 19); c.lineTo(114, 19); c.lineTo(114, 45);
      c.bezierCurveTo(96, 87, 86, 131, 80, 188);
      c.lineTo(49, 188); c.bezierCurveTo(55, 135, 66, 88, 84, 46);
      c.lineTo(34, 46); c.closePath();
    }
    c.fill('evenodd');
    var rand = rng(4821);
    for (var i = 0; i < 6100; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,220,175,.029)' : 'rgba(0,0,0,.055)';
      c.fillRect(140 * rand(), 207 * rand(), 0.6, 0.6);
    }
    return paper;
  }

  function haze(c, x, y, radius, color, opacity) {
    if (opacity <= 0 || radius < 0.3) return;
    var g = c.createRadialGradient(x, y, 0, x, y, radius);
    g.addColorStop(0, 'rgba(' + color + ',' + opacity + ')');
    g.addColorStop(0.46, 'rgba(' + color + ',' + opacity * 0.31 + ')');
    g.addColorStop(1, 'rgba(' + color + ',0)');
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Globe-shaped shells disperse through the coastal haze. The view through the
  // glass stays just outside the focal plane of the clock on the desk.
  function shell(c, t, a, compact) {
    var dt = t - a[0], x = a[1], y = a[2], radius = a[3], tone = a[4];
    if (dt < -0.82 || dt >= 3.5) return 0;
    if (dt < 0) {
      var f = 1 + dt / 0.82, py = y + (305 - y) * (1 - f) * (1 - 0.46 * f);
      var px = x - 13 * (1 - f);
      haze(c, px, py, 7, tone, 0.8);
      c.fillStyle = 'rgba(' + tone + ',0.32)';
      c.fillRect(px - 1, py, 2, 7);
      return 0;
    }
    var rand = rng(Math.round(x * 128)), n = compact ? 38 : 78;
    var flash = Math.exp(-dt * 5.3), wind = dt * dt * 2.6;
    haze(c, x, y, 124 + dt * 23, tone, flash * 0.64);
    if (dt < 2.8) {
      var step = 1 - Math.exp(-2.25 * dt);
      var behind = 1 - Math.exp(-2.25 * Math.max(0, dt - 0.16));
      for (var i = 0; i < n; i++) {
        var phase = i * 2.39996, v = 1 - (2 * i + 1) / n;
        var r = radius * Math.sqrt(1 - v * v) * (0.72 + 0.37 * rand());
        var dx = r * Math.cos(phase), dy = r * Math.sin(phase);
        var fade = (1 - ease(0.43, 1.37 + rand() * 1.19, dt)) * (0.8 + 0.18 * Math.sin(i + dt * 19));
        if (fade < 0.015) continue;
        var sx = x + dx * step + wind, sy = y + dy * step + dt * dt * 11;
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(' + tone + ',' + fade * 0.46 + ')';
        c.lineWidth = compact ? 2.7 : 2.1;
        c.beginPath();
        c.moveTo(x + dx * behind + wind, y + dy * behind + Math.pow(Math.max(0, dt - 0.16), 2) * 11);
        c.lineTo(sx, sy);
        c.stroke();
        haze(c, sx, sy, 4.1 + 2.8 * rand(), tone, fade);
      }
    }
    var smoke = ease(0.05, 0.66, dt) * (1 - ease(0.7, 3.5, dt));
    for (var j = 0; j < 6; j++) {
      haze(c, x + 26 * Math.cos(j * 1.9) + 11 * dt, y - 6 * dt + 18 * Math.sin(j * 1.9),
        23 + dt * 17, tone, smoke * 0.058);
    }
    // Only the thin visible strip of water above the clock receives this light.
    for (var k = 0; k < 32; k++) {
      c.fillStyle = 'rgba(' + tone + ',' + (flash * 0.38 + smoke * 0.086) + ')';
      c.fillRect(x + 15 * Math.sin(k * 11 + t * 5) - 15, 324 + k * 1.5, 10 + 17 * rand(), 1);
    }
    return flash;
  }

  var champagne = '255,194,119', ivory = '255,234,199', ice = '128,201,255';
  var cues = [[1.52, 1043, 163, 61, champagne], [3.84, 1280, 185, 55, ice],
    [6.45, 913, 122, 68, ivory], [8.05, 1169, 141, 104, champagne],
    [8.56, 1373, 190, 62, ivory], [9.17, 961, 174, 89, ice],
    [10.75, 1248, 138, 91, champagne], [11.25, 864, 211, 45, ivory],
    [12.1, 1044, 128, 60, champagne]];
  function make(plate, layer, compact) {
    var ctx = layer.getContext && layer.getContext('2d');
    var manual = [], plates = null;
    function add(t, u, v) {
      var w = layer.clientWidth, h = layer.clientHeight, f = frame(w, h);
      var x = Math.max(870, Math.min(1350, (u * w - f.x) / f.k));
      var y = Math.max(95, Math.min(211, (v * h - f.y) / f.k));
      manual.push([t, x, y, 84, manual.length % 2 ? ivory : champagne]);
      if (manual.length > 4) manual.shift();
    }
    function draw(w, h, t, usingGL, still) {
      var f = position(plate, w, h);
      if (!ctx || still) return f;
      var res = Math.min(win.devicePixelRatio || 1, (compact ? 1366 : 2048) / Math.max(w, h));
      if (layer.width !== Math.round(w * res) || layer.height !== Math.round(h * res)) {
        layer.width = Math.round(w * res);
        layer.height = Math.round(h * res);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, layer.width, layer.height);
      ctx.setTransform(res * f.k, 0, 0, res * f.k, res * f.x, res * f.y);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(780, 0); ctx.lineTo(1385, 0); ctx.lineTo(1385, 115);
      ctx.lineTo(1626, 170); ctx.lineTo(1626, 370); ctx.lineTo(780, 370); ctx.closePath();
      ctx.clip();
      ctx.globalCompositeOperation = 'lighter';
      var light = 0, i;
      var moment = t < 15 ? t : 7 + (t - 15) % 8;
      for (i = 0; i < cues.length; i++) light += shell(ctx, moment, cues[i], compact);
      for (i = 0; i < manual.length; i++) light += shell(ctx, t, manual[i], compact);
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      haze(ctx, 1510, 128, 335, champagne, 0.092 + 0.016 * Math.sin(t * 1.41));
      haze(ctx, 1116, 392, 237, ivory, light * 0.117);
      haze(ctx, 1421, 649, 122, champagne, light * 0.049);
      // Warm dust in the cone of the reading lamp. Different focus distances
      // give each mote its own apparent diameter and drift.
      var rand = rng(912);
      for (i = 0; i < (compact ? 15 : 34); i++) {
        var x = 1080 + 593 * rand() + 27 * Math.sin(i + t * 0.34);
        var y = 140 + ((rand() * 539 + t * (3 + 4 * rand())) % 539);
        haze(ctx, x, y, 1.5 + rand() * 5, ivory, (0.055 + 0.071 * Math.cos(i + t)) * ease(134, 256, y));
      }
      ctx.globalCompositeOperation = 'source-over';
      if (!usingGL && t < 8.35) {
        if (!plates) plates = [face(6, false), face(6, true), face(7, true)];
        var angleX = angle(t), tilt = Math.cos(angleX), depth = Math.sin(angleX);
        ctx.save();
        ctx.globalAlpha = 1 - ease(8.17, 8.35, t);
        ctx.translate(1427.5, 548);
        ctx.rotate(0.009);
        ctx.drawImage(plates[1], -70, 2.5, 140, 101);
        ctx.fillStyle = 'rgba(0,0,0,' + depth * 0.58 + ')';
        ctx.fillRect(-70, 2.5, 140, 101);
        ctx.transform(1, 0, (tilt < 0 ? 1 : -1) * depth * 0.17, Math.abs(tilt), 0, 0);
        var top = tilt < 0 ? 2.5 : -103.5;
        ctx.drawImage(plates[tilt < 0 ? 2 : 0], -70, top, 140, 101);
        ctx.fillStyle = 'rgba(255,208,149,' + 0.20 * depth + ')';
        ctx.fillRect(-70, top, 140, 101);
        ctx.restore();
      }
      return f;
    }
    return { draw: draw, add: add, clear: function () { manual = []; } };
  }
  win.KraviaDesk = { make: make, position: position, place: place, angle: angle, face: face, frame: frame };
})(window);
