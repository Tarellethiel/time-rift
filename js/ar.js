/* AR skener. Dva režima dele istu kameru:
   1) MindAR (Image Tracking) traži sliku iz CONFIG.targetsFile (.mind)
   2) Kad je slika nađena (ili je kliknuta simulacija), duh se postavi ispred
      igrača i tu ostaje dok se igrač okreće i hoda (js/motion.js)
   Biblioteke (~3 MB) se učitavaju tek kad zatrebaju. */
const AR = (() => {
  const LIBS = {
    aframe: 'https://aframe.io/releases/1.5.0/aframe.min.js',
    mindar: 'https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-aframe.prod.js'
  };
  const loading = {};
  let stream = null, scene = null, tracker = null, session = 0;
  const stage = () => document.getElementById('ar-stage');
  const video = () => document.getElementById('ar-video');

  function load(name) {
    return loading[name] ||= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = LIBS[name];
      s.onload = resolve;
      s.onerror = () => { delete loading[name]; reject(new Error('Nije učitano: ' + s.src)); };
      document.head.append(s);
    });
  }
  async function loadAframe() { await load('aframe'); registerParticles(); Spectre.register(); Motion.register(); }
  /* Učitaj unapred, dok igrač hoda */
  const preload = () => loadAframe().then(() => load('mindar')).catch(() => {});

  /* ---------- Kamera ---------- */
  async function startCamera(id) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera radi samo preko HTTPS-a.');
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
    if (id !== session) { s.getTracks().forEach(t => t.stop()); return; } // skener je u međuvremenu zatvoren
    stream = s;
    const v = video();
    v.srcObject = s;
    if (!v.videoWidth) await new Promise(r => v.addEventListener('loadedmetadata', r, { once: true }));
    await v.play().catch(() => {});
  }

  async function hasTargets() {
    try { return (await fetch(CONFIG.targetsFile, { method: 'HEAD' })).ok; } catch { return false; }
  }

  /* ---------- Otvaranje skenera ---------- */
  async function open(station, { onFound, onStatus }) {
    const id = ++session, alive = () => id === session;
    onStatus('Palim kameru…');
    try { await startCamera(id); }
    catch (e) {
      if (alive()) onStatus(e.name === 'NotAllowedError' ? 'Kamera je blokirana. Dozvoli je u pregledaču ili simuliraj trag.' : 'Kamera nije dostupna. Možeš da simuliraš trag.');
      return;
    }
    if (!alive()) return;
    if (station.targetIndex == null) { onStatus('Neko pokušava da se javi…'); return; } // prolog nema sliku za skeniranje
    if (!await hasTargets()) { if (alive()) onStatus('Kamera radi. Nema .mind fajla, koristi simulaciju.'); return; }
    if (!alive()) return;
    onStatus('Kalibrišem paranormalni senzor…');
    try {
      await loadAframe(); await load('mindar');
      if (alive()) await startTracking(station, alive, onFound, onStatus);
    } catch (e) {
      console.error('MindAR:', e);
      if (alive()) { clearScene(); onStatus('Prepoznavanje slike ne radi na ovom uređaju. Simuliraj trag.'); }
    }
  }

  const SCENE_ATTRS = 'embedded vr-mode-ui="enabled:false" xr-mode-ui="enabled:false" device-orientation-permission-ui="enabled:false" renderer="alpha:true; antialias:true; colorManagement:true" loading-screen="enabled:false"';
  const camera = (extra = '') => `<a-camera position="0 0 0" look-controls="enabled:false" wasd-controls="enabled:false" ${extra}></a-camera>`;
  const LIGHTS = '<a-entity light="type:ambient; intensity:1.1"></a-entity><a-entity light="type:directional; intensity:2.2" position="1 2 3"></a-entity>';

  function mount(html, fallback) {
    clearScene();
    stage().insertAdjacentHTML('beforeend', html);
    scene = stage().querySelector('a-scene');
    const s = scene;
    // .glb nije nađen ili je pokvaren: vrati ugrađeni 3D objekat
    s.addEventListener('model-error', e => {
      console.warn('Model nije učitan:', e.detail?.src);
      const holder = e.target.parentElement;
      if (holder) holder.innerHTML = figure(fallback);
    });
    return new Promise(r => s.hasLoaded ? r(s) : s.addEventListener('loaded', () => r(s), { once: true }));
  }

  /* ---------- MindAR ---------- */
  async function startTracking(station, alive, onFound, onStatus) {
    const s = await mount(`<a-scene ${SCENE_ATTRS} mindar-image="imageTargetSrc:${CONFIG.targetsFile}; autoStart:false; uiLoading:no; uiScanning:no; uiError:no">
      ${camera()}<a-entity mindar-image-target="targetIndex:${station.targetIndex}"></a-entity></a-scene>`);
    if (!alive()) return;
    const sys = tracker = s.systems['mindar-image-system'];

    // MindAR inače sam otvara kameru. Dajemo mu našu, da dozvolu tražimo jednom.
    const resize = sys._resize;
    sys._resize = function () { if (tracker === sys) resize.call(this); };
    sys.stop = () => {};
    const ready = new Promise((resolve, reject) => {
      s.addEventListener('arReady', resolve, { once: true });
      sys._startVideo = function () {
        this.video = video();
        this.video.width = this.video.videoWidth; this.video.height = this.video.videoHeight;
        this._startAR().catch(reject);
      };
    });
    s.querySelector('[mindar-image-target]').addEventListener('targetFound', () => { if (alive()) onFound(); });
    sys.start();
    await ready;
    if (!alive()) return;
    sys.switchTarget(station.targetIndex);
    onStatus('Tražim trag…');
  }

  /* ---------- Duh u prostoru ----------
     Mere su u metrima. FOV je približan vidni ugao zadnje kamere telefona.
     Duh čeka na station.distance metara; razgovor počinje kad mu igrač priđe na "talk". */
  const FOV = 64;
  let talk = 3;
  let xrReady = false, talking = false;
  navigator.xr?.isSessionSupported?.('immersive-ar').then(ok => { xrReady = ok; }).catch(() => {});
  const walker = () => scene?.querySelector('[wanderer]')?.components.wanderer;

  /* tapped: WebXR sme da se pokrene samo iz dodira */
  async function appear(station, { onSide, onRange }, tapped) {
    const id = ++session; // prekida praćenje slike
    clearScene();
    await loadAframe();
    if (id !== session) return;
    const xr = xrReady && tapped;
    if (xr) stopCamera(); // ARCore traži kameru samo za sebe
    else if (!stream) startCamera(id).catch(() => {});
    const s = await mount(`<a-scene ${SCENE_ATTRS} webxr="requiredFeatures:local-floor,dom-overlay; optionalFeatures:hit-test; overlayElement:#screen-scan">
      ${camera(`fov="${FOV}" wanderer="start:${station.distance}"`)}${LIGHTS}
      <a-sphere id="night" radius="60" visible="false" material="shader:flat; color:#04121f; opacity:0.55; transparent:true; side:back; depthWrite:false; fog:false"></a-sphere>
      <a-entity id="anchor"><a-entity id="hero" position="0 -1.4 -${station.distance}">
        <a-entity animation="property:scale; from:0.6 0.01 0.6; to:1 1 1; dur:1400; easing:easeOutCubic">${object(station)}</a-entity></a-entity></a-entity></a-scene>`, station);
    if (id !== session) return;
    // Što je duh bliže postavljen, to mu treba prići bliže, da uvek ostane malo šetnje
    s.addEventListener('ghost-placed', e => { if (!talking) talk = Math.max(1.4, Math.min(3, e.detail.distance * 0.6)); });
    s.addEventListener('ghost-side', e => onSide(e.detail.side));
    s.addEventListener('ghost-range', e => onRange(e.detail.range, talk));
    // Usred razgovora (npr. posle izlaska iz ARCore prikaza) duh se vraća blizu, ne na početak
    s.addEventListener('ghost-place', () => { if (talking) recenter(); });
    stage().classList.add('haunted');
    if (xr) await enterXR(s, id);
  }

  async function enterXR(s, id) {
    const night = s.querySelector('#night').object3D, overlay = document.getElementById('screen-scan');
    night.traverse(o => { o.renderOrder = -10; });
    s.addEventListener('enter-vr', () => { overlay.classList.add('xr'); night.visible = true; });
    s.addEventListener('exit-vr', () => { // igrač je pritisnuo "nazad": nastavi u običnom prikazu
      overlay.classList.remove('xr'); night.visible = false;
      if (id === session) startCamera(id).catch(() => {});
    });
    try { await s.enterVR(true); }
    catch (e) { console.warn('ARCore prikaz nije pokrenut:', e.cause || e); if (id === session) await startCamera(id).catch(() => {}); }
  }

  const move = (to, dur) => scene?.querySelector('#hero')?.setAttribute('animation__move', { property: 'position', to, dur, easing: 'easeInOutSine' });

  /* Ko ne može da priđe, pozove duha k sebi */
  function call() {
    const w = walker(); if (!w) return;
    const d = w.rebase(), y = w.get('#hero').position.y;
    move(`0 ${y} -${Math.min(d, talk - 0.2)}`, 900 + d * 260);
  }
  /* Razgovor: duh se odigne od poda, da mu se vidi lice iznad teksta */
  let talkAt = 3;
  const faceHeight = d => (0.3 * d - 1.69).toFixed(2);
  function converse() {
    const w = walker(); if (!w) return;
    talking = true;
    talkAt = Math.max(2.2, w.rebase());
    move(`0 ${faceHeight(talkAt)} -${talkAt}`, 1500);
  }
  const aim = on => walker()?.aim(on);
  const drop = () => walker()?.drop();
  /* Ponovo postavi duha ispred igrača */
  function recenter() {
    const w = walker(); if (!w) return;
    w.place(talking ? talkAt : undefined);
    if (talking) converse();
  }

  function clearScene() {
    guests = []; talking = false;
    document.getElementById('screen-scan').classList.remove('xr');
    stage().classList.remove('haunted');
    if (tracker) { try { tracker.controller?.dispose(); } catch {} tracker = null; }
    if (scene) { const old = scene; scene = null; try { if (old.is('ar-mode')) old.exitVR(); } catch {} old.remove(); }
    video().removeAttribute('style'); video().removeAttribute('width'); video().removeAttribute('height');
  }
  function close() {
    session++;
    clearScene();
    stopCamera();
  }
  function stopCamera() {
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = null; video().srcObject = null;
  }

  /* ---------- 3D objekti ----------
     station.model (.glb) ima prednost; inače se crta ugrađeni oblik. */
  function object(st) {
    const inner = st.model
      ? `<a-entity gltf-model="url(${st.model})" scale="${st.modelScale} ${st.modelScale} ${st.modelScale}" position="${st.modelPosition}"></a-entity>`
      : figure(st);
    return `<a-entity>${inner}</a-entity>
      <a-entity position="0 1 0" rift-particles="color:${st.color}; burst:false"></a-entity>`;
  }

  /* Izgled duha je u js/spectre.js */
  const figure = st => `<a-entity spectre="color:${st.color}; look:${st.ghost.portrait}"></a-entity>`;

  /* ---------- Prolog: duhovi oko igrača ---------- */
  const SPOTS = ['-2.1 0.5 -8.8', '-1.1 0.75 -9.8', '1.1 0.75 -9.8', '2.1 0.5 -8.8', '0 2.5 -11'], EXITS = ['-9 4 -14', '-4 11 -16', '4 11 -16', '9 4 -14', '0 13 -16'];
  let guests = [];
  function join(st, position) {
    const el = document.createElement('a-entity');
    el.setAttribute('position', position); el.setAttribute('scale', '0.01 0.01 0.01');
    el.innerHTML = figure(st);
    scene.querySelector('#anchor').append(el);
    return el;
  }
  function summon(stations) {
    if (!scene) return;
    walker()?.rebase();
    guests = stations.map((st, i) => join(st, SPOTS[i % SPOTS.length]));
    move('0 0.35 -7.4', 1200); // vodič se povuče korak nazad, među njih
    focus(-1);
  }
  const grow = (el, to, delay = 0) => el.setAttribute('animation__size', { property: 'scale', to: `${to} ${to} ${to}`, dur: 900, delay, easing: 'easeOutBack' });

  /* Još jedan duh ulazi u razgovor i staje ispred domaćina, koji se skloni u stranu */
  function guest(st) {
    if (!scene) return;
    walker()?.rebase();
    const y = Number(faceHeight(talkAt));
    move(`-0.75 ${(y + 0.15).toFixed(2)} -${(talkAt + 1.3).toFixed(2)}`, 1200);
    const el = join(st, `0.28 ${y} -${talkAt}`);
    guests.push(el); grow(el, 1);
  }

  /* Finale: pod se otvori, a svi duhovi izađu iz njega i podignu čaše */
  const CIRCLE = [[-1.45, 0.4, 6.5], [1.45, 0.4, 6.5], [-1.5, 2.2, 9], [1.5, 2.2, 9], [0, 3, 10.5]];
  function party(stations) {
    if (!scene) return;
    walker()?.rebase();
    move(`0 ${(faceHeight(4) - 0.1).toFixed(2)} -4`, 1200);
    const rift = document.createElement('a-entity');
    rift.setAttribute('position', '0 -1.35 -4.6'); rift.setAttribute('scale', '0.01 1 0.01');
    rift.innerHTML = `<a-circle radius="2" rotation="-90 0 0" material="shader:flat; color:#ffd166; transparent:true; opacity:0.22"></a-circle>
      <a-ring radius-inner="1.92" radius-outer="2" segments-theta="64" rotation="-90 0 0" material="shader:flat; color:#ffd166"></a-ring>
      <a-entity position="0 1.4 0" rift-particles="color:#ffd166; burst:true"></a-entity>`;
    rift.setAttribute('animation', { property: 'scale', to: '1 1 1', dur: 1400, easing: 'easeOutCubic' });
    scene.querySelector('#anchor').append(rift);
    stations.forEach((st, i) => {
      const [px, py, pz] = CIRCLE[i % CIRCLE.length], y = Number(faceHeight(4)) + py;
      const el = join(st, `${px} ${y - 3} -${pz}`);
      grow(el, 0.92, 500 + i * 250);
      el.setAttribute('animation__rise', { property: 'position', to: `${px} ${y} -${pz}`, dur: 1600, delay: 500 + i * 250, easing: 'easeOutCubic' });
      guests.push(el);
    });
    const glasses = document.createElement('a-entity');
    glasses.setAttribute('position', '0 0.02 -2.4'); glasses.setAttribute('scale', '0.17 0.17 0.17');
    glasses.innerHTML = toast('#ffd166');
    scene.querySelector('#anchor').append(glasses);
  }
  /* Duh koji govori se približi; -1 = niko posebno */
  function focus(index) {
    guests.forEach((el, i) => el.setAttribute('animation__size', { property: 'scale', to: i === index ? '1.3 1.3 1.3' : '0.9 0.9 0.9', dur: 450, easing: 'easeOutBack' }));
  }
  function scatter() {
    move(`0 ${faceHeight(talkAt)} -${talkAt}`, 1200);
    guests.forEach((el, i) => el.setAttribute('animation__leave', { property: 'position', to: EXITS[i % EXITS.length], dur: 1500, delay: i * 220, easing: 'easeInCubic' }));
  }

  /* Dve čaše koje se kucaju */
  function toast(c) {
    const glow = `color:${c}; emissive:${c}; emissiveIntensity:0.35; metalness:0.2; roughness:0.25`;
    const glass = (x, tilt) => `<a-entity position="${x} 0 0" rotation="0 0 ${tilt}" animation="property:rotation; from:0 0 ${tilt * 0.2}; to:0 0 ${tilt * 1.6}; dir:alternate; loop:true; dur:700; easing:easeInOutSine">
      <a-cone radius-bottom="0.03" radius-top="0.3" height="0.4" position="0 0.3 0" open-ended="true" material="color:#ffffff; transparent:true; opacity:0.4; side:double; metalness:0.1; roughness:0.1"></a-cone>
      <a-cone radius-bottom="0.03" radius-top="0.24" height="0.31" position="0 0.27 0" material="${glow}"></a-cone>
      <a-cylinder radius="0.022" height="0.42" position="0 -0.1 0" material="${glow}"></a-cylinder>
      <a-cylinder radius="0.19" height="0.025" position="0 -0.31 0" material="${glow}"></a-cylinder></a-entity>`;
    return `<a-entity>${glass(-0.36, -9)}${glass(0.36, 9)}</a-entity>`;
  }

  function registerParticles() {
    if (AFRAME.components['rift-particles']) return;
    const THREE = AFRAME.THREE;
    AFRAME.registerComponent('rift-particles', {
      schema: { color: { type: 'color' }, burst: { type: 'boolean' } },
      init() {
        const n = this.data.burst ? 260 : 60;
        this.seeds = Array.from({ length: n }, () => ({ a: Math.random() * 6.28, r: 0.5 + Math.random() * 0.9, y: Math.random(), v: 0.12 + Math.random() * 0.25 }));
        this.points = new Float32Array(n * 3);
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(this.points, 3));
        const m = new THREE.PointsMaterial({ color: this.data.color, map: Spectre.soft(THREE), size: this.data.burst ? 0.09 : 0.05, transparent: true, opacity: 0.9, depthWrite: false });
        const mesh = new THREE.Points(g, m);
        mesh.frustumCulled = false;
        this.el.setObject3D('particles', mesh);
        this.t = 0;
      },
      tick(_, dt) {
        this.t += Math.min(dt, 100) / 1000;
        // Pobednički efekat kreće iz centra i širi se
        const spread = this.data.burst ? 1.35 * (1 - Math.exp(-this.t * 1.6)) : 1;
        this.seeds.forEach((s, i) => {
          const angle = s.a + this.t * s.v * 2;
          this.points[i * 3] = Math.cos(angle) * s.r * spread;
          this.points[i * 3 + 1] = (((s.y + this.t * s.v) % 1) * 2.6 - 1.3) * spread;
          this.points[i * 3 + 2] = Math.sin(angle) * s.r * spread;
        });
        this.el.getObject3D('particles').geometry.attributes.position.needsUpdate = true;
      }
    });
  }

  return { open, appear, call, converse, aim, drop, recenter, get xrReady() { return xrReady; }, summon, focus, scatter, guest, party, close, preload };
})();
