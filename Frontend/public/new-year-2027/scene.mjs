// Midnight tide. A mirrored camera and a separate water pass reflect the scene
// including the moving digits, pyrotechnics, stage lights and articulated fins.
import {
  T,
  PI,
  sin,
  cos,
  min,
  max,
  ease,
  mix,
  seeded,
  model,
  group,
  texture,
  flat,
  plane,
  cylinder,
  vec,
  shoot,
} from './motion.mjs';
import { digits } from './numerals.mjs';
import { shells, scatter, halo } from './festive.mjs';

function skyline(low) {
  const random = seeded(172);
  return texture(low ? 2048 : 4096, low ? 1024 : 2048, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    for (const [s, c] of [
      [0, '#010319'],
      [0.44, '#020921'],
      [0.73, '#061338'],
      [0.866, '#102657'],
      [0.944, '#204591'],
      [1, '#e4a370'],
    ])
      g.addColorStop(s, c);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const spot = (x, y, r, rgb, alpha) => {
      const p = ctx.createRadialGradient(x, y, 0, x, y, r);
      p.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
      p.addColorStop(1, 'rgba(' + rgb + ',0)');
      ctx.fillStyle = p;
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    for (let i = 0; i < 5900; i++) {
      const x = random() * w,
        y = h * (0.1 + random() * 0.86);
      ctx.fillStyle = 'rgba(222,231,255,' + (0.14 + 0.81 * random()) + ')';
      const s = (0.19 + random() ** 5 * 1.47) * (low ? 0.8 : 1);
      ctx.fillRect(x, y, s, s);
      if (i % 23 === 0) spot(x, y, 13, '136,169,254', 0.225);
    }
    for (let j = 0; j < 350; j++) {
      const x = random() * w,
        y = h * (0.62 + 0.21 * Math.sin(x * 0.005) + 0.26 * random());
      spot(x, y, random() * h * 0.148, '61,85,177', random() * 0.06);
    }
    for (let layer = 0; layer < 3; layer++) {
      for (let x = 0; x < w;) {
        const ww = w * (0.0022 + 0.007 * random());
        const ht = (0.015 + random() ** 3 * 0.07 + random() ** 22 * 0.08) * h * (0.66 + 0.16 * layer);
        const y = h - ht;
        ctx.fillStyle = ['#203566', '#10244d', '#060f2b'][layer];
        ctx.fillRect(x, y, ww, ht);
        ctx.fillStyle = '#030b2266';
        ctx.fillRect(x, y, 0.284 * ww, ht);
        if (random() > 0.74) {
          ctx.fillStyle = '#0c1d39';
          ctx.fillRect(x + ww * 0.25, y - ww * 0.2, ww * 0.5, ww * 0.2);
          ctx.fillRect(x + ww * 0.48, y - ww * 0.86, 1.3, ww * 0.86);
          ctx.fillStyle = '#ff5a5a';
          ctx.fillRect(x + ww * 0.48, y - ww * 0.86, 2, 2);
        }
        if (random() > 0.6) {
          ctx.fillStyle = layer === 2 ? '#329bff' : '#87a7d6';
          ctx.fillRect(x, y, 0.8, ht * 0.83);
          ctx.fillRect(x, y, ww, 1);
        }
        const step = low ? 3 : 4;
        for (let a = x + 2; a < x + ww - 1; a += step)
          for (let b = y + 3; b < h; b += step + 1) {
            if (random() > 0.59) continue;
            ctx.fillStyle = ['#b1ccf488', '#ffc487ef', '#a3dcffde', '#ffd990cf', '#95afda66'][
              Math.floor(random() * 5)
            ];
            ctx.fillRect(a, b, 1 + random() * 1.8, 1.65);
          }
        x += ww + w * random() * 0.0019;
      }
    }
    for (let j = 0; j < 1660; j++) {
      const x = w * random(),
        y = h - 2 - h * random() ** 4 * 0.035;
      const tint = j % 3 ? '255,176,62' : '81,160,255';
      spot(x, y, 4 + random() * 22, tint, 0.65);
      ctx.fillStyle = '#ffedba';
      ctx.fillRect(x - 1, y, 3.6, 2);
    }
  });
}

