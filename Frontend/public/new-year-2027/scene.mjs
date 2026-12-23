// First light. Two rows of independently articulated aluminium louvers.
// A projected gobo on the limestone turns their moving bands of shade into the date.
import {
  T,
  PI,
  cos,
  sin,
  min,
  max,
  mix,
  ease,
  seeded,
  model,
  texture,
  photo,
  shoot,
  vec,
} from './motion.mjs';

export async function build(scene, cam, engine, low) {
  const sky = await photo('dawn.webp');
  scene.background = sky;
  const rnd = seeded(44);
  const stone = texture(512, 512, (c, w, h) => {
    c.fillStyle = '#f4debf';
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 28000; i++) {
      c.fillStyle = i % 3 ? 'rgba(118,80,77,.12)' : 'rgba(255,255,255,.41)';
      c.fillRect(rnd() * w, rnd() * h, 0.35 + rnd() * 3, 0.25 + rnd() * 1.5);
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = 'rgba(138,96,78,.055)';
      c.fillRect(rnd() * w, rnd() * h, 5 + rnd() * 32, rnd() * 2);
    }
  });
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  const year = texture(
    1536,
    390,
    (c, w, h) => {
      c.fillStyle = 'black';
      c.fillRect(0, 0, w, h);
      c.font = '830 454px NY27Display,Arial, sans-serif';
      c.textBaseline = 'alphabetic';
      c.fillStyle = '#fff';
      c.textAlign = 'center';
      c.filter = 'blur(3px)';
      c.scale(1.25, 1);
      c.fillText('2027', w / 2.5, 350, w * 0.79);
    },
    true,
  );
  const a = { value: 1 },
    time = { value: 0 },
    resolve = { value: 0 },
    phone = { value: 0 },
    open = { value: 0 };
  const ground = new T.ShaderMaterial({
    uniforms: { art: { value: stone }, date: { value: year }, asp: a, tm: time, turn: resolve, phone, open },
    vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `
 varying vec3 p;
 uniform sampler2D art,date;
 uniform float asp, tm, turn, phone, open;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.4,161.1)))*41612.1);}
 void main(){
  float camD=14.0,dd=max(.02,camD-p.z),h=mix(.936,1.10,phone);
  float u=(p.x/dd)/(h*asp),v=(2.05/dd)/h;
  float leftEdge=mix(.38,.108,phone),border=mix(5.18*asp,3.94*asp,phone)+max(p.z,0.)*mix(.48,.08,phone);
  vec2 joint=p.xz*vec2(.41,.7);
  vec2 thickness=max(fwidth(joint),vec2(.0001));
  vec2 d=abs(fract(joint+.5)-.5)/thickness;
  float seam=1.-smoothstep(0.,.85,min(d.x,d.y));
  vec3 raw=texture2D(art,p.xz*.37).rgb;
  vec3 stone=mix(vec3(.64,.58,.57),raw,.68)+.04*hash(floor(joint));
  stone+=vec3(.27,.19,.072)*exp(-abs(p.x)*.78)*exp(-max(0.,p.z)*.22);
  stone-=.065*seam;
  float dist=max(p.z+3.,0.);
  float band=abs(p.x)/(1.+.137*max(0.,p.z+1.));
  float pattern=(band-leftEdge)*mix(3.35,6.8,phone)+.18*sin(3.*band-tm*1.6)*(1.-turn);
  float grain=hash(gl_FragCoord.xy);
  float softness=clamp(.055+dist*.012+fwidth(pattern)*.43,.01,.43);
  float stripes=1.-smoothstep(.115,.115+softness,abs(fract(pattern)-.5));
  stripes*=smoothstep(leftEdge,leftEdge+.24,band);
  stripes*=mix(.68,.37,turn)*smoothstep(-2.6,-.66,p.z);
  float top=mix(.167,.17,phone),len=mix(.223,.192,phone);
  float y=(v-top)/len;
  float width=mix(.745,.725,phone)+y*mix(.215,.19,phone);
  vec2 uv=vec2(.5+u/max(.1,width),1.-y);
  float text=texture2D(date,clamp(uv,0.,1.)).r*turn*(1.-open);
  stripes*=1.-smoothstep(top-.015,top+.12,v)*turn;
  float shadow=max(stripes,text*.965);
  vec3 clr=mix(stone,vec3(.012,.022,.093)+raw*.061,shadow)+.02*(grain-.5);
  clr+=vec3(.23,.112,.02)*exp(-abs(p.x)*.62-abs(p.z)*.32);
  float travel=abs(p.x)-border;
  if(travel>0.||p.z < -2.85)discard;
  gl_FragColor=vec4(clr,1.);
  #include <colorspace_fragment>
 }`,
  });
  const deck = model(scene, new T.PlaneGeometry(55, 40), ground, 0, 0, 0, false);
  deck.rotation.x = -PI / 2;
  const sea = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tm: time },
    vertexShader: `
 varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `
 varying vec3 p;uniform float tm;
 void main(){
  if(p.z< -2.8 && cameraPosition.y<3.)discard;float wave=.5+.24*sin(p.z*95.+sin(15.*p.x+tm*.7)+.5*sin(22.*p.z))+.2*sin(p.z*217.-cos(p.x*10.-tm));
  vec3 tint=mix(vec3(.14,.23,.42),vec3(.70,.65,.63),wave);
  float sun=exp(-abs(p.x)*1.3);
  gl_FragColor=vec4(tint+sun*vec3(.64,.36,.07),.22+.36*wave+.29*sun);
  #include <colorspace_fragment>
 }`,
  });
  const water = model(scene, new T.PlaneGeometry(145, 115), sea, 0, -0.012, -4, false);
  water.rotation.x = -PI / 2;
  // Brushed facets pick up the sunrise and a cool northern skylight.
  const metal = new T.ShaderMaterial({
    uniforms: { tm: time, turn: resolve },
    vertexShader: `
 varying vec3 N,pos,local;
 void main(){vec4 p=instanceMatrix*vec4(position,1.);pos=(modelMatrix*p).xyz;
 local=position;N=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `
 varying vec3 N,pos,local; uniform float tm,turn;
 void main(){
 vec3 n=normalize(N);vec3 V=normalize(cameraPosition-pos);
 float side=abs(n.x),top=abs(n.y);
 float gleam=clamp(.46+.52*sin(pos.x*.59+pos.z*.57+2.*n.z-tm*.22)+.19*n.x,0.,1.);
 vec3 base=mix(vec3(.003,.009,.048),vec3(.005,.061,.47),gleam*.88+.1);
 vec3 edge=mix(vec3(.002,.008,.06),vec3(.006,.04,.26),clamp(.19+pos.y*.154,0.,1.));
 vec3 col=mix(edge,base,smoothstep(.35,.85,side));
 float glow=exp(-abs(pos.x)*.46)*(.48+.52*turn);
 float edgeGlow=(1.-smoothstep(.0,.10,abs(abs(local.x)-.5)));
 float stripe=smoothstep(.424,.492,local.z);
 float inward=step(0.,-sign(pos.x)*local.x);
 float specular=pow(max(dot(reflect(-V,n),normalize(vec3(.1,.4,-1.))),0.),8.);
 col+=vec3(.055,.12,.32)*specular;
 col+=vec3(.48,.64,.99)*edgeGlow*stripe*.19;
 col+=vec3(1.,.49,.12)*(inward*edgeGlow*stripe*(.52+2.3*glow)+glow*.46*side);
 col+=vec3(.37,.61,.94)*top*.84+vec3(.018,.041,.08)*smoothstep(.39,.5,local.y);
 col*=.49+.51*smoothstep(-.51,-.42,local.y);
 col*=.40+.36*step(.465,local.z);
 col+=vec3(.18,.45,.76)*smoothstep(.455,.498,local.z)*.115;
 col+=vec3(.77,.34,.087)*glow*.32*smoothstep(.36,.49,local.z);
 col+=.009*fract(sin(dot(floor(gl_FragCoord.xy),vec2(17.13,37.47)))*27348.);
 if(pos.y<-.01)col=mix(col,vec3(.32,.37,.54),.2+min(.7,-pos.y*.36));
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
  });
  const count = low ? 112 : 128,
    row = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1, 4, 1, 4), metal, count);
  const reflection = new T.InstancedMesh(row.geometry, metal, count);
  reflection.scale.y = -1;
  reflection.position.y = -0.03;
  row.frustumCulled = reflection.frustumCulled = false;
  scene.add(row, reflection);
  const temp = new T.Object3D();
  // Project the low sun between the banks, even when changing camera aspect.
  const start = vec(4.28, 0.92, 1.6),
    high = vec(11.5, 18.5, 13.6),
    target = vec();
  return ({ t, a: aspect, x, y, exit, portrait }) => {
    const m = portrait ? 1 : 0,
      pan = ease(1.34, 3.46, t),
      drop = ease(3.26, 5.72, t),
      rot = ease(3.55, 5.85, t),
      out = ease(0, 1, exit);
    phone.value = m;
    resolve.value = ease(4.85, 6.38, t);
    time.value = t;
    open.value = out;
    const F = m ? 1.1 : 0.936;
    a.value = aspect;
    const r = 14 * aspect * F;
    for (let i = 0; i < count; i++) {
      const s = i < count / 2 ? -1 : 1,
        j = i % (count / 2),
        f = j / (m ? 27 : count / 2 - 1);
      if (f > 1) {
        temp.position.set(0, -1000, 0);
        temp.updateMatrix();
        row.setMatrixAt(i, temp.matrix);
        reflection.setMatrixAt(i, temp.matrix);
        continue;
      }
      const u = 0.5 - 0.5 * cos(PI * f);
      const rise = sin(PI * ease(0, 1, f));
      const hill = powSafe(sin(PI * min(0.999, f * 0.89 + 0.01)), 1.32);
      const lift = 0.22 * sin(f * 12.2 - t * 1.6 + s) * (0.88 - rot * 0.78);
      const height = m
        ? mix(1.12, 4.9, f ** 0.8) + rise * 0.28 + lift
        : 0.28 + (s < 0 ? 3.38 : 5.95) * hill + lift + 0.22 * rise;
      const z = m ? -2.83 + 12.28 * f : -1.62 + 0.9 * sin(PI * f * 1.5 + s * 0.4) - 0.62 * f;
      const spacing = m ? ((0.35 + 3.95 * f) * aspect) / 0.462 : 0.32 + f * (r * 0.54 + 0.25);
      const xx = s * (spacing + out * (1.6 + f * 3));
      const swing =
        sin(t * 2.7 - u * 9.5 + s) * 1.1 * (1 - rot) + (0.22 + 0.16 * cos(f * 6 + t * 0.32) + x * 0.1) * rot;
      temp.position.set(xx, max(height, 0.025) / 2, z);
      temp.rotation.set(0, s * (swing + (m ? 0.38 : 0.12) + out * 1.1), 0);
      temp.scale.set(m ? 0.087 : max(0.048, r * 0.0052), max(0.025, height), m ? 0.26 : 0.53);
      if (!m && aspect < 1.3) temp.position.x += s * (1 - drop) * (1.7 * f);
      temp.updateMatrix();
      row.setMatrixAt(i, temp.matrix);
      reflection.setMatrixAt(i, temp.matrix);
    }
    row.instanceMatrix.needsUpdate = reflection.instanceMatrix.needsUpdate = true;
    const origin = start.clone().lerp(high, pan);
    origin.x += min(1.7, t) * 0.38;
    if (m) origin.x *= 0.43;
    const end = vec(x * 0.24 * (1 - out), 2.05 - 0.1 * y - 0.62 * out, 14 - 16.5 * out);
    origin.lerp(end, drop);
    target
      .set(m ? 1.3 : 3.22 + t * 0.41, 1.04, -1.48)
      .lerp(vec(0, 1, 0), pan)
      .lerp(vec(-x * 0.05 * (1 - out), end.y, -3 - out * 5), drop);
    const sy = m ? 0.49 : 0.511;
    shoot(
      cam,
      aspect,
      origin.toArray(),
      target.toArray(),
      mix(43, (Math.atan(F * 0.5) * 360) / PI, drop),
      0.5,
      mix(0.5, sy, drop),
    );
    const repeatX = min(1, aspect / 1.5),
      repeatY = m ? 0.95 : 0.933;
    sky.repeat.set(repeatX, repeatY);
    sky.offset.set((1 - repeatX) / 2, 0.178 - (1 - (sy + 0.098 - 0.08 * out)) * repeatY);
  };
}
function powSafe(v, k) {
  return Math.pow(max(0.0001, v), k);
}
