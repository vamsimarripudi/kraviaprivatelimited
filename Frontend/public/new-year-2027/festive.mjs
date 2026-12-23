// Shared effects use scene units, so camera motion and occlusion are preserved.
import { T, group, texture, vec, seeded, PI, tau, sin, cos, ease, min, max } from './motion.mjs';

export function halo(parent, color, size, streak = false) {
  const map = texture(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [s, v] of [
      [0, 1],
      [0.065, 0.83],
      [0.16, 0.49],
      [0.32, 0.2],
      [0.63, 0.05],
      [1, 0],
    ]) {
      g.addColorStop(s, 'rgba(255,255,255,' + v + ')');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    if (streak) {
      c.translate(64, 64);
      for (let i = 0; i < 4; i++) {
        c.fillStyle = '#ffffffea';
        c.beginPath();
        c.moveTo(0, -3);
        c.lineTo(61, 0);
        c.lineTo(0, 3);
        c.fill();
        c.rotate(PI / 2);
      }
    }
  });
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      fog: false,
    }),
  );
  s.scale.setScalar(size);
  parent.add(s);
  return s;
}

// One draw per shell, including the comet, tail and several thousand cooling embers.
// Individual particles have independent drag, phase and initial velocity.
export function shells(scene, low, config, blocks = false) {
  const rng = seeded(3027);
  const geometry = new T.BufferGeometry();
  const position = [],
    info = [];
  const n = blocks ? (low ? 45 : 85) : low ? 140 : 235,
    steps = blocks ? 5 : low ? 19 : 29;
  for (let i = 0; i < n; i++) {
    const a = i * 2.3999632 + 0.17 * rng(),
      y = 1 - (2 * (i + 0.5)) / n,
      amp = Math.sqrt(1 - y * y),
      f = i % 6 === 1 ? 0.48 + rng() * 0.28 : 0.81 + 0.24 * rng(),
      speed = 0.86 + rng() * 0.22;
    const p = vec(amp * cos(a), y, amp * sin(a)).multiplyScalar(f);
    const phase = rng() * 7,
      tint = rng();
    for (let j = 0; j < steps; j++) {
      position.push(p.x, p.y, p.z);
      info.push(j / steps, speed, phase, tint);
    }
  }
  for (let i = 0; i < 175; i++) {
    position.push(rng() - 0.5, rng() - 0.5, rng() - 0.5);
    info.push(i / 175, 0, rng() * 11, rng());
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3));
  geometry.setAttribute('meta', new T.Float32BufferAttribute(info, 4));
  const vert = `
    uniform float age,px,block;
    attribute vec4 meta;
    varying float strength,heat,alpha;
    void main(){
      float tail=meta.x,tm=age,phase=meta.z;
      float k=1.-tail;vec3 xyz; float core;
      heat=meta.w;
      if(meta.y<.1) {
        float h=clamp((age+.92)*1.08-tail*.75,0.,1.);
        xyz=vec3(.20*(1.-h)*sin(2.8*h+phase*.02),-1.45*pow(1.-h,1.46),.05*h)+position*(.002+.046*tail*tail);
        alpha=smoothstep(-.94,-.75,age)*k*(1.-smoothstep(-.025,.25,age));
        core=.7+1.6*pow(k,16.);
        strength=.65+1.2*pow(k,6.);
      } else {
        float sampleT=tm-tail*mix(.52,.24,block)*(.56+.44*meta.w);
        float time=max(0.,sampleT)*meta.y;
        float radius=1.22*(1.-exp(-2.24*time));
        xyz=position*radius;
        xyz.y-=.141*time*time;
        xyz.x+=.018*sin(phase)*time*time;
        float blink=.77+.23*sin(phase*16.+time*23.);
        float decay=1.-smoothstep(.68+meta.w*.6,1.66+meta.w*.82,tm);
        alpha=step(0.,sampleT)*decay*blink*pow(k,1.19);
        strength=.40+.62*k+.38*pow(k,18.);
        core=block>.5?mix(.67,1.8,k):mix(.51,1.24,k)+.32*pow(k,15.);
      }
      vec4 p=modelViewMatrix*vec4(xyz,1.);
      gl_Position=projectionMatrix*p;
      gl_PointSize=clamp(px*core,1.,22.);
    }`;
  const frag = `
    uniform vec3 color1,color2;
    uniform float block;
    varying float strength,heat,alpha;
    void main() {
      vec2 uv=gl_PointCoord*2.-1.;
      float r=dot(uv,uv);
      float light=block>.5?.9:(exp(-5.*r)+.22*exp(-2.2*r));
      vec3 c=mix(color1,color2,step(.83,heat));
      c=mix(c,vec3(1.,.93,.8),clamp(strength-1.,0.,.9));
      gl_FragColor=vec4(c,light*alpha*strength);
      #include <colorspace_fragment>
    }`;
  const all = config.map(([when, cycle, left, top, radius, color, second], j) => {
    const uniforms = {
      age: { value: 0 },
      px: { value: 2 },
      color1: { value: new T.Color(color) },
      color2: { value: new T.Color(second) },
      block: { value: blocks ? 1 : 0 },
    };
    const mesh = new T.Points(
      geometry,
      new T.ShaderMaterial({
        uniforms,
        vertexShader: vert,
        fragmentShader: frag,
        blending: T.AdditiveBlending,
        depthWrite: false,
        transparent: true,
      }),
    );
    mesh.frustumCulled = false;
    mesh.renderOrder = 7;
    const g = group(scene);
    g.add(mesh);
    mesh.rotation.y = j * 2.31;
    const core = halo(g, color, 2.6);
    return { g, core, uniforms, when, cycle, left, top, radius };
  });
  return (t, w, h, measure, locate) => {
    for (const [i, b] of all.entries()) {
      let a = t - b.when;
      if (a > 2.6) a = ((a + 0.94) % b.cycle) - 0.94;
      b.g.visible = a > -0.94 && a < 2.52;
      if (!b.g.visible) continue;
      const [x, y, z, s] = locate(b.left, b.top, b.radius, i);
      b.g.position.set(x, y, z);
      b.g.scale.setScalar(s);
      b.uniforms.age.value = a;
      b.uniforms.px.value = max(2.3, min(6.4, measure * (blocks ? 0.0074 : 0.00495))) * (i > 2 ? 0.79 : 1);
      const flash = Math.exp(-Math.abs(a) * 9);
      b.core.scale.setScalar(1.7 + max(0, a) * 0.7);
      b.core.material.opacity = (flash * 0.84 + 0.105) * ease(-0.19, 0.02, a) * (1 - ease(0.37, 1.7, a));
    }
  };
}

