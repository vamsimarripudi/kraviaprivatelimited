// Coordinates are in the desk photograph. Draw only the upper-right region,
// keeping the foreground numbers, type and desk completely untouched.
const WIDTH = 1672,
  HEIGHT = 941,
  LEFT = 770,
  BOTTOM = 520;
const TAU = Math.PI * 2;
const clamp = (n) => Math.max(0, Math.min(1, n));
const fade = (n) => {
  const p = clamp(n);
  return p * p * (3 - 2 * p);
};

// Soft discs match the focus of the harbour lights through the glass.
function brush(rgb, hot = false) {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 64;
  const c = tile.getContext("2d");
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  const stops = hot
    ? [
        [0, 1],
        [0.23, 0.92],
        [0.47, 0.49],
        [0.69, 0.14],
        [1, 0],
      ]
    : [
        [0, 1],
        [0.38, 0.55],
        [0.66, 0.19],
        [1, 0],
      ];
  for (const [offset, a] of stops) g.addColorStop(offset, "rgba(" + rgb + "," + a + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return tile;
}

function scene(ctx, low) {
  const ivory = brush("255,243,202", true);
  const honey = brush("255,181,87", true);
  const amber = brush("247,157,70");
  const glow = brush("255,226,170");
  const rng = Math.random;
  function light(sprite, x, y, w, h, strength) {
    if (strength < 0.002) return;
    ctx.globalAlpha = Math.min(1, strength);
    ctx.drawImage(sprite, x - w * 0.5, y - h * 0.5, w, h);
  }
  const dust = Array.from({ length: low ? 11 : 20 }, () => ({
    x: 1300 + rng() * 330,
    seed: rng(),
    size: 1.6 + rng() * 3.4,
    rate: 0.022 + rng() * 0.033,
  }));
  function interior(t, pulse) {
    // Constrain the delayed warm sheen to the curved upper edge of the clock.
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(1160, 374);
    ctx.lineTo(1493, 372);
    ctx.bezierCurveTo(1540, 372, 1568, 395, 1568, 450);
    ctx.lineTo(1567, 478);
    ctx.lineTo(1537, 479);
    ctx.bezierCurveTo(1535, 425, 1503, 429, 1474, 426);
    ctx.lineTo(1160, 423);
    ctx.closePath();
    ctx.clip();
    light(amber, 1422, 397, 404, 76, 0.23 * pulse);
    light(ivory, 1430 + 26 * pulse, 395, 240, 10, 0.38 * pulse);
    light(glow, 1532, 418, 50, 72, 0.27 * pulse);
    ctx.restore();
    for (const m of dust) {
      const f = (m.seed + t * m.rate) % 1;
      const x = m.x + Math.sin(t * 0.45 + 9 * m.seed) * 11;
      const y = 405 - 259 * f;
      const exposure = fade(f * 4) * fade((1 - f) * 3) * fade((x - 1280) / 190);
      light(glow, x, y, m.size, m.size, exposure * (0.12 + 0.12 * Math.sin(t * 0.63 + m.seed * 34) ** 2));
    }
  }

  function water(t, x, energy) {
    // The portion of water visible between the wharf and the clock is very shallow.
    ctx.save();
    ctx.beginPath();
    ctx.rect(788, 319, 828, 52);
    ctx.clip();
    light(amber, x, 339, 163, 82, 0.095 * energy);
    for (let i = 0; i < 14; i++) {
      const phase = t * (2 + i * 0.19) + i * 43.75;
      const horizontal = x + 7 * Math.sin(phase * 0.74) + Math.sin(i * 81.64) * i * 0.9;
      const y = 323 + i * 3.44 + Math.sin(phase * 0.49) * 1.5;
      light(
        glow,
        horizontal,
        y,
        18 + 2.6 * i,
        4.2 + Math.sin(phase * 0.8),
        energy * (0.074 + 0.053 * Math.sin(phase)),
      );
    }
    ctx.restore();
  }

  // Direction samples on a sphere, projected with a short telephoto lens.
  // Linear air resistance slows the sparks as their weight pulls the trails down.
  function shell(index) {
    const [x, y, radius] = [
      [1147, 159, 95],
      [957, 181, 64],
      [1282, 168, 82],
      [1055, 151, 85],
    ][index % 4];
    const count = Math.round(((low ? 54 : 77) * radius) / 95);
    const spin = rng() * TAU;
    const rays = Array.from({ length: count }, (_, i) => {
      const azimuth = spin + i * 2.399963 + 0.12 * rng();
      const z = (2 * (i + 0.5)) / count - 1;
      const speed = radius * Math.sqrt(1 - z * z) * (0.79 + 0.33 * rng());
      return {
        z,
        vx: Math.cos(azimuth) * speed,
        vy: Math.sin(azimuth) * speed,
        life: 1.03 + rng() * 0.98,
        heat: 0.57 + 0.42 * rng(),
        size: 9 + rng() * 5.3,
      };
    });
    return { x: x + rng() * 22 - 11, y, radius, rays };
  }

  let index = 0;
  let round = shell(index);
  let launch = 0.86;
  return (t) => {
    if (t - launch > 2.42) {
      round = shell(++index);
      launch = t + 4.5 + 2.7 * rng();
    }
    const age = t - launch;
    const { x, y, radius, rays } = round;
    ctx.clearRect(LEFT, 0, WIDTH - LEFT, BOTTOM);
    ctx.globalCompositeOperation = "lighter";
    const energy = age < 0 ? 0 : fade(age / 0.11) * Math.exp(-age * 1.42);
    if (energy > 0.01) water(t, x, energy);
    if (age > -0.77) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(788, 0);
      ctx.lineTo(1444, 0);
      ctx.lineTo(1390, 98);
      ctx.lineTo(1627, 156);
      ctx.lineTo(1627, 276);
      ctx.lineTo(788, 276);
      ctx.closePath();
      ctx.clip();
      if (age < 0) {
        const f = (age + 0.77) / 0.77;
        // A faint rising ember, seen only once it clears the silhouettes.
        for (let i = 0; i < 6; i++) {
          const u = f - i * 0.023;
          light(
            honey,
            x - (1 - u) * 8,
            y + (282 - y) * (1 - u) * (1.19 - 0.19 * u),
            11,
            12,
            (0.34 - i * 0.05) * fade(3 * f),
          );
        }
      } else {
        light(amber, x, y, 395, 322, 0.16 * energy);
        light(glow, x, y, 87 + age * 100, 74 + age * 100, 0.26 * Math.exp(-age * 6));
        const samples = low ? 6 : 10;
        for (const p of rays) {
          if (age > p.life + 0.48) continue;
          for (let i = 0; i < samples; i++) {
            const lag = i / samples;
            const dt = age - lag * Math.min(age * 0.75, 0.48);
            const burn = fade((p.life - dt) / 0.66) * fade(dt / 0.14);
            if (burn < 0.01) continue;
            const distance = 1.21 * (1 - Math.exp(-1.58 * dt));
            const lens = 1 / (1 - 0.124 * distance * p.z);
            const px = x + (p.vx * distance + dt * 6) * lens;
            const py = y + (p.vy * distance + radius * 0.133 * dt * dt) * lens;
            const size = p.size * lens * (1 + 0.14 * lag);
            const power = fade((276 - py) / 25) * burn * p.heat * (0.28 + 0.72 * fade(distance / 0.88));
            if (i === 0) light(amber, px, py, size * 2.5, size * 2.5, 0.066 * power);
            light(
              i === 0 ? ivory : honey,
              px,
              py,
              size,
              size,
              power * (i === 0 ? 0.52 : (1.9 * (1 - lag)) / samples),
            );
          }
        }
      }
      ctx.restore();
    }
    interior(t, energy);
    ctx.globalAlpha = 1;
    return age > -0.87;
  };
}

