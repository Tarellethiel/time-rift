/* Tok igre: uvod -> prolog (gde god da je igrač) -> mapa -> skener -> duh -> (sledeća stanica | vaučer) */
const App = (() => {
  const $ = id => document.getElementById(id);
  const KEY = 'timerift.v3', STATIONS = CONFIG.stations;
  const state = Object.assign({ solved: 0, voucher: null, test: false, tested: false, prologue: false, extras: {}, team: 1, crew: '', phoneOk: false }, read());
  if (state.solved || !CONFIG.prologue.enabled) state.prologue = true;
  if (!CONFIG.allowTestMode) state.test = false;
  let gpsMessage = '', arrived = false, walking = false, scanning = false, scanId = 0, flying = false, toastTimer;

  function read() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }

  function screen(name) {
    ['intro', 'check', 'map', 'scan', 'voucher'].forEach(s => $('screen-' + s).classList.toggle('hidden', s !== name));
  }
  function toast(text) {
    $('toast').textContent = text; $('toast').classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('on'), 3200);
  }
  const current = () => STATIONS[state.solved];
  /* Vraćene sekunde: stanice + bonusi iz dodataka */
  const EXTRAS = CONFIG.extras.filter(e => e.enabled), WHOLE = STATIONS.length * CONFIG.secondsPerStation;
  const bonus = () => EXTRAS.reduce((n, e) => n + (state.extras[e.id] ? e.seconds : 0), 0);
  const seconds = () => state.solved * CONFIG.secondsPerStation + bonus();
  const meters = d => d < 1000 ? `${Math.round(d)} m` : `${(d / 1000).toFixed(1).replace('.', ',')} km`;

  /* ---------- Mapa ---------- */
  function showMap() {
    screen('map');
    GameMap.init({ onMove: update, onPin: pinClicked, onGpsError: m => { gpsMessage = m; update(); } });
    GameMap.refresh();
    render();
  }

  function render() {
    const s = current();
    [...$('progress').children].forEach((bar, i) => { bar.className = i < state.solved ? 'done' : i === state.solved ? 'now' : ''; });
    $('progress').setAttribute('aria-valuenow', state.solved);
    $('progress-text').textContent = `${seconds()}/${WHOLE} s`;
    $('letters').replaceChildren(...STATIONS.map((s, i) => { const b = document.createElement('b'); b.textContent = i < state.solved ? Ghost.letter(s) : ''; return b; }));
    $('letters').classList.toggle('hidden', !state.solved || !current());
    $('btn-test').classList.toggle('hidden', !CONFIG.allowTestMode);
    $('btn-test').setAttribute('aria-checked', state.test);
    $('test-panel').classList.toggle('hidden', !state.test);
    $('btn-skip').classList.toggle('hidden', !s);
    $('btn-sign').classList.toggle('hidden', !pending().some(e => e.lat));
    $('btn-skip').textContent = state.prologue ? 'Preskoči stanicu' : 'Preskoči prolog';
    document.documentElement.style.setProperty('--accent', !state.prologue ? CONFIG.prologue.color : s ? s.color : '#ffd166');
    GameMap.drawPins(state.solved);
    GameMap.setSolo(!state.prologue);
    GameMap.refresh();
    arrived = false;
    update();
  }

  function update() {
    roam();
    $('btn-here').classList.add('hidden');
    const s = current(), pos = GameMap.position, button = $('btn-scan'), radar = $('radar');
    if (!s) {
      $('target-name').textContent = 'Svi procepi su zatvoreni';
      $('target-distance').textContent = `${seconds()} s`;
      $('target-status').textContent = 'Grad ima svoj minut nazad. Troši ga polako.';
      button.disabled = false; button.textContent = 'Prikaži vaučer';
      GameMap.drawLine(null, '#ffd166');
      return;
    }
    if (!state.prologue) {
      $('target-name').textContent = flying ? 'Duhovi odlaze' : CONFIG.prologue.signalName;
      $('target-distance').textContent = flying ? `${STATIONS.length} procepa` : pos ? '0 m' : '? m';
      $('target-status').textContent = flying ? 'Svako na svoje mesto. Zapamti gde.' : pos ? 'Dolazi baš odatle gde stojiš.' : gpsMessage ? gpsMessage + ' Signal ipak stiže.' : 'Tražim odakle dolazi…';
      button.textContent = 'Odgovori na signal';
      button.disabled = flying || !(pos || gpsMessage);
      radar.style.setProperty('--bx', '0px'); radar.style.setProperty('--by', '0px');
      GameMap.drawLine(null, s.color);
      return;
    }
    $('target-name').textContent = s.name;
    button.textContent = 'Otvori skener';
    GameMap.drawLine(s, s.color);
    const near = pos && GameMap.distance(pos, s) <= CONFIG.walking.hereRadius;
    $('btn-here').classList.toggle('hidden', !(near || !pos && gpsMessage) || !!pos && GameMap.distance(pos, s) <= s.radius);
    if (!pos) {
      $('target-distance').textContent = '— m';
      $('target-status').textContent = gpsMessage || 'Tražim GPS signal…';
      button.disabled = true;
      return;
    }
    const d = GameMap.distance(pos, s), here = d <= s.radius, angle = GameMap.bearing(pos, s), r = Math.min(38, d / 8);
    radar.style.setProperty('--bx', Math.sin(angle) * r + 'px');
    radar.style.setProperty('--by', -Math.cos(angle) * r + 'px');
    $('target-distance').textContent = meters(d);
    const status = here ? 'Tu si. Otvori skener.' : `Telefon u džep. Izvadi ga kad stigneš do ${s.landmark}.`;
    if ($('target-status').textContent !== status) $('target-status').textContent = status;
    button.disabled = !here;
    if (here && !arrived && !walking) { Sound.found(); navigator.vibrate?.([80, 60, 160]); }
    arrived = here;
  }

  /* ---------- Dodaci usput (config.js: extras) ---------- */
  let visiting = false;
  const pending = () => state.prologue && current() ? EXTRAS.filter(e => !state.extras[e.id] && (e.lat ? state.solved >= e.after : state.solved === e.after)) : [];
  function visit(extra, then = () => {}) {
    visiting = true; Sound.found(); navigator.vibrate?.(120);
    Ghost.visit(extra, () => {
      visiting = false; state.extras[extra.id] = true; save(); render();
      if (extra.seconds) { Sound.right(); toast(`Bonus sekunda! Sada imaš ${seconds()} od ${WHOLE}.`); }
      then();
    });
  }
  /* Posle svakog pomeranja: da li se neko javlja */
  function roam() {
    const chip = $('btn-extra'), pos = GameMap.position;
    chip.classList.add('hidden');
    if (!pos || visiting || scanning || flying) return;
    for (const e of pending()) {
      if (e.lat) {
        const d = GameMap.distance(pos, e);
        if (d > e.near) continue;
        const here = d <= e.radius;
        chip.textContent = here ? `${e.name}: tu je! Otvori` : `${e.name}, još oko ${Math.max(10, Math.round((d - e.radius) / 10) * 10)} m`;
        chip.style.setProperty('--heat', here ? '#ffe08a' : '#86c5ff');
        chip.onclick = () => here ? visit(e) : toast('Usput je. Hodaj i pogledaj opet na pola ulice.');
        chip.classList.remove('hidden');
        return;
      }
      // Presretač: čim igrač pogleda u telefon, na putu ili kad stigne
      if (!walking && !state.test && GameMap.distance(pos, STATIONS[state.solved - 1]) > 40) return visit(e);
    }
  }

  /* Pre polaska: kuda, koliko, i kada opet pogledati u telefon */
  function brief() {
    const s = current(), pos = GameMap.position;
    if (!s || !state.prologue || visiting) return;
    const d = pos && GameMap.distance(pos, s), minutes = d && Math.ceil(d / CONFIG.walking.metersPerMinute);
    const lure = pending().find(e => e.lat && e.after === state.solved)?.lure;
    Human.load(s.ghost.portrait).catch(() => {}); // duh se preuzme dok se hoda, da čeka spreman
    visiting = true; $('btn-extra').classList.add('hidden');
    Ghost.note('Sledeće: ' + s.name, !minutes ? 'Hodaj polako' : minutes > 40 ? 'Daleko je, prvo stigni do centra' : `Oko ${minutes} min polako`, PIGEON,
      [s.walk, `Telefon u džep. Izvadi ga kad stigneš do ${s.landmark}.`, ...(lure ? [lure] : [])], 'Telefon ide u džep', () => { visiting = false; render(); });
  }
  const PIGEON = { color: '#c4ecff', ghost: { portrait: 'pigeon' } };

  /* Na mestu: prvo gde stati, pa tek onda kamera */
  function arrive() {
    const s = current();
    if (visiting || scanning) return;
    if (!state.prologue) return openScanner();
    visiting = true; $('btn-extra').classList.add('hidden');
    Ghost.note('Stani ovde', s.name, s, [s.stand, 'Pogledaj oko sebe, pa tek onda u ekran.'], 'Stojim, otvori kameru', () => { visiting = false; openScanner(); }, s.finale ? [] : roles());
  }
  /* Uloge se na svakoj stanici pomere za jednog igrača */
  function roles() {
    const list = CONFIG.team[state.team] || [];
    return list.map(([role, job], i) => [(i + state.solved) % list.length + 1, role, job]).sort((a, b) => a[0] - b[0]);
  }

  function pinClicked(i) {
    if (visiting) return;
    if (!state.prologue) return;
    if (i < state.solved) return toast('Ovaj procep je već zatvoren.');
    if (i > state.solved) return toast(`Prvo zatvori stanicu ${state.solved + 1}. I duhovi čekaju red.`);
    if (!state.test) return toast(arrived ? 'Na lokaciji si. Otvori skener.' : 'Moraš tamo peške. Ili uključi Test Mode.');
    if (walking) return;
    const ambush = pending().find(e => !e.lat);   // u Test Mode-u presretač dolazi čim kreneš
    if (ambush) return visit(ambush, () => pinClicked(i));
    walking = true;
    GameMap.walkTo(STATIONS[i], () => { walking = false; arrived = false; update(); if (!scanning) arrive(); });
  }

  function setTest(on) {
    if (flying || visiting) return;
    walking = false; gpsMessage = '';
    state.test = on; save();
    render();
    GameMap.setSimulated(on);
  }

  /* ---------- Skener ---------- */
  const SIDES = { in: 'Duh je u kadru', left: '← Duh je levo od tebe', right: 'Duh je desno od tebe →', up: '↑ Duh je iznad', down: '↓ Duh je ispod' };
  function openScanner() {
    const prologue = !state.prologue, station = prologue ? CONFIG.prologue : current(), id = ++scanId;
    scanning = true;
    $('screen-scan').append($('toast')); // u ARCore prikazu se vidi samo ovaj ekran
    screen('scan');
    $('ghost-sheet').classList.add('hidden');
    $('scan-controls').classList.remove('hidden');
    $('reticle').classList.remove('hidden');
    $('btn-recenter').classList.add('hidden'); $('btn-move').classList.add('hidden'); $('btn-ar').classList.add('hidden');
    $('btn-simulate').disabled = false;
    $('btn-simulate').textContent = prologue ? 'Pokaži ko zove' : state.test ? 'Simuliraj skeniranje traga' : 'Pozovi duha';
    $('scan-hint').textContent = station.scanHint;
    let phase = 'search', side = 'in', aiming = false, ready = false, tapped = false, blind = false;   // search -> waiting (duh čeka) -> met (razgovor)
    const live = () => scanning && id === scanId, patience = CONFIG.walking.searchSeconds * 1000;
    const debug = () => { if (live()) $('scan-debug').textContent = state.test ? AR.report() : ''; else clearInterval(timer); };
    const timer = setInterval(debug, 400); debug();
    let best = Infinity, since = performance.now();
    // Detektor: puls je jači i češći što je duh bliže; ćuti dok se bira mesto i čim razgovor počne
    let far = 0, near = 0;
    const pulse = () => {
      if (!live() || phase === 'met') return;
      if (far && !aiming && !blind) navigator.vibrate ? Motion.buzz(Math.round(18 + 32 * near)) : Sound.tone(70 + 50 * near, 0, 0.12, 'sine', 0.12 + 0.18 * near);
      setTimeout(pulse, 1500 - 900 * near);
    };
    const status = text => { if ($('scan-status').textContent !== text) $('scan-status').textContent = text; };

    const meet = () => {
      if (phase === 'met' || !live()) return;
      phase = 'met';
      Sound.found();
      navigator.vibrate?.(200);
      status(station.finale ? 'Poslednji duh je pred tobom' : 'Duh je pred tobom');
      $('scan-controls').classList.add('hidden');
      AR.converse();
      if (prologue) Ghost.prologue(station, STATIONS, accepted);
      else Ghost.meet(station, () => solved(station));
    };

    // Slika je prepoznata ili je kliknuta simulacija: duh staje u prostor i čeka
    const appear = async byTouch => {
      tapped = byTouch;
      if (phase !== 'search' || !live()) return;
      phase = 'waiting';
      const d = CONFIG.walking.detector;
      if (d) { setTimeout(pulse, 1500); if (!state.felt) setTimeout(() => { if (live() && phase === 'waiting') { toast(navigator.vibrate ? d.vibrates : d.sounds); state.felt = true; save(); } }, 2500); }
      status('Otvaram procep…');
      $('reticle').classList.add('hidden');
      $('btn-simulate').disabled = true;
      try {
        await AR.appear(station, {
          onSide: s => { side = s; if (live() && !aiming && (phase === 'met' || s !== 'in')) status(SIDES[s]); },
          onRange: (d, talk) => {
            if (!live() || phase !== 'waiting' || aiming || blind) return;
            far = Math.max(far, d); near = far - talk > 0.3 ? Math.min(1, Math.max(0, (far - d) / (far - talk))) : 0;
            if (d <= talk) return meet();
            // Duh se ne pomera sam. Posle 15 sekundi samo podseti na dugmad.
            if (d < best - 0.4) { best = d; since = performance.now(); }
            if (performance.now() - since > patience) {
              since = performance.now();
              toast(side !== 'in' ? 'Ne vidiš ga? Krug gore desno ga postavlja ispred tebe.' : 'Ne možeš bliže? Pritisni „Pozovi ga bliže“.');
              return;
            }
            if (side === 'in') status(`Priđi mu, još ${Math.ceil(d - talk)} m`);
          },
          onFaulty: () => { if (!live()) return; blind = false; toast('Telefon pogrešno meri hodanje. Prelazim na mirni način, duh ostaje.'); if (phase === 'waiting') { ready = false; } },
          onLost: lost => {
            if (!live()) return;
            blind = lost;
            if (lost) { status('Ne vidim prostor'); toast('Telefon ne vidi da hodaš. Upali svetlo i polako pomeraj telefon levo-desno.'); }
            else if (!ready) status('Tražim pod…');
            else if (phase === 'met') status(SIDES[side]);
          },
          onPlaced: () => { if (live() && phase === 'met') status('Duh je pred tobom'); if (live() && phase === 'waiting' && !ready) { ready = true; Sound.found(); $('btn-recenter').classList.remove('hidden'); waitForPlayer(); } }
        }, byTouch);
      } catch (e) {
        console.error(e);
        if (live()) { toast('3D prikaz nije učitan. Proveri internet; duh dolazi i bez njega.'); meet(); }
        return;
      }
      if (!live() || phase !== 'waiting' || ready) return;
      seekFloor();
    };

    // Duh čeka: priđi mu, pozovi ga ili ga premesti ako stoji u nameštaju
    const seekFloor = () => {
      status('Tražim pod…');
      $('scan-hint').textContent = 'Usmeri telefon u slobodan pod, dva do tri koraka ispred sebe. Duh staje u krug kad ga smiriš.';
    };
    $('btn-ar').onclick = async () => {
      $('btn-ar').classList.add('hidden'); $('btn-move').classList.add('hidden'); $('btn-simulate').disabled = true; ready = false;
      seekFloor();
      if (!await AR.retry() && live() && phase === 'waiting') { ready = true; tapped = true; waitForPlayer(); }
    };
    const waitForPlayer = () => {
      aiming = false; best = Infinity; since = performance.now();
      const steady = AR.tracking;
      $('btn-ar').classList.toggle('hidden', steady || !AR.xrReady);
      $('scan-hint').textContent = (steady || AR.faulty ? '' : `AR nije uključen, pa duh ne stoji mirno. ${AR.xrReady && !tapped ? 'Pritisni „Uključi AR“.' : AR.why} `) + 'Priđi mu polako. Gledaj kuda hodaš: prozori, terase i stepenice su stvarni.';
      $('btn-move').classList.remove('hidden'); $('btn-move').textContent = 'Premesti ga';
      $('btn-move').onclick = moveGhost;
      $('btn-simulate').textContent = 'Pozovi ga bliže'; $('btn-simulate').disabled = false;
      $('btn-simulate').onclick = () => { $('btn-simulate').disabled = true; $('btn-move').classList.add('hidden'); AR.call(); };
    };
    const moveGhost = () => {
      aiming = true; AR.aim(true); $('btn-ar').classList.add('hidden');
      status('Biraš mesto za duha');
      $('scan-hint').textContent = 'Usmeri telefon u slobodan deo poda, dalje od prozora i terase. Krug pokazuje gde će stati.';
      $('btn-move').textContent = 'Otkaži';
      $('btn-move').onclick = () => { AR.aim(false); waitForPlayer(); };
      $('btn-simulate').textContent = 'Stavi ga ovde';
      $('btn-simulate').onclick = () => AR.drop() ? waitForPlayer() : toast('Još ne vidim pod. Polako pomeraj telefon iznad njega.');
    };
    const found = () => {
      if (phase !== 'search' || !live()) return;
      if (!AR.xrReady) return appear(false);
      // ARCore prikaz sme da se otvori samo na dodir
      Sound.found(); navigator.vibrate?.(120);
      status('Trag je nađen!');
      $('btn-simulate').textContent = 'Otvori procep';
    };
    $('btn-simulate').onclick = () => { Motion.start(); appear(true); };
    // Trag nije prepoznat (mrak, sneg, gužva): duh se sam javi
    if (!prologue) setTimeout(() => { if (phase === 'search' && live()) { $('scan-hint').textContent = 'Duh te je sam našao. Ne moraš više da tražiš.'; found(); } }, patience);
    // Posle zaključanog ekrana ili poziva: nastavak na istom mestu
    const resume = $('resume');
    resume.classList.add('hidden');
    const onBreak = wasXR => {
      if (!live()) return;
      $('resume-text').textContent = wasXR ? 'AR se ugasio dok te nije bilo. Duh je ostao, priča nastavlja gde je stala.' : 'Kamera se ugasila dok te nije bilo.';
      $('btn-resume-plain').classList.toggle('hidden', !wasXR);
      resume.classList.remove('hidden');
      $('btn-resume-plain').onclick = () => { resume.classList.add('hidden'); if (phase === 'waiting') { ready = true; tapped = true; waitForPlayer(); } };
      $('btn-resume').onclick = async () => {
        resume.classList.add('hidden'); Sound.unlock();
        if (!wasXR) return AR.revive();
        if (phase === 'met') { status('Tražim pod…'); toast('Usmeri telefon u pod ispred sebe, da duh stane.'); if (!await AR.retry() && live()) toast(AR.why); }
        else $('btn-ar').onclick();
      };
    };
    AR.open(station, { onFound: found, onBreak, onStatus: t => { if (phase === 'search') status(t); } });
  }

  function closeScanner() { scanning = false; document.body.append($('toast')); Ghost.dismiss(); AR.close(); showMap(); }

  /* Poziv je prihvaćen: na mapi duhovi odlete na svoje stanice */
  function accepted() {
    flying = true;
    closeScanner();
    GameMap.flyGhosts(() => {
      flying = false; state.prologue = true; save();
      render();
      brief();
    });
  }

  function solved(station) {
    if (station !== current()) return;
    if (state.test) state.tested = true;   // i jedna simulirana stanica čini vaučer probnim
    state.solved++;
    if (!current()) state.voucher = Voucher.create(state.tested);
    save();
    closeScanner();
    if (!current()) showVoucher();
    else { GameMap.fit(); toast(`Vraćeno ${CONFIG.secondsPerStation} sekundi, imaš ${seconds()} od ${WHOLE}.`); brief(); }
  }

  function showVoucher() { screen('voucher'); $('btn-certificate').onclick = () => Certificate.share(WHOLE, bonus()); Voucher.show(state.voucher, v => { state.voucher = v; save(); }); }

  function reset() {
    Object.assign(state, { solved: 0, voucher: null, tested: false, extras: {}, prologue: !CONFIG.prologue.enabled }); save();
    render(); GameMap.setSimulated(true);
  }
  /* Test Mode: kao da si upravo stigla na tačku i (-1 je prolog). Ide istim putem kao pravi dolazak. */
  function jumpTo(i) {
    if (flying || walking || scanning) return;
    $('test-stops').open = false;
    if (visiting) { Ghost.dismiss(); visiting = false; }
    Object.assign(state, { solved: Math.max(i, 0), voucher: null, tested: true, prologue: i >= 0 }); save();
    render(); GameMap.setSimulated(true);
    if (i < 0) return arrive();
    Human.load(STATIONS[i].ghost.portrait).catch(() => {});
    walking = true;
    GameMap.walkTo(STATIONS[i], () => { walking = false; update(); arrive(); });
  }
  function listStops() {
    [CONFIG.prologue, ...STATIONS].forEach((s, n) => {
      const li = document.createElement('li'), text = document.createElement('span'), who = document.createElement('small'), b = document.createElement('button');
      text.textContent = n ? `${n}. ${s.name}` : 'Početak u Škripi'; who.textContent = s.ghost.name; text.append(who);
      b.textContent = 'Stigla sam ovde'; b.setAttribute('aria-label', `Stigla sam ovde: ${text.firstChild.textContent}`); b.onclick = () => jumpTo(n - 1);
      li.append(text, b); $('test-list').append(li);
    });
  }
  /* Isključi simulaciju i pusti prolog na pravoj GPS lokaciji */
  function prologueHere() {
    Object.assign(state, { solved: 0, voucher: null, tested: false, extras: {}, prologue: false });
    setTest(false);
  }

  /* ---------- Provera telefona ----------
     Samo obaveštava: igra može dalje i kad nešto ne radi. */
  async function checkPhone() {
    screen('check');
    const list = $('check-list'); list.innerHTML = '';
    const row = (name, busy) => {
      const li = document.createElement('li'), b = document.createElement('b'), p = document.createElement('span');
      b.textContent = name; p.textContent = busy; li.append(b, p); list.append(li);
      return (state, text) => { li.className = state; p.textContent = text; };
    };
    const net = row('Internet', 'Proveravam…'), place = row('Lokacija', 'Dozvoli kad telefon pita…'), cam = row('Kamera', 'Čeka na red…'), ar = row('AR prostor', 'Proveravam…');
    fetch('index.html', { cache: 'no-store', method: 'HEAD' }).then(r => net(r.ok ? 'ok' : 'warn', r.ok ? 'Radi.' : 'Slab signal.'), () => net('bad', 'Nema veze. Uključi mobilne podatke, trebaće ti celim putem.'));
    // AR sme da se otvori samo na dodir, zato ima svoje dugme. Ovde se vidi i zašto ne radi.
    const probe = $('btn-check-ar'), go = $('btn-check-done');
    // Dok AR nije uključen, glavno dugme je ono za AR
    const offer = on => { probe.classList.toggle('hidden', !on); go.className = on ? 'btn-ghost w-full mt-3' : 'btn-main mt-6'; go.textContent = on ? 'Nastavi bez AR-a' : 'Sve jasno, idemo'; };
    offer(false);
    AR.detect().then(ok => {
      if (AR.faulty) { ar('ok', 'Mirni način. Ovaj model u AR-u pogrešno meri hodanje, pa duh drži pravac i raste kad koračaš ka njemu.'); return offer(false); }
      ar('warn', ok ? 'Telefon ga podržava. Pritisni „Uključi AR“, da duhovi stoje u mestu.' : 'Ovaj pregledač ga ne nudi. Otvori igru u Chrome-u i instaliraj „Google Play Services for AR“. Bez njega duhovi šetaju po ekranu.');
      offer(ok);
    });
    probe.onclick = async () => {
      probe.disabled = true;
      const problem = await AR.tryXR();
      probe.disabled = false;
      ar(problem ? 'bad' : 'ok', problem || 'Radi, duhovi stoje u mestu.');
      offer(!!problem);
    };
    navigator.getBattery?.().then(b => {
      const n = Math.round(b.level * 100);
      row('Baterija', '')(n >= 40 || b.charging ? 'ok' : 'warn', n >= 40 || b.charging ? `${n} %, dovoljno.` : `${n} %. Dopuni je dok ste u pubu ili ponesi punjač.`);
    }).catch(() => {});
    // Jedna dozvola za drugom, da se prozori ne preklope
    await new Promise(done => {
      if (!navigator.geolocation) { place('bad', 'Ovaj pregledač nema lokaciju.'); return done(); }
      navigator.geolocation.getCurrentPosition(p => { const m = Math.round(p.coords.accuracy); place(m <= 60 ? 'ok' : 'warn', m <= 60 ? `Radi, tačnost oko ${m} m.` : `Tačnost je oko ${m} m. Napolju će biti bolje.`); done(); },
        e => { e.code === 1 ? place('bad', 'Blokirana je. Dozvoli je u podešavanjima pregledača.') : place('warn', 'Unutra je slab signal. Napolju će biti bolje.'); done(); }, { enableHighAccuracy: true, timeout: 12000 });
    });
    cam('', 'Dozvoli kad telefon pita…');
    try { (await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' } } })).getTracks().forEach(t => t.stop()); cam('ok', 'Radi.'); }
    catch (e) { cam('bad', e.name === 'NotAllowedError' ? 'Blokirana je. Dozvoli je u podešavanjima pregledača.' : 'Nije dostupna. Duhovi dolaze i bez nje.'); }
  }

  /* ---------- Start ---------- */
  function warnings() {
    const w = location.protocol === 'file:' ? 'Igra je otvorena kao običan fajl, pa mapa i kamera neće raditi. Pokreni je preko Live Servera (vidi README).'
      : !window.isSecureContext ? 'Ova adresa nije HTTPS, pa pregledač blokira kameru i GPS. Koristi HTTPS tunel (vidi README).' : '';
    $('env-warning').textContent = w;
    $('env-warning').classList.toggle('hidden', !w);
  }

  function init() {
    warnings();
    Voucher.init();
    $('progress').innerHTML = '<i></i>'.repeat(STATIONS.length);
    $('progress').setAttribute('aria-valuemax', STATIONS.length);
    $('btn-start').onclick = () => {
      Sound.unlock(); Motion.start();
      AR.preload();
      state.phoneOk ? play() : checkPhone();
    };
    const play = () => {
      showMap();
      state.test ? GameMap.setSimulated(true) : GameMap.startGps();
      if (state.voucher) showVoucher();
    };
    $('btn-check-done').onclick = () => { state.phoneOk = true; save(); play(); };
    const team = [...$('team').querySelectorAll('button')];
    const pick = n => { state.team = n; save(); team.forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n)); $('team-note').textContent = n === 1 ? 'Sve uloge su tvoje.' : `Jedan telefon za sve. Dogovorite se ko je igrač 1${n === 2 ? ' i 2' : n === 3 ? ', 2 i 3' : ', 2, 3 i 4'}, uloge se menjaju na svakoj stanici.`; };
    team.forEach((b, i) => { b.onclick = () => pick(i + 1); });
    pick(state.team);
    $('crew').value = state.crew; $('crew').oninput = e => { state.crew = e.target.value.trim().replace(/\s+/g, ' ').slice(0, 24); save(); };
    $('btn-test').onclick = () => setTest(!state.test);
    $('btn-skip').onclick = () => {
      if (flying || visiting) return;
      if (!state.prologue) { state.prologue = true; save(); render(); GameMap.fit(); return; }
      if (current() && !walking) { state.tested = true; solved(current()); }
    };
    listStops();
    $('btn-reset').onclick = () => { if (!flying && !visiting) reset(); };
    $('btn-prologue').onclick = () => { if (!flying && !visiting) prologueHere(); };
    $('btn-sign').onclick = () => { const e = pending().find(e => e.lat); if (e && !walking && !visiting) GameMap.walkTo(e, update); };
    $('btn-locate').onclick = () => GameMap.centerOnMe();
    $('btn-scan').onclick = () => current() ? arrive() : showVoucher();
    $('btn-here').onclick = arrive;
    $('btn-recenter').onclick = AR.recenter;
    $('btn-close-scan').onclick = closeScanner;
    $('btn-back-map').onclick = showMap;
    if (state.solved) $('btn-start').textContent = 'Nastavi potragu';
  }

  document.addEventListener('DOMContentLoaded', init);
  return { toast, get testing() { return state.test; }, get crew() { return state.crew; }, get team() { return state.team; } };
})();
