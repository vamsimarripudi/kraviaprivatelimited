// All effects use logical pixels and a frame clock. No external resources or network calls.
export const tau = Math.PI * 2,
  { sin, cos, pow, abs, sqrt } = Math;
export const clamp = (v) => Math.max(0, Math.min(1, v)),
  mix = (a, b, f) => a + (b - a) * f;
export function phase(t, a, b) {
  const p = clamp((t - a) / (b - a));
  return p * p * (3 - 2 * p);
}
export function seed(n = 7427) {
  return () => (n = (n * 1664525 + 1013904223) >>> 0) / 4294967296;
}
export function glow(c, x, y, w, h, color) {
  if (w <= 0 || h <= 0) return;
  c.save();
  c.translate(x, y);
  c.scale(w, h);
  const light = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  c.fillStyle = light;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
export function line(c, x, y, x2, y2, color, weight = 1) {
  c.strokeStyle = color;
  c.lineWidth = weight;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x2, y2);
  c.stroke();
}
export function layer(c, opacity, fn) {
  if (opacity <= 0) return;
  c.save();
  c.globalAlpha *= clamp(opacity);
  fn();
  c.restore();
}
export function sprite(size, paint) {
  const img = document.createElement('canvas');
  img.width = img.height = size;
  paint(img.getContext('2d'), size);
  return img;
}
export function dot(color) {
  return sprite(40, (c) => {
    glow(c, 20, 20, 20, 20, color + '66');
    glow(c, 20, 20, 8, 8, color);
    c.fillStyle = 'white';
    c.beginPath();
    c.arc(20, 20, 2.2, 0, tau);
    c.fill();
  });
}
export function flare(c, x, y, r, tint) {
  glow(c, x, y, r, r, tint + '90');
  glow(c, x, y, r * 0.24, r * 0.24, '#ffffff');
  glow(c, x, y, r * 1.7, r * 0.035, tint);
  glow(c, x, y, r * 0.04, r * 0.76, '#ffffff');
}
// Seeded fireworks. Each shell launches, bursts on a sphere, slows under drag,
// then falls under gravity. Older positions define the length of the spark trails.
export function shells(c, t, cues, w, h, lite, colors) {
  const scale = Math.min(w, h * 1.6);
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.lineCap = 'round';
  for (const [i, [start, px, py, size, period]] of cues.entries()) {
    const dt = ((t - start + 0.65) % period) - 0.65;
    if (dt < -0.65 || dt > 2.6) continue;
    const R = scale * size,
      X = w * px,
      Y = h * py,
      rng = seed(i * 171 + 42),
      col = colors[i % colors.length];
    if (dt < 0) {
      const y = Y + dt * dt * R * 3.2;
      line(c, X, y, X - 2, y + R * 0.17, col + '72', 1);
      glow(c, X, y, R * 0.025, R * 0.038, col);
      continue;
    }
    const fade = 1 - phase(dt, 0.55, 2.53);
    glow(c, X, Y, R * (0.1 + dt * 0.7), R * (0.1 + dt * 0.7), col + '16');
    if (dt < 0.33) flare(c, X, Y, R * 0.26 * (1 - dt / 0.33), col);
    const n = lite ? 58 : 129;
    for (let j = 0; j < n; j++) {
      const theta = 2.399963 * j,
        depth = 1 - ((j + 0.5) * 2) / n;
      const speed = R * (0.78 + rng() * 0.43) * sqrt(1 - depth * depth);
      const vx = cos(theta) * speed,
        vy = sin(theta) * speed;
      const travel = 1 - Math.exp(-2 * dt),
        earlier = Math.max(0, dt - (0.3 + rng() * 0.37));
      const x = X + vx * travel,
        y = Y + vy * travel + R * 0.098 * dt * dt;
      const before = 1 - Math.exp(-2 * earlier);
      c.globalAlpha = fade * (0.47 + 0.52 * rng()) * (0.82 + 0.18 * sin(15 * dt + j));
      line(
        c,
        X + vx * before,
        Y + vy * before + R * 0.098 * earlier * earlier,
        x,
        y,
        col,
        0.7 + rng() * 0.72,
      );
      c.fillStyle = j % 3 ? '#ffffdf' : col;
      c.fillRect(x, y, 1.7, 1.7);
      if (!lite && j % 3 === 0) {
        for (let k = 1; k <= 5; k++) {
          const s = dt - 0.068 * k;
          if (s < 0) break;
          c.globalAlpha *= 0.76;
          const a = 1 - Math.exp(-2 * s);
          c.fillRect(X + vx * a, Y + vy * a + R * 0.098 * s * s, 1.1, 1.3);
        }
      }
    }
    c.globalAlpha = 1;
  }
  c.restore();
}
export function stars(count = 95) {
  const r = seed();
  const list = Array.from({ length: count }, () => [r(), r(), r(), r() * tau]);
  return (c, t, w, h, amount = 0.7) => {
    c.save();
    c.fillStyle = '#ffefce';
    for (const [x, y, s, f] of list) {
      c.globalAlpha = amount * (0.52 + 0.43 * sin(f + 1.9 * t));
      c.fillRect(x * w, y * h, s * 1.6 + 0.25, s * 1.6 + 0.25);
    }
    c.restore();
  };
}
// Distribute the lights evenly over stroked paths. SVG lengths work independently
// of the platform's fonts, including while the page's own fonts are loading.
export function yearPoints(count, weight = 'bold') {
  const two = 'M30 94 C35 -2 213 -2 211 94 C210 170 32 187 30 282 L218 282';
  const zero = 'M123 26 C47 26 34 78 34 157 S48 288 123 288 S212 235 212 157 S198 26 123 26 Z';
  const seven = 'M25 31 L219 31 L95 287';
  const rand = seed(),
    out = [],
    tracks = [two, zero, two, seven].map((d) => {
      const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', d);
      return { el: p, len: p.getTotalLength() };
    });
  const total = tracks.reduce((v, p) => v + p.len, 0),
    sw = weight === 'bold' ? 53 : 34;
  const bands = Math.max(2, Math.round(Math.sqrt((count * sw) / total)));
  for (const [digit, { el, len }] of tracks.entries()) {
    const n = digit === 3 ? count - out.length : Math.round((count * len) / total);
    for (let j = 0; j < n; j++) {
      const s = len * clamp((j + (rand() - 0.5) * bands * 0.72) / n);
      const a = el.getPointAtLength(s),
        b = el.getPointAtLength(s + 1);
      const normal = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
      const offset = sw * (((j % bands) + 0.5 + (rand() - 0.5) * 0.82) / bands - 0.5);
      out.push([
        (digit * 271 + a.x + cos(normal) * offset) / 1060,
        (a.y + sin(normal) * offset) / 312,
        rand(),
        rand(),
        rand(),
      ]);
    }
  }
  return out;
}
