/* Tok igre: uvod -> parkovi -> park (album) -> zadatak -> hvatanje paketa -> marka u album -> diploma */
import { picture } from './items.js';
import { findColor, lookUp, catchItem, off, hero, COLORS } from './camera.js';
import { diploma } from './diploma.js';

const $ = id => document.getElementById(id), KEY = 'brzic.v1', PARKS = CONFIG.parks, GROUPS = CONFIG.groups;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
/* album[park] = za svaku marku uzrast koji ju je osvojio (od njega zavisi tekst na marki) */
const state = Object.assign({ groups: ['mali'], album: {}, proba: false }, read());
state.groups = state.groups.filter(g => GROUPS[g]); if (!state.groups.length) state.groups = ['mali'];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
let park = PARKS[0], entered = null, index = 0, run = 0, position = null, denied = '', map, me, stopHero = null, toastTimer, lock;

const got = p => state.album[p.id] ||= Array(p.missions.length).fill(null);
const count = p => got(p).filter(Boolean).length;
const next = p => got(p).findIndex(x => !x);
const groupAt = i => state.groups[i % state.groups.length];   // više uzrasta: zadaci idu naizmenično

function toast(t) { $('toast').textContent = t; $('toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200); }
function show(name) {
  run++; Sound.silence(); if (name !== 'cam') off();
  document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 's-' + name; }); $('s-' + name).scrollTop = 0;
  if (name !== 'intro' && stopHero) { stopHero(); stopHero = null; }
}
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
function ask(title, text, yes, act) { $('ask-title').textContent = title; $('ask-text').textContent = text; $('ask-yes').textContent = yes; $('ask-yes').onclick = () => { $('ask').close(); act(); }; $('ask-no').onclick = () => $('ask').close(); $('ask').showModal(); }

/* ---------- Marke ---------- */
function stamp(p, i, big) {
  const m = p.missions[i], s = el(big ? 'div' : 'button', { className: 'stamp' + (big ? ' big' : '') }), pic = picture(m.item.id, 320);
  s.style.setProperty('--park', p.color);
  s.append(el('i'), el('b', {}, el('em', {}, el('span', { textContent: big ? 'POŠTA BRZIĆ' : 'BRZIĆ' }), el('span', { textContent: i + 1 })), el('img', { src: pic, alt: big ? '' : m.item.name })));
  if (!big) s.onclick = () => { $('look-stamp').replaceChildren(stamp(p, i, true)); $('look-name').textContent = m.item.name; $('look-story').textContent = m[got(p)[i]].story; $('look').showModal(); };
  return s;
}
$('look').querySelector('button').onclick = () => $('look').close();

