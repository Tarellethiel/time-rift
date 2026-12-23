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

  /* ---------- Prekidi: zaključan ekran, poziv, druga aplikacija ----------
     Telefon tada ugasi i kameru i AR. Kameru palimo sami, a AR sme samo na dodir,
     pa igra preko onBreak(poruka) pokaže dugme za nastavak. Razgovor ostaje gde je stao. */
  let onBreak = () => {}, brokeXR = false, xrWanted = false, lock = null;
  async function keepAwake() {
    if (document.hidden || lock && !lock.released) return;
    try { const l = await navigator.wakeLock?.request('screen'); if (opened) lock = l; else l?.release(); } catch {}
  }
  let opened = false;
  document.addEventListener('visibilitychange', async () => {
    if (!opened) return;
    if (document.hidden) {
      if (scene?.is('ar-mode')) { brokeXR = true; try { scene.exitVR(); } catch {} }
      return;
    }
    keepAwake();
    if (scene?.is('ar-mode')) { brokeXR = true; try { await scene.exitVR(); } catch {} }
    if (!xrWanted || brokeXR) await revive();
  });
  async function revive() {
    const id = session, xr = brokeXR;
    brokeXR = false; xrWanted = false;
    stopCamera();
    let ok = true;
    try { await startCamera(id); } catch { ok = false; }
    if (id !== session) return;
    if (xr) onBreak(true); else if (!ok) onBreak(false);
  }

  /* ---------- Kamera ---------- */
  async function startCamera(id) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Kamera radi samo preko HTTPS-a.');
    const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } });
    if (id !== session || xrWanted) { s.getTracks().forEach(t => t.stop()); return; } // skener je u međuvremenu zatvoren
    if (stream) stopCamera();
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
  async function open(station, { onFound, onStatus, onBreak: broke }) {
    onBreak = broke; opened = true; xrWanted = brokeXR = false; keepAwake();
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
  const FOV = Motion.fov();
  let talk = 3;
  let xrReady = false, talking = false;
  /* Neki telefoni okretanje pogrešno mere kao hodanje, pa duh "beži" i po 10 metara. Greška je u ARCore-u,
     ne u igri: github.com/google-ar/arcore-android-sdk/issues/1779 i 1727. Njima AR ne palimo.
     Ostale hvata provera u motion.js (ghost-runaway), i to se pamti 7 dana. */
  const FAULTY = ['2406APNFAG']; // Xiaomi 14T
  const memory = 'timerift.ar';
  let faulty = false;
  const detect = async () => {
    try { faulty = Date.now() - Number(localStorage.getItem(memory) || 0) < 6048e5; } catch {}
    try { const { model } = await navigator.userAgentData.getHighEntropyValues(['model']); if (FAULTY.includes(model)) faulty = true; } catch {}
    if (FAULTY.some(m => navigator.userAgent.includes(m))) faulty = true;
    try { xrReady = !faulty && !!await navigator.xr?.isSessionSupported('immersive-ar'); } catch { xrReady = false; }
    return xrReady;
  };
  detect();
  /* Zašto AR nije krenuo, rečima koje pomažu igraču */
  const explain = e => ({
    NotAllowedError: 'AR nije dozvoljen. Kad telefon pita, izaberi „Dozvoli“. Ako ne pita: ikonica levo od adrese, pa dozvole.',
    SecurityError: 'AR traži još jedan dodir. Pritisni dugme ponovo.',
    NotSupportedError: 'Instaliraj ili ažuriraj „Google Play Services for AR“ i Chrome, pa probaj ponovo.',
    InvalidStateError: 'AR je već otvoren negde drugde. Zatvori ostale tabove, pa probaj ponovo.'
  }[e.name] || 'AR se nije otvorio. Zatvori druge aplikacije koje koriste kameru, pa probaj ponovo.') + ` (${e.name || 'greška'})`;
  /* Proba na početku: otvori i odmah zatvori AR. Mora iz dodira. Vraća '' ili objašnjenje. */
  async function tryXR() {
    try {
      const s = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['local-floor', 'dom-overlay'], optionalFeatures: ['hit-test', 'anchors'], domOverlay: { root: document.getElementById('screen-check') } });
      await s.end();
      return '';
    } catch (e) { console.warn('Proba AR-a:', e); return explain(e); }
  }
  let why = ''; // zašto ARCore prikaz nije krenuo
  /* Jedan red za Test Mode: šta zaista prati prostor */
  function report() {
    const i = Motion.info, n = v => v.toFixed(1).replace('.', ',');
    if (!scene?.querySelector('[wanderer]')) return `AR: ${xrReady ? 'ARCore je dostupan' : 'nema ARCore prikaza'}`;
    if (i.xr) return `ARCore radi${i.lost ? ', ali NE PRATI hod' : ''} · ${i.floor ? `pod nađen, telefon na ${n(i.height)} m` : 'pod nije nađen'}${i.placed ? ` · duh na ${n(i.range)} m · ${i.pinned ? `usidren, popravke ${Math.round(i.fix * 100)} cm` : 'bez sidra'}` : ''}`;
    return `${faulty ? 'Mirni način' : 'Rezerva bez ARCore-a'}: ${why} · ${i.sensor || 'nema senzora'}, koraka ${i.steps} · ugao kamere ${Math.round(i.fov)}°${i.tuned ? ' izmeren' : ''} · duh na ${n(i.range)} m`;
  }
  const walker = () => scene?.querySelector('[wanderer]')?.components.wanderer;

  /* tapped: WebXR sme da se pokrene samo iz dodira */
  async function appear(station, { onSide, onRange, onPlaced, onLost, onFaulty }, tapped) {
    const id = ++session; // prekida praćenje slike
    clearScene();
    await loadAframe();
    if (id !== session) return;
    const xr = xrReady && tapped;
    why = xr ? '' : faulty ? 'Ovaj telefon u AR-u pogrešno meri hodanje.' : xrReady ? 'Duh je stigao bez dodira.' : 'Ovaj pregledač ne nudi AR. Otvori igru u Chrome-u i proveri „Google Play Services for AR“.';
    xrWanted = xr;
    if (xr) stopCamera(); // ARCore traži kameru samo za sebe
    else if (!stream) startCamera(id).catch(() => {});
    const s = await mount(`<a-scene ${SCENE_ATTRS} webxr="requiredFeatures:local-floor,dom-overlay; optionalFeatures:hit-test,anchors; overlayElement:#screen-scan">
      ${camera(`fov="${FOV}" wanderer="start:${station.distance}"`)}${LIGHTS}
      <a-sphere id="night" radius="60" visible="false" material="shader:flat; color:#04121f; opacity:0.55; transparent:true; side:back; depthWrite:false; fog:false"></a-sphere>
      <a-entity id="anchor"><a-entity id="hero" position="0 -1.4 -${station.distance}" visible="false">
        <a-entity id="shape" animation="property:scale; from:0.55 0.01 0.55; to:0.9 0.9 0.9; dur:1400; easing:easeOutCubic; startEvents:arrive">${object(station)}</a-entity></a-entity></a-entity></a-scene>`, station);
    if (id !== session) return;
    host = station.ghost.name;
    // Što je duh bliže postavljen, to mu treba prići bliže, da uvek ostane malo šetnje
    s.addEventListener('ghost-placed', e => { if (!talking) talk = Math.max(s.is('ar-mode') ? 1.4 : 1.6, Math.min(2.4, e.detail.distance * 0.6)); onPlaced?.(); });
    s.addEventListener('ghost-runaway', () => {
      if (faulty) return;
      faulty = true; xrReady = false; why = 'Ovaj telefon u AR-u pogrešno meri hodanje.';
      try { localStorage.setItem(memory, Date.now()); } catch {}
      onFaulty?.(); s.exitVR();
    });
    s.addEventListener('ghost-lost', e => onLost?.(e.detail.lost));
    s.addEventListener('ghost-side', e => onSide(e.detail.side));
    s.addEventListener('ghost-range', e => onRange(e.detail.range, talk));
    // Usred razgovora (npr. posle izlaska iz ARCore prikaza) duh se vraća blizu, ne na početak
    s.addEventListener('ghost-place', () => { if (talking) recenter(); });
    stage().classList.add('haunted');
    if (xr) await enterXR(s, id);
    if (id === session && walker()?.placed) onPlaced?.();
  }

  /* Drugi pokušaj, kad AR nije krenuo ili ga je igrač zatvorio */
  async function retry() {
    if (!scene || scene.is('ar-mode')) return false;
    xrWanted = true; stopCamera();
    const s = scene; await openXR(s, session);
    return s.is('ar-mode');
  }

  async function enterXR(s, id) {
    const night = s.querySelector('#night').object3D, overlay = document.getElementById('screen-scan');
    night.traverse(o => { o.renderOrder = -10; });
    s.addEventListener('enter-vr', () => { overlay.classList.add('xr'); night.visible = true; });
    s.addEventListener('exit-vr', () => { // igrač je pritisnuo "nazad": nastavi u običnom prikazu
      overlay.classList.remove('xr'); night.visible = false;
      if (id !== session) return;
      if (faulty) { xrWanted = brokeXR = false; startCamera(id).catch(() => {}); return; }
      why = 'AR prikaz je prekinut.';
      brokeXR = true;
      if (!document.hidden) revive();
    });
    await openXR(s, id);
  }
  async function openXR(s, id) {
    const w = s.querySelector('[wanderer]').components.wanderer;
    w.pending = true; w.get('#hero').visible = false;
    try { await s.enterVR(true); why = ''; }
    catch (e) { why = explain(e.cause || e); xrWanted = false;
      console.warn('ARCore prikaz nije pokrenut:', e.cause || e); if (id === session) await startCamera(id).catch(() => {}); w.placed = false; }
    w.pending = false;
  }

  const move = (to, dur) => scene?.querySelector('#hero')?.setAttribute('animation__move', { property: 'position', to, dur, easing: 'easeInOutSine' });

  /* Ko ne može da priđe, pozove duha k sebi */
  function call() {
    const w = walker(); if (!w) return;
    const d = w.rebase(), y = w.get('#hero').position.y;
    move(`0 ${y} -${Math.min(d, talk - 0.2)}`, 900 + d * 260);
  }
  /* Razgovor: duh ostaje gde stoji */
  let talkAt = 2;
  function converse() {
    const w = walker(); if (!w) return;
    talking = true;
    talkAt = w.rebase();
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
    session++; opened = xrWanted = brokeXR = false; lock?.release().catch(() => {}); lock = null;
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

  /* ---------- Više duhova u razgovoru ----------
     Svi stoje na istom podu i u istoj razmeri. Ko govori, izađe napred na sredinu, a ostali su iza njega.
     Mesto: [levo-desno prema daljini, koliko iza onoga ko govori] */
  const FRONT = [0, 0], BACK = [[-0.25, 0.7], [0.25, 0.7], [-0.125, 1.6], [0.125, 1.6], [0, 2.6]];
  const EXITS = ['-9 4 -14', '-4 11 -16', '4 11 -16', '9 4 -14', '0 13 -16'], SIZE = 0.9;
  const ground = () => walker()?.get('#hero').position.y ?? -1.4;
  let guests = [], host = '';
  const spot = ([x, back]) => { const d = Math.max(talkAt, 1.9) + back; return { x: x * d, z: -d, turn: Math.atan(-x) * 180 / Math.PI }; };
  const xyz = ({ x, z }, y) => `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`;

  function join(st, sink = 0) {
    const el = document.createElement('a-entity'), at = spot(BACK[guests.length % BACK.length]);
    el.dataset.name = st.ghost.name;
    el.setAttribute('position', xyz(at, ground() - sink)); el.setAttribute('scale', '0.01 0.01 0.01');
    el.innerHTML = figure(st);
    scene.querySelector('#anchor').append(el); guests.push(el);
    return el;
  }
  const grow = (el, to, delay = 0) => el.setAttribute('animation__size', { property: 'scale', to: `${to} ${to} ${to}`, dur: 900, delay, easing: 'easeOutBack' });

  /* Ko govori, staje napred. Nepoznato ime (npr. golub) ne menja raspored. */
  function speaker(name, dur = 700) {
    if (!scene || !guests.length) return;
    const cast = [null, ...guests], who = name === host ? 0 : cast.findIndex(el => el?.dataset.name === name);
    if (who < 0) return;
    let next = 0;
    cast.forEach((el, i) => {
      const at = spot(guests.length === 1 ? pairSpot(i, who) : i === who ? FRONT : BACK[next++ % BACK.length]);
      stepTo(el, at, dur);
    });
  }
  // Dvoje stoje jedno pored drugog: domaćin levo, gost desno, a ko govori je korak bliže
  const pairSpot = (i, who) => [i ? 0.16 : -0.16, i === who ? 0 : 0.4];
  function stepTo(el, at, dur) {
    const ease = { dur, easing: 'easeInOutSine' };
    if (el) { el.setAttribute('animation__move', { property: 'position', to: xyz(at, ground()), ...ease }); el.setAttribute('animation__turn', { property: 'rotation', to: `0 ${at.turn.toFixed(1)} 0`, ...ease }); return; }
    // Domaćin je vezan za #hero, pa se pomera samo njegova figura
    const shape = scene.querySelector('#shape'), back = -scene.querySelector('#hero').object3D.position.z;
    shape.setAttribute('animation__move', { property: 'position', to: xyz({ x: at.x, z: at.z + back }, 0), ...ease });
    shape.setAttribute('animation__turn', { property: 'rotation', to: `0 ${at.turn.toFixed(1)} 0`, ...ease });
  }

  /* Prolog: duhovi se okupe iza vodiča */
  function summon(stations) {
    if (!scene) return;
    if (walker()) talkAt = walker().rebase();
    stations.forEach((st, i) => grow(join(st), SIZE, i * 200));
    speaker(host);
  }
  /* Još jedan duh ulazi u razgovor i staje uz domaćina */
  function guest(st) {
    if (!scene) return;
    if (walker()) talkAt = walker().rebase();
    grow(join(st), SIZE); speaker(st.ghost.name);
  }

  /* Finale: pod se otvori, a svi duhovi izađu iz njega i podignu čaše */
  function party(stations) {
    if (!scene) return;
    if (walker()) talkAt = walker().rebase();
    const rift = document.createElement('a-entity');
    rift.setAttribute('position', xyz(spot([0, 0.9]), ground() - 0.03)); rift.setAttribute('scale', '0.01 1 0.01');
    rift.innerHTML = `<a-circle radius="1.4" rotation="-90 0 0" material="shader:flat; color:#ffd166; transparent:true; opacity:0.22"></a-circle>
      <a-ring radius-inner="1.34" radius-outer="1.4" segments-theta="64" rotation="-90 0 0" material="shader:flat; color:#ffd166"></a-ring>
      <a-entity position="0 1.4 0" rift-particles="color:#ffd166; burst:true"></a-entity>`;
    rift.setAttribute('animation', { property: 'scale', to: '1 1 1', dur: 1400, easing: 'easeOutCubic' });
    scene.querySelector('#anchor').append(rift);
    stations.forEach((st, i) => grow(join(st, 2), SIZE, 400 + i * 200));
    speaker(host, 1900);
    const glasses = document.createElement('a-entity'), near = talkAt * 0.6;
    glasses.setAttribute('position', `0 ${(0.27 * near).toFixed(2)} -${near.toFixed(2)}`); glasses.setAttribute('scale', [1, 1, 1].map(() => (near * 0.07).toFixed(3)).join(' '));
    glasses.innerHTML = toast('#8fbfd4', '#d9a85e');
    scene.querySelector('#anchor').append(glasses);
  }
  function scatter() {
    guests.forEach(el => el.removeAttribute('animation__move'));
    guests.forEach((el, i) => el.setAttribute('animation__leave', { property: 'position', to: EXITS[i % EXITS.length], dur: 1500, delay: i * 220, easing: 'easeInCubic' }));
  }

  /* Dve čaše koje se kucaju */
  function toast(c, drink) {
    const glow = `color:${c}; emissive:${c}; emissiveIntensity:0.15; metalness:0.2; roughness:0.25`;
    const glass = (x, tilt) => `<a-entity position="${x} 0 0" rotation="0 0 ${tilt}" animation="property:rotation; from:0 0 ${tilt * 0.2}; to:0 0 ${tilt * 1.6}; dir:alternate; loop:true; dur:700; easing:easeInOutSine">
      <a-cone radius-bottom="0.03" radius-top="0.3" height="0.4" position="0 0.3 0" open-ended="true" material="color:#ffffff; transparent:true; opacity:0.4; side:double; metalness:0.1; roughness:0.1"></a-cone>
      <a-cone radius-bottom="0.03" radius-top="0.24" height="0.31" position="0 0.27 0" material="color:${drink}; emissive:${drink}; emissiveIntensity:0.2; transparent:true; opacity:0.8"></a-cone>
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

  return { open, report, get faulty() { return faulty; }, detect, tryXR, retry, revive, get why() { return why; }, get tracking() { return !!scene?.is('ar-mode'); }, appear, call, converse, aim, drop, recenter, get xrReady() { return xrReady; }, summon, speaker, scatter, guest, party, close, preload };
})();
