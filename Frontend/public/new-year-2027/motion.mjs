// Three.js r180. Frame times in seconds, normalized camera positions from top left.
import * as T from './three.mjs';
export { T };
export const { PI, sin, cos, max, min, exp, abs, sqrt, pow } = Math;
export const tau = 2 * PI,
  clamp = (x) => min(max(x, 0), 1),
  mix = (a, b, t) => a + (b - a) * t;
export function ease(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}
export const vec = (...a) => new T.Vector3(...a);
export function seeded(seed = 917) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export const solid = (color, opts = {}) => new T.MeshStandardMaterial({ color, roughness: 0.64, ...opts });
export const flat = (color, opts = {}) => new T.MeshBasicMaterial({ color, ...opts });
export function model(parent, geo, mat, x = 0, y = 0, z = 0, shadows = true) {
  const mesh = new T.Mesh(geo, mat.isMaterial || Array.isArray(mat) ? mat : solid(mat));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = shadows;
  parent.add(mesh);
  return mesh;
}
export function box(p, m, x, y, z, w, h, d, r = 0, n = 2) {
  return model(p, r ? new T.RoundedBoxGeometry(w, h, d, n, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
}
export function plane(p, m, x, y, z, w, h) {
  return model(p, new T.PlaneGeometry(w, h), m, x, y, z, false);
}
export function ball(p, m, x, y, z, rx, ry = rx, rz = rx, n = 20) {
  const o = model(p, new T.SphereGeometry(1, n, max(8, n / 2)), m, x, y, z);
  o.scale.set(rx, ry, rz);
  return o;
}
export function cylinder(p, m, x, y, z, r, h, n = 28, r2 = r) {
  return model(p, new T.CylinderGeometry(r, r2, h, n), m, x, y, z);
}
export function rod(p, m, a, b, r, n = 10) {
  const start = vec(...a),
    end = vec(...b),
    d = end.clone().sub(start),
    mid = start.lerp(end, 0.5);
  const o = cylinder(p, m, mid.x, mid.y, mid.z, r, d.length(), n);
  o.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
  return o;
}
export function tube(p, m, pts, r, steps = 40, sides = 8) {
  return model(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((v) => vec(...v))), steps, r, sides, false),
    m,
  );
}
export function texture(w, h, paint, linear = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const tex = new T.CanvasTexture(c);
  if (!linear) tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
export function label(str, font = 'bold 152px Arial', color = 'white', w = 512, h = 192) {
  return texture(w, h, (c) => {
    c.fillStyle = color;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = font;
    c.fillText(str, w * 0.5, h * 0.53, w * 0.98);
  });
}
export function photo(path) {
  return new T.TextureLoader().loadAsync(new URL(path, import.meta.url).href).then((tex) => {
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  });
}
export function grain(n = 256, repeat = 3, amount = 55) {
  const random = seeded();
  const tex = texture(
    n,
    n,
    (ctx, w, h) => {
      const image = ctx.createImageData(w, h),
        d = image.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = 255 - random() * amount;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(image, 0, 0);
    },
    true,
  );
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  return tex;
}
export function sun(scene, color, intensity, pos, target = [0, 0, 0], extent = 0, size = 1024) {
  const a = new T.DirectionalLight(color, intensity);
  a.position.set(...pos);
  a.target.position.set(...target);
  scene.add(a, a.target);
  if (extent) {
    a.castShadow = true;
    const d = a.shadow;
    d.mapSize.set(size, size);
    Object.assign(d.camera, {
      left: -extent,
      right: extent,
      bottom: -extent,
      top: extent,
      near: 0.1,
      far: 48,
    });
    d.camera.updateProjectionMatrix();
    d.bias = -0.00025;
    d.normalBias = 0.012;
    d.radius = 2.5;
  }
  return a;
}
// Merge stationary details once per material. Preserve moving hinges, lights and pivots.
export function combine(root) {
  root.updateWorldMatrix(true, true);
  const world = root.matrixWorld.clone().invert(),
    sets = new Map(),
    remove = [];
  root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || o.children.length || o.isInstancedMesh) return;
    const key = o.material.uuid + o.castShadow + o.receiveShadow;
    if (!sets.has(key)) sets.set(key, []);
    sets.get(key).push(o);
  });
  for (const list of sets.values()) {
    if (list.length < 2) continue;
    const geos = list.map((o) => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      return g.applyMatrix4(world.clone().multiply(o.matrixWorld));
    });
    const merged = T.mergeGeometries(geos, false);
    if (merged) {
      const o = list[0];
      const next = model(root, merged, o.material, 0, 0, 0, o.castShadow);
      next.receiveShadow = o.receiveShadow;
      remove.push(...list);
    }
    for (const g of geos) g.dispose();
  }
  for (const o of remove) {
    o.removeFromParent();
    o.geometry.dispose();
  }
  return root;
}
export function shoot(cam, aspect, pos, target, fov, sx = 0.5, sy = 0.5) {
  cam.position.set(...pos);
  cam.lookAt(...target);
  cam.fov = fov;
  cam.setViewOffset(aspect * 1000, 1000, (0.5 - sx) * aspect * 1000, (0.5 - sy) * 1000, aspect * 1000, 1000);
}
export function dispose(root) {
  const trash = new Set();
  root.traverse((o) => {
    if (o.isInstancedMesh) trash.add(o);
    if (o.geometry) trash.add(o.geometry);
    if (o.shadow) trash.add(o.shadow);
    if (o.material)
      for (const mat of [o.material].flat()) {
        trash.add(mat);
        for (const v of Object.values(mat)) if (v?.isTexture) trash.add(v);
        for (const u of Object.values(mat.uniforms || {})) if (u.value?.isTexture) trash.add(u.value);
      }
  });
  if (root.background?.isTexture) trash.add(root.background);
  for (const o of trash) o.dispose();
}
export async function stage(canvas, build, low) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'default',
    preserveDrawingBuffer: false,
  });
  if (!gl) throw Error('WebGL 2 unavailable');
  const engine = new T.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: false });
  engine.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.035, 160);
  let frame;
  const release = () => {
    frame?.release?.();
    dispose(scene);
    engine.resetState();
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    engine.dispose();
  };
  try {
    frame = await build(scene, camera, engine, low);
    let lastW = 0,
      lastH = 0,
      quality = 0;
    return {
      release,
      render(state) {
        const { w, h, scale } = state;
        if (w !== lastW || h !== lastH || quality !== scale) {
          lastW = w;
          lastH = h;
          quality = scale;
          engine.setSize(Math.round(w * scale), Math.round(h * scale), false);
        }
        frame({ ...state, a: w / h, portrait: w / h < 0.99 });
        engine.render(scene, camera);
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}
