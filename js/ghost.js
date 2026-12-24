/* Dijalog sa duhom i zagonetke. */
const Ghost = (() => {
  const $ = id => document.getElementById(id);
  // Likovi koji nisu ljudi imaju ceo svoj crtež
  const WHOLE = {
    pigeon: '<path d="M10 44c6 2 10-2 13-8 3-7 6-10 10-11-1-7 3-12 9-12 5 0 8 3 9 7l6 3-6 3c0 10-3 22-16 26-9 3-19 0-25-8z" fill="#1c4a63"/><path d="M24 40c6 3 12 1 16-5M32 53l-1 7M39 51l1 8"/><circle cx="44" cy="20" r="2.4" fill="#fff" stroke="none"/>',
    sign: '<circle cx="32" cy="32" r="25" fill="#0d1a1d"/><circle cx="32" cy="32" r="2.5" fill="currentColor"/><path d="M32 11v5M32 48v5M11 32h5M48 32h5M42.5 13.8l-2 3.5M21.5 13.8l2 3.5M42.5 50.2l-2-3.5M21.5 50.2l2-3.5M50.2 21.5l-3.5 2M13.8 21.5l3.5 2M50.2 42.5l-3.5-2M13.8 42.5l3.5-2"/>'
  };
  // Ljudi imaju sličicu svog 3D lika
  const portrait = ({ color, ghost }) => WHOLE[ghost.portrait] ? `<svg viewBox="0 0 64 64" fill="none" style="color:${color}"><g stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${WHOLE[ghost.portrait]}</g></svg>`
    : `<img src="assets/ghosts/lice-${ghost.portrait}.webp?v=397b39920e" alt="" width="144" height="144" style="border-color:${color}">`;

  /* Ko trenutno govori: ime, uloga, portret, boja */
  function introduce(who) {
    $('ghost-name').textContent = who.ghost.name;
    $('ghost-role').textContent = who.ghost.role;
    $('ghost-portrait').innerHTML = portrait(who);
    document.documentElement.style.setProperty('--accent', who.color);
    $('ghost-sheet').classList.remove('hidden');
    AR.speaker(who.ghost.name);
  }

  /* Prolog: vodič zove igrača, duhovi se pojave, pa se raziđu. */
  function prologue(p, stations, onAccepted) {
    introduce(p);
    stations = stations.filter(s => !s.guide && !s.finale);   // vodič je već tu, a Baba Škripa se samo čuje
    const { freeze } = p, rest = () => {
      const pace = AR.summon(stations); if (!pace) return roll(0);
      stage(p.arrival);   // panel se skloni dok se duhovi jedan po jedan skupljaju iz magle
      stations.forEach((_, i) => later(i * pace.gap + 250, () => { Sound.tone([98, 110, 131, 147, 165][i % 5], 0, 2.2, 'sine', 0.2); Sound.tone([392, 440, 523, 587, 659][i % 5], 0.7, 1.4, 'triangle', 0.05); navigator.vibrate?.(20); }));
      later((stations.length - 1) * pace.gap + pace.each + 500, () => { unstage(); roll(0); });
    };
    const tell = lines => speak(lines, rest);
    if (freeze) speak([...p.intro.slice(0, freeze.after), freeze.text], () => stopTime(freeze, () => tell([freeze.done, ...p.intro.slice(freeze.after)])), freeze.button);
    else tell(p.intro);


    function roll(i) {
      if (i === stations.length) {
        introduce(p); Sound.creak(); navigator.vibrate?.([40, 50, 90]);
        return speak([p.creak, p.order], () => { AR.scatter(); Sound.right(); invite(); });
      }
      introduce(stations[i]);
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

  /* ---------- Scena bez dijaloga: panel se skloni, ostane jedan natpis ---------- */
  let timers = [], curtain = null;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  function stage(text) {
    curtain?.remove(); curtain = document.createElement('p'); curtain.className = 'curtain'; curtain.textContent = text; curtain.setAttribute('role', 'status');
    $('screen-scan').append(curtain); $('ghost-sheet').classList.add('away');
    $('ghost-body').querySelectorAll('button').forEach(b => { b.disabled = true; });   // brz dvostruki dodir ne sme da pokrene scenu dvaput
  }
  function unstage() { curtain?.remove(); curtain = null; $('ghost-sheet').classList.remove('away'); }
  function cut() { timers.forEach(clearTimeout); timers = []; unstage(); AR.freeze(false); }

  /* Teodor klikne sat i vreme stane: sve stoji osim duha */
  function stopTime(p, next) {
    stage('');
    [0, 500, 1000].forEach((ms, i) => later(ms, () => { Sound.tick(i % 2 === 0); navigator.vibrate?.(15); }));
    later(1700, () => { Sound.tick(true, true); navigator.vibrate?.(180); AR.freeze(true); stage(p.caption); });
    const end = 1700 + p.seconds * 1000;
    later(end, () => { AR.freeze(false); curtain.textContent = ''; Sound.right(); });
    for (let i = 0; i < 6; i++) later(end + i * 90, () => Sound.tick(i % 2 === 0));   // kazaljke jure da stignu
    later(end + 900, () => { unstage(); next(); });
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
    if (!s) return done();
    const next = () => run(steps, done, i + 1);
    s.enabled === false ? next() : ACTS[s.type](s, next);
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
    code({ type: 'code', ...p.web, question: `${c.webLead} ${p.web.question}`, wrong: c.webWrong, back: () => code(p, next) }, () => speak([c.webDone], () => glow(p, next, true)));
  }

  /* Posle rešene reči jedno slovo ostane da svetli. Čemu služi, sazna se tek u Škripi. */
  const letter = station => { const s = station.steps.find(s => s.letter >= 0); return s ? s.answer[s.letter] : ''; };
  function glow(p, next, hidden = false) {
    if (!(p.letter >= 0)) return next();
    $('ghost-body').innerHTML = '<p class="glow" aria-hidden="true"></p><p class="ghost-line text-center" style="min-height:0"></p><button class="btn-main mt-3">Dalje</button>';
    const [word, line, button] = $('ghost-body').children;
    word.append(...[...p.answer].map((ch, i) => { const b = document.createElement(i === p.letter ? 'b' : 'span'); b.textContent = i === p.letter || !hidden ? ch : '·'; return b; }));
    line.textContent = `Slovo ${p.answer[p.letter]} ne prestaje da svetli.`;
    button.onclick = next;
  }

  /* Telefon prelazi u druge ruke; za jednog igrača se preskače */
  function swap(p, next) {
    if (App.team < 2) return next();
    navigator.vibrate?.(60);
    speak([p.line], () => { if (!AR.tracking) AR.recenter(); speak([p.done], next); }, p.button);   // novi igrač gleda na drugu stranu
  }

  /* Poređenje reči: bez kvačica, razmaka i razlike između ćirilice i latinice */
  const CYRILLIC = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'dj', е: 'e', ж: 'z', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm', н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'c', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'c', џ: 'dz', ш: 's' };
  const plain = text => [...text.toLowerCase()].map(c => CYRILLIC[c] ?? c).join('').replace(/đ/g, 'dj').normalize('NFD').replace(/[^a-z0-9]/g, '');

  /* Golub doušnik: prvi savet je uvrnut, drugi jasan, a treći je rešenje. Vraća funkciju koja ga pita. */
  let introduced = false;
  function pigeon(p, reply, extra = '') {
    let asked = 0;
    return () => {
      const c = CONFIG.pigeon, { name, intro } = c, step = asked++ + (p.pigeon ? 0 : 1);
      const words = (introduced ? '' : intro + ' ') + (step === 0 ? p.pigeon : step > 1 && p.answer ? `${c.reveal} ${p.answer}.` : `${c.plain} ${p.hint}`) + (App.testing ? extra : '');
      introduced = true; Sound.coo();
      reply.innerHTML = `<span class="pigeon">${portrait({ color: 'var(--accent)', ghost: { portrait: 'pigeon' } })}<span></span></span>`;
      reply.querySelector('.pigeon > span').textContent = `${name}: ${words}`;
      reply.scrollIntoView({ block: 'nearest' });
    };
  }

  /* Upiši broj ili reč (letters), ili složi reč od osvojenih slova (tiles); kod vrste evp prvo treba uhvatiti šapat */
  function code(p, next) {
    const body = $('ghost-body'), words = p.letters || p.tiles, right = [p.answer, ...(p.accept || [])].map(plain);
    const special = { '⌫': ' aria-label="Obriši"', '?': ' aria-label="Pomoć"' }, key = k => `<button type="button" data-key="${k}"${special[k] || ''}>${k}</button>`;
    const pad = p.tiles ? `<div class="keypad tiles">${CONFIG.stations.map(letter).filter(Boolean).map((l, i) => `<button type="button" data-key="${l}" data-tile="${i}">${l}</button>`).join('')}${key('⌫')}${key('?')}</div>`
      : p.letters ? `<div class="keypad letters">${['ERTZUIOP', 'ASDFGHJKL', '?CVBNM⌫'].map(row => `<div>${[...row].map(key).join('')}</div>`).join('')}</div>`
      : `<div class="keypad">${[1, 2, 3, 4, 5, '⌫', 6, 7, 8, 9, 0, '?'].map(key).join('')}</div>`;
    const limit = p.letters ? 20 : p.answer.length;
    body.innerHTML = `${p.type === 'evp' ? evpMarkup() : ''}
      <p class="ghost-line mt-3${p.question.length > 120 ? ' long' : ''}" style="min-height:0"></p>
      <form class="mt-3" autocomplete="off">
        <input class="code-input${words ? ' word' : ''}" inputmode="none" autocapitalize="characters" spellcheck="false" maxlength="${limit}" aria-label="${words ? 'Reč' : 'Šifra'}"${p.tiles ? ' readonly' : ''}>
        <p class="ghost-reply" aria-live="polite"></p>
        ${pad}
        <button class="btn-main mt-2">${words ? 'Proveri reč' : 'Proveri šifru'}</button>${p.giveUp ? '<button type="button" class="btn-ghost mt-2" data-give-up></button>' : ''}
      </form>`;
    const input = body.querySelector('.code-input'), reply = body.querySelector('.ghost-reply');
    body.querySelector('.ghost-line').textContent = p.question;
    input.placeholder = p.letters ? 'Upiši reč' : '•'.repeat(p.answer.length);
    input.oninput = () => { input.value = p.letters ? input.value.toUpperCase() : input.value.replace(/\D/g, ''); input.classList.remove('bad'); };
    let misses = 0, asked = false;
    const ask = pigeon(p, reply, ` (Test: ${p.answer})`);
    const used = [], free = () => used.splice(0).forEach(b => { b.disabled = false; });
    // Sopstvena tastatura: sistemska bi prekrila duha i ne radi pouzdano u ARCore prikazu
    body.querySelector('.keypad').onclick = e => {
      const key = e.target.dataset.key;
      if (!key) return;
      if (key === '?') { asked = true; ask(); return; }
      if (input.classList.contains('bad')) { input.value = ''; free(); input.classList.remove('bad'); if (key === '⌫') return; }
      if (p.tiles) { if (key === '⌫') { const b = used.pop(); if (b) b.disabled = false; } else { e.target.disabled = true; used.push(e.target); } }
      input.value = key === '⌫' ? input.value.slice(0, -1) : (input.value + key).slice(0, limit);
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
      const typed = plain(input.value), near = Object.keys(p.almost || {}).find(k => typed.includes(k));
      if (words ? right.some(r => typed.includes(r)) : typed === right[0]) {
        Sound.silence(); Sound.right(); input.blur();
        glow(p, next);
      } else if (!input.value) {
        reply.textContent = 'Prazno polje. Hrabro, ali netačno.';
      } else {
        Sound.wrong();
        reply.textContent = near ? p.almost[near] : p.wrong[misses++ % p.wrong.length] + (misses > 1 && !asked ? ' ' + CONFIG.pigeon.nudge : '');
        input.classList.remove('bad'); void input.offsetWidth; input.classList.add('bad');
        if (p.tiles) setTimeout(() => { if (input.classList.contains('bad')) { input.value = ''; free(); input.classList.remove('bad'); } }, 900);   // slova se sama vrate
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

  function guest(p, next) { AR.guest(p); introduce(p); Sound.found(); speak(p.lines, next); }

  /* Fotografija ekipe: js/photo.js. Slikanje uvek može da se preskoči. */
  function photo(p, next) {
    const lines = App.crew ? [`Ekipa: ${App.crew}`, ...p.card.lines] : p.card.lines;
    p = { ...p, card: { ...p.card, lines } };
    speak([p.text], () => Photo.open(p, ok => speak(ok ? p.done : [p.skipped], next)), p.button);
    Photo.prepare().catch(() => {});
  }

  function anecdote(p, next) {
    if (p.lines.length) return speak(p.lines, next);
    App.testing ? speak(['[Test: ovde će Baba Škripa ispričati anegdotu iz puba. Upisuje se u config.js, kod reči ANEGDOTA.]'], next) : next();
  }

  /* Pod se otvori, izađu svi duhovi sa rute i nazdrave */
  function party(p, next) {
    const ghosts = CONFIG.stations.filter(s => !s.finale), name = App.crew, toast = (name ? p.named : p.nameless).replace('{ime}', name);
    speak([p.warning], () => {
      stage(p.look); Sound.creak(); later(150, () => Sound.rumble()); navigator.vibrate?.([30, 120, 40, 100, 60, 300, 400]);
      later(1200, () => $('ar-stage').classList.add('quake')); later(2000, () => $('ar-stage').classList.remove('quake'));
      AR.party(ghosts, i => { Sound.tone([262, 330, 392, 494, 523][i % 5], 0, 0.9, 'triangle', 0.18); navigator.vibrate?.(25); if (!i) curtain && (curtain.textContent = p.rise); });
      later(2300 + ghosts.length * 550 + 1100, () => {
        unstage(); Sound.win();
        speak([p.text], () => {
          Sound.clink(); navigator.vibrate?.([40, 60, 40]);
          speak([toast, p.cheers], next, 'Preuzmi vaučer');
          later(500, () => Sound.whisper(toast, { rate: 0.85, pitch: 0.7 }));   // bez srpskog glasa ostaje titl
        }, 'Nazdravi');
      });
    }, p.open);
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

  const ACTS = { swap, talk, choose, code, evp: code, level, guest, applause, still, anecdote, party, photo };

  function dismiss() { stopActs(); cut(); $('ar-stage').classList.remove('quake'); if (typeof Photo !== 'undefined') Photo.close(); Sound.silence(); $('ghost-sheet').classList.add('hidden'); $('ghost-body').innerHTML = ''; $('screen-scan').append($('ghost-sheet')); }
  return { letter, meet, prologue, visit, note, portrait, dismiss };
})();
