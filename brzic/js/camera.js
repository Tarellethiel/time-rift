/* Kamera i sve što se u njoj radi: traženje boje, pogled uvis i hvatanje paketa koji lebdi oko ekipe.
   Slika sa kamere ostaje u telefonu: gleda se samo boja u krugu i ništa se ne snima.
   Svaka radnja vraća true (uspelo) ili false (ekran je zatvoren). Bez kamere i senzora sve i dalje može da se završi. */
import { T, build, light, free } from './items.js';

const $ = id => document.getElementById(id), rad = Math.PI / 180;
export const COLORS = {
  crvena: { css: '#d8321f', what: 'crveno', ok: (h, s, v) => (h < 14 || h > 338) && s > .48 && v > .2 },
  zuta:   { css: '#ffc400', what: 'žuto', dark: true, ok: (h, s, v) => h > 36 && h < 68 && s > .45 && v > .38 },
  zelena: { css: '#2e8b45', what: 'zeleno', ok: (h, s, v) => h > 68 && h < 172 && s > .2 && v > .13 },
  plava:  { css: '#2f6fd6', what: 'plavo', ok: (h, s, v) => h > 185 && h < 258 && s > .32 && v > .16 }
};
let stream = null, open = 0, stop = () => {};

async function camera() {
  const v = $('video'), id = open;
  v.classList.add('off');
  if (stream?.getVideoTracks()[0]?.readyState !== 'live') {
    try { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } }); if (id !== open || !open) return s.getTracks().forEach(t => t.stop()), false; stream = s; }
    catch { return false; }
  }
  v.srcObject = stream; v.classList.remove('off'); v.play().catch(() => {}); return true;
}
export function off() { open = 0; stream?.getTracks().forEach(t => t.stop()); stream = null; $('video').srcObject = null; }
// Posle zaključanog ekrana kamera se sama vraća
document.addEventListener('visibilitychange', () => { if (!document.hidden && !$('s-cam').hidden) camera(); });

/* Zajednički okvir: tick(dt, done) se zove svaki kadar dok neko ne pozove done */
function run(setup) {
  stop(); const id = open = Date.now() + Math.random();
  $('target').hidden = $('arrow').hidden = true; $('scene').hidden = true; $('cam-go').hidden = true; $('cam-go').disabled = false; fill(0);
  return new Promise(async resolve => {
    let last = performance.now(), over = false, clean = () => {};
    const done = ok => { if (over) return; over = true; clean(); stop = () => {}; $('cam-close').onclick = null; resolve(ok); };
    stop = () => done(false); $('cam-close').onclick = () => { off(); done(false); };
    const live = await camera(); if (over) return;
    const step = await setup(done, live, c => { clean = c; }); if (over) return;
    (function loop(now) { if (over || id !== open) return; const dt = Math.min(100, Math.max(0, now - last)); last = now; step(dt, now); requestAnimationFrame(loop); })(last);
  });
}
const say = t => { if ($('cam-text').textContent !== t) $('cam-text').textContent = t; };
const fill = k => { $('fill').style.strokeDasharray = `${k * 100} 100`; };
const offer = (text, act) => { const b = $('cam-go'); b.hidden = false; b.textContent = text; b.onclick = act; };

