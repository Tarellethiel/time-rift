/* Izgled duha: providni veo sa naborima, svetleće oči, izmaglica.
   A-Frame komponenta "spectre". Visina duha je oko 1,9 m, a tačka (0,0,0) je kod nogu. */
const Spectre = (() => {
  // Po čemu se likovi razlikuju. Ključ je ghost.portrait iz config.js.
  const LOOKS = {
    watchmaker: { shoulders: 1.02, veil: 1.0, loupe: true, watches: true, clock: 1 },
    printer:    { shoulders: 0.88, veil: 0.92, paperHat: true, glasses: true, letters: true },
    tilemaker:  { shoulders: 1.12, veil: 0.95, loupe: true, tiles: true },
    postman:    { shoulders: 1.05, veil: 0.92, cap: true, monocle: true, satchel: true, pigeon: true, clock: -1 },
    engineer:   { shoulders: 1.12, veil: 0.90, goggles: true, blueprint: true, turntable: true },
    diva:       { shoulders: 1.0, diva: true },
    floorboard: { shoulders: 0.92, veil: 1.14, scarf: true, planks: true }
  };

  const VERTEX = `
    uniform float time, folds, wave; varying vec3 vN, vV; varying float vH, vA, vF;
    void main() {
      vec3 p = position; vec3 n = normal;
      float a = atan(p.x, p.z), h = uv.y, loose = 1.0 - h;      // loose: dole veo više leprša
      float w = a * folds + sin(h * 5.0 + a * 2.0) * 1.3 + time * 0.5;
      float fold = sin(w) * 0.6 + sin(w * 2.0 + 1.7) * 0.25;
      float k = wave * (0.12 + loose);
      p.xz *= 1.0 + fold * k;
      // nagib normale zbog nabora, da se svetlo lomi po tkanini
      n = normalize(n - vec3(cos(a), 0.0, -sin(a)) * cos(w) * folds * k * 0.75);
      p.x += sin(time * 0.8 + h * 3.5) * 0.03 * loose;
      p.z += cos(time * 0.7 + h * 3.0) * 0.05 * loose;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vN = normalMatrix * n; vV = -mv.xyz; vH = h; vA = a; vF = fold;
      gl_Position = projectionMatrix * mv;
    }`;
  const FRAGMENT = `
    uniform vec3 deep, light; uniform float time, body, power, hem, fade; varying vec3 vN, vV; varying float vH, vA, vF;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
    float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    void main() {
      float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), power);
      float torn = noise(vec2(vA * 5.0, vH * 9.0 - time * 0.12));
      float bottom = smoothstep(0.0, hem, vH - torn * hem * 0.7);   // iscepan, rasplinut rub
      float silk = 0.8 + 0.2 * noise(vec2(vA * 26.0, vH * 5.0));
      float glow = clamp(rim + max(vF, 0.0) * 0.16, 0.0, 1.0);
      gl_FragColor = vec4(mix(deep, light, glow), clamp((body + glow * 0.8) * silk * bottom, 0.0, 0.96) * fade);
      #include <colorspace_fragment>
    }`;

  let softMap;
  function soft(THREE) { // mek krug: oči, sjaj i magla
    if (softMap) return softMap;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(0.6, 'rgba(255,255,255,.13)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return softMap = new THREE.CanvasTexture(c);
  }

  function register() {
    if (AFRAME.components.spectre) return;
    const THREE = AFRAME.THREE;

    AFRAME.registerComponent('spectre', {
      schema: { color: { type: 'color', default: '#86c5ff' }, look: { default: 'watchmaker' } },

      init() {
        const look = LOOKS[this.data.look] || LOOKS.watchmaker, root = this.root = new THREE.Group();
        const own = new THREE.Color(this.data.color);
        // Svi duhovi su ledeno plavi; boja stanice ih samo malo oboji.
        const light = new THREE.Color('#c4ecff').lerp(own, 0.14), deep = new THREE.Color('#12384f').lerp(own, 0.05);
        this.mats = []; this.mist = []; this.phase = Math.random() * 6;

        const cloth = o => {
          const m = new THREE.ShaderMaterial({
            vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: o.side ?? THREE.DoubleSide,
            uniforms: { time: { value: 0 }, folds: { value: o.folds || 0 }, wave: { value: o.wave || 0 }, body: { value: o.body }, power: { value: o.power || 1.6 },
              hem: { value: o.hem || 0.0001 }, fade: { value: 1 }, deep: { value: o.deep || deep }, light: { value: light } }
          });
          this.mats.push(m); return m;
        };
        const add = (geometry, material, order, x = 0, y = 0, z = 0) => {
          const mesh = new THREE.Mesh(geometry, material);
          mesh.position.set(x, y, z); mesh.renderOrder = order; root.add(mesh); return mesh;
        };
        const lathe = (points, w = 1) => {
          const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r * w, y)));
          return new THREE.LatheGeometry(curve.getPoints(48), 96);
        };
        const sprite = (color, size, order, x, y, z, opacity, blend = THREE.AdditiveBlending) => {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft(THREE), color, opacity, transparent: true, depthWrite: false, depthTest: false, blending: blend }));
          s.scale.setScalar(size); s.position.set(x, y, z); s.renderOrder = order; root.add(s); return s;
        };

        const w = look.shoulders, v = look.veil;
        sprite('#3f9fd0', 3.1, 0, 0, 1.05, -0.3, 0.30).scale.y = 3.9;                         // sjaj iza duha
        // Haljina / plašt
        add(lathe([[0.36, 0], [0.31, 0.3], [0.23, 0.75], [0.155, 1.08], [0.185, 1.32], [0.2, 1.43], [0.12, 1.52], [0.055, 1.57]], w),
          cloth({ folds: 9, wave: 0.16, body: 0.50, power: 1.5, hem: 0.34 }), 2);
        // Glava u senci, da se oči vide
        const head = add(new THREE.SphereGeometry(0.105, 32, 24), cloth({ body: 0.92, power: 2.6, deep: new THREE.Color('#061722') }), 3, 0, 1.68, 0.02);
        head.scale.set(0.9, 1.22, 0.95);
        // Ruke uz telo
        for (const side of [-1, 1]) {
          const path = new THREE.CatmullRomCurve3([[0.17, 1.42, 0], [0.245, 1.2, 0.02], [0.28, 0.98, 0.07], [0.29, 0.8, 0.12]].map(([x, y, z]) => new THREE.Vector3(x * w * side, y, z)));
          add(new THREE.TubeGeometry(path, 20, 0.027, 10), cloth({ body: 0.5, power: 1.3 }), 3);
          for (let f = -1; f <= 1; f++) {
            const finger = add(new THREE.CapsuleGeometry(0.008, 0.075, 4, 8), cloth({ body: 0.6, power: 1.2 }), 3, (0.29 * w + f * 0.012) * side, 0.75, 0.125 + f * 0.012);
            finger.rotation.z = f * 0.12;
          }
        }
        // Veo: zadnja pa prednja strana, da se providnost pravilno slaže
        if (!look.diva) {
        const veil = lathe([[0.66, 0.3], [0.56, 0.55], [0.47, 0.88], [0.375, 1.2], [0.262, 1.46], [0.178, 1.68], [0.125, 1.8], [0.06, 1.86], [0.001, 1.875]], v);
        add(veil, cloth({ folds: 7, wave: 0.34, body: 0.20, power: 1.1, hem: 0.28, side: THREE.BackSide }), 1);
        add(veil, cloth({ folds: 7, wave: 0.34, body: 0.05, power: 1.25, hem: 0.28, side: THREE.FrontSide }), 4);
        }

        // Oči
        for (const x of [-0.037, 0.037]) {
          sprite('#4fd8ff', 0.15, 6, x, 1.695, 0.13, 0.85); sprite('#ffffff', 0.038, 7, x, 1.695, 0.135, 1);
        }

        // Rekviziti, od iste "tkanine" da ne odudaraju
        const prop = () => cloth({ body: 0.62, power: 1.4 });
        if (look.diva) this.diva(THREE, cloth, add, lathe, sprite);
        this.props(THREE, look, { light, prop, add, sprite });

        // Izmaglica oko nogu
        for (let i = 0; i < 7; i++) {
          const m = sprite('#9fd2e8', 1, i % 2 ? 0 : 8, 0, 0.12, 0, 0.16, THREE.NormalBlending);
          m.userData = { a: i * 0.9, r: 0.25 + i * 0.09, s: 1 + (i % 3) * 0.3 }; this.mist.push(m);
        }
        this.el.setObject3D('spectre', root);
      },

      /* Diva: ogromne lokne, naramenice i bunda umesto vela */
      diva(THREE, cloth, add, lathe, sprite) {
        let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const curl = cloth({ body: 0.34, power: 1.2 }), fur = cloth({ folds: 5, wave: 0.5, body: 0.22, power: 1.1 });
        // Bunda: širok kroj, napred raskopčan
        const coat = lathe([[0.52, 0.16], [0.47, 0.5], [0.41, 0.9], [0.37, 1.2], [0.36, 1.36], [0.27, 1.47], [0.14, 1.53]]);
        add(coat, cloth({ folds: 15, wave: 0.12, body: 0.16, power: 1.2, hem: 0.2, side: THREE.BackSide }), 1);
        add(coat, cloth({ folds: 15, wave: 0.12, body: 0.07, power: 1.3, hem: 0.2, side: THREE.FrontSide }), 4);
        // Naramenice i krzneni okovratnik
        for (const s of [-1, 1]) { const pad = add(new THREE.SphereGeometry(0.15, 28, 20), cloth({ folds: 9, wave: 0.1, body: 0.2, power: 1.2 }), 4, s * 0.31, 1.41, 0); pad.scale.set(1.25, 0.62, 1); }
        for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, tuft = add(new THREE.SphereGeometry(0.052 + rnd() * 0.022, 12, 9), fur, 4, Math.sin(a) * 0.23, 1.47 - Math.max(0, Math.cos(a)) * 0.1, Math.cos(a) * 0.17 + 0.03); tuft.rotation.set(rnd() * 3, rnd() * 3, 0); }
        // Lokne: spirale koje kreću sa temena i padaju do ramena; lice ostaje slobodno
        for (let i = 0; i < 86; i++) {
          const crown = i > 71; // kratke lokne iznad čela, da nema razdeljka
          const a = crown ? rnd() * 1.3 - 0.65 : 0.5 + rnd() * (Math.PI * 2 - 1.0), top = (crown ? 1.82 : 1.76) + rnd() * 0.08, reach = crown ? 0.06 + rnd() * 0.05 : 0.2 + rnd() * 0.15, drop = crown ? -0.02 : 0.28 + rnd() * 0.3, turns = 3 + rnd() * 3, phase = rnd() * 6, points = [];
          for (let k = 0; k <= 34; k++) {
            const t = k / 34, out = 0.07 + reach * Math.sin(Math.min(1, t * 1.35) * Math.PI / 2), w = 0.012 + 0.024 * t;
            points.push(new THREE.Vector3(Math.sin(a) * out + Math.cos(phase + t * turns * 6.28) * w, top + Math.sin(t * Math.PI) * 0.1 - drop * t * t * 1.15 + Math.sin(phase + t * turns * 6.28) * w * 0.6, Math.cos(a) * out * 0.8 - 0.02 + Math.sin(phase + t * turns * 6.28) * w));
          }
          add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 60, 0.0085 + rnd() * 0.005, 6), curl, Math.cos(a) > 0 ? 5 : 2);
        }
        const volume = add(new THREE.SphereGeometry(0.29, 40, 30), cloth({ folds: 11, wave: 0.16, body: 0.10, power: 1.3, side: THREE.BackSide }), 1, 0, 1.68, -0.05); volume.scale.set(1.15, 0.95, 0.8);
        // Šminka: senka oko očiju i karmin
        for (const x of [-0.042, 0.042]) sprite('#ff5fa8', 0.1, 5, x, 1.712, 0.12, 0.5);
        sprite('#ff3d74', 0.055, 6, 0, 1.625, 0.125, 0.95).scale.y = 0.026;
      },

      /* Predmeti po kojima se lik prepoznaje */
      props(THREE, look, { light, prop, add, sprite }) {
        const glow = (color, opacity = 0.9) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
        const paint = (w, h, draw) => { // crtež na providnoj pločici
          const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
          return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, side: THREE.DoubleSide, depthWrite: false });
        };
        const ring = (r, x, y, z, color = '#ffd9a0', thick = 0.007) => add(new THREE.TorusGeometry(r, thick, 10, 40), glow(color), 8, x, y, z);
        const band = y => { const b = add(new THREE.TorusGeometry(0.108, 0.009, 8, 48).rotateX(Math.PI / 2), prop(), 5, 0, y, 0.02); b.scale.z = 1.05; };

        if (look.loupe) { ring(0.042, 0.038, 1.695, 0.15); add(new THREE.CylinderGeometry(0.04, 0.03, 0.05, 28, 1, true).rotateX(Math.PI / 2), glow('#ffd9a0', 0.4), 7, 0.038, 1.695, 0.13); band(1.735); }
        if (look.glasses) { for (const x of [-0.042, 0.042]) ring(0.034, x, 1.695 + x * 0.12, 0.14, '#e8f6ff', 0.005); }
        if (look.monocle) { ring(0.038, 0.038, 1.695, 0.14); const chain = add(new THREE.CylinderGeometry(0.0025, 0.0025, 0.26, 6), glow('#ffd9a0', 0.7), 7, 0.085, 1.56, 0.14); chain.rotation.z = 0.12; }
        if (look.goggles) {
          band(1.72);
          for (const x of [-0.044, 0.044]) { ring(0.042, x, 1.7, 0.145, '#ffc56b', 0.011); add(new THREE.CircleGeometry(0.04, 28), glow('#8fe6ff', 0.28), 7, x, 1.7, 0.14); }
        }
        if (look.paperHat) { // kapa od novina
          const g = new THREE.CylinderGeometry(0.001, 0.2, 0.2, 4, 1).rotateY(Math.PI / 4); g.scale(1.2, 1, 0.62);
          add(g, prop(), 5, 0, 1.92, 0.01);
          const news = paint(256, 64, (c, w, h) => { c.fillStyle = 'rgba(226,244,252,.8)'; c.fillRect(0, 0, w, h); c.fillStyle = '#173a4c'; c.font = 'bold 30px serif'; c.textAlign = 'center'; c.fillText('ČITULJE', w / 2, 30); for (let y = 40; y < 60; y += 7) c.fillRect(14, y, w - 28, 2); });
          add(new THREE.PlaneGeometry(0.31, 0.078), news, 6, 0, 1.835, 0.125);
        }
        if (look.cap) { // poštanska kapa sa značkom
          add(new THREE.CylinderGeometry(0.155, 0.122, 0.1, 40), prop(), 5, 0, 1.85, 0.01);
          const brim = add(new THREE.CylinderGeometry(0.13, 0.13, 0.012, 32, 1, false, -Math.PI / 2, Math.PI), prop(), 5, 0, 1.8, 0.06); brim.rotation.x = 0.25;
          ring(0.02, 0, 1.85, 0.155, '#ffd9a0', 0.008);
        }
        if (look.scarf) { // marama vezana ispod brade
          const s = add(new THREE.SphereGeometry(0.15, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.62), prop(), 1, 0, 1.7, -0.02); s.scale.set(1, 1.18, 1);
          for (const k of [-1, 1]) { const knot = add(new THREE.ConeGeometry(0.03, 0.11, 14), prop(), 6, k * 0.04, 1.5, 0.15); knot.rotation.z = k * 0.7; }
        }
        if (look.watches) for (const [x, y] of [[-0.09, 1.34], [0.08, 1.3], [-0.1, 1.19], [0.07, 1.14], [-0.04, 1.06]]) { // stali džepni satovi na prsluku
          ring(0.027, x, y, 0.25, '#ffd9a0', 0.004); const h = add(new THREE.PlaneGeometry(0.004, 0.02), glow('#ffffff'), 8, x, y + 0.006, 0.252); h.rotation.z = x * 20;
        }
        if (look.watches) { // šoljica espresa u levoj ruci
          add(new THREE.CylinderGeometry(0.055, 0.036, 0.07, 28, 1, true), glow('#e8f6ff', 0.75), 7, -0.32, 0.86, 0.26); add(new THREE.CircleGeometry(0.05, 28).rotateX(-Math.PI / 2), glow('#2a1208', 1), 6, -0.32, 0.885, 0.26);
          add(new THREE.CylinderGeometry(0.085, 0.07, 0.01, 32), glow('#e8f6ff', 0.6), 6, -0.32, 0.822, 0.26); const handle = ring(0.02, -0.385, 0.86, 0.26, '#e8f6ff', 0.006); handle.rotation.y = 0.2;
          for (let i = 0; i < 3; i++) sprite('#dff4ff', 0.09 + i * 0.03, 7, -0.32 + Math.sin(i * 2) * 0.012, 0.95 + i * 0.06, 0.26, 0.3 - i * 0.07);
        }
        if (look.letters) { // drvena tabla sa olovnim slovima
          add(new THREE.BoxGeometry(0.52, 0.02, 0.24), glow('#a9764a', 0.75), 6, 0, 0.98, 0.34);
          'ŠEGRTTOŠA SPAVA'.split('').forEach((ch, i) => {
            if (ch === ' ') return;
            const m = paint(64, 64, c => { c.fillStyle = '#d9ecf5'; c.fillRect(2, 2, 60, 60); c.fillStyle = '#0a1c26'; c.font = 'bold 46px serif'; c.textAlign = 'center'; c.fillText(ch, 32, 48); });
            const b = add(new THREE.PlaneGeometry(0.075, 0.075), m, 9 + i, -0.2 + (i % 5) * 0.1, 1.2 - Math.floor(i / 5) * 0.085, 0.36); b.rotation.z = Math.sin(i * 7) * 0.16;
          });
        }
        if (look.tiles) { // šestougaone pločice i visak
          [['#ff8a3d', 0, 0], ['#ffd166', 0.115, 0.067], ['#38f2cf', 0, 0.134], ['#3f8cff', 0.115, -0.067], ['#ff5c5c', 0.23, 0]].forEach(([c, x, y]) => {
            const g = new THREE.CylinderGeometry(0.066, 0.066, 0.02, 6).rotateY(Math.PI / 6).rotateX(Math.PI / 2);
            add(g, glow(c, 0.85), 7, 0.34 + x, 0.94 + y, 0.28);
          });
          add(new THREE.CylinderGeometry(0.003, 0.003, 0.5, 6), glow('#e8f6ff', 0.8), 6, -0.33, 0.55, 0.2);
          add(new THREE.ConeGeometry(0.03, 0.09, 18).rotateX(Math.PI), glow('#ffd9a0'), 7, -0.33, 0.27, 0.2);
        }
        if (look.satchel) { // torba puna pisama
          const strap = add(new THREE.PlaneGeometry(0.03, 0.72), glow('#a9764a', 0.8), 6, 0, 1.16, 0.25); strap.rotation.z = 0.62;
          add(new THREE.BoxGeometry(0.26, 0.2, 0.08), glow('#a9764a', 0.7), 6, -0.27, 0.8, 0.24);
          for (let i = 0; i < 5; i++) { const l = add(new THREE.PlaneGeometry(0.12, 0.085), glow('#fff3d6', 0.9), 5, -0.36 + i * 0.045, 0.925 + (i % 2) * 0.02, 0.24); l.rotation.z = (i - 2) * 0.16; }
        }
        if (look.pigeon) { // golub na ramenu
          const grey = () => glow('#b9cbd6', 0.92), px = -0.22, py = 1.52;
          const torso = add(new THREE.SphereGeometry(0.062, 24, 18), grey(), 8, px, py + 0.02, 0.1); torso.scale.set(1.45, 0.95, 0.9); torso.rotation.z = -0.3;
          add(new THREE.SphereGeometry(0.036, 20, 14), glow('#8fd6c4', 0.95), 9, px + 0.075, py + 0.085, 0.12);
          const beak = add(new THREE.ConeGeometry(0.011, 0.035, 10), glow('#ffc56b', 1), 9, px + 0.12, py + 0.082, 0.12); beak.rotation.z = -Math.PI / 2;
          add(new THREE.CircleGeometry(0.007, 12), glow('#ff5c3d', 1), 10, px + 0.085, py + 0.093, 0.158);
          const tail = add(new THREE.ConeGeometry(0.04, 0.12, 4), grey(), 7, px - 0.115, py - 0.005, 0.09); tail.rotation.z = -1.25; tail.scale.z = 0.35;
        }
        if (look.blueprint) { // svetleći nacrt i daljinski za reflektor
          const plan = paint(256, 192, (c, w, h) => {
            c.fillStyle = 'rgba(28,110,190,.62)'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(190,235,255,.35)'; c.lineWidth = 1;
            for (let i = 0; i < w; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
            c.strokeStyle = '#e4f7ff'; c.lineWidth = 3; for (const r of [70, 50, 12]) { c.beginPath(); c.arc(w / 2, h / 2, r, 0, 7); c.stroke(); }
            for (let a = 0; a < 6.2; a += 0.785) { c.beginPath(); c.moveTo(w / 2 + Math.cos(a) * 12, h / 2 + Math.sin(a) * 12); c.lineTo(w / 2 + Math.cos(a) * 50, h / 2 + Math.sin(a) * 50); c.stroke(); }
          });
          sprite('#3f9fff', 0.7, 5, 0.4, 0.98, 0.25, 0.35);
          const sheet = add(new THREE.PlaneGeometry(0.36, 0.27), plan, 7, 0.4, 0.98, 0.3); sheet.rotation.set(-0.15, -0.25, 0.12);
          add(new THREE.BoxGeometry(0.06, 0.13, 0.03), glow('#48606b', 0.95), 6, -0.31, 0.83, 0.2); sprite('#ff4d3d', 0.07, 8, -0.31, 0.87, 0.225, 1);
        }
        if (look.turntable) { // rotaciona bina: dva obrtaja u minutu
          this.stage = new THREE.Group(); this.root.add(this.stage);
          const disc = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.66, 64).rotateX(-Math.PI / 2), glow('#c9b3ff', 0.8)); this.stage.add(disc);
          for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.16).rotateX(-Math.PI / 2), glow('#c9b3ff', 0.7)); m.position.set(Math.sin(i * Math.PI / 6) * 0.53, 0, Math.cos(i * Math.PI / 6) * 0.53); m.rotation.y = i * Math.PI / 6; this.stage.add(m); }
        }
        if (look.planks) for (let i = 0; i < 7; i++) { // podignute daske starog poda
          const b = add(new THREE.BoxGeometry(0.15, 0.62 + (i % 3) * 0.13, 0.025), glow(i % 2 ? '#8a5a33' : '#a9764a', 0.8), 6, -0.54 + i * 0.18, 0.2 + (i % 3) * 0.05, 0.36 - Math.abs(i - 3) * 0.07);
          b.rotation.set(-0.2, (i - 3) * -0.12, (i - 3) * -0.07 + Math.sin(i * 5) * 0.05);
          for (const s of [-1, 1]) add(new THREE.CircleGeometry(0.009, 10), glow('#ffe2ad', 0.9), 7, b.position.x + s * 0.04, b.position.y + 0.2, b.position.z + 0.0);
        }
        if (look.clock) this.clock(THREE, look, add, sprite);
      },

      /* Sat u ruci. clock: -1 = kazaljke idu unazad */
      clock(THREE, look, add, sprite) {
        this.direction = -look.clock;
        const x = 0.43, y = 0.98, z = 0.3;
        sprite('#ffd38a', 0.75, 4, x, y, z - 0.05, 0.4);
        const glow = o => new THREE.MeshBasicMaterial({ color: '#ffe2ad', transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false });
        add(new THREE.CircleGeometry(0.15, 48), glow(0.28), 5, x, y, z); add(new THREE.TorusGeometry(0.155, 0.011, 10, 56), glow(0.95), 6, x, y, z);
        for (let i = 0; i < 12; i++) add(new THREE.CircleGeometry(i % 3 ? 0.005 : 0.01, 10), glow(1), 6, x + Math.sin(i * Math.PI / 6) * 0.125, y + Math.cos(i * Math.PI / 6) * 0.125, z + 0.004);
        const hand = (length, width) => { const g = new THREE.PlaneGeometry(width, length); g.translate(0, length / 2, 0); return add(g, glow(1), 7, x, y, z + 0.008); };
        this.hourHand = hand(0.068, 0.018); this.minuteHand = hand(0.115, 0.012);
      },

      tick(now, dt) {
        const t = now / 1000 + this.phase;
        this.mats.forEach(m => { m.uniforms.time.value = t; });
        // Lebdi i blago se ljuljuška u mestu
        this.root.position.set(Math.sin(t * 0.45) * 0.012, Math.sin(t * 0.7) * 0.025, 0);
        this.root.rotation.set(Math.sin(t * 0.5 + 1) * 0.008, Math.sin(t * 0.3) * 0.05, Math.sin(t * 0.55) * 0.018);
        this.mist.forEach(m => {
          const { a, r, s } = m.userData, k = a + t * 0.12;
          m.position.set(Math.cos(k) * r * 1.5, 0.12 + Math.sin(t * 0.4 + a) * 0.06, Math.sin(k) * r);
          m.scale.set(1.5 * s, 0.6 * s, 1);
        });
        if (this.hourHand) { this.hourHand.rotation.z = this.direction * t * 0.05; this.minuteHand.rotation.z = this.direction * t * 0.6; }
        if (this.stage) this.stage.rotation.y = t * Math.PI / 15;
      },
      remove() {
        this.root.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
        this.el.removeObject3D('spectre');
      }
    });
  }
  return { register, soft };
})();
