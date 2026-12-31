// A 238 × 272 crop of the desk camera frustum. Render only the mechanism that
// moves, leaving the lens, frame, lamp and all other objects at source resolution.
import { T, dispose } from './motion.mjs';
import './desk-optics.js?v=5';
import { ramp } from './overture.mjs?v=5';

const desk = window.KraviaDesk;
const crop = { x: 1321, y: 412, w: 238, h: 272 };
const lens = 3020;
const hingeX = 1427.5, hingeY = 548;
const { PI } = Math;

function mesh(root, geometry, material, x, y, z) {
  const item = new T.Mesh(geometry, material);
  item.position.set(x, y, z);
  item.castShadow = item.receiveShadow = true;
  root.add(item);
  return item;
}
function ink(root, number, lower, reverse = false) {
  const map = new T.CanvasTexture(desk.face(number, lower));
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const finish = new T.MeshPhongMaterial({
    map, specular: 0x17110a, shininess: 19,
  });
  const side = reverse ? -1 : 1;
  const panel = mesh(root, new T.PlaneGeometry(140, 101), finish,
    0, lower && !reverse ? -53 : 53, 0.83 * side);
  if (reverse) panel.rotation.x = PI;
}

export function buildClock() {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(360 * Math.atan(941 / (2 * lens)) / PI, 1672 / 941, 30, 4800);
  camera.position.set(836, -470.5, lens);
  camera.setViewOffset(1672, 941, crop.x, crop.y, crop.w, crop.h);

  const housing = new T.Group();
  housing.position.set(hingeX, -hingeY, 0);
  housing.rotation.z = -0.009;
  scene.add(housing);
  const spring = new T.Group();
  spring.position.z = 1.82;
  housing.add(spring);
  // The printed reverse is inverted on the upper half until the rotor swings
  // toward the viewer. The underlying 7 is already exposed above the spindle.
  const edge = new T.MeshPhongMaterial({ color: 0x171515, specular: 0x694934, shininess: 24 });
  const leaf = new T.RoundedBoxGeometry(140.4, 101.2, 1.6, 2, 0.72);
  mesh(spring, leaf, edge, 0, 53, 0);
  mesh(housing, leaf, edge, 0, -53, 0);
  ink(spring, 6, false);
  ink(spring, 7, true, true);
  ink(housing, 6, true);
  const bronze = new T.MeshPhongMaterial({ color: 0x74573c, specular: 0xc5a781, shininess: 84 });
  const pin = new T.CylinderGeometry(2.7, 2.7, 6.4, 18);
  for (const x of [-72.5, 72.5]) mesh(housing, pin, bronze, x, 0, 2).rotation.z = PI / 2;
  const ambient = new T.HemisphereLight(0xfffaff, 0xffedde, 2.66);
  const lamp = new T.DirectionalLight(0xffdfb6, 0.94);
  lamp.position.set(hingeX + 127, -hingeY + 390, 255);
  lamp.target.position.copy(housing.position);
  lamp.castShadow = true;
  const shadow = lamp.shadow;
  shadow.mapSize.set(512, 512);
  Object.assign(shadow.camera, { left: -152, right: 152, top: 152, bottom: -152, near: 10, far: 710 });
  shadow.camera.updateProjectionMatrix();
  shadow.bias = -0.00038;
  shadow.normalBias = 0.07;
  shadow.radius = 2;
  const windowLight = new T.DirectionalLight(0xa5cdfc, 0.19);
  windowLight.position.set(hingeX - 260, -hingeY + 40, 220);
  windowLight.target.position.copy(housing.position);
  scene.add(ambient, lamp, lamp.target, windowLight, windowLight.target);
  function pose(t) {
    const angle = desk.angle(t);
    spring.rotation.x = angle;
    // Soft blue window bounce vs warm downlight and small brass glints at contact.
    windowLight.intensity = 0.19 + 0.69 * Math.exp(-Math.abs(t - 8.05) * 8);
    lamp.intensity = 0.95 + 0.06 * Math.cos(1.7 * t) + Math.sin(angle) * 0.48;
    ambient.intensity = 2.66 - 0.48 * Math.sin(angle);
    return angle;
  }
  return { scene, camera, pose, spring };
}

export function mechanism(canvas, low) {
  const context = canvas.getContext('webgl2', {
    alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power',
  });
  if (!context) return null;
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const { scene, camera, pose } = buildClock();
  let resolution = 0;
  return {
    render(f, t) {
      canvas.hidden = t >= 8.4;
      if (canvas.hidden) return;
      const k = f.k;
      desk.place(canvas, f.x + crop.x * k, f.y + crop.y * k, crop.w * k, crop.h * k);
      canvas.style.opacity = String(1 - ramp(8.18, 8.4, t));
      const rate = Math.min(low ? 1.75 : 3.5, Math.max(1, k * (window.devicePixelRatio || 1)));
      if (rate !== resolution) {
        resolution = rate;
        renderer.setSize(Math.round(crop.w * rate), Math.round(crop.h * rate), false);
      }
      pose(t);
      renderer.render(scene, camera);
    },
    release() {
      dispose(scene);
      renderer.dispose();
      canvas.hidden = true;
    },
  };
}