/* ---------- Mesto ---------- */
const meters = (a, b) => { const k = Math.PI / 180, x = (b.lng - a.lng) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k; return 6371000 * Math.hypot(x, y); };
/* Koliko je do ivice parka; 0 = unutra */
function away(p) {
  if (!position) return null; const [s, w, n, e] = p.box;
  return Math.max(0, meters(position, { lat: Math.min(n, Math.max(s, position.lat)), lng: Math.min(e, Math.max(w, position.lng)) }) - CONFIG.hereMargin);
}
const far = d => d < 1000 ? `${Math.max(10, Math.round(d / 10) * 10)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;
function watch() {
  if (!navigator.geolocation) { denied = 'Telefon ne daje lokaciju.'; return; }
  navigator.geolocation.watchPosition(p => {
    position = { lat: p.coords.latitude, lng: p.coords.longitude };
    if (map) { me ||= L.marker(position, { icon: L.divIcon({ className: '', iconSize: [20, 20], html: '<div class="me"></div>' }), interactive: false }).addTo(map); me.setLatLng(position); }
    if (!$('s-home').hidden) distances(); if (!$('s-park').hidden && entered !== park.id) gate();
  }, e => { denied = e.code === 1 ? 'Lokacija nije dozvoljena.' : 'Tražim signal…'; if (!position && !$('s-park').hidden && entered !== park.id) gate(); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}

/* ---------- Parkovi ---------- */
function home() {
  show('home');
  $('who').textContent = state.groups.map(g => GROUPS[g].name).join(' + ');
  $('proba').textContent = state.proba ? 'Proba je uključena' : 'Uključi probu'; $('proba').setAttribute('aria-checked', state.proba);
  if (!map && window.L) {
    map = L.map('map', { zoomControl: false, attributionControl: true }); map.attributionControl.setPrefix('');
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
    PARKS.forEach((p, i) => L.marker([p.lat, p.lng], { title: p.name, alt: p.name, icon: L.divIcon({ className: '', iconSize: [38, 38], iconAnchor: [19, 42], html: `<div class="pin" style="--c:${p.color}"><span>${i + 1}</span></div>` }) }).addTo(map).on('click', () => visit(p)));
  }
  if (map) { map.invalidateSize(); map.fitBounds(PARKS.map(p => [p.lat, p.lng]), { paddingTopLeft: [30, 50], paddingBottomRight: [30, 22] }); }
  $('parks').replaceChildren(...PARKS.map((p, i) => {
    const n = count(p), b = el('button', {}, el('span', { textContent: `${i + 1}. ${p.name}` }), el('small'), el('span', { className: 'count' + (n === p.missions.length ? ' full' : ''), textContent: n === p.missions.length ? 'Pun!' : `${n}/${p.missions.length}` }));
    b.style.setProperty('--park', p.color); b.onclick = () => visit(p); return el('li', {}, b);
  }));
  distances();
}
function distances() { [...$('parks').querySelectorAll('small')].forEach((s, i) => { const d = away(PARKS[i]); s.textContent = d === null ? '5 paketa, oko sat vremena' : d === 0 ? 'Tu ste!' : `${far(d)} odavde`; }); }

/* ---------- Park i album ---------- */
function visit(p, fresh = -1) {
  park = p; show('park'); document.documentElement.style.setProperty('--park', p.color);
  const n = next(p), done = n < 0;
  $('park-name').textContent = p.name;
  $('park-say').textContent = done ? 'Svi paketi su nađeni! Vi ste brži od mene. Doduše, i klupa je.' : fresh >= 0 ? ['Jedan je tu! Prošetajte malo, pa tražimo dalje.', 'Dva! Torba je opet teška. Divno.', 'Tri! Prošli ste pola, a ja pola lista.', 'Četiri! Još jedan i idem na odmor.'][count(p) - 1] || '' : p.hello[groupAt(0)];
  $('park-stamps').replaceChildren(...p.missions.map((m, i) => { if (!got(p)[i]) return el('div', { className: 'empty' + (i === n ? ' now' : ''), textContent: i + 1 }); const s = stamp(p, i); if (i === fresh) s.classList.add('fresh'); return s; }));
  $('park-care').textContent = p.care; $('park-care').hidden = done;
  gate();
}
function gate() {
  const box = $('park-gate'), n = next(park);
  if (n < 0) {
    const b = el('button', { className: 'main', textContent: 'Uzmi diplomu' }), again = el('button', { className: 'ghost', textContent: 'Igraj ovaj park ponovo' });
    b.onclick = async () => { b.disabled = true; try { await diploma(park, toast); } finally { b.disabled = false; } };
    again.onclick = () => ask('Igrate ponovo?', `Marke iz parka „${park.name}“ će se obrisati, a zadaci kreću od prvog.`, 'Da, ispočetka', () => { state.album[park.id] = null; delete state.album[park.id]; save(); visit(park); });
    return box.replaceChildren(b, again);
  }
  const start = el('button', { className: 'main', textContent: count(park) ? `Traži paket broj ${n + 1}` : 'Traži prvi paket' }); start.onclick = () => { entered = park.id; mission(n); };
  const d = away(park);
  if (d === 0 || entered === park.id || state.proba) return box.replaceChildren(start);
  const text = el('p', { textContent: d === null ? denied || 'Tražim gde ste…' : `Još ${far(d)} do parka. Telefon u džep dok hodate.` });
  const way = el('a', { className: 'ghost', textContent: 'Pokaži put', href: `https://www.google.com/maps/dir/?api=1&destination=${park.lat},${park.lng}`, target: '_blank', rel: 'noopener' });
  const here = el('button', { className: 'main', textContent: 'Već smo u parku' }); here.onclick = () => { entered = park.id; gate(); };
  box.replaceChildren(text, here, way);
}

