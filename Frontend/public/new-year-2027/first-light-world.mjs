// First Light • Three.js r180. All dimensions are relative to the containing section.
import { T, vec, seeded, group, model, flat, plane, combine, ball, dispose } from './motion.mjs';
import { site } from './site.mjs';

const TAU = 2 * Math.PI;
const cone = 2 * Math.tan((21 * Math.PI) / 180);
const noop = () => {};
const slots = new Set();
const noise = `
  float hash(vec2 p) {
    vec3 v = fract(p.xyx*vec3(.1031,.103,.0973));
    v += dot(v,v.yzx + 33.33);
    return fract((v.x+v.y)*v.z);
  }
  float haze(vec2 q) {
    vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
`;

// Render a strip of geometry only when the viewing angle changes. The ocean and
// its ripples can then be animated without a second draw of every building.
function waterfront(renderer, low) {
  const district = new T.Scene();
  const lens = new T.PerspectiveCamera(42, 1, 0.05, 50);
  const target = new T.WebGLRenderTarget(1, 1, { samples: low ? 0 : 2 });
  const random = seeded(2701);
  const buildings = [];
  function tower(x, z, w, base, height, angle, depth, tone) {
    const matrix = new T.Matrix4().makeRotationY(angle);
    matrix.scale(vec(w, height, depth)).setPosition(x, base + height / 2, z);
    buildings.push({ matrix, info: [random() * 97, w, height, tone] });
  }
  for (let row = 0; row < 3; row++) {
    const count = [155, 108, 81][row];
    for (let i = 0; i < count; i++) {
      const u = (i + random() * 0.38) / count - 0.5;
      const z = 31 - row * 7.1 + random() * 1.2;
      const x = u * z * cone * 1.11;
      const w = (z * cone * (1 + random() * 1.17)) / count;
      const a = (random() - 0.5) * 1.47;
      const crown = Math.exp(-560 * (Math.abs(u) - (u > 0 ? 0.334 : 0.387)) ** 2);
      const h =
        z *
        cone *
        (0.012 + (0.028 + crown * 0.09 + Math.abs(u) * 0.1) * (0.13 + random() ** 2.4) * [1, 1.23, 0.56][row]);
      const tone = [0.45, 0.2, 0.03][row];
      tower(x, -z, w, 0, h, a, w * 0.84, tone);
      if (h > 1.09 && random() > 0.28) {
        tower(x, -z, w * 0.72, h, w * 0.39, a, w * 0.57, tone);
        if (random() > 0.31) tower(x, -z, w * 0.044, h + w * 0.39, w * 1.25, a, w * 0.044, 0.92);
      }
    }
  }
  const geometry = new T.BoxGeometry(1, 1, 1);
  const info = new T.InstancedBufferAttribute(new Float32Array(buildings.flatMap((b) => b.info)), 4);
  geometry.setAttribute('detail', info);
  const city = new T.InstancedMesh(
    geometry,
    new T.ShaderMaterial({
      vertexShader: `
      attribute vec4 detail;
      varying vec4 spec;
      varying vec2 face;
      varying float side;
      void main(){
        spec=detail;
        face=uv;
        side=abs(normal.x);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
      fragmentShader:
        noise +
        `
      varying vec4 spec;
      varying vec2 face;
      varying float side;
      void main(){
        vec2 count=max(vec2(1.),floor(spec.yz*vec2(17.,15.)));
        vec2 tile=face*count;
        vec2 local=fract(tile);
        vec2 pane=smoothstep(vec2(.1),vec2(.28),local)*smoothstep(vec2(.05),vec2(.21),1.-local);
        float seed=hash(floor(tile)+spec.x+side);
        float warm=step(.38,hash(vec2(spec.x,1.)));
        float rim=step(.978,face.y)+step(.978,face.x)*.42;
        vec3 light=mix(vec3(.39,.78,1.),vec3(1.,.77,.42),warm);
        vec3 facade=vec3(.022,.063,.137)+vec3(.22,.31,.48)*spec.w;
        facade+=vec3(.045,.062,.08)*face.y;
        facade+=vec3(.042,.037,.025)*step(.91,local.x);
        facade+=light*pane.x*pane.y*step(.46,seed)*(.18+.88*seed);
        facade+=light*rim*step(.4,fract(spec.x))*.61;
        facade*=1.-side*.35;
        if(spec.w>.9)facade=mix(vec3(.22,.29,.43),vec3(1.,.64,.34),step(.93,face.y));
        gl_FragColor=vec4(facade,1.);
      }`,
    }),
    buildings.length,
  );
  buildings.forEach(({ matrix }, i) => city.setMatrixAt(i, matrix));
  district.add(city);
  let angle = -100;
  let shape = 0;
  return {
    target,
    update(width, height, x) {
      const aspect = width / height;
      const next = Math.round(x * 26) / 26;
      const tw = Math.max(2, Math.min(low ? 1080 : 2160, Math.round(width * 1.32)));
      const th = Math.max(64, Math.min(1024, Math.round((tw / aspect) * 0.3)));
      if (shape === aspect && next === angle && tw === target.width) return;
      shape = aspect;
      angle = next;
      target.setSize(tw, th);
      // Compress the horizontal extent slightly for ultrawide displays.
      district.scale.x = Math.min(2.2, Math.max(0.82, aspect));
      lens.position.x = next * 0.26;
      const ratio = Math.min(1.33, Math.max(0.85, aspect)) / 1.33;
      lens.setViewOffset(district.scale.x, 1, 0, 0.5 - 0.3 / ratio, district.scale.x, 0.3 / ratio);
      renderer.setRenderTarget(target);
      try {
        renderer.render(district, lens);
      } finally {
        renderer.setRenderTarget(null);
      }
    },
    release() {
      dispose(district);
      target.dispose();
    },
  };
}

function ocean(scene, renderer, low, clock) {
  const strip = waterfront(renderer, low);
  const uniforms = {
    harbour: { value: strip.target.texture },
    time: clock,
    ratio: { value: 1 },
    sun: { value: 0 },
    line: { value: 0.18 },
  };
  const backdrop = plane(
    scene,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader:
        noise +
        `
      uniform sampler2D harbour;
      uniform float time,ratio,sun,line;
      varying vec2 st;
      float glow(float x,float scale){return exp(-abs(x)*scale);}
      vec3 light(vec2 p) {
        float side=abs(p.x-.5)*2.;
        float t=max(.0,p.y);
        vec3 sky=mix(vec3(.013,.038,.088),vec3(.038,.107,.207),glow(t,3.4));
        sky+=vec3(.014,.072,.134)*glow(t-.175,7.)*(.22+side);
        float beams=sin(8.*p.x+2.4*t+time*.055)+.35*sin(17.*p.x-3.*t-time*.028);
        sky+=vec3(.016,.034,.052)*beams*glow(t-.27,5.);
        float source=length(vec2((p.x-.262)*.74*ratio,t));
        float flare=glow(source,9.)+.46*glow(source,19.);
        float bank=glow(t,15.);
        float hazeLine=haze(vec2(p.x*8.+time*.009,t*45.))*.3+.77;
        sky+=vec3(.18,.28,.48)*glow(t,8.)*hazeLine;
        sky+=vec3(.58,.32,.13)*bank*(.44+.5*sun)*hazeLine;
        sky+=vec3(.88,.56,.23)*flare*(.7+sun*.3);
        sky+=vec3(.11,.15,.2)*sun*glow(t,.8);
        if(t<.30) {
          vec4 city=texture2D(harbour,vec2(p.x,t/.30));
          sky=sky*(1.-city.a)+city.rgb;
        }
        float embankment=glow(t,93.)*(.25+.75*haze(vec2(98.*p.x,3.)));
        float lights=hash(vec2(floor(p.x*430.),1.));
        sky+=vec3(1.,.61,.18)*embankment*(.59+lights*1.3);
        sky+=vec3(1.,.87,.67)*glow(t,440.)*(.43+lights);
        sky+=vec3(.84,.57,.31)*glow(source,33.);
        return sky;
      }
      void main(){
        vec2 p=vec2(st.x,st.y-line);
        vec3 rgb;
        if(p.y<0.){
          float d=-p.y/line;
          vec2 q=vec2(st.x*ratio*53.,sqrt(d)*135.);
          float a=haze(q+vec2(time*.38,-time*1.46));
          float b=haze(q*vec2(2.2,3.4)+vec2(-time*.57,time+3.*a));
          float wave=(a-.5)*.79+(b-.5)*.71;
          vec2 uv=vec2(p.x+wave*.017*d,-p.y+wave*(.012+d*.125));
          rgb=light(uv)*(.65+.36*b)*(1.-.79*smoothstep(0.,1.,d));
          rgb+=vec3(.016,.044,.097)+vec3(.14,.26,.39)*smoothstep(.25,.75,wave);
          rgb+=vec3(1.,.65,.29)*glow((p.x-.262)*ratio,22.)*smoothstep(.18,.48,wave);
          rgb*=1.-.59*smoothstep(.22,1.,d);
        }else{
          rgb=light(p);
          // One quiet meteor every thirteen seconds, crossing the left margin.
          float beat=mod(time+1.8,13.);
          if(beat<2.5) {
            vec2 delta=(st-vec2(.265-.115*beat,.837-.083*beat))*vec2(ratio,1.);
            vec2 tangent=normalize(vec2(.115*ratio,.083));
            float along=dot(delta,tangent);
            float across=dot(delta,vec2(tangent.y,-tangent.x));
            float head=glow(length(delta),270.);
            float tail=glow(across,1200.)*glow(along,29.)*step(0.,along);
            rgb+=vec3(.87,.78,.64)*smoothstep(.0,.5,beat)*(1.-smoothstep(1.65,2.45,beat))*(.93*head+.54*tail);
          }
        }
        float centre=1.-smoothstep(.04,.37,abs(p.x-.5));
        rgb*=1.-.62*centre*(1.-smoothstep(.02,.37,abs(p.y-.18)));
        rgb*=1.-.31*smoothstep(.29,.70,length(st-.5));
        rgb+=(hash(gl_FragCoord.xy)-.5)*.006;
        gl_FragColor=vec4(rgb,1.);
      }`,
    }),
    0,
    0,
    0,
    2,
    2,
  );
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -10;
  return {
    update(w, h, x, day) {
      uniforms.ratio.value = w / h;
      uniforms.sun.value = day;
      uniforms.line.value = w / h < 0.94 ? 0.135 : 0.18;
      strip.update(w, h, x);
    },
    release: strip.release,
  };
}

function finish(clock, glass = false) {
  return new T.ShaderMaterial({
    uniforms: { time: clock, glass: { value: glass } },
    vertexShader: `
      varying vec3 n,v;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        v=-eye.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader: `
      varying vec3 n,v;
      uniform float time;
      uniform bool glass;
      void main() {
        vec3 N=normalize(n);
        vec3 V=normalize(v);
        vec3 r=reflect(-V,N);
        float edge=pow(1.-max(0.,dot(N,V)),2.);
        float key=r.x*.42+r.y+.19*sin(time*.58+r.x*3.);
        float stripe=smoothstep(.0,.86,.5+.5*sin(12.*key));
        float gloss=exp(-46.*abs(key-.3))+exp(-61.*abs(r.x-.62));
        vec3 surface=mix(vec3(.49,.253,.088),vec3(1.,.847,.56),stripe);
        surface+=vec3(.38,.32,.3)*edge;
        if(glass){
          surface=mix(vec3(.018,.043,.105),vec3(.065,.20,.34),stripe);
          surface+=vec3(.18,.4,.63)*edge;
        }
        gl_FragColor=vec4(surface+vec3(1.,.91,.77)*gloss*.82,1.);
      }`,
  });
}

function ring(root, material, r, thickness, tilt = 0) {
  const arc = model(root, new T.TorusGeometry(r, thickness, 8, 96), material);
  arc.rotation.x = tilt;
  return arc;
}

function insignia(scene, clock) {
  const pivot = group(scene);
  const face = group(pivot);
  const gold = finish(clock);
  const body = model(face, new T.CylinderGeometry(0.957, 0.957, 0.17, 72), gold);
  body.rotation.x = Math.PI * 0.5;
  ring(face, gold, 0.953, 0.071);
  model(face, new T.CircleGeometry(0.911, 72), flat(0xfff2d5), 0, 0, 0.09);
  ring(face, gold, 0.835, 0.014).position.z = 0.102;
  // Use the source logo as an unlit sRGB decal at its intrinsic aspect ratio.
  const mark = new T.TextureLoader().load(site.mark);
  mark.colorSpace = T.SRGBColorSpace;
  const logo = plane(
    face,
    flat(0xffffff, { map: mark, transparent: true }),
    0,
    0,
    0.112,
    (1.08 * 247) / 284,
    1.08,
  );
  logo.renderOrder = 3;
  const tracks = group(pivot);
  const orbits = [];
  const line = flat(0xe8bd72, { transparent: true, opacity: 0.49, depthWrite: false });
  const gem = flat(0xffe6aa);
  for (let i = 0; i < 3; i++) {
    const orbit = group(tracks);
    const r = 1.34 + i * 0.54;
    ring(orbit, line, r, 0.009);
    orbit.rotation.set(0.53 + i * 0.33, 0.24 - i * 0.25, 0.49);
    const point = ball(orbit, gem, 0, 0, 0, 0.044 + i * 0.014);
    orbits.push({ orbit, r, point });
  }
  return (w, h, t, x, y) => {
    const narrow = w / h < 1.03 || w < 770;
    const z = cone * 8;
    const radius = Math.min(w * 0.042, h * 0.058);
    const screenX = narrow ? 0.893 : 0.856;
    const screenY = narrow ? 0.711 : 0.308;
    pivot.position.set(((screenX - 0.5) * w * z) / h, (0.5 - screenY) * z + 0.025 * Math.sin(t * 0.81), 0);
    pivot.scale.setScalar((radius * z) / h);
    face.rotation.set(0.12 * Math.sin(t * 0.56) + y * 0.28, 0.24 * Math.cos(t * 0.5) + x * 0.42, -0.05);
    tracks.rotation.z = 0.34 * Math.sin(0.43 * t) + 0.32 + x * 0.31;
    for (let i = 0; i < orbits.length; i++) {
      const { point, r, orbit } = orbits[i];
      const a = t * (0.43 + i * 0.075) + i * 2.09;
      orbit.rotation.y = 0.18 * Math.sin(a) + 0.12 * i;
      point.position.set(r * Math.cos(a), r * Math.sin(a), 0);
    }
  };
}

function stardust(scene, clock, low) {
  const random = seeded(2027);
  const points = new T.BufferGeometry();
  const positions = [];
  for (let i = 0; i < (low ? 310 : 725); i++) positions.push(random(), random(), random());
  points.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  const uniforms = { time: clock, mouse: { value: new T.Vector2() }, density: { value: 1 } };
  const field = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms,
      depthWrite: false,
      transparent: true,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float time,density;
      uniform vec2 mouse;
      varying vec3 tint;
      varying float intensity;
      void main(){
        float depth=pow(position.z,5.);
        vec2 loc=position.xy;
        loc+=mouse*depth*.011;
        loc.x+=.006*sin(time*.15+position.y*30.)*depth;
        loc.y=.205+.81*fract(loc.y+time*.014*depth);
        gl_Position=vec4(loc*2.-1.,.99,1.);
        gl_PointSize=(1.7+depth*4.9)*density;
        tint=mix(vec3(.57,.84,1.),vec3(1.,.76,.42),step(.46,position.z));
        intensity=(.31+.19*cos(time*.89+position.x*230.))*(.25+.75*smoothstep(.12,.37,abs(loc.x-.5)));
      }`,
      fragmentShader: `
      varying vec3 tint;
      varying float intensity;
      void main(){
        vec2 d=gl_PointCoord-.5;
        float d2=dot(d,d);
        gl_FragColor=vec4(tint,(exp(-d2*13.)*.61+exp(-d2*59.))*intensity);
      }`,
    }),
  );
  field.frustumCulled = false;
  scene.add(field);
  return (x, y, scale) => {
    uniforms.mouse.value.set(x, -y);
    uniforms.density.value = scale;
  };
}

function constellation(scene, clock, product) {
  const system = group(scene);
  const navy = finish(clock, true);
  const gold = finish(clock);
  const wire = flat(0xeac486, { transparent: true, opacity: 0.54, depthWrite: false });
  const ice = flat(0x93d9ff, { transparent: true, opacity: 0.46, depthWrite: false });
  const travellers = [];
  if (product) {
    const podium = group(system);
    for (let i = 0; i < 3; i++) {
      const r = 1.6 - 0.25 * i;
      model(podium, new T.CylinderGeometry(r, r, 0.126, 72), navy, 0, i * 0.15, 0);
      ring(podium, gold, r, 0.016, Math.PI * 0.5).position.y = i * 0.15 + 0.055;
    }
    podium.position.y = -1.34;
    const centre = group(system);
    for (let i = 0; i < 4; i++) {
      const layer = model(
        centre,
        new T.RoundedBoxGeometry(1.41, 0.155, 1.41, 3, 0.056),
        i === 1 ? gold : navy,
        0,
        (i - 1.5) * 0.315,
        0,
      );
      travellers.push((t) => {
        layer.rotation.y = t * 0.19 + i * 0.08;
        layer.position.y = (i - 1.5) * (0.305 + 0.052 * Math.sin(t * 1.42));
      });
    }
    ring(centre, wire, 1.37, 0.008, Math.PI * 0.41).rotation.y = -0.49;
    centre.position.y = 0.13;
  } else {
    // Fibonacci sphere with short, straight, solid beams merged into one draw per material.
    const structure = group(system);
    const nodes = [];
    for (let i = 0; i < 68; i++) {
      const y = 1 - (2 * (i + 0.5)) / 68;
      const a = i * 2.399963;
      const r = Math.sqrt(1 - y * y);
      const p = vec(r * Math.cos(a), y, r * Math.sin(a)).multiplyScalar(1.7);
      ball(structure, i % 3 ? gold : ice, p.x, p.y, p.z, i % 7 === 0 ? 0.059 : 0.032, undefined, undefined, 8);
      for (const q of nodes) {
        const d = q.clone().sub(p);
        if (d.length() > 0.84) continue;
        const beam = model(
          structure,
          new T.CylinderGeometry(0.0045, 0.0045, d.length(), 4),
          i % 4 ? ice : wire,
        );
        beam.position.lerpVectors(p, q, 0.5);
        beam.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize());
      }
      nodes.push(p);
    }
    combine(structure);
    for (let i = 0; i < 3; i++) {
      const path = group(system);
      path.rotation.set(Math.PI * 0.4, i * 0.64, 0.6);
      const r = 1.89 + i * 0.103;
      ring(path, i ? wire : ice, r, 0.0065);
      const jet = ball(path, gold, 0, 0, 0, 0.055);
      travellers.push((t) => jet.position.set(r * Math.cos(t * 0.77 + i), r * Math.sin(t * 0.77 + i), 0));
    }
  }
  return (w, h, t, x, y) => {
    const a = w / h;
    system.position.set((a > 1.18 ? 0.268 : 0.197) * cone * 8 * a, product ? -0.29 : 0, 0);
    system.scale.setScalar(Math.min(1.12, Math.max(0.5, a * 0.62)));
    system.rotation.set(
      (product ? 0.31 : 0.15) + y * 0.22,
      x * 0.53 + (product ? 0.72 : t * 0.104),
      product ? 0 : -0.29,
    );
    for (const move of travellers) move(t);
  };
}

function createWorld(host, kind, low) {
  const city = kind === 'city';
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'display:block;width:100%;height:100%;pointer-events:none';
  const options = { alpha: true, antialias: !low && !city, powerPreference: 'low-power' };
  const gl = canvas.getContext('webgl2', options);
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({ canvas, context: gl, ...options });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(42, 1, 0.02, 90);
  camera.position.z = 8;
  const clock = { value: 0 };
  let bank, sparkle, update;
  const release = () => {
    canvas.remove();
    bank?.release();
    dispose(scene);
    renderer.dispose();
    renderer.forceContextLoss();
  };
  try {
    if (city) {
      bank = ocean(scene, renderer, low, clock);
      sparkle = stardust(scene, clock, low);
      update = insignia(scene, clock);
    } else update = constellation(scene, clock, kind === 'product');
    host.append(canvas);
  } catch (error) {
    release();
    throw error;
  }
  let width = 0,
    height = 0;
  return {
    canvas,
    release,
    render(w, h, t, x, y, quality) {
      const budget = city ? (low ? 460000 : 1350000) : low ? 265000 : 650000;
      const dpr = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(budget / (w * h))) * quality;
      const targetW = Math.max(1, Math.round(w * dpr));
      const targetH = Math.max(1, Math.round(h * dpr));
      if (width !== targetW || height !== targetH) {
        width = targetW;
        height = targetH;
        renderer.setSize(width, height, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
      clock.value = t;
      if (city) {
        // Keep the text on navy throughout the day. Only the horizon brightens.
        const hour = (Date.now() / 3600000 + 5.5) % 24;
        const daylight = Math.max(0, -Math.cos((hour * TAU) / 24));
        bank.update(width, height, x, daylight);
        sparkle(x, y, dpr);
      }
      update(w, h, t, x, y);
      renderer.render(scene, camera);
    },
  };
}

// A section owns a context only while visible. The cap leaves headroom for
// the full-screen show, video decoding and other canvases on the same page.
export function mountWorld(host, kind = 'city') {
  if (
    !host ||
    !['city', 'network', 'product'].includes(kind) ||
    !window.WebGL2RenderingContext ||
    document.documentElement.hasAttribute('data-tv') ||
    navigator.connection?.saveData ||
    !window.IntersectionObserver
  )
    return noop;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const low =
    navigator.deviceMemory <= 4 || navigator.hardwareConcurrency <= 4 || matchMedia('(pointer:coarse)').matches;
  let w = host.clientWidth,
    h = host.clientHeight;
  let world = null,
    visible = false,
    disposed = false,
    failed = false;
  let x = 0,
    y = 0,
    px = 0,
    py = 0,
    elapsed = 0,
    quality = 1,
    previous = 0,
    frame = 0,
    slow = 0, stalls = 0;
  function pointer(e) {
    if (!world || !visible || reduce.matches) return;
    const box = host.getBoundingClientRect();
    px = Math.max(-1, Math.min(1, ((e.clientX - box.left) * 2) / w - 1));
    py = Math.max(-1, Math.min(1, ((e.clientY - box.top) * 2) / h - 1));
  }
  function draw(now) {
    frame = 0;
    if (!world || !visible || document.hidden || disposed || !w || !h) return;
    const delta = previous ? now - previous : 0;
    if (delta === 0 || delta >= (low ? 32 : 15)) {
      previous = now;
      elapsed += Math.min(delta, 70) / 1000;
      // Software renderers can starve navigation. Yield the background to
      // the same pre-rendered scene after repeated frames over 220 ms.
      stalls = delta > 220 ? stalls + 1 : Math.max(0,stalls - 1);
      if(stalls >= 4){ disable(); return; }
      if (delta > 65 && quality > 0.61) {
        if (++slow >= 5) {
          quality *= 0.79;
          slow = 0;
        }
      } else slow = Math.max(0, slow - 1);
      x += (px - x) * 0.091;
      y += (py - y) * 0.091;
      try {
        world.render(w, h, elapsed, x, y, quality);
      } catch {
        disable();
        return;
      }
    }
    frame = requestAnimationFrame(draw);
  }
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    previous = 0;
    if (!world) return;
    world.canvas.removeEventListener('webglcontextlost', disable);
    world.release();
    world = null;
    slots.delete(host);
    window.dispatchEvent(new Event('kravia:world-slot'));
  }
  function disable() {
    failed = true;
    stop();
  }
  function sync() {
    if (disposed || failed || !visible || !w || !h || reduce.matches) {
      stop();
      return;
    }
    if (document.hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
      return;
    }
    if (!world) {
      if (slots.size >= (low ? 2 : 3)) return;
      try {
        world = createWorld(host, kind, low);
      } catch {
        failed = true;
        return;
      }
      if (!world) {
        failed = true;
        return;
      }
      slots.add(host);
      world.canvas.addEventListener('webglcontextlost', disable);
    }
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    w = host.clientWidth;
    h = host.clientHeight;
    sync();
  }
  const observer = new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  });
  observer.observe(host);
  const sizes = window.ResizeObserver ? new ResizeObserver(resize) : null;
  sizes?.observe(host);
  if (!sizes) window.addEventListener('resize', resize);
  window.addEventListener('pointermove', pointer, { passive: true });
  window.addEventListener('kravia:world-slot', sync);
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', sync);
  return () => {
    disposed = true;
    observer.disconnect();
    sizes?.disconnect();
    if (!sizes) window.removeEventListener('resize', resize);
    window.removeEventListener('pointermove', pointer);
    window.removeEventListener('kravia:world-slot', sync);
    document.removeEventListener('visibilitychange', sync);
    reduce.removeEventListener?.('change', sync);
    stop();
  };
}