// Glass towers either side of the bay. One instanced draw supplies both
// passes, so the camera flies between real facades and their moving reflections.
function city(scene, clock, low) {
  const random = seeded(2712);
  const blocks = [];
  for (const side of [-1, 1]) {
    for (let row = 0; row < (low ? 2 : 3); row++) {
      for (let z = 8; z < 30; z += 1.75 + random() * 1.75) {
        const w = 0.82 + random() * 1.18, d = 0.9 + random() * 0.82;
        const height = 2 + random() * 4.3 + row * 2.1 + (z > 17 ? random() * 4.2 : 0);
        const x = side * (Math.max(3, 20.6 - z) + row * 2.5 + random() * 1.1);
        blocks.push([x, height / 2, z, w, height, d]);
        if (random() > 0.49) blocks.push([x, height + 0.23, z, w * 0.66, 0.46, d * 0.63]);
      }
      for (let z = -43; z < 7; z += 1.9 + random() * 2.4) {
        const height = 0.66 + random() ** 2 * 4.9 + row * 0.75;
        const x = side * (10.4 + row * 3.4 + 3.7 * random() - z * 0.1);
        blocks.push([x, height / 2, z, 1.3 + random(), height, 1 + 0.84 * random()]);
      }
    }
  }
  const glass = new T.ShaderMaterial({
    uniforms: { tm: clock },
    vertexShader: `
      varying vec3 world, local, face;
      void main(){
        vec4 p = instanceMatrix * vec4(position, 1.);
        local = position;
        face = normal;
        world = p.xyz;
        gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 world, local, face;
      uniform float tm;
      float random(vec2 p) { return fract(sin(dot(p, vec2(51.317, 17.142))) * 9408.52); }
      void main(){
        float front = abs(face.z);
        float coord = mix(world.z, world.x, front);
        float edge = abs(mix(local.z, local.x, front));
        vec2 grid = vec2(coord * 5., world.y * 4.);
        vec2 pane = abs(fract(grid) - .5);
        float lit = random(floor(grid));
        float windowLight = (1. - smoothstep(.23, .37, pane.x)) * (1. - smoothstep(.15, .29, pane.y));
        vec3 hue = mix(vec3(.25,.49,1.), vec3(1.,.53,.17), step(.81, lit));
        vec3 tint = vec3(.003,.011,.05) * (.5 + .5 * front + .29 * sin(coord * 17.));
        float gleam = pow(.5 + .5 * cos(2.5 * coord + tm + world.y * .15), 4.);
        tint += vec3(.006,.048,.23) * gleam;
        tint += hue * windowLight * smoothstep(.35, .76, lit) * (.47 + .33 * sin(world.y * 4.));
        float trim = max(smoothstep(.482,.5,edge), smoothstep(.488,.5,local.y));
        tint += vec3(.055,.39,.92) * trim * (.22 + .45 * gleam);
        tint = mix(tint, vec3(.012,.036,.118), abs(face.y));
        tint = mix(tint, vec3(.014,.041,.13), .59 * smoothstep(15.,54.,distance(world,cameraPosition)));
        gl_FragColor = vec4(tint,1.);
        #include <colorspace_fragment>
      }`,
  });
  const towers = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), glass, blocks.length);
  const transform = new T.Object3D();
  blocks.forEach(([x, y, z, w, h, d], i) => {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    towers.setMatrixAt(i, transform.matrix);
  });
  towers.instanceMatrix.needsUpdate = true;
  scene.add(towers);
}