/* ---------- Zadatak ---------- */
function mission(i) {
  index = i; const g = groupAt(i), m = park.missions[i][g]; show('task'); const id = run, live = () => id === run;
  $('task-title').textContent = state.groups.length > 1 ? `Na redu: ${GROUPS[g].name}` : `Paket ${i + 1} od ${park.missions.length}`;
  $('task-say').textContent = m.say; $('task-text').textContent = m.task;
  $('read').hidden = !Sound.voice(); $('read').onclick = () => Sound.read(`${m.say} ${m.task}`);
  $('skip').hidden = !state.proba; $('skip').onclick = () => found(i, g);
  const body = $('task-body'), button = (t, act) => { const b = el('button', { className: 'main', textContent: t }); b.onclick = act; return b; };
  const hunt = async () => { if (!live() && $('s-cam').hidden) return; show('cam'); const ok = await catchItem(park.missions[i].item, { mali: 0, skolarci: 1, tin: 2 }[g]); ok ? found(i, g) : mission(i); };
  const camera = async job => { Motion.start(); show('cam'); if (await job()) { Sound.right(); hunt(); } else mission(i); };
  const won = () => { Sound.right(); navigator.vibrate?.(120); body.replaceChildren(el('p', { className: 'answer', textContent: m.done }), button('Traži paket', () => { Motion.start(); show('cam'); hunt(); })); };

  if (m.type === 'color' && m.color === 'biraj') {
    const box = el('div', { className: 'swatches' }); Object.entries(COLORS).forEach(([k, c]) => { const b = el('button', { textContent: c.what, className: c.dark ? 'dark' : '' }); b.style.setProperty('--c', c.css); b.onclick = () => camera(() => findColor(k)); box.append(b); }); body.replaceChildren(box);
  } else if (m.type === 'color') body.replaceChildren(button('Otvori kameru', () => camera(() => findColor(m.color))));
  else if (m.type === 'up') body.replaceChildren(button('Spremni smo', () => camera(lookUp)));
  else if (m.type === 'still' || m.type === 'timer') body.replaceChildren(button(m.button || 'Stojimo mirno', () => { Motion.start(); countdown(m, g, live, won); }));
  else if (m.type === 'word') word(m, body, button, won);
  else body.replaceChildren(button('Uradili smo!', won));
}

/* Odbrojavanje. still: pomeranje telefona vraća sat, mališanima ga samo zaustavi */
function countdown(m, g, live, won) {
  const body = $('task-body'), num = el('p', { className: 'clock' }), text = el('p', { className: 'state' }), end = performance.now(); body.replaceChildren(num, text);
  const LOUD = ['Neko mrda! Ispočetka.', 'Opet! Da li je to bio vetar?', 'Mrdnulo je. Priznajte, ko?']; let left = m.seconds * 1000 + 1200, last = end, hold = 0, slips = 0, shown = -1;
  Motion.jolted();
  (function tick() {
    if (!live()) return; const now = performance.now(), dt = Math.min(400, now - last); last = now;
    if (m.type === 'still' && left < m.seconds * 1000 && Motion.jolted()) {
      if (hold <= 0) { slips++; Sound.coo(); } hold = 900; if (g !== 'mali') left = m.seconds * 1000; text.textContent = g === 'mali' ? 'Ups! Neko mrda. Čekam…' : LOUD[(slips - 1) % 3];
      if (slips === 4 && !body.querySelector('button')) { const b = el('button', { className: 'ghost', textContent: 'Mirni smo, telefon preteruje' }); b.onclick = () => { left = 0; hold = 0; }; body.append(b); }
    }
    if (hold > 0) hold -= dt; else { left -= dt; if (m.type === 'still') text.textContent = left > m.seconds * 1000 ? 'Zauzmite mesto…' : 'Pst…'; }
    const s = Math.max(0, Math.min(m.seconds, Math.ceil(left / 1000))); if (s !== shown) { shown = s; num.textContent = s; if (m.type === 'timer' || s <= 3) Sound.tick(); }
    if (left <= 0) return won(); setTimeout(tick, 100);
  })();
}