/* Koliki deo kruga je tražene boje */
const pad = document.createElement('canvas'); pad.width = pad.height = 24;
const ink = pad.getContext('2d', { willReadFrequently: true });
export function share(color, source, w, h) {
  const side = Math.min(w, h) * .26; ink.drawImage(source, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 24, 24);
  const px = ink.getImageData(0, 0, 24, 24).data; let hit = 0;
  for (let i = 0; i < px.length; i += 4) {
    const r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255, max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (!d) continue;
    let hue = max === r ? (g - b) / d : max === g ? 2 + (b - r) / d : 4 + (r - g) / d; hue = (hue * 60 + 360) % 360;
    if (COLORS[color].ok(hue, d / max, max)) hit++;
  }
  return hit / 576;
}
export const findColor = color => run((done, live) => {
  const c = COLORS[color], v = $('video'); let held = 0, waited = 0, clock = 0;
  $('target').hidden = false;
  if (!live) { say(`Kamera nije dostupna. Nađite nešto ${c.what} i pokažite ga jedni drugima.`); offer('Našli smo!', () => done(true)); return () => {}; }
  say(`Neka krug bude pun: tražim ${c.what}!`);
  return dt => {
    waited += dt; if ((clock += dt) < 90) return; const part = clock; clock = 0;
    if (waited > 12000 && $('cam-go').hidden) offer('Telefon ne vidi boju, a mi da', () => done(true));
    if (v.readyState < 2) return;
    held = share(color, v, v.videoWidth, v.videoHeight) > .45 ? held + part : Math.max(0, held - part * .7);
    say(held > 150 ? 'To! Drži tako…' : `Neka krug bude pun: tražim ${c.what}!`); fill(Math.min(1, held / 1100));
    if (held > 1100) done(true);
  };
});

export const lookUp = () => run((done, live) => {
  let held = 0, waited = 0; $('target').hidden = false; $('arrow').hidden = false; $('arrow').style.rotate = '-90deg'; $('arrow').style.left = '50%'; $('arrow').style.top = '48%';
  say('Podignite telefon ka vrhu');
  return dt => {
    const p = Motion.pose(); waited += dt;
    if ((!p && waited > 1500 || waited > 12000) && $('cam-go').hidden) offer('Gledamo uvis!', () => done(true));
    const high = p && p.up > 38; held = high ? held + dt : Math.max(0, held - dt); $('arrow').hidden = !!high;
    say(high ? 'Tu! Još malo…' : 'Podignite telefon ka vrhu'); fill(Math.min(1, held / 1500)); if (held > 1500) done(true);
  };
});