function buildNumeral(parent, character, material, trim) {
  const assembly = group(parent);
  const shape = new T.Shape();
  for (const [j, path] of digits[character].entries()) {
    const s = j ? new T.Path() : shape;
    s.moveTo(...path[0]);
    for (const p of path.slice(1)) s[p.length === 2 ? 'lineTo' : 'quadraticCurveTo'](...p);
    s.closePath();
    if (j) shape.holes.push(s);
  }
  function extrude(coat, d, z, offset, r) {
    const geo = new T.ExtrudeGeometry(shape, {
      depth: d,
      bevelEnabled: true,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 4,
      curveSegments: 16,
      bevelOffset: offset,
    });
    model(assembly, geo, coat, 0, 0, z, false);
  }
  extrude(trim, 0.4, -0.21, -0.013, 0.061);
  extrude(material, 0.033, 0.251, -0.033, 0.016);
  return assembly;
}

function goldFinish(clock, trim) {
  return new T.ShaderMaterial({
    uniforms: { tm: clock, rim: { value: trim ? 1 : 0 } },
    vertexShader: `
      varying vec3 pos,N,local;
      void main(){vec4 v=modelMatrix*vec4(position,1.);pos=v.xyz;local=position;N=normalize(mat3(modelMatrix)*normal);
      gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `
      varying vec3 pos,N,local;
      uniform float tm,rim;
      float gauss(float x,float v){return exp(-x*x*v);}
      void main(){
        vec3 V=normalize(cameraPosition-pos);
        vec3 n=normalize(N);
        vec3 r=reflect(-V,n);
        float h=clamp(local.y*.398+.5,0.,1.);
        float u=h+.047*pos.x+.033*sin(tm*1.42+pos.x*1.43)+.092*sin(pos.x*.99+1.75);
        float brush=fract(sin(dot(floor(local.xy*vec2(201.,692.)),vec2(17.,79.)))*18629.98);
        vec3 bronze=vec3(.23,.065,.013),mid=vec3(1.,.51,.10), white=vec3(1.,.895,.61);
        vec3 color=mix(bronze,mid,smoothstep(-.11,.65,h));
        color=mix(color,white,.46*smoothstep(.52,1.0,h)+.37*gauss(u-.69,16.));
        color+=vec3(.53,.41,.2)*gauss(u-.85,111.)+vec3(.63,.46,.19)*gauss(u-.095,77.);
        color*=.90+.11*brush;
        float edge=abs(r.y+.35*sin(5.*r.x+pos.z))+.23*sin(pos.x*3.+tm*.5);
        vec3 polished=mix(vec3(.12,.034,.007),mid,.5+.5*sin(7.8*edge+2.));
        polished+=white*(1.7*gauss(edge-.55,70.)+1.6*gauss(edge-.02,270.)+.9*gauss(r.x-.28,90.));
        polished+=vec3(.13,.22,.54)*gauss(r.y+.24,81.)*(1.-max(n.z,0.));
        polished*=.78+.22*sin(18.*local.z+4.*edge);
        color=mix(color,polished,max(rim,smoothstep(.03,.65,1.-n.z)));
        float sweep=mod(max(tm-3.86,0.),5.9);
        float band=pos.x-.49*pos.y+6.-sweep*5.34;
        color+=vec3(1.1,.87,.59)*(.68*gauss(band,3.6)+.2*gauss(band-.86,19.));
        color+=vec3(.47,.185,.024)*gauss(local.y+1.18,88.);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
}
function waterSurface(scene, engine, low, clock) {
  const rt = new T.WebGLRenderTarget(512, 320, { depthBuffer: true });
  const mirror = new T.PerspectiveCamera(40, 1, 0.035, 154);
  const uniforms = { lake: { value: rt.texture }, tm: clock };
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec4 ndc;varying vec3 p;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);ndc=gl_Position;}`,
    fragmentShader: `
   uniform sampler2D lake;
   uniform float tm;
   varying vec4 ndc;
   varying vec3 p;
   float hash(vec2 q){vec3 v=fract(vec3(q.xyx)*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec2 q){
     vec2 i=floor(q), f=fract(q);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
   }
   void main(){
     vec2 screen=.5+.5*ndc.xy/ndc.w;
     vec2 uv=vec2(screen.x,1.-screen.y);
     vec2 q=p.xz*vec2(2.2,18.);
     float nx=noise(q*.34+tm*.56);
     float ny=noise(q+vec2(-tm*.82,tm*1.7)+.73*nx);
     float nz=noise(q*vec2(4.,2.35)+tm*1.7);
     float wave=(nx-.5)+.81*(ny-.5)+.46*(nz-.5);
     float power=clamp(.66-screen.y,.04,.72);
     uv+=vec2(.013*(ny-.5),wave*.144)*power;
     float glow=.002+.012*power;
     vec3 reflection=texture2D(lake,uv).rgb*.6;
     reflection+=.2*texture2D(lake,uv+vec2(.002,glow)).rgb+.2*texture2D(lake,uv-vec2(.002,glow)).rgb;
     vec3 sea=vec3(.0025,.008,.043)+vec3(.006,.026,.09)*smoothstep(.0,.8,wave);
     sea+=reflection*(.33+.38*ny);
     sea+=vec3(.069,.18,.48)*smoothstep(.73,.882,wave);
     sea*=.64+.36*smoothstep(.0,.258,screen.y);
     gl_FragColor=vec4(sea,1.);
     #include <colorspace_fragment>
   }`,
  });
  const lake = plane(scene, material, 0, 0, -14, 180, 92);
  lake.rotation.x = -PI / 2;
  const mirrorPass = (w, h, scale, pos, target, fov, sx, sy) => {
    const res = min(0.65 * scale, (low ? 540 : 980) / max(w, h));
    const width = max(64, Math.floor(w * res)),
      height = max(64, Math.floor(h * res));
    if (rt.width !== width || rt.height !== height) rt.setSize(width, height);
    shoot(mirror, w / h, [pos.x, -pos.y, pos.z], [target.x, -target.y, target.z], fov, sx, 1 - sy);
    lake.visible = false;
    engine.setRenderTarget(rt);
    try {
      engine.render(scene, mirror);
    } finally {
      engine.setRenderTarget(null);
      lake.visible = true;
    }
  };
  mirrorPass.release = () => rt.dispose();
  return mirrorPass;
}

export async function build(scene, cam, engine, low) {
  const time = { value: 0 },
    gold = goldFinish(time, false),
    edgeGold = goldFinish(time, true);
  scene.background = new T.Color(0x010319);
  const sky = plane(scene, flat(0xffffff, { map: skyline(low) }), 0, 40, -54, 208, 80);
  city(scene, time, low);
  const midnight = new T.ShaderMaterial({
    uniforms: { tm: time },
    vertexShader: `varying vec3 wp;varying vec3 N;
    void main(){vec4 v=modelMatrix*vec4(position,1.);wp=v.xyz;N=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*v;}`,
    fragmentShader: `varying vec3 wp;varying vec3 N;uniform float tm;
    void main(){
      float s=pow(abs(sin(wp.x*2.+wp.z*2.5+tm*.4)),14.);
      vec3 face=mix(vec3(.001,.006,.026),vec3(.025,.084,.29),s);
      gl_FragColor=vec4(face+vec3(.024,.03,.043)*max(.0,N.y),1.);
      #include <colorspace_fragment>
    }`,
  });
  const stage = group(scene);
  const lit = flat(0xffdc91),
    bronze = flat(0x93541e);
  for (const [d, y, h, mat] of [
    [4.66, 0.078, 0.15, midnight],
    [4.63, 0.164, 0.025, lit],
    [4.51, 0.225, 0.102, bronze],
    [4.5, 0.28, 0.031, lit],
    [4.38, 0.35, 0.134, midnight],
    [4.36, 0.424, 0.017, lit],
    [4.27, 0.443, 0.028, midnight],
  ]) {
    const p = cylinder(stage, mat, 0, y, 0, d, h, 144);
    p.scale.z = 0.307;
  }
  const pieces = [...'2027'].map((c) => buildNumeral(scene, c, gold, edgeGold));
  const xPositions = [-3.03, -0.95, 1.139, 3.078];
  const floats = [];
  for (const [d, x, y] of [
    [0, -0.74, 0.35],
    [1, 0.39, 1.18],
    [2, 0.73, -0.39],
    [3, 0.72, 1.22],
    [2, -0.69, 1.088],
    [0, 0.83, -1.03],
  ]) {
    const light = halo(pieces[d], 0xffe2a0, 1.1, true);
    light.position.set(x, y, 0.392);
    floats.push(light);
  }

  // Parallel walls of cobalt fins fold out into the wings of the stage.
  const fins = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.ShaderMaterial({
      uniforms: { tm: time },
      vertexShader: `varying vec3 local,world;varying float angle;
    void main(){vec4 v=instanceMatrix*vec4(position,1.);
    local=position;world=v.xyz;angle=instanceMatrix[0].z;
    gl_Position=projectionMatrix*viewMatrix*v;}`,
      fragmentShader: `
    varying vec3 local,world;varying float angle;uniform float tm;
    void main(){
      float u=local.x*sign(world.x);
      float line=1.-smoothstep(.007,.025,abs(u+.47));
      float riff=.5+.5*sin(local.y*3.+world.x*1.2+world.z*.59+tm*2.+angle);
      float flash=pow(riff,4.);
      float gold=(line+.16*exp(-10.*(u+.5)))*(.36+1.3*flash);
      vec3 col=vec3(.003,.009,.04)+vec3(.008,.073,.39)*(.18+flash);
      col+=vec3(.022,.093,.42)*smoothstep(.48,.5,abs(local.z))*(.08+.36*flash);
      col+=vec3(.775,.384,.088)*smoothstep(.462,.5,abs(local.x))*(.23+flash);
      col+=vec3(1.,.61,.21)*gold*(1.-smoothstep(.08,.15,abs(u+.47)))+vec3(.06,.28,.86)*smoothstep(.475,.5,local.y);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
    }),
    76,
  );
  fins.frustumCulled = false;
  scene.add(fins);
  const dummy = new T.Object3D();

  // Light trails have individually timed, tapering heads. Both paths converge
  // on the first numeral lift, so the fireworks have a visible point of origin.
  const pen = Array.from({ length: 2 }, (_, j) => {
    const n = 226,
      q = new Float32Array(n * 3),
      g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(q, 3));
    const streak = new T.Points(
      g,
      new T.PointsMaterial({
        size: 0.038,
        color: j ? 0x6deaff : 0xffbe4d,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    );
    streak.frustumCulled = false;
    scene.add(streak);
    const tip = halo(scene, j ? 0x7fddff : 0xffb35d, 1.67, true);
    return { streak, tip, n, q };
  });
  const sparks = shells(scene, low, [
    [4.28, 5.35, -0.34, 0.225, 0.187, 0xffba51, 0xffedbc],
    [4.8, 6.23, 0.35, 0.19, 0.173, 0x57a9ff, 0xffefca],
    [6.06, 6.04, -0.336, 0.208, 0.207, 0xff9121, 0xffe09b],
    [6.24, 6.82, 0.327, 0.22, 0.22, 0xffaa2e, 0xffe9aa],
    [6.43, 4.62, -0.449, 0.316, 0.114, 0x0768ff, 0x56cdff],
    [6.67, 5.45, 0.43, 0.307, 0.131, 0x217aff, 0x6ccfff],
    [7.36, 6.08, -0.196, 0.065, 0.128, 0xffae4a, 0xffe29f],
    [8.23, 5.91, 0.215, 0.125, 0.16, 0xf5b45c, 0xfff3d1],
  ]);
  const washes = [];
  for (const side of [-1, 1]) {
    const glow = halo(scene, 0x185cea, 13);
    glow.position.set(4.5 * side, 2.4, -4.58);
    const foot = halo(scene, 0xff9121, 3.46);
    foot.position.set(3.83 * side, 0.73, -1.01);
    washes.push(glow, foot);
  }
  // Tapered spark fountains on either side of the final landing.
  const n = low ? 240 : 500,
    positions = new Float32Array(n * 3);
  const fountain = new T.BufferGeometry();
  fountain.setAttribute('position', new T.BufferAttribute(positions, 3));
  const spray = new T.Points(
    fountain,
    new T.PointsMaterial({
      size: 0.031,
      color: 0xffce72,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  scene.add(spray);
  spray.frustumCulled = false;
  const random = seeded(89),
    grains = Array.from({ length: n }, () => [random(), random(), random()]);
  const paper = scatter(scene, cam, low, 'gold', 5.03);
  const mirrorPass = waterSurface(scene, engine, low, time);
  const frame = ({ t, x, y, w, h, scale, a, portrait: m, exit }) => {
    time.value = t;
    const out = ease(0, 1, exit),
      reveal = ease(1.17, 3.55, t),
      land = ease(3.22, 5.73, t),
      flight = ease(0, 3.34, t);
    const fovEnd = (360 / PI) * Math.atan(max(7.1, (m ? 9.52 : 11.94) / a) / 24);
    const pos = vec(0.66 * cos(t * 1.72), 0.57 + 0.13 * sin(t * 2.8), 20 - 10.81 * flight)
      .lerp(vec(-4.17, 3.66, 9.96), reveal)
      .lerp(
        vec(
          0.76 + 0.61 * x + 0.45 * sin(t * 0.58),
          1.18 + 0.2 * y + 0.095 * sin(t * 1.02),
          12 + 0.24 * cos(t * 0.9),
        ),
        land,
      )
      .lerp(vec(-0.964, 1.7, -0.41), out);
    const target = vec(0, 0.98, 11.97 - 10.7 * flight)
      .lerp(vec(0, 0.96, 0), reveal)
      .lerp(vec(0, 1.79, 0), land)
      .lerp(vec(-0.95, 1.68, -2.7), out);
    // Descend through the towers and skim the water just as the gates open.
    const dive = 1 - ease(0.02, 1.7, t);
    pos.z += 9.6 * dive;
    pos.x -= 1.17 * dive;
    pos.y += 6.9 * dive;
    target.y += 3.72 * dive;
    target.z += 3.9 * dive;
    const fov = mix(mix(m ? 63 : 47, m ? max(49, fovEnd) : 45, reveal), fovEnd, land) + dive * (m ? 8 : 10);
    const sy = 0.5 + (m ? 0.027 : 0.023) * land * (1 - out);
    shoot(cam, a, pos.toArray(), target.toArray(), fov, 0.5, sy);
    sky.position.x = pos.x * 1.1;
    const spread = 2 * Math.tan((fovEnd * PI) / 360);
    const peak = (12 + 8.2) * spread;
    const refSize = min(h, w * 1.36) * scale;
    sparks(t, w, h, refSize, (sx, top, r, i) => {
      const depth = 20.2 + i * 0.322;
      const height = depth * spread;
      return [
        sx * a * height * (m ? 1.078 : 1.035),
        1.95 + (0.535 - (m ? (i < 6 ? 0.294 + 0.035 * (i % 2) + 0.043 * (i > 3) : 0.085) : top)) * height,
        -8.2 - 0.322 * i,
        r * min(peak, peak * a * 0.93),
      ];
    });

    for (let i = 0; i < 76; i++) {
      const sign = i % 2 ? 1 : -1,
        j = Math.floor(i / 2),
        k = j / 37;
      const turn = ease(0.68 + k * 0.92, 2.47 + k * 0.87, t);
      const rise = mix(3.9 + 1.21 * cos(k * 8 + t * 2.4), 0.25 + 1.35 * k * k + sin(PI * k) * 0.18, turn);
      dummy.position.set(
        sign * mix(1.05 + 0.45 * cos(k * 12 + t * 3), 4.6 + 7.64 * k + out * 4.2, turn),
        rise / 2,
        16.78 - 18.8 * k - (17.1 - 17 * k) * turn,
      );
      dummy.rotation.set(
        0.0,
        sign * (0.16 + 0.69 * sin(t * 1.68 + k * 11) * (1 - turn) + turn * 0.49),
        sign * (-0.38 * turn - 0.41 * sin(PI * turn)),
      );
      dummy.scale.set(mix(0.184, 0.092, turn), rise, 0.425);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);
    }
    fins.instanceMatrix.needsUpdate = true;
    stage.visible = t > 1.25;
    stage.scale.set(1, 0.015 + 0.985 * ease(1.48, 2.57, t), 1);
    for (const [i, d] of pieces.entries()) {
      const dt = t - 2.18 - 0.42 * i;
      const u = ease(0, 1.36, dt),
        r = Math.max(0, dt - 1.36);
      const scale = max(0.0001, u);
      d.visible = u > 0.001;
      d.scale.setScalar(scale);
      const hop = 0.14 * sin(12 * r) * Math.exp(-4.1 * r);
      d.position.set(
        xPositions[i] + (1 - u) * 1.82,
        0.49 + scale * (1.25 + 0.96 * sin(PI * u)) + hop,
        0.82 * (1 - u),
      );
      d.rotation.set(0.39 * (1 - u), -1.55 * (1 - u) + 0.028 * sin(i * 1.68 + t) * u, 0.25 * (1 - u));
    }
    for (const [i, s] of floats.entries()) {
      s.material.opacity = Math.pow(max(0, cos(t * 2.68 + i * 1.94)), 13) * land * 0.93;
      s.material.rotation = 0.34 * sin(i + t);
    }
    for (const [j, ff] of pen.entries()) {
      const v = ease(1.72, 2.87, t);
      ff.tip.visible = ff.streak.visible = v < 1;
      if (v >= 1) continue;
      ff.tip.material.opacity = 1 - v;
      ff.streak.material.opacity = 0.94 * (1 - v);
      for (let i = 0; i < ff.n; i++) {
        const p = i / ff.n,
          delay = t - p * 0.79;
        const z = 16.79 - 15.7 * ease(-0.06, 2.7, delay);
        const xx = (j ? 1 : -1) * (0.57 * sin(delay * 4 + 0.35) + 0.12) * (0.86 + v);
        const yy = 0.82 + 0.35 * cos(delay * 4 + j * PI) + v * 0.94;
        ff.q.set([xx + 0.092 * p * sin(i * 12), yy + 0.083 * p * sin(i * 3.2), z], 3 * i);
        if (!i) ff.tip.position.set(xx, yy, z);
      }
      ff.streak.geometry.attributes.position.needsUpdate = true;
    }
    for (const [i, s] of washes.entries())
      s.material.opacity = (i % 2 ? 0.71 : 0.52) * reveal * (0.79 + 0.2 * cos(t * 3 + i));
    const launch = t - 4.84;
    spray.visible = launch > 0;
    if (spray.visible) {
      const power = 1 - ease(1.8, 3.55, launch) + 0.3 * ease(2, 3.9, launch);
      for (let i = 0; i < n; i++) {
        const [age, side, dist] = grains[i],
          a = (age + launch * 1.11) % 1;
        const sign = i % 2 ? 1 : -1;
        positions[i * 3] = sign * (4.22 + (-0.55 + 1.83 * side) * a * power);
        positions[i * 3 + 1] =
          (0.37 + power * dist * 2.45 * (1 - (1 - a * 1.6) ** 2)) * ease(0, 0.38, launch);
        positions[i * 3 + 2] = -0.4 + sin(i) * 0.37 * a;
      }
      fountain.attributes.position.needsUpdate = true;
      spray.material.opacity = power;
    }
    paper(t, exit, a);
    mirrorPass(w, h, scale, pos, target, fov, 0.5, sy);
  };
  frame.release = mirrorPass.release;
  return frame;
}
