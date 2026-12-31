// Shared cue sheet for the live camera and the baked camera on lower-powered TVs.
// Number lift and fireworks stay on their original animation curves.
export const wishAt = 10;
export const leaveAt = 12.75;
export const crossing = 2.25;
export const loopAt = 24;
export function cameraTime(seconds) {
  if (seconds < 4) return 0;
  if (seconds < 7) return (seconds - 4) * (2.18 / 3);
  if (seconds < 10) return 2.18 + (seconds - 7) * (3.17 / 3);
  return 5.35 + seconds - 10;
}
export function ramp(start, end, t) {
  const x = Math.max(0, Math.min(1, (t - start) / (end - start)));
  return x * x * (3 - 2 * x);
}

// Sample only the approved mark's opaque pixels. Its final appearance uses the
// unchanged source image at its original aspect ratio on a luminous background.
function footprint(image, compact) {
  const sample = document.createElement('canvas');
  const context = sample.getContext('2d', { willReadFrequently: true });
  if (!context || !image.naturalWidth) return [];
  const w = (sample.width = compact ? 36 : 57);
  const h = (sample.height = Math.round(w * image.naturalHeight / image.naturalWidth));
  context.drawImage(image, 0, 0, w, h);
  const rgba = context.getImageData(0, 0, w, h).data;
  const nodes = [];
  for (let i = 0; i < w * h; i++) {
    if (rgba[i * 4 + 3] < 165) continue;
    // A deterministic 3D spherical distribution projects toward the brand mark.
    const z = 1 - (i + 0.5) * 2 / (w * h);
    const rho = Math.sqrt(1 - z * z);
    const angle = i * 2.399963;
    nodes.push({
      x: ((i % w) + 0.5 - w / 2) / h,
      y: (Math.floor(i / w) + 0.5) / h - 0.5,
      u: Math.cos(angle) * rho, v: Math.sin(angle) * rho, z,
      phase: (Math.sin(i * 72.21) + 1) / 2,
    });
  }
  return nodes;
}

export function overture(canvas, mark, compact) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => { canvas.hidden = true; };
  let points;
  function glow(x, y, r, stops) {
    const radial = ctx.createRadialGradient(x, y, 0, x, y, r);
    for (const [pos, color] of stops) radial.addColorStop(pos, color);
    ctx.fillStyle = radial;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  return function draw(t, w, h) {
    canvas.hidden = t >= 4.45;
    if (canvas.hidden) return;
    if (!points && mark.naturalWidth) {
      try { points = footprint(mark, compact); } catch { points = []; }
    }
    const res = Math.min(window.devicePixelRatio || 1, 2, (compact ? 1152 : 2100) / Math.max(w, h));
    const width = Math.max(1, Math.round(w * res)), height = Math.max(1, Math.round(h * res));
    if (width !== canvas.width || height !== canvas.height) {
      canvas.width = width;
      canvas.height = height;
    }
    const side = Math.min(w, h);
    const size = Math.min(0.245 * side, 284);
    const flight = ramp(3.65, 4.45, t);
    canvas.style.opacity = String(1 - flight);
    ctx.setTransform(res, 0, 0, res, width / 2, height / 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#01051a';
    ctx.fillRect(-w, -h, w * 2, h * 2);
    glow(0, 0, side * 0.84, [[0, '#102e66'], [0.45, '#061434'], [1, '#01051a']]);

    // One golden star, a suspended trail and a lens flare on the first beat.
    const focus = ramp(0, 1.87, t);
    const fade = 1 - ramp(1.95, 2.33, t);
    if (fade > 0) {
      const point = (u) => [
        -0.39 * side * (1 - u) * Math.cos(5.1 * u),
        0.22 * side * (1 - u) * Math.sin(6.9 * u + 0.7),
      ];
      const [x, y] = point(focus);
      for (let i = 1; i < 94; i++) {
        const k = i / 94;
        const [tx, ty] = point(Math.max(0, focus - 0.21 * k));
        ctx.globalAlpha = 0.68 * fade * (1 - k) * Math.sin(Math.PI * focus);
        ctx.fillStyle = '#ffbf64';
        const r = side * 0.005 * (1 - k);
        ctx.fillRect(tx - r / 2, ty - r / 2, r, r);
      }
      const r = side * (0.063 + focus * 0.06 + 0.12 * ramp(1.55, 1.98, t));
      ctx.globalAlpha = fade;
      glow(x, y, r, [[0, '#fffde8'], [0.03, '#ffdf8d'], [0.13, '#f6993999'], [0.45, '#ff922926'], [1, '#ff962500']]);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.3 - focus * 0.3);
      ctx.fillStyle = '#ffefc1';
      for (const d of [0.64, 0.32, 0.64, 0.32]) {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.018);
        ctx.lineTo(r * d, 0);
        ctx.lineTo(0, r * 0.018);
        ctx.fill();
        ctx.rotate(Math.PI * 0.5);
      }
      ctx.restore();
    }
    if (t < 1.8 || !mark.naturalWidth) return;
    const seal = ramp(2.64, 3.05, t);
    if (seal > 0) {
      ctx.globalAlpha = seal * (1 - flight);
      glow(0, 0, size * (1.42 + flight), [
        [0, '#ffffff'], [0.49, '#fcfdff'], [0.53, '#ffedbf'], [0.54, '#d89839'],
        [0.55, '#273e76'], [0.56, '#f3cf85'], [0.565, '#2851a3aa'], [0.75, '#2446a242'], [1, '#0d347600'],
      ]);
      const logoW = size * mark.naturalWidth / mark.naturalHeight;
      ctx.drawImage(mark, -logoW / 2, -size / 2, logoW, size);
    }
    const gather = ramp(1.88, 2.72, t);
    const burst = ramp(1.8, 2.18, t) * (1 - gather) + flight * 2.9;
    const turn = 2 * (1 - gather) + flight;
    const sin = Math.sin(turn), cos = Math.cos(turn);
    const core = 1 - seal + flight;
    if (core <= 0.001 || !points) return;
    for (const p of points) {
      const depth = 2.1 - burst * (p.z * cos - p.u * sin);
      if (depth < 0.25) continue;
      const extent = side * 0.63 * burst / depth;
      const x = size * p.x * gather + (p.u * cos + p.z * sin) * extent;
      const y = size * p.y * gather + p.v * extent;
      const d = Math.max(1, (compact ? 0.021 : 0.013) * size * (0.56 + p.phase));
      ctx.globalAlpha = Math.min(1, core * (0.52 + p.phase * 0.48));
      ctx.fillStyle = p.phase > 0.7 ? '#ffdf8e' : p.phase > 0.35 ? '#fff8de' : '#9fc2ff';
      ctx.fillRect(x - d / 2, y - d / 2, d, d);
    }
  };
}
