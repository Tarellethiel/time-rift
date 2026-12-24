/* Duh ostaje na svom mestu, a igrač se kreće oko njega. Dva načina:
   1) WebXR (Android sa ARCore podrškom): telefon prati prostor, u centimetar.
   2) Svi ostali: žiroskop prati okretanje, a akcelerometar broji korake.
      Korak samo približava duha kad igrač gleda u njega. U stranu ga nikad ne pomera. */
const Motion = (() => {
  const STEP = 0.6;                // dužina koraka u metrima
  const info = { xr: false, placed: false, floor: false, height: 0, range: 0, fix: 0, pinned: false, lost: false, steps: 0, fov: 70, tuned: false }; // za prikaz u Test Mode-u
  let quat = null, source = '';    // žiroskop bez kompasa, i koji senzor se koristi
  let latest = null, started = false, stride = 0;
  let shaken = false, body = null; // za zadatke: da li se telefon pomerio i gde je bio u ARCore prikazu
  let gravity = 9.8, high = false, lastStep = 0;

  /* Ugao kamere. Svaki telefon ima svoj, a pregledač ga ne javlja. Ako je pogrešan, duh klizi levo-desno
     po slici kad se telefon okreće. Zato ga merimo: koliko se slika pomerila kad se telefon okrenuo za poznat ugao. */
  const LENS = 'timerift.fov';
  function fov() {
    let saved = 0; try { saved = Number(localStorage.getItem(LENS)); } catch {}
    info.tuned = saved >= 50 && saved <= 90;
    return info.fov = info.tuned ? saved : 70;
  }
  function lens() {
    const W = 120, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), turns = [];
    let before = null, at = null, last = 0, high = 0, slid = 0, yaw = 0, rows = [], tries = 0;
    // Profil slike po kolonama: gde su uspravne ivice
    const profile = v => {
      high = Math.round(W * v.videoHeight / v.videoWidth); if (c.height !== high) { c.width = W; c.height = high; }
      g.drawImage(v, 0, 0, W, high);
      const px = g.getImageData(0, Math.round(high * 0.25), W, Math.round(high * 0.5)).data, sum = new Float32Array(W), n = px.length / 4 / W;
      for (let y = 0; y < n; y++) for (let x = 0; x < W; x++) sum[x] += px[(y * W + x) * 4 + 1];
      const edge = new Float32Array(W); for (let x = 1; x < W - 1; x++) edge[x] = (sum[x + 1] - sum[x - 1]) / n;
      return edge;
    };
    const shift = (a, b) => { // za koliko se b pomerilo udesno, u delovima piksela
      const max = 22, cost = [];
      for (let d = -max; d <= max; d++) { let e = 0, n = 0; for (let x = Math.max(1, d + 1); x < Math.min(W - 1, W - 1 + d); x++) { e += Math.abs(b[x] - a[x - d]); n++; } cost.push(e / n); }
      let k = 0; cost.forEach((e, i) => { if (e < cost[k]) k = i; });
      if (!k || k === cost.length - 1) return null;
      const mean = cost.reduce((s, e) => s + e) / cost.length;
      if (cost[k] > mean * 0.72) return null;  // slika bez jasnih ivica
      const l = cost[k - 1], m = cost[k], r = cost[k + 1];
      return k - max + (l - r) / (2 * (l - 2 * m + r) || 1);
    };
    /* Vraća novi ugao kad ima dovoljno dokaza, inače null */
    return function measure(v, q, now, shape) {
      if (!v || v.readyState < 2 || !v.videoWidth) return null;
      if (v.paused) { before = null; rows = []; slid = 0; return null; } // slika je zaleđena, nema šta da se meri
      if (at) yaw += 2 * at.clone().invert().multiply(q).y;
      at = q.clone(); turns.push([now, yaw]); if (turns.length > 900) turns.shift();
      if (now - last < 66) return null;
      last = now;
      const seen = profile(v), move = before && shift(before, seen);
      before = seen;
      if (move === null) { rows = []; slid = 0; return null; } // izgubljen korak: počni ispočetka
      slid += move; rows.push([now, slid]); if (rows.length > 110) rows.shift();
      if (rows.length < 30 || ++tries % 8) return null;
      let best = null;
      for (let lag = 0; lag <= 500; lag += 25) { // slika kasni za senzorom
        let k = 0, n = 0, x = 0, y = 0, xx = 0, yy = 0, xy = 0, lo = 9, hi = -9;
        for (const [t, p] of rows) {
          while (k < turns.length - 2 && turns[k + 1][0] < t - lag) k++;
          const [t0, a0] = turns[k], [t1, a1] = turns[k + 1]; if (t - lag < t0) continue;
          const a = a0 + (a1 - a0) * Math.min(1, (t - lag - t0) / (t1 - t0 || 1));
          n++; x += a; y += p; xx += a * a; yy += p * p; xy += a * p; lo = Math.min(lo, a); hi = Math.max(hi, a);
        }
        if (n < 28 || hi - lo < 0.3) continue;
        const vx = xx - x * x / n, vy = yy - y * y / n, c = xy - x * y / n, fit = c / Math.sqrt(vx * vy || 1);
        if (fit > 0.985 && (!best || fit > best.fit)) best = { fit, lag, f: c / vx };
      }
      if (!best || best.lag === 500) return null;
      for (let i = 0, raw = best.f; i < 5; i++) best.f = raw / (1 + (W / 2 / best.f) ** 2 / 3); // ivice slike beže brže od sredine
      const angle = 2 * Math.atan(Math.min(high, W / shape) / 2 / best.f) * 57.296;
      if (angle < 50 || angle > 90) return null;
      try { localStorage.setItem(LENS, angle.toFixed(1)); } catch {}
      info.tuned = true; return angle;
    };
  }

  // iPhone traži dozvolu i to iz klika; Android ne pita ništa.
  async function start() {
    if (started) return;
    for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) {
      if (E?.requestPermission) try { if (await E.requestPermission() !== 'granted') return; } catch { return; }
    }
    if (started) return;
    started = true;
    addEventListener('deviceorientation', e => { if (e.beta !== null && e.gamma !== null) latest = { a: e.alpha || 0, b: e.beta, g: e.gamma }; });
    addEventListener('devicemotion', countStep);
    // Kompas u gradu i pored gvožđa luta levo-desno, zato prednost ima senzor koji ga ne koristi
    try {
      const s = new RelativeOrientationSensor({ frequency: 60, referenceFrame: 'screen' });
      s.addEventListener('reading', () => { if (source !== 'angles') quat = s.quaternion; });
      s.addEventListener('error', () => { if (source !== 'sensor') quat = null; });
      s.start();
    } catch { /* nema ga: ostaje deviceorientation */ }
  }

  /* Kratko zadrhti, a da senzor pokreta to ne pročita kao korak ili trzaj */
  let hush = 0;
  function buzz(ms) { hush = performance.now() + ms + 60; navigator.vibrate(ms); }

  function countStep(e) {
    const g = e.accelerationIncludingGravity, r = e.rotationRate;
    if (!g || g.x === null || performance.now() < hush) return;   // dok telefon sam drhti, merenje se preskače
    const force = Math.hypot(g.x, g.y, g.z);
    gravity += (force - gravity) * 0.05;
    const bump = force - gravity, turning = r && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 90; // mahanje telefonom nije korak
    if (Math.abs(bump) > 0.9 || r && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 28) shaken = true;
    if (!high && bump > 0.9 && !turning && performance.now() - lastStep > 330) { high = true; const now = performance.now(), walking = now - lastStep < 1300; lastStep = now; if (walking) { stride += STEP; info.steps++; } } // jedan trzaj nije hod
    if (bump < 0.3) high = false;
  }
  const takeStride = () => { const s = stride; stride = 0; return s; };

  /* Kuda gleda kamera, u stepenima: up = iznad horizonta, roll = nagnutost. null = nema senzora */
  function pose() {
    if (body) return { up: body.up, roll: body.roll };
    if (quat && source !== 'angles') {
      const [x, y, z, w] = quat;
      return { up: Math.asin(Math.max(-1, Math.min(1, 2 * (x * x + y * y) - 1))) * 57.3, roll: Math.atan2(2 * (x * z - w * y), 2 * (y * z + w * x)) * 57.3 };
    }
    if (!latest) return null;
    const rad = Math.PI / 180, b = latest.b * rad, g = latest.g * rad, turn = screen.orientation?.angle ?? 0;
    const roll = Math.atan2(-Math.cos(b) * Math.sin(g), Math.sin(b)) / rad;
    return { up: Math.asin(-Math.cos(b) * Math.cos(g)) / rad, roll: Math.atan2(Math.sin((roll - turn) * rad), Math.cos((roll - turn) * rad)) / rad };
  }
  /* Da li se telefon pomerio od prošlog pitanja */
  const jolted = () => { const s = shaken; shaken = false; return s; };
  /* ARCore prikaz: isto to, ali iz praćenja prostora */
  function follow(THREE, camera, dt) {
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    camera.matrixWorld.decompose(p, q, s);
    if (body && body.t + dt < 150) { body.t += dt; return; }
    const look = new THREE.Vector3(0, 0, -1).applyQuaternion(q), side = new THREE.Vector3(1, 0, 0).applyQuaternion(q), top = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    if (body) { const sec = (body.t + dt) / 1000; if (p.distanceTo(body.p) / sec > 0.2 || q.angleTo(body.q) * 57.3 / sec > 28) shaken = true; }
    body = { p, q, t: 0, up: Math.asin(look.y) * 57.3, roll: Math.atan2(side.y, top.y) * 57.3 };
  }

  /* Položaj telefona kao rotacija kamere (isti račun kao three.js DeviceOrientationControls) */
  function read(THREE, out) {
    source ||= quat ? 'sensor' : latest ? 'angles' : ''; // izvor se ne menja usput, jer im se sever razlikuje
    info.sensor = { sensor: 'žiroskop', angles: 'žiroskop/kompas' }[source] || 'nema senzora';
    if (source === 'sensor') return out.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2).multiply(new THREE.Quaternion(...quat));
    if (!latest) return null;
    const rad = Math.PI / 180, turn = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
    return out.setFromEuler(new THREE.Euler(latest.b * rad, latest.a * rad, -latest.g * rad, 'YXZ'))
      .multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -turn));
  }

  function register() {
    if (AFRAME.components.wanderer) return;
    const THREE = AFRAME.THREE, UP = new THREE.Vector3(0, 1, 0), HOVER = 0.06, EYES = 1.45; // visina telefona kad pod nije nađen

    /* Stoji na kameri. #anchor je tačka na podu sa koje je igrač krenuo, #hero je duh u njoj.
       Šalje: ghost-side (gde je duh u odnosu na ekran) i ghost-range (koliko je daleko). */
    AFRAME.registerComponent('wanderer', {
      schema: { start: { default: 4 } },
      init() {
        this.q = new THREE.Quaternion(); this.cam = new THREE.Vector3(); this.look = new THREE.Vector3(); this.ghost = new THREE.Vector3(); this.v = new THREE.Vector3();
        this.goal = new THREE.Vector3(); this.placed = false; this.side = ''; this.last = 0; this.xrFrames = 0; this.floor = null; this.spot = null; this.aiming = false; this.p = new THREE.Vector3();
        this.ring = null; this.measure = lens();
        const scene = this.el.sceneEl;
        const reset = () => { this.placed = false; this.pending = false; this.lostFor = 0; this.origin = null; info.lost = false; this.pinTry = null; const hero = this.get('#hero'); if (hero) hero.visible = false; this.xrFrames = 0; this.floor = null; this.spot = null; this.hits = null; this.points = null; this.pin = null; this.pinAt = null; this.wantPin = false; this.held = 0; this.waited = 0; this.goal.set(0, 0, 0); this.el.object3D.position.set(0, 0, 0); this.el.object3D.quaternion.identity(); };
        scene.addEventListener('enter-vr', () => { reset(); this.watchSurfaces(scene.xrSession); }); scene.addEventListener('exit-vr', reset);
      },
      /* ARCore: šta je tačno na sredini ekrana (pod, sto, zid) */
      async watchSurfaces(session) {
        try {
          const space = await session.requestReferenceSpace('viewer');
          this.hits = await session.requestHitTestSource({ space });
          this.points = await session.requestHitTestSource({ space, entityTypes: ['point', 'plane'] }); // i nameštaj i zid koji još nisu prepoznati kao ravan
        } catch (e) { console.warn('Prepoznavanje poda nije dostupno:', e); }
      },
      /* Tačka u koju gleda sredina ekrana: { point, level } ili null */
      surface() {
        const scene = this.el.sceneEl;
        if (scene.is('ar-mode')) {
          const space = scene.renderer.xr.getReferenceSpace(), hit = this.hits && scene.frame?.getHitTestResults(this.hits)[0], pose = hit?.getPose(space);
          if (!pose) return null;
          const m = pose.transform.matrix;
          return { point: this.p.set(m[12], m[13], m[14]), level: m[5] > 0.8 };
        }
        // Bez ARCore-a pod je zamišljen, 1,5 m ispod telefona
        this.sense();
        this.v.set(0, 0, -1).transformDirection(scene.camera.matrixWorld);
        if (this.v.y > -0.12) return null;
        return { point: this.p.copy(this.v).multiplyScalar((-EYES - this.cam.y) / this.v.y).add(this.cam), level: true };
      },
      /* Koliko slobodnog prostora ima ispred igrača, do prvog zida ili nameštaja u koji gleda */
      room() {
        const scene = this.el.sceneEl, hit = this.points && scene.frame?.getHitTestResults(this.points)[0];
        const at = hit?.getPose(scene.renderer.xr.getReferenceSpace())?.transform.matrix;
        return at && this.cam.y - at[13] < 1 ? Math.hypot(at[12] - this.cam.x, at[14] - this.cam.z) : Infinity;
      },
      /* Premeštanje duha: krug na podu pokazuje gde bi stao */
      aim(on) { this.aiming = on; this.spot = null; this.circle().visible = false; },
      circle() {
        if (!this.ring) {
          this.ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c4ecff', transparent: true, opacity: 0.9, depthTest: false }));
          this.ring.renderOrder = 20; this.el.sceneEl.object3D.add(this.ring);
        }
        return this.ring;
      },
      /* Duh staje u krug. false = pod još nije nađen */
      drop() {
        if (!this.spot) return false;
        const anchor = this.get('#anchor'), hero = this.get('#hero'), p = this.spot;
        this.sense();
        const dx = p.x - this.cam.x, dz = p.z - this.cam.z;
        anchor.position.set(this.cam.x, p.y, this.cam.z); anchor.rotation.set(0, Math.atan2(-dx, -dz), 0);
        hero.position.set(0, HOVER, -Math.hypot(dx, dz));
        this.floor = p.y; this.aim(false); this.landed(Math.hypot(dx, dz));
        return true;
      },
      landed(distance) {
        this.placed = true; this.pin?.delete?.(); this.pin = null; this.pinAt = null; this.wantPin = true; info.fix = 0;
        this.el.sceneEl.querySelector('#hero').object3D.visible = true;
        this.el.sceneEl.querySelector('#shape').emit('arrive', null, false);
        this.el.sceneEl.emit('ghost-placed', { distance });
      },
      /* ARCore stalno popravlja svoju sliku prostora. Sidro drži duha za pravo mesto na podu dok se to dešava. */
      hold(frame, space, dt) {
        const hero = this.get('#hero'), anchor = this.get('#anchor');
        if (this.wantPin && frame.createAnchor) {
          this.wantPin = false;
          hero.updateWorldMatrix(true, false); this.v.setFromMatrixPosition(hero.matrixWorld);
          const placedAt = this.pinTry = {};
          frame.createAnchor(new XRRigidTransform({ x: this.v.x, y: this.v.y, z: this.v.z }), space)
            .then(a => { if (this.pinTry === placedAt) this.pin = a; else a.delete(); }, e => console.warn('Sidro nije dostupno:', e));
        }
        info.pinned = !!this.pin;
        const at = this.pin && frame.trackedAnchors?.has(this.pin) && frame.getPose(this.pin.anchorSpace, space)?.transform.position;
        if (!at) return;
        if (!this.pinAt) { this.pinAt = new THREE.Vector3(at.x, at.y, at.z); return; }
        // Do 3 cm je podrhtavanje i ne dira se. Do 25 cm se popravlja neprimetno, a veći skok prati celu sliku prostora.
        this.v.set(at.x, at.y, at.z).sub(this.pinAt);
        const off = this.v.length();
        if (off > 0.03) this.fixing = true; else if (off < 0.005) this.fixing = false;
        if (!this.fixing) return;
        if (off < 0.25) this.v.multiplyScalar(1 - Math.exp(-dt / 700));
        anchor.position.add(this.v); this.pinAt.add(this.v); info.fix += this.v.length();
        if (this.floor !== null) this.floor += this.v.y;
      },
      get(id) { return this.el.sceneEl.querySelector(id)?.object3D; },
      sense() { // gde je kamera i kuda gleda, u oba načina rada
        const c = this.el.sceneEl.camera;
        c.updateWorldMatrix(true, false);
        this.cam.setFromMatrixPosition(c.matrixWorld);
        this.look.set(0, 0, -1).transformDirection(c.matrixWorld);
        // Kad telefon gleda skoro pravo dole ili gore, pravac se čita sa njegove gornje ivice
        if (Math.abs(this.look.y) > 0.95) this.look.set(0, this.look.y < 0 ? 1 : -1, 0).transformDirection(c.matrixWorld);
        return Math.atan2(-this.look.x, -this.look.z);
      },
      /* Postavi duha na pod, u pravcu u kom telefon sada gleda */
      place(distance = this.data.start) {
        const anchor = this.get('#anchor'), hero = this.get('#hero');
        if (!anchor || !hero) return;
        if (!this.el.sceneEl.is('ar-mode') && read(THREE, this.q)) this.el.object3D.quaternion.copy(this.q);
        const heading = this.sense();
        anchor.position.set(this.cam.x, this.el.sceneEl.is('ar-mode') && this.floor !== null ? this.floor : this.cam.y - EYES, this.cam.z);
        anchor.rotation.set(0, heading, 0);
        hero.position.set(0, HOVER, -distance);
        this.settled = false; this.landed(distance);
      },
      /* Pomeri polaznu tačku na igrača, a duha ostavi gde jeste. Vraća udaljenost. */
      rebase() {
        this.settled = true;   // od sada se visina duha ne menja prema podu
        const anchor = this.get('#anchor'), hero = this.get('#hero');
        this.sense();
        anchor.updateWorldMatrix(true, true); this.ghost.setFromMatrixPosition(hero.matrixWorld);
        const dx = this.ghost.x - this.cam.x, dz = this.ghost.z - this.cam.z, d = Math.hypot(dx, dz);
        anchor.position.copy(this.cam); anchor.rotation.set(0, Math.atan2(-dx, -dz), 0);
        hero.position.set(0, this.ghost.y - this.cam.y, -d);
        return d;
      },
      /* Prvo postavljanje u ARCore prikazu: krug prati pod, a duh staje u njega kad se telefon smiri.
         Tako je uvek na vidljivom podu, nikad iza zida. Posle 8 sekundi staje ispred igrača. */
      land(seen, under, dt) {
        this.waited += dt;
        if (this.waited > 8000 || !this.hits && this.waited > 2500) { this.circle().visible = false; return true; }
        const far = seen && Math.hypot(seen.point.x - this.cam.x, seen.point.z - this.cam.z), ok = under > 1 && under < 2.2 && far > 1.4 && far < 5.5;
        this.circle().visible = !!ok;
        if (!ok) { this.held = 0; this.spot = null; return false; }
        if (!this.spot || this.spot.distanceTo(seen.point) > 0.35) { this.held = 0; this.spot = (this.spot || new THREE.Vector3()).copy(seen.point); }
        this.ring.position.copy(seen.point);
        if ((this.held += dt) < 900) return false;
        this.spot.copy(seen.point); this.settled = false;
        this.el.emit('ghost-place', null, true);          // usred razgovora mesto bira ar.js
        if (!this.placed) this.drop(); else this.circle().visible = false;
        return true;
      },
      remove() { body = null; this.ring?.removeFromParent(); },
      tick(now, dt) {
        const scene = this.el.sceneEl, xr = scene.is('ar-mode'), me = this.el.object3D;
        if (this.pending && !xr) return; // AR se tek otvara (dozvola): duh se ne pokazuje dok ne dobije pravo mesto
        const seen = xr || this.aiming ? this.surface() : null;
        info.xr = xr; info.placed = this.placed; info.floor = this.floor !== null;
        if (xr) follow(THREE, scene.camera, dt); else body = null;
        if (xr) {
          if (++this.xrFrames < 12) return; // prvi kadrovi još nemaju položaj
          this.sense();
          // Mrak ili prazan zid: telefon zna kuda gleda, ali ne i da igrač hoda
          const where = scene.frame?.getViewerPose(scene.renderer.xr.getReferenceSpace());
          this.lostFor = !where || where.emulatedPosition ? this.lostFor + dt : 0;
          // Čovek ne može da se popne metar u vis niti da pređe 3 metra bez ijednog koraka
          if (where && !where.emulatedPosition) {
            this.origin ||= { p: this.cam.clone(), steps: info.steps };
            const far = Math.hypot(this.cam.x - this.origin.p.x, this.cam.z - this.origin.p.z), up = Math.abs(this.cam.y - this.origin.p.y);
            if (up > 1.2 || far > 3 + (info.steps - this.origin.steps) * 1.3) { scene.emit('ghost-runaway'); return; }
          }
          const lost = this.lostFor > 700;
          if (!this.lostFor) this.tracked = true;
          if (lost !== info.lost) { info.lost = lost; scene.emit('ghost-lost', { lost }); if (this.placed && this.tracked) this.get('#hero').visible = !lost; } // bolje da ga nema nego da šeta
          if (lost && !this.placed && (this.waited += dt) < 12000) return; // bez praćenja sačekaj, ali ne zauvek
          const under = seen?.level ? this.cam.y - seen.point.y : 0;
          info.height = this.cam.y - (this.floor ?? this.cam.y);
          // Najniža vodoravna površina je pod; sto i krevet su iznad njega
          if (under > 1 && under < 2.2 && (this.floor === null || seen.point.y < this.floor - 0.03)) {
            // Ako je duh stao na krevet ili sto, spusti ga. Sitne popravke poda ga ne diraju.
            if (this.placed && !this.settled && !this.aiming) { const low = this.floor === null || this.floor - seen.point.y > 0.15; if (low) { this.get('#anchor').position.y += seen.point.y - (this.floor ?? this.cam.y - EYES); this.floor = seen.point.y; } }
            else this.floor = seen.point.y;
          }
          if (this.placed) this.hold(scene.frame, scene.renderer.xr.getReferenceSpace(), dt);
          else if (!this.land(seen, under, dt)) return;
        }
        else {
          if (read(THREE, this.q)) me.quaternion.slerp(this.q, 1 - Math.exp(-dt / (me.quaternion.angleTo(this.q) < 0.02 ? 220 : 50))); // sitno drhtanje ruke se guši, okret prati odmah
          const eye = this.el.getObject3D('camera'), size = scene.canvas, angle = source && this.measure(document.getElementById('ar-video'), this.q, now, size.clientWidth / size.clientHeight);
          if (angle) this.angle = angle;
          if (this.angle && eye && Math.abs(eye.fov - this.angle) > 0.1) { eye.fov += (this.angle - eye.fov) * (1 - Math.exp(-dt / 600)); eye.updateProjectionMatrix(); info.fov = eye.fov; }
          const step = takeStride();
          if (step && this.placed) {
            const h = this.sense(), hero = this.get('#hero'); hero.updateWorldMatrix(true, false); this.ghost.setFromMatrixPosition(hero.matrixWorld);
            const dx = this.ghost.x - this.goal.x, dz = this.ghost.z - this.goal.z, d = Math.hypot(dx, dz), off = Math.atan2(-dx, -dz) - h;
            // Korak se računa pravo ka duhu, samo kad je u kadru, i staje na 1,5 m
            if (Math.cos(off) > 0.85 && d > 1.5) { const go = Math.min(step, d - 1.5) / d; this.goal.x += dx * go; this.goal.z += dz * go; }
          }
          me.position.lerp(this.goal, 1 - Math.exp(-dt / 500));
        }
        if (!this.placed) { this.el.emit('ghost-place', null, true);
          if (!this.placed) { // zid ispred: duh staje bliže, ne u njega
            const wall = xr ? this.room() - 0.4 : Infinity;
            this.place(Math.max(1.5, Math.min(this.data.start, xr ? 2.4 : 9, wall)));
          }
        }
        if (this.aiming) {
          this.circle();
          const far = seen && Math.hypot(seen.point.x - this.cam.x, seen.point.z - this.cam.z), ok = seen?.level && far > 0.8 && far < 9;
          this.spot = ok ? (this.spot || new THREE.Vector3()).copy(seen.point) : null;
          this.ring.visible = !!ok; if (ok) this.ring.position.copy(this.spot);
        }


        const hero = this.get('#hero'), anchor = this.get('#anchor');
        if (!hero) return;
        this.sense();
        hero.updateWorldMatrix(true, false); this.ghost.setFromMatrixPosition(hero.matrixWorld);
        const dx = this.cam.x - this.ghost.x, dz = this.cam.z - this.ghost.z, range = Math.hypot(dx, dz);
        // Duh se polako okreće za igračem
        let turn = Math.atan2(dx, dz) - anchor.rotation.y - hero.rotation.y;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        hero.rotation.y += turn * (1 - Math.exp(-dt / 900));

        this.v.copy(this.ghost); this.v.y += 1.3;
        this.v.applyMatrix4(scene.camera.matrixWorldInverse.copy(scene.camera.matrixWorld).invert());
        const x = Math.atan2(this.v.x, -this.v.z), y = Math.atan2(this.v.y, Math.hypot(this.v.x, this.v.z));
        const side = x < -0.36 ? 'left' : x > 0.36 ? 'right' : y > 0.6 ? 'up' : y < -0.6 ? 'down' : 'in';
        if (side !== this.side) { this.side = side; scene.emit('ghost-side', { side }); }
        if (now - this.last > 150) { this.last = now; info.range = range; scene.emit('ghost-range', { range }); }
      }
    });
  }
  return { buzz, start, fov, register, pose, jolted, info };
})();
