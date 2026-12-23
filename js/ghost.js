/* Dijalog sa duhom i zagonetke. */
const Ghost = (() => {
  const $ = id => document.getElementById(id);
  // Portret: isti veo i oči kao 3D duh, plus rekvizit lika
  const PROPS = {
    watchmaker: '<circle cx="47" cy="49" r="8" fill="#0d1a1d"/><path d="M47 43v6h3"/><circle cx="35.2" cy="26" r="4.6"/>',
    printer: '<path d="M18 17l14-12 14 12z" fill="#0d1a1d"/><circle cx="28.4" cy="26" r="4"/><circle cx="35.8" cy="26" r="4"/>',
    tilemaker: '<path d="M22 20h20"/><circle cx="35.2" cy="26" r="4.8"/><path d="M48 40l6 3.5v7L48 54l-6-3.5v-7z" fill="#0d1a1d"/>',
    postman: '<path d="M21 17c0-7 4-10 11-10s11 3 11 10z" fill="#0d1a1d"/><path d="M19 18h26"/><circle cx="35.2" cy="26" r="4.4"/>',
    engineer: '<path d="M21 17h22"/><rect x="22.5" y="12" width="8.5" height="8" rx="3" fill="#0d1a1d"/><rect x="33" y="12" width="8.5" height="8" rx="3" fill="#0d1a1d"/>',
    inspector: '<path d="M20 18l3-9h18l3 9z" fill="#0d1a1d"/><path d="M16 18h32"/><rect x="41" y="41" width="13" height="16" rx="1.5" fill="#0d1a1d"/><path d="M44 46h7M44 50h7M44 54h4"/>',
    diva: '<path d="M22 34c-5 0-7-4-5-7-4-2-3-8 1-9 0-5 5-8 9-6 3-4 8-4 11 0 4-2 9 1 9 6 4 1 5 7 1 9 2 3 0 7-5 7"/><path d="M29.5 32.5h5" stroke="#ff5c8a"/>',
    floorboard: '<path d="M21 34c-3-14 2-24 11-24s14 10 11 24"/><path d="M28 40l4-2 4 2"/><path d="M8 56h48M8 61h48M26 56v5M44 56v5"/>'
  };
  // Likovi koji nisu ljudi imaju ceo svoj crtež
  const WHOLE = {
    pigeon: '<path d="M10 44c6 2 10-2 13-8 3-7 6-10 10-11-1-7 3-12 9-12 5 0 8 3 9 7l6 3-6 3c0 10-3 22-16 26-9 3-19 0-25-8z" fill="#1c4a63"/><path d="M24 40c6 3 12 1 16-5M32 53l-1 7M39 51l1 8"/><circle cx="44" cy="20" r="2.4" fill="#fff" stroke="none"/>',
    sign: '<circle cx="32" cy="32" r="25" fill="#0d1a1d"/><circle cx="32" cy="32" r="2.5" fill="currentColor"/><path d="M32 11v5M32 48v5M11 32h5M48 32h5M42.5 13.8l-2 3.5M21.5 13.8l2 3.5M42.5 50.2l-2-3.5M21.5 50.2l2-3.5M50.2 21.5l-3.5 2M13.8 21.5l3.5 2M50.2 42.5l-3.5-2M13.8 42.5l3.5-2"/>'
  };
  const portrait = who => WHOLE[who.ghost.portrait] ? `<svg viewBox="0 0 64 64" fill="none" style="color:${who.color}"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${WHOLE[who.ghost.portrait]}</g></svg>`
    : body(who);
  const body = who => `<svg viewBox="0 0 64 64" fill="none" style="color:${who.color}">
    <path d="M32 12c-9 0-12 8-13 17-1 11-6 18-10 28 5-2 7 3 11 1 4-2 6 3 12 2 6 1 8-4 12-2 4 2 6-3 11-1-4-10-9-17-10-28-1-9-4-17-13-17z" fill="#1c4a63" stroke="#c4ecff" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M23 34c-1 9-4 14-6 20M41 34c1 9 4 14 6 20M32 42v14" stroke="#c4ecff" stroke-opacity=".45"/>
    <ellipse cx="32" cy="27" rx="7.5" ry="9.5" fill="#061722"/>
    <g fill="#4fd8ff" fill-opacity=".45"><circle cx="28.8" cy="26" r="3.2"/><circle cx="35.2" cy="26" r="3.2"/></g>
    <g fill="#fff"><circle cx="28.8" cy="26" r="1.4"/><circle cx="35.2" cy="26" r="1.4"/></g>
    <g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${PROPS[who.ghost.portrait] || ''}</g></svg>`;

  /* Ko trenutno govori: ime, uloga, portret, boja */
  function introduce(who) {
    $('ghost-name').textContent = who.ghost.name;
    $('ghost-role').textContent = who.ghost.role;
    $('ghost-portrait').innerHTML = portrait(who);
    document.documentElement.style.setProperty('--accent', who.color);
    $('ghost-sheet').classList.remove('hidden');
  }

  /* Prolog: vodič zove igrača, duhovi se pojave, pa se raziđu. */
  function prologue(p, stations, onAccepted) {
    introduce(p);
    stations = stations.filter(s => !s.guide && !s.finale);   // vodič je već tu, a Baba Škripa se samo čuje
    speak(p.intro, () => { AR.summon(stations); Sound.found(); roll(0); });

    function roll(i) {
      if (i === stations.length) {
        AR.focus(-1); introduce(p); Sound.creak(); navigator.vibrate?.([40, 50, 90]);
        return speak([p.creak, p.order], () => { AR.scatter(); Sound.right(); invite(); });
      }
      AR.focus(i); introduce(stations[i]);
      speak([stations[i].prologueLine], () => roll(i + 1));
    }
    function invite() {
      $('ghost-body').innerHTML = `<p class="ghost-line"></p>
        <div class="grid grid-cols-2 gap-3 mt-3"><button class="btn-ghost">Imam li izbora?</button><button class="btn-main">Prihvatam</button></div>`;
      const line = $('ghost-body').querySelector('.ghost-line'), doubt = $('ghost-body').querySelector('.btn-ghost');
      line.textContent = p.invite;
      doubt.onclick = () => { line.textContent = p.refusal; doubt.textContent = 'Dobro, dobro'; doubt.onclick = onAccepted; };
      $('ghost-body').querySelector('.btn-main').onclick = onAccepted;
    }
  }

  /* Prikaži duha, pusti replike, pa zadatke redom. onSolved se zove kad je stanica rešena. */
  function meet(station, onSolved) {
    introduce(station);
    speak(station.intro, () => run(station.steps, () =>
      station.outro ? (introduce(station), speak([station.outro], onSolved, 'Zatvori procep')) : onSolved()));
  }
  function run(steps, done, i = 0) {
    stopActs();
    const s = steps[i];
    s ? ACTS[s.type](s, () => run(steps, done, i + 1)) : done();
  }

  /* Dodatak usput: isti dijalog, ali preko mape i bez kamere */
  function visit(extra, done) {
    $('screen-map').append($('ghost-sheet'));
    introduce(extra);
    run(extra.steps, () => { dismiss(); done(); });
  }
  /* Kratka poruka preko mape: pre polaska i na mestu */
  function note(title, role, portraitOf, lines, label, done, roles = []) {
    $('screen-map').append($('ghost-sheet'));
    introduce({ color: portraitOf.color, ghost: { ...portraitOf.ghost, name: title, role } });
    $('ghost-body').innerHTML = `${lines.map(() => '<p class="ghost-line mb-2" style="min-height:0"></p>').join('')}${roles.length ? '<ul class="roles"></ul>' : ''}<button class="btn-main mt-2"></button>`;
    roles.forEach(([who, role, job]) => {
      const li = document.createElement('li'), b = document.createElement('b'), i = document.createElement('i');
      i.textContent = who; b.textContent = role; li.append(i, b, ` ${job}`); $('ghost-body').querySelector('.roles').append(li);
    });
    $('ghost-body').querySelectorAll('.ghost-line').forEach((p, i) => { p.textContent = lines[i]; });
    const button = $('ghost-body').querySelector('button');
    button.textContent = label; button.onclick = () => { dismiss(); done(); };
  }
  const talk = (p, next) => speak(p.lines, next, p.last);

  function speak(lines, done, lastLabel = 'Dalje', i = 0) {
    const last = i === lines.length - 1;
    $('ghost-body').innerHTML = `<p class="ghost-line"></p><button class="btn-main mt-3">${last ? lastLabel : 'Dalje'}</button>`;
    $('ghost-body').querySelector('.ghost-line').textContent = lines[i];
    $('ghost-body').querySelector('button').onclick = () => last ? done() : speak(lines, done, lastLabel, i + 1);
  }

  /* Drugi put do rešenja: golub postavi pitanje za net ili AI. Tačan odgovor važi isto kao rešena zagonetka. */
  function web(p, next) {
    const c = CONFIG.pigeon;
    code({ type: 'code', ...p.web, question: `${c.webLead} ${p.web.question}`, wrong: c.webWrong, back: () => code(p, next) }, () => speak([c.webDone], next));
  }

  /* Golub doušnik: prvi savet je uvrnut, svaki sledeći jasan. Vraća funkciju koja ga pita. */
  let introduced = false;
  function pigeon(p, reply, extra = '') {
    let asked = 0;
    return () => {
      const { name, intro, plain } = CONFIG.pigeon, first = p.pigeon && !asked++;
      const words = (introduced ? '' : intro + ' ') + (first ? p.pigeon : `${plain} ${p.hint}`) + (App.testing ? extra : '');
      introduced = true; Sound.coo();
      reply.innerHTML = `<span class="pigeon">${portrait({ color: 'var(--accent)', ghost: { portrait: 'pigeon' } })}<span></span></span>`;
      reply.querySelector('.pigeon > span').textContent = `${name}: ${words}`;
      reply.scrollIntoView({ block: 'nearest' });
    };
  }

  /* Upiši broj; kod vrste evp prvo treba uhvatiti šapat */
  function code(p, next) {
    const body = $('ghost-body');
    body.innerHTML = `${p.type === 'evp' ? evpMarkup() : ''}
      <p class="ghost-line mt-3" style="min-height:0"></p>
      <form class="mt-3" autocomplete="off">
        <input class="code-input" inputmode="none" maxlength="${p.answer.length}" aria-label="Šifra">
        <p class="ghost-reply" aria-live="polite"></p>
        <div class="keypad">${[1, 2, 3, 4, 5, '⌫', 6, 7, 8, 9, 0, '?'].map(k => `<button type="button" data-key="${k}"${k === '⌫' ? ' aria-label="Obriši"' : k === '?' ? ' aria-label="Pomoć"' : ''}>${k}</button>`).join('')}</div>
        <button class="btn-main mt-2">Proveri šifru</button>${p.giveUp ? '<button type="button" class="btn-ghost mt-2" data-give-up></button>' : ''}
      </form>`;
    const input = body.querySelector('.code-input'), reply = body.querySelector('.ghost-reply');
    body.querySelector('.ghost-line').textContent = p.question;
    input.placeholder = '•'.repeat(p.answer.length);
    input.oninput = () => { input.value = input.value.replace(/\D/g, ''); input.classList.remove('bad'); };
    let misses = 0, asked = false;
    const ask = pigeon(p, reply, ` (Test: ${p.answer})`);
    // Sopstvena tastatura: sistemska bi prekrila duha i ne radi pouzdano u ARCore prikazu
    body.querySelector('.keypad').onclick = e => {
      const key = e.target.dataset.key;
      if (!key) return;
      if (key === '?') { asked = true; ask(); return; }
      if (input.classList.contains('bad')) { input.value = ''; input.classList.remove('bad'); }
      input.value = key === '⌫' ? input.value.slice(0, -1) : (input.value + key).slice(0, p.answer.length);
    };
    // Otvaranje pretrage ne gubi zagonetku: ostaje otvorena dok se igrač ne vrati
    if (p.web || p.back) {
      const b = document.createElement('button');
      b.className = 'ask'; b.textContent = p.back ? 'Nazad na zagonetku' : CONFIG.pigeon.webButton;
      b.onclick = () => { Sound.silence(); p.back ? p.back() : (Sound.coo(), web(p, next)); };
      body.append(b);
    }
    if (p.type === 'evp') evp(p, body);

    const quit = body.querySelector('[data-give-up]');
    if (quit) { quit.textContent = p.giveUp.label; quit.onclick = () => { Sound.silence(); speak([p.giveUp.text], next); }; }

    body.querySelector('form').onsubmit = e => {
      e.preventDefault();
      if (input.value === p.answer) {
        Sound.silence(); Sound.right(); input.blur();
        next();
      } else if (!input.value) {
        reply.textContent = 'Prazno polje. Hrabro, ali netačno.';
      } else {
        Sound.wrong();
        reply.textContent = p.wrong[misses++ % p.wrong.length] + (misses > 1 && !asked ? ' ' + CONFIG.pigeon.nudge : '');
        input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad');
      }
    };
    $('ghost-sheet').scrollTop = 0;
  }

  function askButton(body, ask) {
    const b = document.createElement('button');
    b.className = 'ask'; b.textContent = 'Pitaj goluba'; b.onclick = ask;
    body.append(b);
  }

  /* ---------- Izbor odgovora. points: pogrešan odgovor skida životni poen (samo šala, ne gubi se igra) ---------- */
  function choose(p, next, round = 0, points = p.points) {
    const body = $('ghost-body'), r = p.rounds[round];
    if (!r) return next();
    body.innerHTML = `${p.points ? '<p class="text-sm text-mist mb-1"></p>' : ''}<p class="ghost-line" style="min-height:0"></p><p class="ghost-reply" aria-live="polite"></p>
      <div class="grid gap-2 mt-2">${r.options.map((_, i) => `<button class="btn-ghost" data-i="${i}"></button>`).join('')}</div>`;
    body.querySelector('.ghost-line').textContent = r.question;
    const score = () => { if (p.points) body.firstElementChild.textContent = points > 0 ? `Životni poeni: ${points}` : 'Životni poeni: 0. Ne brini, i duhovi igraju sa nulom.'; };
    score();
    const reply = body.querySelector('.ghost-reply'), buttons = [...body.querySelectorAll('[data-i]')];
    if (r.pigeon) askButton(body, pigeon(r, reply));
    buttons.forEach((b, i) => {
      const option = r.options[i];
      b.textContent = option.text;
      b.onclick = () => {
        reply.textContent = option.reply;
        if (!option.right) { Sound.wrong(); b.disabled = true; points = Math.max(0, points - 1); score(); return; }
        Sound.right();
        const go = document.createElement('button');
        go.className = 'btn-main'; go.textContent = 'Dalje';
        go.onclick = () => choose(p, next, round + 1, points);
        body.querySelector('.ask')?.remove();
        b.parentElement.replaceChildren(go);
      };
    });
    $('ghost-sheet').scrollTop = 0;
  }

  /* Tekst + traka napretka + dugme: aplauz, uspravljanje telefona i mirovanje */
  function gauge(text, label) {
    $('ghost-body').innerHTML = '<p class="ghost-line" style="min-height:2.7em" aria-live="polite"></p><div class="evp-meter mt-3"><i></i></div><button class="btn-main mt-3"></button>';
    const [line, meter, button] = $('ghost-body').children;
    line.textContent = text; button.textContent = label;
    return { line, button, fill: k => { meter.firstElementChild.style.width = Math.min(1, k) * 100 + '%'; } };
  }
  function applause(p, next) {
    const g = gauge(p.text, 'Aplaudiraj');
    let n = 0;
    g.button.onclick = () => {
      n++; Sound.clap(); navigator.vibrate?.(25); g.fill(n / p.claps);
      if (n === Math.ceil(p.claps * 0.35)) g.line.textContent = p.early;
      if (n === Math.ceil(p.claps * 0.75)) g.line.textContent = p.late;
      if (n >= p.claps) { Sound.right(); next(); }
    };
  }

  /* Zadaci koji prate pokret telefona proveravaju ga deset puta u sekundi */
  let ticker = null;
  const stopActs = () => { clearInterval(ticker); ticker = null; };
  const every = fn => { stopActs(); let last = performance.now(); ticker = setInterval(() => { const now = performance.now(); fn((now - last) / 1000); last = now; }, 100); };

  /* Telefon uperen naviše i uspravan, dve sekunde. Bez senzora: dugme. */
  function level(p, next) {
    const g = gauge(p.text, 'Gledam u vrh tornja');
    const done = () => { stopActs(); Sound.right(); navigator.vibrate?.(120); next(); };
    g.button.onclick = done;
    if (!Motion.pose()) return;
    g.button.className = 'btn-ghost mt-3'; g.button.textContent = 'Ne ide, preskoči';
    let held = 0;
    every(dt => {
      const pose = Motion.pose(), up = pose.up > 20, straight = Math.abs(pose.roll) < 9;
      held = up && straight ? held + dt : Math.max(0, held - dt * 2);
      g.line.textContent = !up ? p.text : straight ? p.good : p.crooked;
      g.fill(held / 2);
      if (held >= 2) done();
    });
  }

  /* Stoj mirno. Meri se pokret telefona, ne zvuk, pa radi i u bučnom pubu. */
  function still(p, next) {
    const g = gauge(p.text, p.button || 'Stojim mirno');
    let slips = 0;
    // Izlaz za one kojima ne ide: odmah ako ga zadatak nudi, inače posle tri greške
    const offer = ({ label, text }) => {
      if (g.out) return;
      g.out = document.createElement('button'); g.out.className = 'btn-ghost mt-2'; g.out.textContent = label;
      g.out.onclick = () => { stopActs(); speak([text], next); };
      $('ghost-body').append(g.out);
    };
    if (p.skip) offer(p.skip);
    if (p.pigeon) askButton($('ghost-body'), pigeon(p, g.line));
    g.button.onclick = () => {
      g.button.classList.add('hidden'); Motion.jolted();
      let quiet = -0.8;   // kratak predah, da se ruka smiri posle klika
      every(dt => {
        const moved = Motion.jolted();
        if (moved && quiet > 0) { Sound.creak(); navigator.vibrate?.(60); g.line.textContent = p.creak[slips++ % p.creak.length]; quiet = -1.2; if (slips >= 3) offer({ label: 'Ne ide mi, preskoči', text: 'Dobro, sinko, vidim da se trudiš. Računa se.' }); }
        else quiet += dt;
        g.fill(Math.max(0, quiet) / p.seconds);
        if (quiet >= p.seconds) { stopActs(); Sound.right(); speak([p.done], next); }
      });
    };
  }

  function guest(p, next) { introduce(p); AR.guest(p); Sound.found(); speak(p.lines, next); }

  function anecdote(p, next) {
    if (p.lines.length) return speak(p.lines, next);
    App.testing ? speak(['[Test: ovde će Baba Škripa ispričati anegdotu iz puba. Upisuje se u config.js, kod reči ANEGDOTA.]'], next) : next();
  }

  /* Pod se otvori, izađu svi duhovi sa rute i nazdrave */
  function party(p, next) {
    AR.party(CONFIG.stations.filter(s => !s.finale)); Sound.creak(); Sound.win();
    speak([p.text], () => { Sound.clink(); navigator.vibrate?.([40, 60, 40]); speak([p.cheers], next, 'Preuzmi vaučer'); }, 'Nazdravi');
  }

  /* ---------- EVP diktafon ---------- */
  const evpMarkup = () => `<div class="evp">
      <div class="flex justify-between font-semibold"><label for="evp-dial">EVP diktafon</label><output id="evp-freq" class="tabular-nums"></output></div>
      <input id="evp-dial" type="range" min="88" max="108" step="0.1" value="90">
      <div class="evp-meter"><i></i></div>
      <p class="evp-text mt-3"></p>
      <button type="button" class="btn-ghost mt-2" disabled>Nađi frekvenciju</button>
    </div>`;

  function evp(p, body) {
    const dial = body.querySelector('#evp-dial'), text = body.querySelector('.evp-text'), play = body.querySelector('.evp .btn-ghost');
    // Svako slovo ima svoj stalni "prag šuma", pa se titl čisti postepeno i ne treperi nasumično.
    const threshold = [...p.message].map((_, i) => (Math.sin(i * 127.1 + 11.7) * 43758.5453 % 1 + 1) % 1);
    const tune = () => {
      const f = Number(dial.value), off = Math.abs(f - p.frequency);
      const locked = off <= 0.35, clarity = locked ? 1 : Math.max(0, 0.72 - off / 7);
      body.querySelector('#evp-freq').textContent = f.toFixed(1).replace('.', ',') + ' MHz';
      body.querySelector('.evp-meter i').style.width = clarity * 100 + '%';
      text.textContent = [...p.message].map((ch, i) => ch === ' ' || threshold[i] < clarity ? ch : '░▒'[i % 2]).join('');
      play.disabled = !locked;
      play.textContent = locked ? 'Pusti šapat' : 'Nađi frekvenciju';
      Sound.setNoise(1 - clarity);
    };
    dial.oninput = tune;
    play.onclick = () => { if (!Sound.whisper(p.message)) App.toast('Telefon nema srpski glas, pa duh samo zavija. Čitaj titl.'); };
    Sound.startNoise();
    tune();
  }

  const ACTS = { talk, choose, code, evp: code, level, guest, applause, still, anecdote, party };

  function dismiss() { stopActs(); Sound.silence(); $('ghost-sheet').classList.add('hidden'); $('ghost-body').innerHTML = ''; $('screen-scan').append($('ghost-sheet')); }
  return { meet, prologue, visit, note, portrait, dismiss };
})();