/* Paket lebdi negde oko ekipe. Školarcima pobegne jednom, tinejdžerima dvaput. */
export const catchItem = (item, dodges) => run((done, live, onClean) => {
  const canvas = $('scene'), scene = new T.Scene(), eye = new T.PerspectiveCamera(62, 1, .1, 50), arrow = $('arrow'); let r;
  try { r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { say('Paket je tu!'); offer('Uhvati!', () => done(true)); return () => {}; }
  canvas.hidden = false; r.setPixelRatio(Math.min(devicePixelRatio, 2)); light(scene);
  const thing = build(item.id), body = new T.Group(); body.add(thing); body.scale.setScalar(.52); scene.add(body);
  onClean(() => { free(body); r.dispose(); });
  let base = null, yaw = 0, goal = 0, up = 4, left = dodges, t = 0, grabbed = 0, drag = 0, flash = '', until = 0;
  const p = new T.Vector3(), q = new T.Quaternion(), side = Math.random() < .5 ? -1 : 1;
  const grab = () => {
    if (grabbed) return;
    if (left > 0) { left--; goal += (Math.random() < .5 ? -1 : 1) * (45 + Math.random() * 25); flash = left ? 'Pobegao je! Za njim!' : 'Hop! Opet beži. Umoran je, sad ćete ga stići.'; until = t + 2200; Sound.coo(); return; }
    grabbed = 1; $('cam-go').hidden = true; arrow.hidden = true; say('Uhvaćen!'); Sound.win(); navigator.vibrate?.([60, 40, 140]);
  };
  // Dodir u blizini paketa; bez senzora se pogled okreće prevlačenjem
  let from = null, moved = 0;
  canvas.onpointerdown = e => { from = e.clientX; moved = 0; };
  canvas.onpointermove = e => { if (from === null) return; const d = e.clientX - from; moved += Math.abs(d); from = e.clientX; if (!Motion.turn()) drag += d * .16; };
  canvas.onpointerup = e => { from = null; if (moved > 14) return; const s = p.clone(); const x = (s.x + 1) / 2 * innerWidth, y = (1 - s.y) / 2 * innerHeight; if (s.z < 1 && Math.hypot(e.clientX - x, e.clientY - y) < innerWidth * .3) grab(); };
  return dt => {
    t += dt; const w = innerWidth, h = innerHeight;
    if (canvas.dataset.s !== w + 'x' + h) { canvas.dataset.s = w + 'x' + h; r.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix(); }
    const turn = Motion.turn(), pose = Motion.pose();
    if (turn) eye.quaternion.slerp(q.set(...turn), base === null ? 1 : 1 - Math.exp(-dt / 60)); else eye.rotation.set(0, drag * rad, 0);
    if (base === null) { if (!turn && t < 500) return; base = turn ? pose.yaw : 0; up = turn ? Math.max(-12, Math.min(14, pose.up)) + 3 : 3; yaw = goal = side * (turn ? 55 + Math.random() * 30 : 38); }
    yaw += (goal - yaw) * (1 - Math.exp(-dt / 260));
    if (!grabbed) {
      const a = (base + yaw) * rad, b = (up + Math.sin(t / 700) * 2.5) * rad; body.position.set(-Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).multiplyScalar(4);
    } else {
      grabbed += dt; const near = new T.Vector3(0, 0, -2.6).applyQuaternion(eye.quaternion); body.position.lerp(near, 1 - Math.exp(-dt / 130)); if (grabbed > 1300) return done(true);
    }
    body.lookAt(eye.position); thing.rotation.set(.15, Math.sin(t / 900) * .6 + grabbed / 1300 * Math.PI * 2, Math.sin(t / 1300) * .12);
    eye.updateMatrixWorld(); p.copy(body.position).project(eye);
    const v = body.position.clone().applyMatrix4(eye.matrixWorldInverse), sees = v.z < 0 && Math.abs(p.x) < .85 && Math.abs(p.y) < .75;
    if (!grabbed) {
      arrow.hidden = sees;
      if (!sees) { const dir = Math.abs(v.x) < .8 && v.z < 0 ? Math.atan2(-v.y, 0) : Math.atan2(-v.y * .4, v.x); arrow.style.rotate = dir + 'rad'; arrow.style.left = `calc(50% + ${Math.cos(dir) * 30}vw)`; arrow.style.top = `calc(48% + ${Math.sin(dir) * 24}vh)`; }
      if (sees) { if ($('cam-go').hidden) offer('Uhvati!', grab); } else $('cam-go').hidden = true;
      say(t < until ? flash : sees ? 'Eno ga! Dodirnite paket.' : turn ? 'Nešto šušti u blizini. Okrećite se kud kaže strelica.' : 'Nešto šušti u blizini. Prevucite prstom po ekranu.');
    }
    r.render(scene, eye);
  };
});

/* Brzić na uvodnom ekranu: diše, mrda očima i ponekad pogleda u stranu */
export function hero(canvas) {
  let r; try { r = new T.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return () => {}; }
  const scene = new T.Scene(), eye = new T.PerspectiveCamera(26, 1, .1, 50), s = build('snail'); light(scene); scene.add(s); eye.position.set(0, .15, 5.6); eye.lookAt(0, 0, 0);
  let on = true; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (function loop(t) {
    if (!on) return; requestAnimationFrame(loop);
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; const px = Math.min(devicePixelRatio, 2); if (canvas.width !== Math.round(w * px)) { r.setPixelRatio(px); r.setSize(w, h, false); eye.aspect = w / h; eye.updateProjectionMatrix(); }
    const k = calm ? 0 : t / 1000; s.rotation.set(.1, -.78 + Math.sin(k * .6) * .16, 0); s.scale.set(1 + Math.sin(k * 2) * .012, 1 - Math.sin(k * 2) * .012, 1); s.userData.eyes.rotation.x = Math.sin(k * 1.3) * .06;
    r.render(scene, eye);
  })(0);
  return () => { on = false; free(s); r.dispose(); };
}
