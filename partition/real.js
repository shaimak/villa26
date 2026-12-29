// The living and drawing room of the villa as they were rendered, with the doors built into them. Uses the villa's own files, one folder up
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { partitions } from '../partitions.js?s=97b9d9cb';
const TWO = /^(plant|thin|curtain|glow|trees)/, SHINE = { hard: .3, strip: .3, river: .25, stair: .2 }, BRIGHT = { led: 10, glow: 3, curtain: 2.2 }, SKIP = /^(closed|slide)/;
export async function real({ THREE, gl, phone, aniso, tell, redraw }) {
  const scene = new THREE.Scene(), root = new THREE.Group(), env = [], live = [], pics = []; scene.add(root); scene.background = new THREE.Color('#c7d8e8'); const glb = new GLTFLoader(), img = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const tex = async (zone, f, small) => { const t = new THREE.Texture(await img.loadAsync(`../${zone}/${small ? 'phone/' : ''}${f}.webp`)); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  // polished floors show the room once more, upside down; the flatter you look, the more of it
  const mir = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, samples: phone ? 0 : 2 }), U = { tR: { value: mir.texture }, res: { value: new THREE.Vector2() }, on: { value: 1 } }, floors = [], cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const floorMat = (map, wood) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, ...U, wood: { value: wood } }, vertexShader: 'varying vec2 u; varying vec3 w; void main() { u = uv; vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform sampler2D map, tR; uniform vec2 res; uniform float on, wood; varying vec2 u; varying vec3 w; void main() { vec3 c = texture2D(map, u).rgb; float g = 1. - clamp(normalize(cameraPosition - w).y, 0., 1.), f = on * mix(min(.75, .05 + .95 * pow(g, 5.)), min(.4, .03 + .6 * pow(g, 5.)), wood); if (f > .002) c = mix(c, texture2D(tR, gl_FragCoord.xy / res, wood * 3.5).rgb, f); gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}` });
  async function zone(z, small, progress) {
    const g = (await glb.loadAsync(`../${z}/room.glb`, e => progress(e.total ? e.loaded / e.total : 1 - Math.exp(-e.loaded / 9e6)))).scene, ms = [], made = {}; g.updateMatrixWorld(true); g.traverse(o => o.isMesh && ms.push(o)); let n = 0;
    await Promise.all(ms.map(async o => {
      let p = o; while (p.parent && p.parent !== g) p = p.parent; const name = p.name, base = name.replace(/\d+$/, ''); o.name = name; if (SKIP.test(name)) { p.visible = false; return; }
      if (base === 'led') { o.material = new THREE.MeshBasicMaterial({ color: '#ffe9d0' }); return; }
      if (base === 'glass') { o.material = new THREE.MeshStandardMaterial({ color: '#c3d6cf', transparent: true, opacity: .13, roughness: .05, metalness: .2, depthWrite: false }); live.push(o); return; }
      if (base === 'metal') { live.push(o); return; }
      const file = base === 'door' ? 'doors' : name, map = await (made[file] ||= tex(z, file, small).catch(() => null)); progress(1, ++n / ms.length); if (!map) return;
      if (z === 'main' && (base === 'hall' || base === 'floor')) { o.material = floorMat(map, base === 'floor' ? 1 : 0); floors.push(o); } else if (base === 'trees') o.material = new THREE.MeshBasicMaterial({ map, side: 2, alphaTest: .35, alphaToCoverage: true });
      else if (SHINE[base] && z === 'main') { o.material = new THREE.MeshStandardMaterial({ color: 0, emissive: '#fff', emissiveMap: map, roughness: SHINE[base] }); live.push(o); } else o.material = new THREE.MeshBasicMaterial({ map, side: TWO.test(base) ? 2 : 0 });
      pics.push({ z, o, file });
    })); return g;
  }
  const pm = new THREE.PMREMGenerator(gl);
  function around(x, y, z) {      // photograph the room from here: glass and metal reflect that
    const off = live.filter(o => o.visible), lamps = []; off.forEach(o => o.visible = false); U.on.value = 0; root.traverse(o => { const k = o.isMesh && BRIGHT[o.name.replace(/\d+$/, '')]; if (k && o.material.color) { lamps.push([o.material.color, o.material.color.clone()]); o.material.color.multiplyScalar(k); } });
    const tone = gl.toneMapping; gl.toneMapping = THREE.NoToneMapping; const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c = new THREE.CubeCamera(.05, 80, rt); c.position.set(x, z, y); scene.add(c); c.update(gl, scene); scene.remove(c); const out = pm.fromCubemap(rt.texture).texture; rt.dispose(); gl.toneMapping = tone; lamps.forEach(([a, b]) => a.copy(b)); off.forEach(o => o.visible = true); U.on.value = 1; return out;
  }
  const main = await zone('main', true, (a, b = 0) => tell(Math.min(.99, .7 * a + .29 * b))); root.add(main);
  const light = () => { env[0] = around(12.6, 3, 1.6); env[1] = around(12.4, 9.5, 1.6); for (const o of live) { const p = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()); o.material.envMap = env[p.z > 5.9 ? 1 : 0]; o.material.envMapIntensity = o.material.metalness > .5 ? 1.25 : .5; o.material.needsUpdate = true; } };
  light(); const P = partitions({ THREE, root, room: main, env: [...env], plain: phone, aniso });
  const swap = (o, t) => { const a = o.material, old = a.uniforms ? a.uniforms.map.value : a.emissiveMap || a.map; if (a.uniforms) a.uniforms.map.value = t; else if (a.emissiveMap) a.emissiveMap = t; else a.map = t; if (old !== t) old?.dispose(); };
  if (!phone) (async () => {      // then the sharp pictures, and what is outside the windows
    const ready = {}; for (const { z, o, file } of pics.filter(p => p.z === 'main')) { const t = await (ready[file] ||= tex(z, file, false)); swap(o, t); redraw(); }
    root.add(await zone('outside', true, () => {})); P.group.visible = false; light(); P.group.visible = true; P.env([...env]); redraw();
  })().catch(e => console.warn(e));
  const size = new THREE.Vector2();
  function draw(cam) {
    gl.getDrawingBufferSize(size); U.res.value.copy(size); const k = phone ? .6 : 1; if (mir.width !== (size.x * k | 0) || mir.height !== (size.y * k | 0)) mir.setSize(size.x * k | 0, size.y * k | 0);
    const hid = [...floors, ...rugs()]; hid.forEach(o => o.visible = false); root.scale.y = -1; root.updateMatrixWorld(true); gl.clippingPlanes = [cut]; gl.setRenderTarget(mir); gl.render(scene, cam); gl.setRenderTarget(null); gl.clippingPlanes = []; root.scale.y = 1; root.updateMatrixWorld(true); hid.forEach(o => o.visible = true); gl.render(scene, cam);
  }
  let R0 = null; const rugs = () => R0 ||= pics.filter(p => /^rug/.test(p.file)).map(p => p.o);
  return { P, scene, draw, build(s) { P.choose(s.I + 1, s.fin, s.gate, s.top); P.set(1 - s.k); P.gate(1 - s.k); redraw(); }, move(k) { P.set(1 - k); P.gate(1 - k); redraw(); },
    views: { front: [[12.15, 1.5, 11.0], [12.42, 1.42, 6]], entry: [[9.25, 1.55, 13.2], [11.6, 1.4, 6]], back: [[13.5, 1.55, .75], [12.65, 1.45, 6]], lift: [[12.75, 1.5, 3.55], [9.75, 1.45, 5.0]], near: [[12.25, 1.5, 7.75], [12.95, 1.42, 6]] } };
}
