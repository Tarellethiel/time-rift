/* Ljudska figura duha: telo, odeća i kosa iz assets/ghosts/ (MakeHuman podaci, CC0).
   Ovde je samo učitavanje i providni materijal; ko šta nosi i drži je u js/spectre.js. */
const Human = (() => {
  const cache = {};

  const VERTEX = `
    uniform float form; varying vec3 vN, vV; varying vec2 vUv, vP; varying float vY;
    void main() {
      float loose = 1.0 - form;                                                                  // dok se zgušnjava, obris je širi i talasa se
      vec3 p = position + normal * loose * 0.05 + vec3(sin(position.y * 6.0 + form * 7.0), 0.0, cos(position.y * 5.0 + form * 5.0)) * loose * loose * 0.07;
      vP = position.xy; vec4 mv = modelViewMatrix * vec4(p, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vUv = uv; vY = position.y; gl_Position = projectionMatrix * mv; }`;
  // Isti oblik se crta dvaput: prvo samo dubina, pa boja. Tako se kroz duha vidi soba, a ne njegova unutrašnjost.
  const FRAGMENT = `
    uniform sampler2D map; uniform vec3 deep, light; uniform float time, depthOnly, cut, form; varying vec3 vN, vV; varying vec2 vUv, vP; varying float vY;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      vec4 t = texture2D(map, vUv);
      if (t.a < 0.42 || vY < cut) discard;                                                        // cut: deo koji je još ispod poda
      // form: 0 je magla, 1 je ceo duh. Skuplja se u krpama, od očiju naniže.
      float there = form >= 1.0 ? 1.0 : smoothstep(0.0, 0.5, form * 2.2 - noise(vP * vec2(5.0, 3.5) + form * 1.5) * 0.65 - noise(vP * 19.0) * 0.3 - abs(vP.y - 1.55) * 0.45);
      if (there < 0.02 || depthOnly > 0.5 && there < 0.6) discard;
      if (depthOnly > 0.5) { gl_FragColor = vec4(0.0); return; }
      vec3 n = normalize(vN), v = normalize(vV); if (dot(n, v) < 0.0) n = -n;
      float key = max(0.0, dot(n, normalize(vec3(-0.55, 0.6, 0.62)))), fill = 0.5 + 0.5 * n.y;
      float rim = pow(1.0 - max(0.0, dot(n, v)), 2.4);
      float tone = t.r * (0.20 + key * 0.85 + fill * 0.16);
      vec3 c = mix(deep, light, clamp(tone * 1.08, 0.0, 1.0)) + light * rim * 0.62;
      c = mix(c, vec3(1.0), smoothstep(0.985, 1.0, t.r) * 0.75);                                  // beonjače svetle
      float drift = noise(vec2(vUv.x * 9.0, vY * 5.0 - time * 0.25));
      float feet = smoothstep(0.02, 0.55, vY + (drift - 0.5) * 0.22);                              // noge se gube u magli
      gl_FragColor = vec4(c, clamp(0.70 + tone * 0.24 + rim * 0.3 - drift * 0.10, 0.0, 0.97) * mix(0.22, 1.0, feet));
      float detail = smoothstep(0.35, 0.95, form);                                                 // prvo obris, pa lice i odeća
      gl_FragColor.rgb = mix(mix(deep, light, 0.35 + rim * 0.65), gl_FragColor.rgb, detail) + light * (1.0 - there) * 0.35;
      gl_FragColor.a *= there * mix(0.18 + rim * 0.7, 1.0, detail);
      #include <colorspace_fragment>
    }`;

  function parse(buffer) {
    const length = new DataView(buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
    let at = 4 + length; const take = (Type, count) => { const a = new Type(buffer, at, count); at += a.byteLength; return a; };
    const normal = take(Int8Array, info.n * 4), uv = take(Uint16Array, info.n * 2), index = take(Uint16Array, info.i); at += at % 4;
    return { info, normal, uv, index, position: take(Uint16Array, info.n * 3) };
  }
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });

  /* Podaci se preuzmu jednom po liku; neuspeh se ne pamti, pa sledeći pokušaj kreće ispočetka */
  function load(name) {
    return cache[name] ||= Promise.all([
      fetch(`assets/ghosts/${name}.bin?v=2b7750fff8`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.arrayBuffer(); }).then(parse),
      image(`assets/ghosts/${name}.webp?v=2cf261cf9d`)
    ]).catch(e => { delete cache[name]; throw e; });
  }

  function figure(THREE, [data, picture], colors) {
    const { info } = data, g = new THREE.BufferGeometry(), p = new Float32Array(info.n * 3);
    for (let i = 0; i < p.length; i++) p[i] = info.lo[i % 3] + data.position[i] / 65535 * info.size[i % 3];
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(data.normal, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(data.uv, 2, true));
    g.setIndex(new THREE.BufferAttribute(data.index, 1));
    const map = new THREE.Texture(picture); map.flipY = false; map.anisotropy = 4; map.needsUpdate = true;
    const cut = { value: -9 }, form = { value: 1 };
    const material = depthOnly => new THREE.ShaderMaterial({ vertexShader: VERTEX, fragmentShader: FRAGMENT, side: THREE.DoubleSide, transparent: true, colorWrite: !depthOnly, depthWrite: !!depthOnly,
      uniforms: { map: { value: map }, deep: { value: colors.deep }, light: { value: colors.light }, time: { value: 0 }, depthOnly: { value: depthOnly }, cut, form } });
    const group = new THREE.Group(), solid = new THREE.Mesh(g, material(1)), color = new THREE.Mesh(g, material(0));
    solid.renderOrder = 2; color.renderOrder = 3; group.add(solid, color);
    return { group, info, map, cut, form, material: color.material };
  }
  return { load, figure };
})();
