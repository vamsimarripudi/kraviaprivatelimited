// Small tap responses also work in the frame player. The host's one clock
// controls pausing, visibility changes and cleanup for the entire celebration.
export function encore(parent, style) {
  const school = style === 'school',
    studio = style === 'portfolio',
    gold = !school && !studio;
  let canvas,
    ctx,
    bursts = [],
    last = 7.1,
    side = 1;
  const palette = school
    ? ['#ff445c', '#ffab00', '#00aeab', '#8255ef', '#ff54a0', '#ffde55']
    : studio
      ? ['#ff6b12', '#ff4053', '#4bedf2', '#ffbd44', '#ff69ae']
      : ['#ffcc7a', '#ffecb6', '#8cbaff', '#ffe2a9', '#fff8eb'];
  const tau = Math.PI * 2;
  function clear() {
    bursts = [];
    last = 7.1;
    if (canvas) canvas.remove();
    canvas = ctx = null;
  }
  function add(t, x, y, small = false) {
    if (!canvas) {
      canvas = document.createElement('canvas');
      parent.append(canvas);
      ctx = canvas.getContext('2d');
    }
    if (!ctx) return;
    if (bursts.length > 3) bursts.shift();
    const count = (gold ? 119 : school ? 54 : 75) * (small ? 0.55 : 1),
      pieces = [];
    const tint = side === 1 ? 0 : 2;
    for (let j = 0; j < count; j++) {
      const theta = gold ? j * 2.4 : Math.random() * tau;
      const velocity = gold ? 0.73 + Math.random() * 0.35 : 0.26 + 0.93 * Math.random();
      pieces.push({
        c: palette[gold ? (j % 5 === 0 ? 1 : tint) : j % palette.length],
        x: Math.cos(theta) * velocity,
        y: Math.sin(theta) * velocity - (gold ? 0.04 : 0.36),
        star: j % 4 === 0,
        r: Math.random(),
        a: theta,
        b: Math.random() * 10 - 5,
      });
    }
    side = -side;
    bursts.push({ x, y, start: t, small, pieces });
  }
  function render(t, w, h, fallback, exit) {
    if (exit > 0) {
      if (canvas) clear();
      return;
    }
    if (fallback && t > 8 && t - last > 1.83) {
      last = t;
      add(t, side < 0 ? 0.857 : 0.139, h > w ? (gold ? 0.34 : 0.44) : 0.133 + Math.random() * 0.23, true);
    }
    if (!ctx) return;
    const res = Math.min(window.devicePixelRatio || 1, 1.75, 1400 / Math.max(w, h));
    const width = Math.round(w * res),
      height = Math.round(h * res);
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(res, 0, 0, res, 0, 0);
    ctx.clearRect(0, 0, w, h);
    bursts = bursts.filter((b) => t - b.start < 1.88);
    if (!bursts.length) {
      canvas.remove();
      ctx = canvas = null;
      return;
    }
    ctx.globalCompositeOperation = school ? 'source-over' : 'lighter';
    for (const b of bursts) {
      const dt = t - b.start,
        reach = Math.min(w, h) * (0.32 + (w < h ? 0.076 : 0)) * (b.small ? 0.49 : 1);
      const pulse = (v) => 1 - Math.exp(-v * (school ? 3.8 : 3.1));
      const radius = pulse(dt),
        cx = b.x * w,
        cy = b.y * h;
      for (const p of b.pieces) {
        const x = cx + reach * p.x * radius,
          y = cy + reach * (p.y * radius + (gold ? 0.22 : 0.63) * dt * dt);
        const size = (0.53 + p.r * 0.84) * (b.small ? 0.74 : 1) * Math.min(14, Math.max(7, w * 0.012));
        ctx.globalAlpha = Math.min(1, Math.max(0, (1.78 - dt - p.r * 0.43) * 1.35));
        ctx.fillStyle = p.c;
        if (gold) {
          ctx.lineWidth = size * 0.146;
          ctx.lineCap = 'round';
          ctx.strokeStyle = p.c;
          ctx.beginPath();
          ctx.moveTo(x, y);
          const a = Math.max(0, dt - 0.16 - p.r * 0.14);
          ctx.lineTo(cx + reach * p.x * pulse(a), cy + reach * (p.y * pulse(a) + 0.22 * a * a));
          ctx.stroke();
          ctx.fillRect(x - 1, y - 1, 2, 2);
        } else if (studio) {
          const s = size * 0.51;
          ctx.fillRect(Math.round(x / s) * s, Math.round(y / s) * s, s, s);
          if (p.star && dt < 0.72) {
            ctx.fillRect(x - s * 1.5, y, s * 3, s);
            ctx.fillRect(x - s * 0.5, y - s, s, s * 3);
          }
        } else {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(p.a + dt * p.b);
          if (p.star) {
            ctx.beginPath();
            for (let i = 0; i < 10; i++) {
              const r = i % 2 ? 0.48 * size : size;
              ctx.lineTo(r * Math.sin((i * tau) / 10), r * Math.cos((i * tau) / 10));
            }
            ctx.closePath();
            ctx.fill();
          } else ctx.fillRect(-size / 2, 0, size, size * 0.72 * Math.sin(p.a + dt * 12));
          ctx.restore();
        }
      }
    }
  }
  return { add, clear, render };
}