const plain = s => s.toLocaleUpperCase('sr-Latn').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'DJ').replace(/[^A-Z]/g, '');
const LATIN = Object.fromEntries([...'АБВГДЕЖЗИЈКЛМНОПРСТУФХЦЧШЋЂЉЊЏ'].map((c, i) => [c, ['A', 'B', 'V', 'G', 'D', 'E', 'Z', 'Z', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'U', 'F', 'H', 'C', 'C', 'S', 'C', 'DJ', 'LJ', 'NJ', 'DZ'][i]]));
function word(m, body, button, won) {
  let tries = 0; const input = el('input', { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'done', maxLength: 24, placeholder: 'odgovor' }), text = el('p', { className: 'answer' }); input.setAttribute('aria-label', 'Odgovor'); text.setAttribute('aria-live', 'polite');
  const help = el('button', { className: 'ghost', textContent: 'Daj savet' });
  const check = () => {
    const typed = plain(input.value.toUpperCase().replace(/[А-ЯЂЈЉЊЋЏ]/g, c => LATIN[c] || c)); if (!typed) return input.focus();
    if (m.answer.some(a => plain(a) === typed)) return won();
    tries++; Sound.wrong(); input.value = ''; text.textContent = tries > 1 ? m.hint : 'Nije to. Probajte još jednom, ja nigde ne žurim.'; if (tries > 1) giveUp();
  };
  const giveUp = () => { help.textContent = 'Reci nam odgovor'; help.onclick = () => { text.textContent = ''; m = { ...m, done: `Odgovor je: ${m.answer[0].toLocaleLowerCase('sr-Latn')}. Nikome neću reći.` }; Sound.right(); won.call(null); $('task-body').querySelector('.answer').textContent = m.done; }; };
  help.onclick = () => { text.textContent = m.hint; giveUp(); }; input.onkeydown = e => { if (e.key === 'Enter') { input.blur(); check(); } };
  body.replaceChildren(input, text, button('Proveri', check), help);
}

/* ---------- Nađen paket ---------- */
function found(i, g) {
  const m = park.missions[i], t = m[g]; show('found');
  $('found-done').textContent = ['color', 'up'].includes(t.type) ? t.done : 'Uhvaćen!'; $('found-stamp').replaceChildren(stamp(park, i, true)); $('found-name').textContent = m.item.name; $('found-story').textContent = t.story;
  got(park)[i] = g; save();
  $('stick').onclick = () => { visit(park, i); Sound.stamp(); navigator.vibrate?.(40); if (next(park) < 0) setTimeout(Sound.win, 500); };
}

/* ---------- Start ---------- */
function intro() { show('intro'); stopHero ||= hero($('hero')); }
function pickGroups() {
  $('groups').replaceChildren(...Object.entries(GROUPS).map(([k, g]) => {
    const b = el('button', { type: 'button' }, g.name, el('small', { textContent: g.years })); b.setAttribute('aria-pressed', state.groups.includes(k));
    b.onclick = () => { const on = state.groups.includes(k); if (on && state.groups.length === 1) return; state.groups = Object.keys(GROUPS).filter(x => x === k ? !on : state.groups.includes(x)); save(); pickGroups(); }; return b;
  }));
  $('group-note').textContent = state.groups.length > 1 ? 'Zadaci idu naizmenično, svako dobija svoje.' : `${GROUPS[state.groups[0]].note} Možete izabrati i više.`;
}
pickGroups();
$('go').onclick = () => { Sound.unlock(); Motion.start(); home(); watch(); $('go').onclick = () => { Sound.unlock(); home(); }; navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && lock) navigator.wakeLock?.request('screen').then(l => { lock = l; }).catch(() => {}); });
$('who').onclick = intro;
$('proba').onclick = () => { state.proba = !state.proba; save(); $('proba').textContent = state.proba ? 'Proba je uključena' : 'Uključi probu'; $('proba').setAttribute('aria-checked', state.proba); toast(state.proba ? 'Proba: parkovi su otvoreni, a zadaci mogu da se preskoče.' : 'Proba je isključena.'); };
$('reset').onclick = () => ask('Obrisati album?', 'Nestaće sve marke iz svih parkova na ovom telefonu.', 'Da, obriši', () => { state.album = {}; entered = null; save(); home(); });
document.querySelectorAll('.back').forEach(b => { b.onclick = () => b.dataset.to === 'home' ? home() : visit(park); });
if (!isSecureContext) { $('warn').hidden = false; $('warn').textContent = 'Ova adresa nije HTTPS, pa kamera i lokacija ne rade.'; }
intro();
setTimeout(() => document.querySelectorAll('[data-snail]').forEach(i => { i.src = picture('snail', 320); }), 50);
