/* AR skener. Dva režima dele istu kameru:
   1) MindAR (Image Tracking) traži sliku iz CONFIG.targetsFile (.mind)
   2) Kad je slika nađena (ili je kliknuta simulacija), duh se postavi ispred
      igrača i tu ostaje dok se igrač okreće i hoda (js/motion.js)
   Biblioteke (~3 MB) se učitavaju tek kad zatrebaju. */
const AR = (() => {
  const LIBS = {
    aframe: ['https://cdn.jsdelivr.net/npm/aframe@1.5.0/dist/aframe-v1.5.0.min.js', 'sha384-eN051QCzm3AZaisni7SiETtNXwrXaFERMcH8DNphEB9c0FnfW9snRqWfN8TkbYOb'],
    mindar: ['https://cdn.jsdelivr.net/npm/mind-ar@1.2.5/dist/mindar-image-aframe.prod.js', 'sha384-kcf/qSrCvp+E61nlypb+jERqjCMK7gpiAp/DLO+HRdq1hcccAtLHyUmK6l8bFMal']
  };
  const loading = {};
  let stream = null, scene = null, tracker = null, session = 0;
  const stage = () => document.getElementById('ar-stage');
  const video = () => document.getElementById('ar-video');

  function load(name) {
    return loading[name] ||= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      [s.src, s.integrity] = LIBS[name]; s.crossOrigin = 'anonymous';   // izmenjen fajl se ne pokreće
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
    if (posing) { if (!document.hidden) { keepAwake(); posing(); } return; }   // kameru tada drži js/photo.js
    if (document.hidden) {
      if (scene?.is('ar-mode')) { brokeXR = true; try { scene.exitVR(); } catch {} }
      return;
    }
    keepAwake();
    if (scene?.is('ar-mode')) { brokeXR = true; try { await scene.exitVR(); } catch {} }
    if (!xrWanted || brokeXR) await revive();
  });
  /* Slikanje: duh i zadnja kamera se sklone, pa se vrate. AR prikaz se posle toga ne pali ponovo. */
  let posing = null;
  async function pose(onReturn) {
    posing = onReturn; xrWanted = brokeXR = false;
    if (scene?.is('ar-mode')) { why = 'AR prikaz je ugašen zbog slikanja.'; try { await scene.exitVR(); } catch {} }
    stopCamera(); scene?.pause();
  }
  function unpose() {
    if (!posing) return;
    posing = null; if (!opened) return;
    scene?.play(); startCamera(session).catch(() => onBreak(false));
  }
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
      if (id !== session || posing) return;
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
    guests = []; deep = 0; arriving = false; talking = false;
    document.getElementById('screen-scan').classList.remove('xr');
    stage().classList.remove('haunted', 'frozen');
    if (tracker) { try { tracker.controller?.dispose(); } catch {} tracker = null; }
    if (scene) { const old = scene; scene = null; try { if (old.is('ar-mode')) old.exitVR(); } catch {} old.remove(); }
    video().removeAttribute('style'); video().removeAttribute('width'); video().removeAttribute('height');
  }
  function close() {
    session++; opened = xrWanted = brokeXR = false; posing = null; lock?.release().catch(() => {}); lock = null;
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
  let deep = 0;   // u finalu svi stoje dublje, da se pukotina vidi ispred njih
  const spot = ([x, back]) => { const d = Math.max(talkAt, 1.9) + back + deep; return { x: x * d, z: -d, turn: Math.atan(-x) * 180 / Math.PI }; };
  const xyz = ({ x, z }, y) => `${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`;

  function join(st, sink = 0) {
    const el = document.createElement('a-entity'), at = spot(BACK[guests.length % BACK.length]);
    el.dataset.name = st.ghost.name;
    el.setAttribute('position', xyz(at, ground() - sink)); el.setAttribute('scale', '0.01 0.01 0.01');
    el.innerHTML = figure(st);
    scene.querySelector('#anchor').append(el); guests.push(el);
    return el;
  }
  /* Duh se polako zgusne iz magle, na svom mestu i u punoj veličini */
  function gather(el, ms, delay = 0) {
    el.setAttribute('scale', `${SIZE} ${SIZE} ${SIZE}`);
    const ghost = el.querySelector('[spectre]'), start = () => ghost.components.spectre.condense(ms, delay);
    ghost.hasLoaded ? start() : ghost.addEventListener('loaded', start, { once: true });
  }

  /* Ko govori, staje napred. Nepoznato ime (npr. golub) ne menja raspored. */
  function speaker(name, dur = 700) {
    if (!scene || !guests.length) return;
    if (arriving) { arriving = false; deep = 0; }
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
  let arriving = false;
  const ARRIVAL = { each: 2800, gap: 1500 };   // koliko traje jedan dolazak i razmak između dva, u ms
  function summon(stations) {
    if (!scene) return 0;
    if (walker()) talkAt = walker().rebase();
    deep = 0.9;   // svi su malo dalje, da stanu u kadar dok se skupljaju; čim neko progovori, priđu
    stations.forEach((st, i) => gather(join(st), ARRIVAL.each, i * ARRIVAL.gap));
    speaker(host); arriving = true;
    return ARRIVAL;
  }
  /* Još jedan duh ulazi u razgovor i staje uz domaćina */
  function guest(st) {
    if (!scene) return;
    if (walker()) talkAt = walker().rebase();
    gather(join(st), 2000); speaker(st.ghost.name);
  }

  /* Vreme stane: slika sa kamere se zaledi i ostane bez boje, čestice stoje, a duh se i dalje kreće.
     U AR prikazu sliku drži telefon, pa se tu samo smrači i zaustave se čestice. */
  function freeze(on) {
    if (!scene) return;
    const v = video(), night = scene.querySelector('#night'), clock = scene.querySelector('#shape [spectre]')?.components.spectre;
    stage().classList.toggle('frozen', on);
    if (on) v.pause(); else if (stream) v.play().catch(() => {});
    scene.querySelectorAll('[rift-particles]').forEach(el => on ? el.pause() : el.play());
    night?.setAttribute('material', on ? 'color:#5c6b72; opacity:0.72' : 'color:#04121f; opacity:0.55');
    if (clock) { clock.stopped = on; if (!on) clock.rush = 40; }
  }

  /* Finale: pod se otvori, a svi duhovi izađu iz njega i podignu čaše */
  const CRACK_AT = [0.03, -0.25];
  function party(stations, onRise) {
    if (!scene) return;
    if (walker()) talkAt = walker().rebase();
    const rift = document.createElement('a-entity');
    deep = 0.75; stepTo(null, spot(FRONT), 900);   // Baba Škripa se skloni korak nazad
    rift.setAttribute('position', xyz(spot(CRACK_AT), ground() - 0.05)); rift.setAttribute('rotation', '0 24 0');   // iskosa, da prođe i ispred domaćina
    rift.innerHTML = '<a-entity floor-crack></a-entity>';
    scene.querySelector('#anchor').append(rift);
    scene.querySelector('#shape [spectre]')?.components.spectre?.dropPlanks();
    const here = session;
    // Prvo pukne pod, pa duhovi izađu jedan po jedan, svaki na svoje mesto
    setTimeout(() => {
      if (here !== session || !scene) return;
      const burst = document.createElement('a-entity'); burst.setAttribute('position', '0 1.4 0'); burst.setAttribute('rift-particles', 'color:#ffd166; burst:true'); rift.append(burst);
      stations.forEach((st, i) => {
        const el = join(st), at = spot(BACK[i % BACK.length]), gap = spot([CRACK_AT[0] + (i % 2 ? 0.09 : -0.07), CRACK_AT[1]]);
        el.setAttribute('scale', `${SIZE} ${SIZE} ${SIZE}`); el.setAttribute('position', xyz(gap, ground() - 1.8)); el.setAttribute('visible', false);
        setTimeout(() => {
          if (here !== session) return;
          el.setAttribute('visible', true); el.querySelector('[spectre]').components.spectre?.rise(ground()); onRise?.(i);
          // Prvo se podigne iz pukotine, pa stane na svoje mesto
          el.setAttribute('animation__move', { property: 'position', to: xyz(gap, ground()), dur: 850, easing: 'easeOutQuad' });
          setTimeout(() => { if (here === session) stepTo(el, at, 800); }, 860);
        }, i * 550);
      });
    }, 2300);
    setTimeout(() => { if (here === session && scene) clink(); }, 2300 + stations.length * 550 + 900);
  }
  function clink() {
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
    /* Pukotina u podu: (0,0,0) je njena sredina, x ide duž nje. Dubina se računa u šejderu, zrak po zrak,
       pa se kroz otvor vide polomljene daske, zemlja i svetlo na dnu, a ne nacrtana mrlja. */
    const CRACK = { long: 2.3, across: 0.4, points: 48 };
    AFRAME.registerComponent('floor-crack', {
      init() {
        let seed = 29; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
        const root = this.root = new THREE.Group(), { long, across, points } = CRACK, line = [], bytes = new Uint8Array(points * 4);
        // Izlomljena osa i širina: sužava se ka krajevima, a ivice su nepravilne
        let c = 0;
        for (let i = 0; i < points; i++) {
          const t = i / (points - 1) * 2 - 1; c = c * 0.86 + (i % 3 ? 0.03 : (rnd() - 0.5) * 0.3);
          const w = Math.pow(1 - t * t, 0.75) * (0.16 + rnd() * 0.11) + 0.004;
          line.push({ x: t * long, c, w }); bytes.set([(c / across * 0.5 + 0.5) * 255, w / across * 255, rnd() * 255, 255], i * 4);
        }
        const shape = new THREE.DataTexture(bytes, points, 1); shape.minFilter = shape.magFilter = THREE.LinearFilter; shape.needsUpdate = true; this.shape = shape;
        const u = this.u = { shape: { value: shape }, open: { value: 0 }, reach: { value: 0 }, time: { value: 0 } };
        const NOISE = `float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
          float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }`;
        const add = (geometry, vertexShader, fragmentShader, order, blending = THREE.NormalBlending) => {
          const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending, vertexShader, fragmentShader }));
          m.renderOrder = order; m.frustumCulled = false; root.add(m); return m;
        };
        add(new THREE.PlaneGeometry(long * 2, across * 2.4).rotateX(-Math.PI / 2),
          'varying vec3 p, eye; void main() { p = position; eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          `uniform sampler2D shape; uniform float open, reach, time; varying vec3 p, eye; ${NOISE}
          vec2 gap(float x) { vec4 s = texture2D(shape, vec2(x / ${(long * 2).toFixed(2)} + 0.5, 0.5)); return vec2((s.r * 2.0 - 1.0) * ${across.toFixed(2)}, s.g * ${across.toFixed(2)} * open * smoothstep(reach, reach - 0.35, abs(x))); }
          void main() {
            vec2 g = gap(p.x); float off = abs(p.z - g.x) - g.y, splinter = 0.012 + 0.034 * noise(vec2(p.x * 26.0, sign(p.z - g.x) * 7.0));
            if (off > splinter * min(1.0, open * 3.0) || abs(p.x) > reach) discard;
            vec3 col;
            if (off > 0.0) col = mix(vec3(0.30, 0.17, 0.07), vec3(0.62, 0.42, 0.22), noise(vec2(p.x * 9.0, p.z * 90.0))) * (0.55 + 0.45 * noise(vec2(p.x * 60.0, 3.0)));   // iskrzana ivica daske
            else {
              vec3 d = normalize(p - eye); d /= max(-d.y, 0.12); float h = 0.0; vec3 q = p; bool wall = false;
              for (int i = 1; i <= 22; i++) { float f = float(i) / 22.0; h = 1.25 * f * f; q = p + d * h; vec2 k = gap(q.x); if (abs(q.z - k.x) > k.y * (1.0 - 0.28 * h) || abs(q.x) > reach) { wall = true; break; } }
              float grain = noise(vec2(q.x * 7.0, h * 160.0)), rough = noise(vec2(q.x * 22.0, h * 26.0));
              vec3 board = mix(vec3(0.20, 0.11, 0.045), vec3(0.50, 0.32, 0.16), grain), earth = mix(vec3(0.035, 0.022, 0.016), vec3(0.17, 0.10, 0.06), rough);
              col = h < 0.05 ? board : h < 0.065 ? vec3(0.01) : h < 0.11 ? board * 0.55 : earth;
              float flick = 0.88 + 0.12 * sin(time * 3.1 + q.x * 2.0), glow = smoothstep(0.05, 0.42, h); col *= 0.62;
              col += mix(vec3(0.85, 0.26, 0.05), vec3(1.0, 0.68, 0.26), glow) * glow * (0.7 + 1.1 * rough) * flick;
              if (!wall) col = mix(vec3(1.0, 0.72, 0.28), vec3(1.0, 0.95, 0.78), noise(q.xz * 6.0 + time * 0.35)) * flick;
            }
            gl_FragColor = vec4(col, 1.0);
          }`, 1);
        // Tanke naprsline: tamna linija sa malo svetla u sredini
        const v = [], far = [], side = [];
        for (let i = 0; i < 13; i++) {
          const from = line[4 + Math.floor(rnd() * (points - 8))], up = i % 2 ? 1 : -1; let x = from.x, z = from.c + up * from.w * 0.8, a = up * (Math.PI / 2 + (rnd() - 0.5) * 1.3), w = 0.010 + rnd() * 0.007; const n = 4 + Math.floor(rnd() * 5);
          for (let k = 0; k < n; k++) {
            a += (rnd() - 0.5) * 1.2; const l = 0.07 + rnd() * 0.15, nx = x + Math.cos(a) * l, nz = z + Math.sin(a) * l, nw = k === n - 1 ? 0 : w * 0.76, cx = -Math.sin(a), cz = Math.cos(a), dist = Math.abs(from.x) + k * 0.12;
            for (const [px, pz, e] of [[x + cx * w, z + cz * w, 1], [x - cx * w, z - cz * w, -1], [nx + cx * nw, nz + cz * nw, 1], [nx + cx * nw, nz + cz * nw, 1], [x - cx * w, z - cz * w, -1], [nx - cx * nw, nz - cz * nw, -1]]) { v.push(px, 0.002, pz); far.push(dist); side.push(e); }
            x = nx; z = nz; w = nw;
          }
        }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('far', new THREE.Float32BufferAttribute(far, 1)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 1));
        add(g, 'attribute float far, side; varying float f, s; void main() { f = far; s = side; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          'uniform float reach, open; varying float f, s; void main() { if (f > reach * smoothstep(0.1, 0.8, open) * 1.3) discard; gl_FragColor = vec4(mix(vec3(0.55, 0.24, 0.06), vec3(0.025, 0.012, 0.006), smoothstep(0.0, 0.4, abs(s))), 0.95); }', 0.9);
        // Zavesa svetla prati liniju pukotine
        const cv = [], ch = [], ci = [];
        for (const { x, c, w } of line) { const k = Math.min(1, w / 0.15); cv.push(x, 0, c, x * 1.12, 2.7, c * 1.4 - 0.25); ch.push(0, k, 1, k); }
        for (let i = 0; i < points - 1; i++) ci.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
        const veil = new THREE.BufferGeometry(); veil.setAttribute('position', new THREE.Float32BufferAttribute(cv, 3)); veil.setAttribute('uv', new THREE.Float32BufferAttribute(ch, 2)); veil.setIndex(ci);
        add(veil, 'varying vec2 u; varying float x; void main() { u = uv; x = position.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          `uniform float open, reach, time; varying vec2 u; varying float x; ${NOISE}
          void main() { float ray = noise(vec2(x * 7.0 + time * 0.25, 1.0)) * 0.7 + noise(vec2(x * 23.0 - time * 0.4, 5.0)) * 0.5; gl_FragColor = vec4(1.0, 0.80, 0.50, pow(1.0 - u.x, 1.8) * ray * u.y * 0.5 * open * step(abs(x), reach)); }`, 1, THREE.AdditiveBlending);
        // Podignute daske, polomljene na kraju
        const wood = this.wood = this.board(rnd);
        this.planks = Array.from({ length: 9 }, (_, i) => {
          const at = line[5 + Math.floor(i / 8 * (points - 11))], up = i % 2 ? 1 : -1, size = 0.26 + rnd() * 0.24, wide = 0.11 + rnd() * 0.04, geometry = new THREE.BoxGeometry(wide, 0.026, size, 9, 1, 1).translate(0, 0, -size / 2);
          const pos = geometry.attributes.position; for (let k = 0; k < pos.count; k++) if (pos.getZ(k) < -size * 0.9) pos.setZ(k, pos.getZ(k) + 0.2 * Math.abs(Math.sin(pos.getX(k) * 91 + i * 2.1)));   // iskrzan kraj
          geometry.computeVertexNormals();
          const hinge = new THREE.Group(); hinge.rotation.order = 'YXZ'; hinge.position.set(at.x, 0.012, at.c + up * (at.w + size * 0.72)); hinge.rotation.y = (up > 0 ? 0 : Math.PI) + (rnd() - 0.5) * 0.5;
          const m = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map: wood, color: ['#7d6047', '#66503c', '#553f2e'][i % 3], roughness: 0.9 })); m.renderOrder = 1; hinge.add(m); hinge.visible = false; root.add(hinge);
          return { hinge, up: 0.35 + rnd() * 0.75, wait: 1.1 + Math.abs(at.x) * 0.28, skew: (rnd() - 0.5) * 0.4 };
        });
        this.fire = new THREE.PointLight('#ff9a3d', 0, 4, 1.4); this.fire.position.set(0, 0.12, 0); root.add(this.fire);
        this.t = 0; this.el.setObject3D('crack', root);
      },
      board(rnd) { // stara daska: godovi, čvor i dva eksera
        const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
        g.fillStyle = '#b08a62'; g.fillRect(0, 0, 128, 256);
        for (let i = 0; i < 46; i++) { const x = rnd() * 128, bend = (rnd() - 0.5) * 18; g.strokeStyle = `rgba(${rnd() > 0.4 ? '58,34,16' : '226,190,146'},${0.12 + rnd() * 0.32})`; g.lineWidth = 0.6 + rnd() * 1.8; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + bend, 80, x - bend, 170, x + bend * 0.6, 256); g.stroke(); }
        g.fillStyle = 'rgba(40,22,10,.75)'; g.beginPath(); g.ellipse(80, 120, 7, 13, 0.2, 0, 7); g.fill(); for (const x of [30, 98]) { g.beginPath(); g.arc(x, 238, 4, 0, 7); g.fill(); }
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
      },
      tick(_, dt) {
        const t = this.t += Math.min(dt, 100) / 1000, { long } = CRACK;
        // Prvo tanka linija preko poda, pa se otvori
        const k = Math.min(1, Math.max(0, (t - 1.1) / 0.9)), burst = 1 - Math.pow(1 - k, 3);
        this.u.time.value = t; this.u.reach.value = Math.min(1, t / 1.0) * long; this.u.open.value = 0.07 + 0.93 * burst;
        this.fire.intensity = burst * (2.4 + Math.sin(t * 9) * 0.3);
        for (const { hinge, up, wait, skew } of this.planks) {
          const j = Math.min(1, Math.max(0, (t - wait) / 0.55)), e = 1 + 2.7 * Math.pow(j - 1, 3) + 1.7 * Math.pow(j - 1, 2);
          hinge.visible = j > 0; hinge.rotation.x = up * e + Math.sin(t * 1.3 + wait * 9) * 0.015; hinge.rotation.z = skew * e;
        }
      },
      remove() { this.root.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.wood.dispose(); this.shape.dispose(); }
    });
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

  return { open, report, get faulty() { return faulty; }, detect, tryXR, retry, revive, get why() { return why; }, get tracking() { return !!scene?.is('ar-mode'); }, appear, call, converse, aim, drop, recenter, get xrReady() { return xrReady; }, summon, speaker, scatter, guest, freeze, party, pose, unpose, close, preload };
})();
