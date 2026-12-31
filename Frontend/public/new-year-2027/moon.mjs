// A distant object at the position of the former medallion. The sky, skyline,
// camera and harbour simulation do not depend on this mesh or its textures.
import { T, group, model, plane } from './motion.mjs';

export function moon(scene) {
  const pivot = group(scene);
  const loader = new T.TextureLoader();
  const surface = loader.load(new URL('lunar-albedo.jpg', import.meta.url).href);
  const height = loader.load(new URL('lunar-height.jpg', import.meta.url).href);
  // Samples are display-referred JPEG values, as is the existing sky shader.
  const globe = model(pivot, new T.SphereGeometry(1, 64, 40), new T.ShaderMaterial({
    uniforms: { surface: { value: surface }, relief: { value: height } },
    vertexShader: `
      varying vec2 coord;
      varying vec3 norm;
      void main(){
        coord = uv;
        norm = normalMatrix * normal;
        vec4 centre = modelViewMatrix * vec4(0.,0.,0.,1.);
        vec4 p = modelViewMatrix * vec4(position,1.);
        // Project as a distant sphere. Avoid stretching near the frame edge.
        p.z = centre.z;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform sampler2D surface, relief;
      varying vec2 coord;
      varying vec3 norm;
      void main(){
        vec3 n = normalize(norm);
        vec3 albedo = texture2D(surface,coord).rgb;
        // Resolve small craters using the local screen-space elevation gradient.
        float h = texture2D(relief,coord).r;
        float d = max(.001, length(dFdx(n)) + length(dFdy(n)));
        vec2 slope = vec2(dFdx(h),dFdy(h)) / d;
        vec3 normal = normalize(n - vec3(slope*.22,0.));
        vec3 light = normalize(vec3(-.52,.28,.79));
        float sun = max(0.,dot(normal,light));
        float diffuse = sun / max(.045, .58*sun+.42*max(.0,n.z));
        vec3 daylight = vec3(1.,.935,.795)*pow(max(vec3(.025),albedo),vec3(1.26))*1.62;
        vec3 earthshine = vec3(.032,.065,.133) + albedo*vec3(.082,.10,.135);
        vec3 color = mix(earthshine,daylight, min(1.,pow(diffuse,.64)));
        gl_FragColor = vec4(color,1.);
      }`,
  }));
  const halo = plane(pivot, new T.ShaderMaterial({
    blending: T.AdditiveBlending, transparent: true, depthWrite: false,
    vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 st;
      void main(){
        float d=max(0.,length(st-.5)*8.-1.);
        float light=(.16*exp(-5.4*d)+.105*exp(-1.2*d))*(1.-smoothstep(2.,3.,d));
        gl_FragColor=vec4(vec3(1.,.88,.65),light);
      }`,
  }), 0, 0, -.01, 8, 8);
  halo.renderOrder = 1;
  pivot.visible = false;
  return (w,h,t,x,y) => {
    pivot.visible = !!surface.image?.width;
    if (!pivot.visible) return;
    const narrow = w / h <= 1 || w <= 760;
    const units = 16 * Math.tan(21 * Math.PI / 180) / h;
    const radius = Math.min(w * .042, h * .058);
    const left = narrow ? .91 : .856;
    // Keep the moon above the mobile copy, even if a consent notice changes height.
    const top = narrow ? Math.max(103, Math.min(135, h * .16)) : h * .308;
    pivot.position.set(((left-.5)*w + x*1.6)*units, (h*.5-top + y*1.15)*units, 0);
    pivot.scale.setScalar(radius*units);
    // Longitude zero faces the viewer. Keep the far side out of view.
    globe.rotation.set(-.05+.025*y, -Math.PI/2 + .06*x + .035*Math.sin(t*.1), -.16, 'ZXY');
  };
}
