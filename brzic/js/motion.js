/* Kuda gleda telefon i da li miruje. Iz igre Time Rift, bez AR-a i brojanja koraka:
   predmeti lebde u vazduhu, pa je okretanje dovoljno i radi isto na svim telefonima. */
const Motion = (() => {
  let quat = null, latest = null, source = '', started = false, gravity = 9.8, shaken = false, moving = false;
  const ROOT = Math.SQRT1_2, rad = Math.PI / 180;
  const mul = ([a, b, c, d], [x, y, z, w]) => [d * x + a * w + b * z - c * y, d * y - a * z + b * w + c * x, d * z + a * y - b * x + c * w, d * w - a * x - b * y - c * z];

  // iPhone traži dozvolu i to iz klika; Android ne pita ništa.
  async function start() {
    if (started) return;
    started = true;
    for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) if (E?.requestPermission) try { await E.requestPermission(); } catch { /* bez dozvole događaji ne stižu, a igra ide prevlačenjem */ }
    addEventListener('deviceorientation', e => { if (e.beta !== null && e.gamma !== null) latest = { a: e.alpha || 0, b: e.beta, g: e.gamma }; });
    addEventListener('devicemotion', e => {
      const g = e.accelerationIncludingGravity, r = e.rotationRate;
      if (!g || g.x === null) return;
      moving = true;
      const force = Math.hypot(g.x, g.y, g.z); gravity += (force - gravity) * .05;
      if (Math.abs(force - gravity) > 1.4 || r && Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0) > 45) shaken = true;
    });
    try { // bez kompasa, jer luta pored gvožđa
      const s = new RelativeOrientationSensor({ frequency: 60, referenceFrame: 'screen' });
      s.addEventListener('reading', () => { if (source !== 'angles') quat = s.quaternion; });
      s.addEventListener('error', () => { if (source !== 'sensor') quat = null; });
      s.start();
    } catch { /* ostaje deviceorientation */ }
  }

  /* Rotacija kamere [x, y, z, w], y je gore. null = telefon nema senzor */
  function turn() {
    source ||= quat ? 'sensor' : latest ? 'angles' : '';
    if (source === 'sensor') return mul([-ROOT, 0, 0, ROOT], quat);
    if (!latest) return null;
    const x = latest.b * rad / 2, y = latest.a * rad / 2, z = -latest.g * rad / 2, o = -(screen.orientation?.angle ?? window.orientation ?? 0) * rad / 2;
    const e = mul(mul([0, Math.sin(y), 0, Math.cos(y)], [Math.sin(x), 0, 0, Math.cos(x)]), [0, 0, Math.sin(z), Math.cos(z)]);
    return mul(mul(e, [-ROOT, 0, 0, ROOT]), [0, 0, Math.sin(o), Math.cos(o)]);
  }
  /* yaw = u stranu, up = iznad horizonta; oba u stepenima */
  function pose() {
    const q = turn(); if (!q) return null;
    const [x, y, z, w] = q, dx = -2 * (x * z + w * y), dy = -2 * (y * z - w * x), dz = -(1 - 2 * (x * x + y * y));
    return { yaw: Math.atan2(-dx, -dz) / rad, up: Math.asin(Math.max(-1, Math.min(1, dy))) / rad };
  }
  const jolted = () => { const s = shaken; shaken = false; return s; };
  return { start, turn, pose, jolted, get senses() { return moving; } };
})();