export function mountWorld(host) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx || !window.IntersectionObserver) return () => {};
  const low =
    navigator.deviceMemory <= 4 ||
    navigator.hardwareConcurrency <= 4 ||
    matchMedia("(pointer:coarse)").matches;
  const paint = scene(ctx, low);
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText =
    "position:absolute;pointer-events:none;display:block;top:0;right:0;width:" +
    ((WIDTH - LEFT) * 100) / WIDTH +
    "%;height:" +
    (BOTTOM * 100) / HEIGHT +
    "%;mix-blend-mode:screen";
  host.append(canvas);
  let frame = 0,
    timer = 0,
    previous = 0,
    time = 0;
  let visible = false,
    disposed = false,
    ready = false;
  function draw(now) {
    frame = 0;
    if (disposed || !visible || document.hidden || !ready) return;
    time += previous ? Math.min(0.13, (now - previous) / 1000) : 0;
    previous = now;
    const aerials = paint(time);
    // Use a low cadence between shells when only a few dust motes move.
    timer = setTimeout(
      () => {
        timer = 0;
        frame = requestAnimationFrame(draw);
      },
      aerials ? (low ? 28 : 20) : 90,
    );
  }
  function sync() {
    if (disposed || !visible || document.hidden || !ready) {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      frame = timer = previous = 0;
    } else if (!frame && !timer) frame = requestAnimationFrame(draw);
  }
  function size() {
    if (disposed) return;
    const scale = Math.min(low ? 1 : 1.5, (host.clientWidth / WIDTH) * Math.min(devicePixelRatio || 1, 2));
    ready = scale > 0;
    if (ready) {
      canvas.width = Math.ceil((WIDTH - LEFT) * scale);
      canvas.height = Math.ceil(BOTTOM * scale);
      const sx = canvas.width / (WIDTH - LEFT);
      ctx.setTransform(sx, 0, 0, canvas.height / BOTTOM, -LEFT * sx, 0);
    }
    sync();
  }
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  });
  observer.observe(canvas);
  const resize = window.ResizeObserver ? new ResizeObserver(size) : null;
  resize?.observe(host);
  if (!resize) window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", sync);
  size();
  return () => {
    disposed = true;
    sync();
    observer.disconnect();
    resize?.disconnect();
    if (!resize) window.removeEventListener("resize", size);
    document.removeEventListener("visibilitychange", sync);
    canvas.remove();
  };
}