function star() {
  const s = new T.Shape();
  for (let j = 0; j < 10; j++) {
    const r = j % 2 ? 0.23 : 0.52,
      a = PI * 0.5 + (j * tau) / 10;
    s[j ? 'lineTo' : 'moveTo'](r * cos(a), r * sin(a));
  }
  s.closePath();
  return new T.ExtrudeGeometry(s, {
    depth: 0.088,
    bevelSegments: 1,
    bevelSize: 0.023,
    bevelThickness: 0.021,
  });
}
function ribbon() {
  const shape = new T.BufferGeometry(),
    points = [],
    idx = [];
  for (let i = 0; i <= 30; i++) {
    const a = i / 30,
      p = 11 * a;
    for (const k of [-1, 1]) points.push(0.155 * cos(p) + 0.086 * k, 0.5 - a, 0.155 * sin(p) + 0.036 * k);
    if (i < 30) idx.push(2 * i, 2 * i + 2, 2 * i + 1, 2 * i + 1, 2 * i + 2, 2 * i + 3);
  }
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  shape.setIndex(idx);
  shape.computeVertexNormals();
  return shape;
}

// Confetti is emitted by the two corners of the stage. Its motion eases from
// upward momentum to a tumbling drift, with fewer pieces after the initial cue.
export function scatter(scene, cam, low, style, begin) {
  const rng = seeded(8902);
  const school = style === 'school',
    key = style === 'key';
  const palette = (
    school
      ? [0xff4553, 0xffb200, 0x12b2ba, 0xff5e9d, 0x7848ff, 0xffdb19, 0xfd5827]
      : key
        ? [0xfe531d, 0xffb943, 0x49e5fd, 0xff5b88, 0xff9854, 0xfff2bd]
        : [0xffdea0, 0xffaf47, 0xfff9d9, 0xffcc60, 0xfff1a4, 0x5393fd]
  ).map((c) => new T.Color(c));
  const o = new T.Object3D();
  const groups = [];
  for (let k = 0; k < (school ? 3 : 1); k++) {
    const N = Math.floor((low ? 0.6 : 1) * (k === 0 ? (school ? 215 : key ? 155 : 136) : k === 1 ? 32 : 17));
    const geometry = k === 0 ? new T.BoxGeometry(1, key ? 0.92 : 0.48, 0.064) : k === 1 ? star() : ribbon();
    const items = new T.InstancedMesh(
      geometry,
      new T.MeshBasicMaterial({ side: T.DoubleSide, fog: false }),
      N,
    );
    items.frustumCulled = false;
    scene.add(items);
    const particles = Array.from({ length: N }, (_, i) => {
      const col = palette[k === 1 && i % 3 === 0 ? 1 : Math.floor(rng() * palette.length)];
      return {
        col,
        side: i % 2 ? 1 : -1,
        az: rng() * tau,
        e: rng(),
        dx: rng(),
        dy: rng(),
        d: rng(),
        seed: rng() * 21,
        slow: rng(),
      };
    });
    groups.push({ k, items, particles });
  }
  const c = new T.Color(),
    champagne = new T.Color(0xfff3cd);
  return (t, exit, aspect) => {
    cam.updateMatrixWorld(true);
    for (const { k, items, particles } of groups) {
      items.visible = t > begin && exit < 0.58;
      if (!items.visible) continue;
      let n = 0;
      for (const p of particles) {
        const life = 3.15 + 2.23 * p.slow;
        let elapsed = t - begin - p.e * (school ? 0.75 : 1.16);
        if (elapsed < 0) continue;
        const repeat = elapsed > life;
        if (repeat) {
          if (p.slow > 0.34) continue;
          elapsed = (elapsed - life) % (life * 1.6);
          if (elapsed >= life) continue;
        }
        const u = elapsed / life;
        const spread = 1 - Math.exp(-8 * u);
        const size =
          (0.011 + p.d * 0.016) * (k === 1 ? 1.62 : k === 2 ? 3.25 : key ? 0.71 : school ? 0.89 : 0.64);
        let x = repeat ? p.dx : 0.5 + p.side * (0.55 - spread * (0.03 + p.dx * 0.75)),
          y = repeat ? -0.08 + u * 1.24 : 0.84 - (0.55 + 0.93 * p.dy) * spread + 1.94 * u * u;
        x += 0.026 * sin(p.seed + elapsed * 3.5) + p.side * u * 0.12;
        y += 0.027 * cos(p.seed + elapsed * 2);
        if (y < -0.13 || y > 1.16 || x < -0.1 || x > 1.1) continue;
        if (
          t > 5.2 &&
          (aspect < 0.99
            ? y < 0.345 && x > 0.1 && x < 0.9
            : key || school
              ? x < 0.349 && y > 0.2 && y < 0.8
              : y < 0.34 && x > 0.25 && x < 0.75)
        )
          continue;
        const depth = (3.4 + 9.1 * p.d) * (1 - 0.21 * u);
        const h = 2 * depth * Math.tan((cam.fov * PI) / 360);
        const offset = cam.view;
        const px = x - 0.5 + offset.offsetX / offset.fullWidth,
          py = 0.5 - y - offset.offsetY / offset.fullHeight;
        o.position.set(px * h * aspect, py * h, -depth).applyMatrix4(cam.matrixWorld);
        const f = elapsed * (2.6 + p.slow * 5) + p.az;
        o.rotation.set(f * 0.67, p.az + f * 0.98, p.seed + f * (k === 2 ? 0.11 : 0.78));
        const s = h * min(aspect, 1) * size * (1 - ease(0.13, 0.6, exit)) * (0.8 + p.e * 0.4);
        o.scale.setScalar(s);
        o.updateMatrix();
        items.setMatrixAt(n, o.matrix);
        const angle = cos(f * 2.1);
        c.copy(p.col)
          .multiplyScalar((school ? 0.9 : 0.72) + 0.26 * angle)
          .lerp(champagne, Math.pow(max(0, angle), 8) * 0.71);
        items.setColorAt(n++, c);
      }
      items.count = n;
      items.instanceMatrix.needsUpdate = true;
      if (items.instanceColor) items.instanceColor.needsUpdate = true;
    }
  };
}
