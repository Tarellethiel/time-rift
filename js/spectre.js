/* Izgled duha: providni veo sa naborima, svetleće oči, izmaglica.
   A-Frame komponenta "spectre". Visina duha je oko 1,9 m, a tačka (0,0,0) je kod nogu. */
const Spectre = (() => {
  // Po čemu se likovi razlikuju. Ključ je ghost.portrait iz config.js.
  const LOOKS = {
    // holds: jedan predmet u ruci; arms: gde su šake [desna, leva], null = ruka visi uz telo
    watchmaker: { shoulders: 1.02, veil: 1.0, wears: 'tailcoat', loupe: true, holds: 'watch', arms: [[0.24, 1.46, 0.36], null] },
    printer:    { shoulders: 0.88, veil: 0.9, wears: 'apprentice', paperHat: true, glasses: true, holds: 'newspaper', arms: [[0.25, 1.14, 0.36], [0.25, 1.14, 0.36]] },
    tilemaker:  { shoulders: 1.12, veil: 0.95, wears: 'apron', holds: 'vase', arms: [[0.13, 1.14, 0.36], [0.13, 1.14, 0.36]] },
    postman:    { shoulders: 1.05, veil: 0.92, wears: 'uniform', cap: true, glasses: true, holds: 'pigeon', arms: [[0.2, 1.22, 0.36], null] },
    engineer:   { shoulders: 1.12, veil: 0.90, wears: 'overalls', goggles: true, holds: 'wrench', arms: [[0.22, 1.18, 0.36], null] },
    diva:       { shoulders: 1.0, diva: true, holds: 'fan', arms: [[0.25, 1.12, 0.42], null] },
    floorboard: { shoulders: 0.92, veil: 1.14, scarf: true, planks: true, holds: 'lantern', arms: [[0.27, 1.44, 0.38], null] }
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

  /* Predmeti: isto ledeno staklo kao duh, ali gušće i senčeno, da se oblik vidi na prvi pogled */
  const SOLID_VERTEX = 'varying vec3 vN, vV; varying vec2 vUv; void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -mv.xyz; vUv = uv; gl_Position = projectionMatrix * mv; }';
  const SOLID_FRAGMENT = `
    uniform vec3 light, tint; uniform float alpha, warm, inked; uniform sampler2D ink; varying vec3 vN, vV; varying vec2 vUv;
    void main() {
      vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
      float day = 0.5 + 0.5 * dot(n, normalize(vec3(-0.45, 0.75, 0.55)));
      float rim = pow(1.0 - abs(dot(n, normalize(vV))), 2.2);
      vec3 c = mix(vec3(0.02, 0.10, 0.16), light * 0.72, clamp(day * day * 0.85 + rim * 0.75, 0.0, 1.0));
      c = mix(c, tint * (0.35 + 0.65 * day), warm);
      if (inked > 0.5) c = mix(c, vec3(0.012, 0.07, 0.11), texture2D(ink, vUv).r * 0.9);
      gl_FragColor = vec4(c, clamp(alpha + rim * 0.2, 0.0, 1.0));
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

        this.solid = (o = {}) => new THREE.ShaderMaterial({ vertexShader: SOLID_VERTEX, fragmentShader: SOLID_FRAGMENT, transparent: true, side: THREE.DoubleSide,
          uniforms: { light: { value: light }, tint: { value: new THREE.Color(o.tint || '#ffffff') }, warm: { value: o.warm || 0 }, alpha: { value: o.alpha ?? 0.88 }, ink: { value: o.ink || null }, inked: { value: o.ink ? 1 : 0 } } });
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
        const kit = { look, w, v, cloth, add, lathe, sprite, colors: { deep, light } };
        Human.load(this.data.look).then(data => { if (!this.gone) { this.human(THREE, kit, data); this.ready = true; } })
          .catch(e => { console.warn('Duh bez modela:', e); if (!this.gone) { this.simple(THREE, kit); this.ready = true; } });
        this.puff = () => sprite('#a9d9ee', 1, 8, 0, 0, 0, 0, THREE.NormalBlending);

        // Izmaglica oko nogu
        for (let i = 0; i < 7; i++) {
          const m = sprite('#9fd2e8', 1, i % 2 ? 0 : 8, 0, 0.12, 0, 0.16, THREE.NormalBlending);
          m.userData = { a: i * 0.9, r: 0.25 + i * 0.09, s: 1 + (i % 3) * 0.3 }; this.mist.push(m);
        }
        this.el.setObject3D('spectre', root);
      },

      /* Čovek: gotova figura, a pokrivala za glavu, naočare i predmeti idu preko nje */
      human(THREE, { look, add, sprite, colors }, data) {
        const body = Human.figure(THREE, data, colors), { info } = body, solid = o => this.solid(o);
        this.mats.push(body.material); this.map = body.map; this.cut = body.cut; this.formed = body.form; body.group.userData.body = true; this.root.add(body.group);
        for (const [x, y, z] of info.eyes) { sprite('#4fd8ff', 0.075, 6, x, y, z + 0.02, 0.6); sprite('#ffffff', 0.017, 7, x, y, z + 0.02, 0.8); }
        // Glava: (0,0,0) je između očiju, z ka licu
        const [l, r] = info.eyes, t = info.turn, crown = new THREE.Group();
        crown.matrixAutoUpdate = false;
        crown.matrix.set(...t[0], (l[0] + r[0]) / 2, ...t[1], (l[1] + r[1]) / 2, ...t[2], (l[2] + r[2]) / 2, 0, 0, 0, 1);
        this.root.add(crown);
        const wear = (g, o, order, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(g, solid(o)); m.position.set(x, y, z); m.renderOrder = order; crown.add(m); return m; };
        this.headgear(THREE, look, wear);
        this.props(THREE, { planks: look.planks }, { add, solid });
        this[look.holds]?.(THREE, this.holder(THREE, look, solid, info.grip), sprite);
      },
      /* Kape i naočare; mere su u odnosu na sredinu između očiju */
      headgear(THREE, look, wear) {
        const ring = (r, x, y, z, thick, o) => wear(new THREE.TorusGeometry(r, thick, 10, 40), o, 8, x, y, z);
        const band = (y, h = 0.02) => { const b = wear(new THREE.CylinderGeometry(0.087, 0.087, h, 48, 1, true), { alpha: 0.95 }, 5, 0, y, -0.078); b.scale.z = 1.18; b.rotation.x = 0.12; };
        const bow = (x, y, z) => { const side = Math.sign(x), arm = new THREE.CatmullRomCurve3([[x, y, z], [side * 0.076, y + 0.002, z - 0.03], [side * 0.081, y + 0.002, -0.08]].map(p => new THREE.Vector3(...p))); wear(new THREE.TubeGeometry(arm, 16, 0.002, 6), {}, 8); };
        if (look.glasses) {
          for (const s of [-1, 1]) { ring(0.024, s * 0.032, -0.004, 0.03, 0.0026); bow(s * 0.056, 0, 0.026); }
          const bridge = wear(new THREE.TorusGeometry(0.009, 0.0022, 8, 20, Math.PI), {}, 8, 0, -0.002, 0.031); bridge.scale.y = 0.7;
        }
        if (look.loupe) { // sajdžijska lupa na jednom oku
          const cup = wear(new THREE.CylinderGeometry(0.021, 0.025, 0.036, 32, 1, true).rotateX(Math.PI / 2), { alpha: 0.95 }, 8, 0.032, 0, 0.036); cup.rotation.x = 0;
          ring(0.021, 0.032, 0, 0.054, 0.003, { warm: 0.6, tint: '#d9a85e' }); bow(0.057, 0.004, 0.028);
        }
        if (look.goggles) { // podignute na čelo
          band(0.066);
          for (const x of [-0.034, 0.034]) { const cup = wear(new THREE.CylinderGeometry(0.029, 0.031, 0.026, 32).rotateX(Math.PI / 2), {}, 8, x, 0.069, 0.028); cup.rotation.x = -0.28; const rim = ring(0.027, x, 0.0725, 0.0415, 0.0042, { warm: 0.6, tint: '#d9a85e' }); rim.rotation.x = -0.28; }
        }
        if (look.paperHat) {
          const g = new THREE.CylinderGeometry(0.001, 0.15, 0.15, 4, 1).rotateY(Math.PI / 4); g.scale(1.12, 1, 0.92);
          const hat = wear(g, { alpha: 0.9 }, 5, 0, 0.122, -0.078);
          const fold = wear(new THREE.CylinderGeometry(0.147, 0.156, 0.045, 4, 1, true).rotateY(Math.PI / 4), { alpha: 0.95, ink: this.ink(THREE, 1024, 56, (c, w, h) => { for (let x = 10; x < w - 20; x += 64) for (let y = 12; y < h - 6; y += 13) c.fillRect(x, y, y % 2 ? 52 : 38, 5); }) }, 6, 0, 0.066, -0.078); fold.scale.set(1.12, 1, 0.92);
          hat.rotation.x = fold.rotation.x = -0.06;
        }
        if (look.cap) { // poštanska kapa
          const crown = wear(new THREE.LatheGeometry([[0.096, 0], [0.098, 0.035], [0.128, 0.068], [0.126, 0.08], [0.07, 0.094], [0.001, 0.098]].map(([x, y]) => new THREE.Vector2(x, y)), 48), { alpha: 0.95 }, 5, 0, 0.062, -0.08); crown.scale.z = 1.12;
          const stripe = wear(new THREE.CylinderGeometry(0.0985, 0.0975, 0.026, 48, 1, true), { warm: 0.8, tint: '#17394b', alpha: 1 }, 6, 0, 0.077, -0.08); stripe.scale.z = 1.13;
          const brim = wear(new THREE.CylinderGeometry(0.099, 0.112, 0.008, 40, 1, false, -Math.PI / 2, Math.PI), { warm: 0.7, tint: '#17394b', alpha: 1 }, 7, 0, 0.056, -0.05); brim.rotation.x = 0.3;
          wear(new THREE.PlaneGeometry(0.046, 0.031), { warm: 0.4, tint: '#e9d3a4', ink: this.ink(THREE, 96, 64, (c, w, h) => { c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h - 8); c.beginPath(); c.moveTo(4, 4); c.lineTo(w / 2, h * 0.6); c.lineTo(w - 4, 4); c.stroke(); }) }, 9, 0, 0.1, 0.042).rotation.x = 0.25;
        }
      },

      /* Rezerva kad se model ne učita: figura od jednostavnih oblika */
      simple(THREE, { look, w, v, cloth, add, lathe, sprite }) {
        if (look.wears) this.dress(THREE, look, { w, cloth, add, lathe });
        else add(lathe([[0.36, 0], [0.31, 0.3], [0.23, 0.75], [0.155, 1.08], [0.185, 1.32], [0.2, 1.43], [0.12, 1.52], [0.055, 1.57]], w),
          cloth({ folds: 9, wave: 0.16, body: 0.50, power: 1.5, hem: 0.34 }), 2); // haljina: Leposava i Baba Škripa
        // Glava u senci, da se oči vide
        const head = add(new THREE.SphereGeometry(0.105, 32, 24), cloth({ body: 0.92, power: 2.6, deep: new THREE.Color('#061722') }), 3, 0, 1.68, 0.02);
        head.scale.set(0.9, 1.22, 0.95);
        // Ruke: uz telo ili ispružene, sa predmetom
        [1, -1].forEach((side, i) => {
          const hand = look.arms?.[i], [hx, hy, hz] = hand || [0.29 * w, 0.8, 0.12];
          const bones = hand ? [[0.17 * w, 1.42, 0], [0.27 * w, 1.2, 0.05], [Math.max(hx, 0.24) + 0.05, Math.min(hy, 1.1) - 0.05, 0.2], [hx, hy, hz]] : [[0.17 * w, 1.42, 0], [0.245 * w, 1.2, 0.02], [0.28 * w, 0.98, 0.07], [hx, hy, hz]];
          add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bones.map(([x, y, z]) => new THREE.Vector3(x * side, y, z))), 24, look.wears ? 0.043 * Math.min(1, w) : 0.027, 14), cloth({ body: 0.5, power: 1.3 }), 3);
          for (let f = -1; f <= (hand ? 2 : 1); f++) {
            const finger = add(new THREE.CapsuleGeometry(hand ? 0.0105 : 0.008, hand ? 0.05 : 0.075, 4, 8), cloth({ body: hand ? 0.85 : 0.6, power: 1.2 }), hand ? 12 : 3, hand ? (hx - 0.012) * side : (hx + f * 0.012) * side, hand ? hy + f * 0.022 - 0.01 : 0.75, hand ? hz + 0.045 : 0.125 + f * 0.012);
            finger.rotation.z = hand ? Math.PI / 2 + f * 0.08 * side : f * 0.12;
          }
        });
        // Veo: zadnja pa prednja strana, da se providnost pravilno slaže
        if (!look.diva && !look.cap && !look.paperHat) {
        const veil = lathe([...(look.wears ? [[0.285, 1.33]] : [[0.66, 0.3], [0.56, 0.55], [0.47, 0.88], [0.375, 1.2]]), [0.262, 1.46], [0.178, 1.68], [0.125, 1.8], [0.06, 1.86], [0.001, 1.875]], v);
        add(veil, cloth({ folds: 7, wave: 0.34, body: 0.20, power: 1.1, hem: look.wears ? 0.42 : 0.28, side: THREE.BackSide }), 1);
        add(veil, cloth({ folds: 7, wave: 0.34, body: 0.05, power: 1.25, hem: look.wears ? 0.42 : 0.28, side: THREE.FrontSide }), 4);
        }

        // Oči
        for (const x of [-0.037, 0.037]) {
          sprite('#4fd8ff', 0.15, 6, x, 1.695, 0.13, 0.85); sprite('#ffffff', 0.038, 7, x, 1.695, 0.135, 1);
        }

        if (look.wears) this.trim(THREE, look, { w, add, solid: o => this.solid(o) });
        // Rekviziti, od iste "tkanine" da ne odudaraju
        const prop = () => cloth({ body: 0.62, power: 1.4 });
const solid = o => this.solid(o);
        if (look.diva) this.diva(THREE, cloth, add, lathe, sprite);
        this.props(THREE, look, { prop, add, solid });
        this[look.holds]?.(THREE, this.holder(THREE, look, solid), sprite);
      },

      /* Odeća sa pantalonama. Kroj je zajednički, a razlikuju se dužina, širina i gornji deo. */
      dress(THREE, look, { w, cloth, add, lathe }) {
        const kind = look.wears, short = kind === 'apprentice', loose = kind === 'overalls' ? 1.14 : 1;
        const fabric = (o = {}) => cloth({ folds: 5, wave: 0.05, body: 0.52, power: 1.4, ...o });
        for (const s of [-1, 1]) {
          // Nogavica, pa cipela ili čizma
          const leg = short ? [[0.092, 0.5], [0.098, 0.56], [0.095, 0.72], [0.105, 0.92]] : kind === 'uniform' ? [[0.062, 0.36], [0.08, 0.44], [0.098, 0.62], [0.105, 0.92]] : [[0.088, 0.09], [0.078, 0.2], [0.08, 0.5], [0.092, 0.72], [0.105, 0.92]];
          const trouser = add(lathe(leg, loose), fabric(), 2, s * 0.098 * w); trouser.rotation.z = s * 0.025;
          if (short) add(lathe([[0.038, 0.1], [0.05, 0.3], [0.045, 0.52]]), cloth({ body: 0.42, power: 1.2 }), 2, s * 0.108 * w);  // čarape do kolena
          if (kind === 'uniform') add(lathe([[0.062, 0.05], [0.058, 0.14], [0.075, 0.34], [0.084, 0.42]]), cloth({ body: 0.75, power: 1.8 }), 2, s * 0.112 * w);
          const shoe = add(new THREE.SphereGeometry(0.066, 24, 14), cloth({ body: 0.75, power: 1.6 }), 2, s * 0.115 * w, 0.055, 0.05); shoe.scale.set(0.85, 0.75, 1.75);
        }
        // Trup: struk i ramena
        const torso = add(lathe([[0.17, 0.86], [0.165, 0.96], [0.152, 1.08], [0.178, 1.28], [0.195, 1.42], [0.12, 1.52], [0.055, 1.57]], w * (kind === 'overalls' ? 1.06 : 1)), fabric({ wave: 0.03 }), 2);
        torso.scale.z = 0.82;
        const open = (points, gap, o, k = 1) => { // kaput ili kecelja: deo kruga, otvoren na jednoj strani
          const curve = new THREE.SplineCurve(points.map(([r, y]) => new THREE.Vector2(r * w * k, y)));
          return add(new THREE.LatheGeometry(curve.getPoints(40), 72, gap, Math.PI * 2 - gap * 2), cloth({ folds: 7, wave: 0.08, body: 0.34, power: 1.3, ...o }), 3);
        };
        if (kind === 'tailcoat') open([[0.31, 0.42], [0.275, 0.62], [0.225, 0.88], [0.178, 1.08], [0.2, 1.3], [0.212, 1.43], [0.14, 1.53]], 0.42, { hem: 0.12 });
        if (kind === 'uniform') open([[0.225, 0.78], [0.21, 0.88], [0.178, 1.03], [0.2, 1.28], [0.212, 1.43], [0.13, 1.53], [0.075, 1.575]], 0.03, { folds: 0, wave: 0, body: 0.5 });
        if (kind === 'apron') { // kecelja preko pantalona, samo spreda
          const g = new THREE.LatheGeometry(new THREE.SplineCurve([[0.25, 0.42], [0.228, 0.62], [0.2, 0.86], [0.176, 1.04], [0.19, 1.16]].map(([r, y]) => new THREE.Vector2(r * w, y))).getPoints(40), 48, -1.15, 2.3);
          add(g, this.solid({ alpha: 0.6 }), 3);
          add(new THREE.LatheGeometry([[0.193, 1.12], [0.2, 1.3], [0.2, 1.38]].map(([r, y]) => new THREE.Vector2(r * w, y)), 24, -0.55, 1.1), this.solid({ alpha: 0.6 }), 3);
        }
      },
      /* Sitnice po kojima se odeća prepoznaje */
      trim(THREE, look, { w, add, solid }) {
        const kind = look.wears, button = (x, y, z, r = 0.011) => add(new THREE.SphereGeometry(r, 14, 10), solid({ warm: 0.45, tint: '#d9b27a' }), 6, x, y, z);
        const belt = (y, r, h = 0.035) => { const b = add(new THREE.CylinderGeometry(r * w, r * w, h, 56, 1, true), solid({ alpha: 0.85 }), 6, 0, y, 0); b.scale.z = 0.86; return b; };
        const strip = (points, width = 0.026) => { // traka po telu: tregeri, revers, kaiš torbe
          const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p[0] * w, p[1], p[2]))), mesh = add(new THREE.TubeGeometry(curve, 28, width / 2, 8), solid({ alpha: 0.85 }), 6); return mesh;
        };
        if (kind === 'tailcoat') {
          for (const s of [-1, 1]) { const lapel = new THREE.Shape(); lapel.moveTo(0, 0); lapel.lineTo(s * 0.075, 0.17); lapel.lineTo(s * 0.12, 0.2); lapel.lineTo(s * 0.105, 0.3); lapel.lineTo(s * 0.05, 0.34); lapel.closePath(); const m = add(new THREE.ShapeGeometry(lapel), solid({ alpha: 0.75 }), 6, s * 0.012, 1.17, 0.172); m.rotation.x = -0.06; }
          for (let i = 0; i < 4; i++) button(0, 1.15 - i * 0.062, 0.148 + i * 0.004);
          for (const s of [-1, 1]) { const bow = add(new THREE.ConeGeometry(0.03, 0.062, 18), solid(), 7, s * 0.032, 1.5, 0.11); bow.rotation.z = s * Math.PI / 2; bow.scale.z = 0.5; } button(0, 1.5, 0.125, 0.013);
        }
        if (kind === 'apprentice') { // tregeri i kragna
          for (const s of [-1, 1]) { strip([[s * 0.09, 0.93, 0.13], [s * 0.095, 1.1, 0.14], [s * 0.1, 1.3, 0.155], [s * 0.1, 1.44, 0.1], [s * 0.09, 1.48, 0]], 0.022); button(s * 0.1, 0.96, 0.146); const c = add(new THREE.ConeGeometry(0.045, 0.075, 3), solid(), 7, s * 0.045, 1.5, 0.1); c.rotation.z = Math.PI + s * 0.35; c.scale.z = 0.4; }
          belt(0.92, 0.176, 0.03);
        }
        if (kind === 'overalls') { // radni kombinezon: plastron, tregeri, džep
          add(new THREE.LatheGeometry([[0.176, 0.93], [0.17, 1.08], [0.19, 1.24], [0.196, 1.3]].map(([r, y]) => new THREE.Vector2(r * w, y)), 24, -0.62, 1.24), solid({ alpha: 0.7 }), 5).scale.z = 0.9;
          for (const s of [-1, 1]) { strip([[s * 0.1, 1.29, 0.168], [s * 0.115, 1.4, 0.135], [s * 0.11, 1.49, 0.02]], 0.03); button(s * 0.1, 1.275, 0.182, 0.014); }
          const pocket = add(new THREE.PlaneGeometry(0.12, 0.09), solid({ alpha: 0.9, ink: this.ink(THREE, 128, 96, (c, W, H) => { c.lineWidth = 5; c.setLineDash([9, 6]); c.strokeRect(6, 6, W - 12, H - 12); }) }), 6, 0, 1.17, 0.187); pocket.rotation.x = -0.12;
          belt(0.925, 0.187, 0.03);
          for (const s of [-1, 1]) { const cuff = add(new THREE.CylinderGeometry(0.108, 0.108, 0.05, 32, 1, true), solid({ alpha: 0.7 }), 5, s * 0.125 * w, 0.115, 0); cuff.scale.set(0.98, 1, 0.98); }
        }
        if (kind === 'uniform') { // dva reda dugmadi, opasač, epolete
          for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) button(s * 0.062, 1.38 - i * 0.085, 0.196 - i * 0.008, 0.013); const e = add(new THREE.BoxGeometry(0.105, 0.016, 0.062), solid(), 6, s * 0.165 * w, 1.462, 0); e.rotation.z = -s * 0.42; }
          belt(1.02, 0.186, 0.042); add(new THREE.BoxGeometry(0.06, 0.05, 0.012), solid({ warm: 0.45, tint: '#d9b27a' }), 7, 0, 1.02, 0.175);
        }
        if (kind === 'apron') { // trake kecelje i džep sa alatom
          for (const s of [-1, 1]) strip([[s * 0.095, 1.37, 0.172], [s * 0.085, 1.47, 0.12], [s * 0.06, 1.53, 0.02]], 0.02);
          belt(1.05, 0.181, 0.022);
          const pocket = add(new THREE.PlaneGeometry(0.2, 0.12), solid({ alpha: 0.9, ink: this.ink(THREE, 160, 96, (c, W, H) => { c.lineWidth = 4; c.setLineDash([9, 6]); c.strokeRect(6, 6, W - 12, H - 12); c.beginPath(); c.moveTo(W / 2, 6); c.lineTo(W / 2, H - 6); c.stroke(); }) }), 6, 0, 0.72, 0.238); pocket.rotation.x = -0.12;
        }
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

      /* Ono što lik nosi na sebi */
      props(THREE, look, { prop, add, solid }) {
        const ring = (r, x, y, z, thick = 0.006) => add(new THREE.TorusGeometry(r, thick, 10, 40), solid(), 8, x, y, z);
        const band = y => { const b = add(new THREE.TorusGeometry(0.108, 0.009, 8, 48).rotateX(Math.PI / 2), prop(), 5, 0, y, 0.02); b.scale.z = 1.05; };
        if (look.loupe) { ring(0.042, 0.038, 1.695, 0.15, 0.008); band(1.735); }
        if (look.glasses) { for (const x of [-0.042, 0.042]) ring(0.034, x, 1.695, 0.14, 0.005); const bridge = add(new THREE.CylinderGeometry(0.003, 0.003, 0.02, 6), solid(), 8, 0, 1.7, 0.145); bridge.rotation.z = Math.PI / 2; }
        if (look.goggles) { band(1.72); for (const x of [-0.046, 0.046]) ring(0.042, x, 1.7, 0.145, 0.011); }
        if (look.paperHat) { const g = new THREE.CylinderGeometry(0.001, 0.2, 0.2, 4, 1).rotateY(Math.PI / 4); g.scale(1.2, 1, 0.62);
          const hat = add(g, solid({ alpha: 0.6 }), 5, 0, 1.92, 0.01);
          const fold = add(new THREE.PlaneGeometry(0.335, 0.05), solid({ alpha: 0.8, ink: this.ink(THREE, 384, 56, (c, w, h) => { for (let x = 16; x < w - 20; x += 92) for (let y = 12; y < h - 6; y += 13) c.fillRect(x, y, y % 2 ? 72 : 54, 5); }) }), 6, 0, 1.85, 0.142); fold.rotation.x = -0.3; hat.rotation.x = -0.05;
        }
        if (look.cap) { // poštanska kapa
          add(new THREE.CylinderGeometry(0.16, 0.122, 0.1, 40), solid({ alpha: 0.75 }), 5, 0, 1.85, 0.01);
          const brim = add(new THREE.CylinderGeometry(0.14, 0.14, 0.012, 32, 1, false, -Math.PI / 2, Math.PI), solid(), 5, 0, 1.8, 0.07); brim.rotation.x = 0.25;
          add(new THREE.PlaneGeometry(0.06, 0.04), solid({ ink: this.ink(THREE, 96, 64, (c, w, h) => { c.lineWidth = 7; c.strokeRect(4, 4, w - 8, h - 8); c.beginPath(); c.moveTo(4, 4); c.lineTo(w / 2, h * 0.6); c.lineTo(w - 4, 4); c.stroke(); }) }), 9, 0, 1.855, 0.17);
        }
        if (look.scarf) { // marama vezana ispod brade
          const s = add(new THREE.SphereGeometry(0.15, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.62), prop(), 1, 0, 1.7, -0.02); s.scale.set(1, 1.18, 1);
          for (const k of [-1, 1]) { const knot = add(new THREE.ConeGeometry(0.03, 0.11, 14), prop(), 6, k * 0.04, 1.5, 0.15); knot.rotation.z = k * 0.7; }
        }
        if (look.planks) for (let i = 0; i < 5; i++) { // podignute daske starog poda
          const grain = this.ink(THREE, 64, 256, (c, w, h) => { c.lineWidth = 2; for (let k = 0; k < 6; k++) { c.beginPath(); for (let y = 0; y <= h; y += 8) c.lineTo(6 + k * 10 + Math.sin(y / 37 + k + i) * 4, y); c.stroke(); } for (const y of [18, h - 18]) for (const x of [14, 50]) { c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill(); } });
          const b = add(new THREE.BoxGeometry(0.17, 0.5 + (i % 2) * 0.16, 0.03), solid({ ink: grain, alpha: 0.5 }), 6, -0.46 + i * 0.23, 0.17 + (i % 2) * 0.05, 0.4 - Math.abs(i - 2) * 0.08);
          b.rotation.set(-0.22, (i - 2) * -0.14, (i - 2) * -0.09); (this.boards ||= []).push(b);
        }
      },

      /* Crtež mastilom po predmetu: belo na crnom, šejder ga pretvori u tamne linije */
      ink(THREE, w, h, draw) {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
        draw(g, w, h);
        const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
      },

      /* Grupa u šaci: (0,0,0) je tačno gde prsti drže predmet */
      holder(THREE, look, solid, grip) {
        const [x, y, z] = grip?.[0] || look.arms[0], both = look.arms[1], group = new THREE.Group();
        group.position.set(both ? 0 : x, y, z); this.root.add(group);
        const put = (geometry, o = {}, px = 0, py = 0, pz = 0, order = 10) => { const m = new THREE.Mesh(geometry, solid(o)); m.position.set(px, py, pz); m.renderOrder = order; group.add(m); return m; };
        return { group, put };
      },

      /* Teodor: džepni sat na lancu */
      watch(THREE, { group, put }) {
        const r = 0.145, y = -0.29;
        for (let i = 0; i < 5; i++) { const link = put(new THREE.TorusGeometry(0.013, 0.0038, 8, 18), {}, 0, -0.012 - i * 0.02, 0); link.scale.x = 0.7; link.rotation.y = i % 2 ? 1.2 : 0.2; }
        put(new THREE.TorusGeometry(0.026, 0.006, 10, 28), {}, 0, y + r + 0.036, 0); put(new THREE.CylinderGeometry(0.017, 0.02, 0.03, 18), {}, 0, y + r + 0.012, 0);
        put(new THREE.CylinderGeometry(r, r * 0.9, 0.035, 56).rotateX(Math.PI / 2), {}, 0, y, -0.01);
        put(new THREE.TorusGeometry(r, 0.014, 14, 64), {}, 0, y, 0.01);
        const dial = this.ink(THREE, 512, 512, (c, w) => {
          c.translate(w / 2, w / 2); c.font = '600 62px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, i) => { c.save(); c.rotate(i * Math.PI / 6); c.fillText(n, 0, -182); c.restore(); });
          for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-2, -240, i % 5 ? 3 : 7, 18); c.restore(); }
        });
        const face = put(new THREE.CircleGeometry(r - 0.006, 56), { ink: dial, warm: 0.62, tint: '#cfe3e6' }, 0, y, 0.014, 11);
        face.rotation.x = 0;
        const hand = (length, width) => { const g = new THREE.PlaneGeometry(width, length); g.translate(0, length * 0.42, 0); return put(g, { warm: 1, tint: '#0a2430', alpha: 1 }, 0, y, 0.02, 12); };
        this.direction = -1; this.hourHand = hand(0.075, 0.014); this.minuteHand = hand(0.115, 0.009);
        put(new THREE.CircleGeometry(0.009, 18), { warm: 1, tint: '#d9a85e', alpha: 1 }, 0, y, 0.022, 13);
        group.rotation.y = -0.12;
      },

      /* Toša: otvorene novine */
      newspaper(THREE, { group, put }) {
        const page = left => this.ink(THREE, 384, 512, (c, w, h) => {
          c.textAlign = 'center';
          if (left) { c.font = 'bold 74px Georgia, serif'; c.fillText('VESTI', w / 2, 84); c.fillRect(24, 104, w - 48, 6); c.strokeStyle = '#fff'; c.lineWidth = 6; c.strokeRect(34, 136, w - 68, 150); c.beginPath(); c.arc(w / 2, 211, 52, 0, 7); c.moveTo(w / 2, 211); c.lineTo(w / 2, 172); c.moveTo(w / 2, 211); c.lineTo(w / 2 + 28, 222); c.stroke(); }
          else { c.font = 'bold 44px Georgia, serif'; c.fillText('Fali minut!', w / 2, 74); c.fillRect(24, 96, w - 48, 4); }
          for (let col = 0; col < 2; col++) for (let y = left ? 316 : 126; y < h - 26; y += 22) c.fillRect(34 + col * 168, y, y % 5 ? 146 : 104, 8);
        });
        for (const s of [-1, 1]) { const g = new THREE.PlaneGeometry(0.27, 0.37); g.translate(s * 0.135, 0, 0); const p = put(g, { ink: page(s < 0), warm: 0.55, tint: '#c3d9de', alpha: 0.93 }, 0, 0.06, 0.03); p.rotation.y = s * -0.3; }
        group.rotation.x = -0.14;
      },

      /* Kalman: vaza sa šarom krova */
      vase(THREE, { put }) {
        const outline = [[0.001, -0.19], [0.062, -0.19], [0.07, -0.175], [0.062, -0.155], [0.105, -0.08], [0.135, 0.015], [0.118, 0.1], [0.062, 0.165], [0.048, 0.2], [0.058, 0.235], [0.085, 0.255]];
        const shape = new THREE.SplineCurve(outline.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(70);
        const zigzag = this.ink(THREE, 1024, 512, (c, w, h) => {
          c.lineWidth = 9; for (const y of [150, 385]) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
          for (let i = 0; i < 16; i++) for (let k = 0; k < 3; k++) { const x = i * 64, y = 180 + k * 62; c.beginPath(); c.moveTo(x + 32, y); c.lineTo(x + 62, y + 31); c.lineTo(x + 32, y + 62); c.lineTo(x + 2, y + 31); c.closePath(); (i + k) % 2 ? c.fill() : c.stroke(); }
        });
        put(new THREE.LatheGeometry(shape, 64), { ink: zigzag, alpha: 0.92 });
        put(new THREE.TorusGeometry(0.085, 0.007, 10, 48).rotateX(Math.PI / 2), {}, 0, 0.255, 0);
        put(new THREE.TorusGeometry(0.128, 0.006, 8, 48).rotateX(Math.PI / 2), { warm: 0.75, tint: '#d98a4e' }, 0, 0.055, 0);
        for (const s of [-1, 1]) { const ear = new THREE.CatmullRomCurve3([[0.055, 0.2, 0], [0.13, 0.215, 0], [0.155, 0.15, 0], [0.11, 0.1, 0]].map(([x, y, z]) => new THREE.Vector3(x * s, y, z))); put(new THREE.TubeGeometry(ear, 24, 0.011, 10), {}); }
      },

      /* Perica: golub pismonoša na ruci */
      pigeon(THREE, { group, put }) {
        const bird = new THREE.Group(); group.add(bird); bird.position.y = 0.03; bird.scale.setScalar(1.25); bird.rotation.y = 0.25;
        const part = (g, o, x, y, z, order = 10) => { const m = put(g, o, x, y, z, order); bird.add(m); return m; };
        // Telo, vrat i glava iz jednog profila, kljunom ulevo, ka igraču
        const spine = new THREE.CatmullRomCurve3([[0.15, 0.03, 0], [0.09, 0.055, 0], [0.01, 0.075, 0], [-0.055, 0.105, 0], [-0.075, 0.155, 0], [-0.088, 0.19, 0]].map(p => new THREE.Vector3(...p)));
        const tube = new THREE.TubeGeometry(spine, 48, 1, 24), pos = tube.attributes.position, girth = t => 0.012 + 0.062 * Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.86 + 0.08)), 1.25) * (t > 0.62 ? 1 - (t - 0.62) * 1.15 : 1);
        for (let i = 0; i <= 48; i++) { const t = i / 48, c = spine.getPointAt(t), r = girth(t); for (let k = 0; k <= 24; k++) { const n = i * 25 + k; pos.setXYZ(n, c.x + (pos.getX(n) - c.x) * r, c.y + (pos.getY(n) - c.y) * r, c.z + (pos.getZ(n) - c.z) * r); } }
        tube.computeVertexNormals(); part(tube, {}, 0, 0, 0);
        part(new THREE.SphereGeometry(0.034, 24, 18), {}, -0.09, 0.2, 0);
        const beak = part(new THREE.ConeGeometry(0.0105, 0.036, 12), { warm: 0.8, tint: '#d9a85e' }, -0.135, 0.196, 0); beak.rotation.z = Math.PI / 2 + 0.12;
        part(new THREE.SphereGeometry(0.0062, 12, 10), { warm: 1, tint: '#03131c', alpha: 1 }, -0.101, 0.207, 0.031, 12);
        // Krilo sa perima
        const wing = new THREE.Shape(); wing.moveTo(-0.055, 0.095); wing.bezierCurveTo(-0.02, 0.135, 0.06, 0.12, 0.185, 0.03); wing.bezierCurveTo(0.12, 0.028, 0.02, 0.01, -0.035, 0.045); wing.closePath();
        for (const z of [0.052, -0.052]) { part(new THREE.ExtrudeGeometry(wing, { depth: 0.006, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }), { alpha: 0.95 }, 0, 0, z, 11); }
        for (let i = 0; i < 3; i++) { const bar = part(new THREE.CapsuleGeometry(0.0028, 0.06 - i * 0.008, 4, 6), { warm: 1, tint: '#0d3344', alpha: 0.9 }, 0.055 + i * 0.03, 0.073 - i * 0.012, 0.064, 12); bar.rotation.z = 0.75; }
        const tail = new THREE.Shape(); tail.moveTo(0.12, 0.05); tail.lineTo(0.255, 0.012); tail.lineTo(0.25, -0.03); tail.lineTo(0.12, 0.012); tail.closePath();
        part(new THREE.ExtrudeGeometry(tail, { depth: 0.05, bevelEnabled: false }), {}, 0, 0, -0.025);
        for (const x of [-0.012, 0.022]) part(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 8), { warm: 0.6, tint: '#d9a85e' }, x, -0.005, 0.012);
        // Pismo u kljunu
        const envelope = this.ink(THREE, 256, 176, (c, w, h) => { c.lineWidth = 8; c.strokeRect(5, 5, w - 10, h - 10); c.beginPath(); c.moveTo(5, 5); c.lineTo(w / 2, h * 0.58); c.lineTo(w - 5, 5); c.stroke(); });
        const letter = part(new THREE.BoxGeometry(0.125, 0.086, 0.005), { ink: envelope, warm: 0.6, tint: '#d5e6ea', alpha: 0.96 }, -0.165, 0.148, 0.012, 12); letter.rotation.z = 0.14;
        part(new THREE.CylinderGeometry(0.0125, 0.0125, 0.006, 20).rotateX(Math.PI / 2), { warm: 0.9, tint: '#c9503f' }, -0.165, 0.147, 0.018, 13);
      },

      /* Ignjat: veliki ključ */
      wrench(THREE, { group, put }) {
        const s = new THREE.Shape(), a = 0.036;
        s.moveTo(-a * 0.62, -0.2); s.lineTo(-a * 0.5, 0.15); s.bezierCurveTo(-0.1, 0.17, -0.112, 0.27, -0.06, 0.315); s.lineTo(-0.036, 0.305); s.lineTo(-0.036, 0.235); s.lineTo(0, 0.21); s.lineTo(0.036, 0.235); s.lineTo(0.036, 0.305); s.lineTo(0.06, 0.315); s.bezierCurveTo(0.112, 0.27, 0.1, 0.17, a * 0.5, 0.15); s.lineTo(a * 0.62, -0.2);
        s.absarc(0, -0.25, 0.062, 0.95, Math.PI - 0.95 - Math.PI * 2, true);
        const hole = new THREE.Path(); hole.absarc(0, -0.25, 0.032, 0, Math.PI * 2, false); s.holes.push(hole);
        put(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelSize: 0.007, bevelThickness: 0.007, bevelSegments: 3, curveSegments: 28 }), {}, 0, 0, -0.01);
        put(new THREE.PlaneGeometry(0.013, 0.2), { warm: 0.75, tint: '#d9a85e', alpha: 0.7 }, 0, 0.03, 0.021, 11); // brazda na dršci
        group.scale.setScalar(1.12); group.rotation.z = -0.34;
      },

      /* Leposava: lepeza */
      fan(THREE, { group, put }) {
        const n = 11, spread = 2.15, R = 0.31, r = 0.1;
        for (let i = 0; i < n; i++) {
          const a0 = -spread / 2 + spread * i / n, a1 = a0 + spread / n, mid = (a0 + a1) / 2, at = (a, q, z) => [Math.sin(a) * q, Math.cos(a) * q, z];
          for (const [a, b, za, zb] of [[a0, mid, 0, 0.016], [mid, a1, 0.016, 0]]) {
            const g = new THREE.BufferGeometry(), v = [at(a, r, za), at(b, r, zb), at(b, R * (b === mid ? 1.03 : 1), zb), at(a, r, za), at(b, R * (b === mid ? 1.03 : 1), zb), at(a, R * (a === mid ? 1.03 : 1), za)];
            g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals();
            put(g, { alpha: 0.8 });
          }
          const rib = put(new THREE.CylinderGeometry(0.0035, 0.005, R, 8), {}, Math.sin(a0) * R / 2, Math.cos(a0) * R / 2, 0.006, 11); rib.rotation.z = -a0;
        }
        for (const [q, w] of [[R, 0.006], [R * 0.86, 0.003]]) { const arc = put(new THREE.TorusGeometry(q, w, 8, 60, spread), q === R ? { warm: 0.7, tint: '#e58aa8' } : {}, 0, 0, 0.018, 12); arc.rotation.z = Math.PI / 2 - spread / 2; }
        group.rotation.z = 0.28;
      },

      /* Baba Škripa: fenjer */
      lantern(THREE, { put }, sprite) {
        const y = -0.29, round = (top, bottom, h, at, o) => put(new THREE.CylinderGeometry(top, bottom, h, 32), o, 0, y + at, 0);
        const bail = new THREE.CatmullRomCurve3([[-0.088, y + 0.12, 0], [-0.08, y + 0.23, 0], [0, y + 0.285, 0], [0.08, y + 0.23, 0], [0.088, y + 0.12, 0]].map(p => new THREE.Vector3(...p)));
        put(new THREE.TubeGeometry(bail, 40, 0.0055, 8), {});
        round(0.085, 0.1, 0.04, -0.125); round(0.1, 0.1, 0.012, -0.148); round(0.03, 0.1, 0.055, 0.125); round(0.035, 0.03, 0.03, 0.165); round(0.1, 0.1, 0.01, 0.097);
        put(new THREE.CylinderGeometry(0.074, 0.074, 0.19, 32, 1, true), { alpha: 0.12 }, 0, y - 0.005, 0, 12).material.depthWrite = false;
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; put(new THREE.CylinderGeometry(0.0055, 0.0055, 0.2, 8), {}, Math.sin(a) * 0.083, y - 0.005, Math.cos(a) * 0.083, 13); }
        const flame = new THREE.LatheGeometry([[0.001, -0.045], [0.02, -0.03], [0.024, -0.008], [0.014, 0.025], [0.001, 0.058]].map(([x, h]) => new THREE.Vector2(x, h)), 20);
        put(flame, { warm: 0.95, tint: '#ffc879', alpha: 0.95 }, 0, y - 0.03, 0, 11); put(new THREE.CylinderGeometry(0.02, 0.022, 0.035, 18), {}, 0, y - 0.095, 0);
        sprite('#ffb765', 0.5, 9, 0.27, 1.44 + y - 0.02, 0.38, 0.32);
      },

      /* Kad se pravi pod otvori, daske oko Babe Škripe nestanu */
      dropPlanks() { this.boards?.forEach(b => { b.visible = false; }); },
      /* Duh se zgusne iz magle: magla, pa oči, pa obris, pa lice, odeća i na kraju predmeti. Čeka i ako se model još preuzima. */
      condense(ms, delay = 0) {
        this.birth = { ms, at: -delay, parts: null, puffs: Array.from({ length: 9 }, (_, i) => Object.assign(this.puff(), { userData: { fog: true, a: i * 2.4, y: (i + 0.5) / 9 } })) };
        this.gather(0);
      },
      gather(dt) {
        const b = this.birth, ramp = (from, to) => { const x = Math.min(1, Math.max(0, (k - from) / (to - from))); return x * x * (3 - 2 * x); };
        if (b.at < 0 || this.ready) b.at += dt; else b.at = Math.min(b.at + dt, b.ms * 0.15);
        const k = Math.max(0, b.at / b.ms);
        if (this.ready && !b.parts) {
          b.parts = [];
          this.root.traverse(o => {
            const m = o.material, u = m?.uniforms; if (!m || o.userData.fog || u?.form) return;
            const value = u ? u.alpha || u.fade : null, eyes = o.isSprite && (o.renderOrder === 6 || o.renderOrder === 7);
            b.parts.push({ o, m, value, full: value ? value.value : m.opacity, from: eyes ? 0.14 : o.isSprite ? 0.1 : u?.fade ? 0.25 : 0.62, to: eyes ? 0.34 : o.isSprite ? 0.7 : u?.fade ? 0.9 : 1 });
          });
        }
        if (this.formed) this.formed.value = k >= 1 ? 1 : Math.min(0.999, ramp(0.2, 1));
        for (const { o, m, value, full, from, to } of b.parts || []) { const v = full * ramp(from, to); o.visible = v > 0.004; if (value) value.value = v; else m.opacity = v; }
        if (!b.parts) this.root.children.forEach(o => { if (!o.userData.fog) o.visible = false; });
        else this.root.children.forEach(o => { if (!o.material) o.visible = true; });
        for (const s of b.puffs) { // pramenovi se skupljaju spolja ka telu i penju se
          const { a, y } = s.userData, turn = a + k * 2.2, wide = 0.12 + (1 - ramp(0, 0.8)) * 0.55, size = 0.95 - 0.35 * ramp(0, 1);
          s.position.set(Math.cos(turn) * wide, 0.1 + y * 1.7 * ramp(0, 0.45 + y * 0.25), Math.sin(turn) * wide * 0.6); s.scale.set(size, size * 0.8, 1);
          s.material.opacity = 0.3 * ramp(0, 0.2) * (1 - ramp(0.5, 1)); s.visible = k > 0;
        }
        if (k < 1 || !b.parts) return;
        b.puffs.forEach(s => { this.root.remove(s); s.material.dispose(); }); this.birth = null;
      },
      /* Dok duh izlazi iz poda, crta se samo ono što je iznad njega; from = visina poda */
      rise(from) { this.from = from; },
      emerge() {
        const under = (this.from - this.el.parentElement.object3D.position.y) / (this.el.parentElement.object3D.scale.y || 1), out = under < 0.01;
        if (this.cut) this.cut.value = out ? -9 : under;
        for (const o of this.root.children) if (!this.mist.includes(o) && !o.userData.body) o.visible = out || (o.matrixAutoUpdate ? o.position.y : o.matrix.elements[13]) > under + 0.1;
        if (out && this.cut) this.from = undefined;
      },
      tick(now, dt) {
        if (this.from !== undefined) this.emerge();
        if (this.birth) this.gather(Math.min(dt, 100));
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
        if (this.hourHand) { // kad vreme stane, kazaljke stoje na dvanaest, a duh se i dalje njiše
          this.clock = (this.clock || 0) + Math.min(dt, 100) / 1000 * (this.rush || 1); if (this.rush > 1) this.rush = Math.max(1, this.rush - dt / 60);
          this.hourHand.rotation.z = this.stopped ? 0 : this.direction * this.clock * 0.05; this.minuteHand.rotation.z = this.stopped ? 0 : this.direction * this.clock * 0.6;
        }
      },
      remove() {
        this.gone = true; this.map?.dispose();
        this.root.traverse(o => { o.geometry?.dispose?.(); o.material?.uniforms?.ink?.value?.dispose?.(); o.material?.dispose?.(); });
        this.el.removeObject3D('spectre');
      }
    });
  }
  return { register, soft };
})();
