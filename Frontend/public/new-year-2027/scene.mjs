import {
  phase,
  clamp,
  mix,
  glow,
  flare,
  dot,
  tau,
  sin,
  cos,
  yearPoints,
  shells,
  layer,
  line,
} from './motion.mjs';
export const site = {
  id: 'company',
  name: 'KRAVIA PRIVATE LIMITED',
  mark: '/brand/kravia-logo.png',
  origin: 'https://www.kraviaprivatelimited.com/',
  message: 'Technology for what comes next.',
  cta: 'Explore 2027',
  reveal: 5.75,
  length: 10,
  theme: '#bceaff',
  topics: [
    [
      'Artificial intelligence',
      'Intelligent tools that help people make better-informed decisions, with humans responsible for the outcome.',
    ],
    [
      'Education technology',
      'VidyaLuma brings daily school operations, academic information and family communication together.',
    ],
    [
      'Software products',
      'Purpose-built platforms for the people who use them every day, designed around real tasks.',
    ],
    [
      'Digital infrastructure',
      'Reliable services and responsible data handling support each product we build.',
    ],
    [
      'Research and innovation',
      'We explore new ideas through prototypes, real-world feedback and careful testing.',
    ],
  ],
};
export function scene(lite) {
  const swarm = yearPoints(2027, '400');
  const colors = ['#6adfff', '#b7e8ff', '#b7b1ff', '#d9b5ff'];
  const dots = colors.map(dot);
  return {
    background(t) {
      return phase(t, 3.66, 5.85);
    },
    frame(c, { w, h, t, portrait: p, still, px, py }) {
      const unit = Math.min(w, h * 1.7),
        y0 = h * (p ? 0.57 : 0.6);
      const left = p ? 0.069 : 0.134,
        top = p ? 0.4 : 0.266;
      const a = phase(t, 0.08, 1.12),
        b = phase(t, 1.01, 3.75),
        f = phase(t, 3.98, 5.87);
      const cx = w * 0.5,
        cy = h * mix(0.22, p ? 0.57 : 0.6, a);
      if (f < 1) {
        layer(c, 1 - f, () => {
          const floor = h - y0;
          for (let i = -25; i <= 25; i++)
            line(c, cx + w * i * 0.027, y0, cx + w * i * 0.16, h, '#61c7ff43', 0.8);
          for (let j = 1; j <= 15; j++) {
            const y = y0 + floor * (j / 15) ** 2;
            line(c, 0, y, w, y, '#60baff32', 1);
          }
          if (t < 2.5) {
            glow(c, cx, cy, unit * 0.35, unit * 0.23, '#347fff41');
            flare(
              c,
              cx,
              cy,
              unit * (0.025 + 0.085 * phase(t, 0.71, 1.2)) * (1 - phase(t, 1.17, 2.45)),
              '#75e4ff',
            );
          }
        });
      }
      if (!still) {
        for (let j = 0; j < 3; j++) {
          const q = ((t - 0.86 - j * 0.28) % 4.5) / 3.7;
          if (q > 0 && q < 1)
            layer(c, (1 - q) * 0.55, () => {
              c.lineWidth = 0.4 + 1.4 * (1 - q);
              c.strokeStyle = colors[j];
              c.beginPath();
              c.ellipse(cx, y0, w * Math.sqrt(q) * 0.7, h * q * 0.085, 0, 0, tau);
              c.stroke();
            });
        }
      }
      if (t > 0.7 && f < 1) {
        c.save();
        c.globalCompositeOperation = 'lighter';
        for (let i = 0; i < swarm.length; i++) {
          const [u, v, q, d, r] = swarm[i];
          const a0 = q * tau * 5;
          const blend = phase(t, 1.12 + 0.87 * d, 3.51 + 0.72 * r);
          const angle = a0 + t * 1.25 + px * 0.1;
          const radius = (0.08 + r * 0.53) * b;
          const z = cos(angle) * radius * (1 - blend);
          const perspective = 1 / (1.12 + z * 0.9 - 0.12 * blend);
          const x = cx + w * mix(radius * sin(angle), (u - 0.5) * (1 - left * 2), blend) * perspective;
          const y =
            y0 +
            h *
              mix(-b * (0.08 + r * 0.52) + 0.055 * sin(angle * 2), (top - y0 / h) * (1 - v), blend) *
              perspective;
          const col = Math.min(3, Math.floor(4 * u));
          const size = (lite ? 6 : 8) * (0.54 + r) * perspective * clamp(unit / 750 + 0.36);
          c.globalAlpha = (0.54 + 0.43 * sin(3.1 * t + d * 20)) * (1 - f) * phase(t, 0.8, 1.32);
          if (t < 2.6 && i % 11 === 0) {
            const slant = sin(angle) * size,
              k = cos(angle) * size * 0.42;
            c.fillStyle = colors[col];
            c.beginPath();
            c.moveTo(x + slant, y - size);
            c.lineTo(x - k, y);
            c.lineTo(x + k, y + size * 0.45);
            c.fill();
          } else c.drawImage(dots[col], x - size / 2, y - size / 2, size, size);
          if (i % 4 === 0 && y < y0) {
            c.globalAlpha *= 0.24;
            c.drawImage(dots[col], x - size / 2, y0 + (y0 - y) * 0.62, size, size * 1.8);
          }
        }
        c.restore();
      }
      if (t < 3.5 || still) return;
      const y1 = h * top;
      layer(c, phase(t, 3.72, 4.51), () => {
        const s = (t - 3.6) % 7;
        if (s < 2.8) {
          const x = w * (0.04 + s * 0.34);
          glow(c, x, (y0 + y1) / 2, unit * 0.057, (y0 - y1) * 0.78, '#7cdeff25');
          flare(c, x, y0, unit * 0.049, '#acdcff');
        }
        for (let j = 0; j < 4; j++) {
          const x = w * (left + (1 - 2 * left) * (0.11 + j * 0.242) + px * 0.006);
          const y = y1 + h * (0.006 + 0.012 * cos(j * 2) + py * 0.002);
          glow(c, x, y0, unit * 0.09, h * 0.027, colors[j] + '30');
          flare(c, x, y, unit * (0.014 + 0.008 * sin(j * 3 + 2.2 * t)), colors[j]);
        }
        c.globalCompositeOperation = 'lighter';
        for (let j = 0; j < 3; j++) {
          const k = (t * 0.24 + j * 0.31) % 1;
          for (let n = 0; n < 105; n++) {
            const u = (k + n / 583) % 1,
              v = (p ? 0.33 : 0.2) + 0.052 * sin(u * 11 + t * 0.4 + j * 0.35);
            const size = ((lite ? 4 : 6) * n) / 90;
            c.drawImage(dots[Math.floor(u * 4)], w * u, h * v, size, size);
          }
        }
      });
      shells(
        c,
        t,
        [
          [5.23, 0.075, p ? 0.255 : 0.18, 0.076, 8.5],
          [5.93, 0.926, p ? 0.294 : 0.26, 0.071, 8.5],
          [7.24, 0.864, 0.12, 0.043, 9.5],
        ],
        w,
        h,
        lite,
        colors,
      );
    },
  };
}
