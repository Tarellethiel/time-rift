/* Duh ostaje na svom mestu, a igrač se kreće oko njega. Dva načina:
   1) WebXR (Android sa ARCore podrškom): telefon prati prostor, u centimetar.
   2) Svi ostali: žiroskop prati okretanje, a akcelerometar broji korake.
      Korak se računa u pravcu gledanja, pa je približavanje dobro, a hodanje u stranu ili unazad nije. */
const Motion = (() => {
  const STEP = 0.65;               // dužina koraka u metrima
  let latest = null, started = false, stride = 0;
  let shaken = false, body = null; // za zadatke: da li se telefon pomerio i gde je bio u ARCore prikazu
  let gravity = 9.8, high = false, lastStep = 0;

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
  }

  function countStep(e) {
    const g = e.accelerationIncludingGravity, r = e.rotationRate;
    if (!g || g.x === null) return;
    const force = Math.hypot(g.x, g.y, g.z);
    gravity += (force - gravity) * 0.05;
    const bump = force - gravity, turning = r && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 110; // mahanje telefonom nije korak
    if (Math.abs(bump) > 0.9 || r && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 28) shaken = true;
    if (!high && bump > 1.15 && !turning && performance.now() - lastStep > 330) { high = true; lastStep = performance.now(); stride += STEP; }
    if (bump < 0.3) high = false;
  }
  const takeStride = () => { const s = stride; stride = 0; return s; };

  /* Kuda gleda kamera, u stepenima: up = iznad horizonta, roll = nagnutost. null = nema senzora */
  function pose() {
    if (body) return { up: body.up, roll: body.roll };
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
    if (!latest) return null;
    const rad = Math.PI / 180, turn = (screen.orientation?.angle ?? window.orientation ?? 0) * rad;
    return out.setFromEuler(new THREE.Euler(latest.b * rad, latest.a * rad, -latest.g * rad, 'YXZ'))
      .multiply(new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2))
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -turn));
  }

  function register() {
    if (AFRAME.components.wanderer) return;
    const THREE = AFRAME.THREE, UP = new THREE.Vector3(0, 1, 0), EYES = 1.5; // visina telefona kad nema ARCore

    /* Stoji na kameri. #anchor je tačka na podu sa koje je igrač krenuo, #hero je duh u njoj.
       Šalje: ghost-side (gde je duh u odnosu na ekran) i ghost-range (koliko je daleko). */
    AFRAME.registerComponent('wanderer', {
      schema: { start: { default: 7 } },
      init() {
        this.q = new THREE.Quaternion(); this.cam = new THREE.Vector3(); this.look = new THREE.Vector3(); this.ghost = new THREE.Vector3(); this.v = new THREE.Vector3();
        this.goal = new THREE.Vector3(); this.placed = false; this.side = ''; this.last = 0; this.xrFrames = 0; this.floor = null; this.spot = null; this.aiming = false; this.p = new THREE.Vector3();
        this.ring = null;
        const scene = this.el.sceneEl;
        const reset = () => { this.placed = false; this.xrFrames = 0; this.floor = null; this.spot = null; this.hits = null; this.goal.set(0, 0, 0); this.el.object3D.position.set(0, 0, 0); this.el.object3D.quaternion.identity(); };
        scene.addEventListener('enter-vr', () => { reset(); this.watchSurfaces(scene.xrSession); }); scene.addEventListener('exit-vr', reset);
      },
      /* ARCore: šta je tačno na sredini ekrana (pod, sto, zid) */
      async watchSurfaces(session) {
        try { this.hits = await session.requestHitTestSource({ space: await session.requestReferenceSpace('viewer') }); }
        catch (e) { console.warn('Prepoznavanje poda nije dostupno:', e); }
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
      /* Premeštanje duha: krug na podu pokazuje gde bi stao */
      aim(on) {
        this.aiming = on; this.spot = null;
        if (!this.ring) {
          this.ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.42, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#c4ecff', transparent: true, opacity: 0.9, depthTest: false }));
          this.ring.renderOrder = 20; this.el.sceneEl.object3D.add(this.ring);
        }
        this.ring.visible = false;
      },
      /* Duh staje u krug. false = pod još nije nađen */
      drop() {
        if (!this.spot) return false;
        const anchor = this.get('#anchor'), hero = this.get('#hero'), p = this.spot;
        this.sense();
        const dx = p.x - this.cam.x, dz = p.z - this.cam.z;
        anchor.position.set(this.cam.x, p.y, this.cam.z); anchor.rotation.set(0, Math.atan2(-dx, -dz), 0);
        hero.position.set(0, 0.12, -Math.hypot(dx, dz));
        this.floor = p.y; this.placed = true; this.aim(false);
        this.el.sceneEl.emit('ghost-placed', { distance: Math.hypot(dx, dz) });
        return true;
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
        anchor.position.set(this.cam.x, this.el.sceneEl.is('ar-mode') ? this.floor ?? 0 : -EYES, this.cam.z);
        anchor.rotation.set(0, heading, 0);
        hero.position.set(0, 0.12, -distance);
        this.placed = true; this.settled = false;
        this.el.sceneEl.emit('ghost-placed', { distance });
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
      remove() { body = null; },
      tick(now, dt) {
        const scene = this.el.sceneEl, xr = scene.is('ar-mode'), me = this.el.object3D;
        const seen = xr || this.aiming ? this.surface() : null;
        if (xr) follow(THREE, scene.camera, dt); else body = null;
        if (xr) {
          // Sačekaj da ARCore uhvati prostor, najviše oko sekund i po
          if (++this.xrFrames < 12 || (!this.placed && !seen && this.xrFrames < 90)) return;
          this.sense();
          // Najniža vodoravna površina je pod; sto i krevet su iznad njega
          if (seen?.level && this.cam.y - seen.point.y > 0.8 && (this.floor === null || seen.point.y < this.floor - 0.03)) {
            this.floor = seen.point.y;
            if (this.placed && !this.settled) this.get('#anchor').position.y = this.floor;
          }
        }
        else {
          if (read(THREE, this.q)) me.quaternion.slerp(this.q, 1 - Math.exp(-dt / 45)); // ublaži drhtanje ruke
          const step = takeStride();
          if (step && this.placed && !this.settled) { // u razgovoru se ne broje koraci
            const h = this.sense(); this.goal.x -= Math.sin(h) * step; this.goal.z -= Math.cos(h) * step; }
          me.position.lerp(this.goal, 1 - Math.exp(-dt / 260));
        }
        if (!this.placed) { this.el.emit('ghost-place', null, true);
          if (!this.placed) { // zid ispred: duh staje bliže, ne u njega
            const wall = seen && !seen.level ? Math.hypot(seen.point.x - this.cam.x, seen.point.z - this.cam.z) - 0.6 : Infinity;
            this.place(Math.max(1.8, Math.min(this.data.start, wall)));
          }
        }
        if (this.aiming) {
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
        if (now - this.last > 150) { this.last = now; scene.emit('ghost-range', { range }); }
      }
    });
  }
  return { start, register, pose, jolted };
})();
