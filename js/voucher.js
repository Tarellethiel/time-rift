/* Vaučer: 6 cifara + tajmer. Rok je sačuvan kao vreme isteka,
   pa osvežavanje stranice ne produžava piće.
   VAŽNO: ovo živi samo u telefonu igrača. Za pravu upotrebu kod treba
   da izdaje i poništava server (vidi README, "Pre pravih igrača"). */
const Voucher = (() => {
  const $ = id => document.getElementById(id);
  let ticking = null, hold = null, current = null, save = () => {};

  function create(test) {
    const random = crypto.getRandomValues(new Uint32Array(1))[0];
    return { code: String(100000 + random % 900000), expires: Date.now() + CONFIG.voucher.minutes * 60000, used: false, test };
  }

  function show(voucher, onChange) {
    current = voucher; save = onChange;
    $('voucher-place').textContent = CONFIG.voucher.partner + (voucher.test ? ' · TEST, ne važi' : '');
    $('voucher-reward').textContent = CONFIG.voucher.reward;
    $('voucher-code').textContent = voucher.code.slice(0, 3) + ' ' + voucher.code.slice(3);
    clearInterval(ticking);
    ticking = setInterval(render, 250);
    render();
  }

  function render() {
    const left = Math.max(0, current.expires - Date.now()), total = CONFIG.voucher.minutes * 60000;
    const dead = current.used || left === 0, sec = Math.ceil(left / 1000);
    $('ticket').classList.toggle('dead', dead);
    $('btn-redeem').classList.toggle('hidden', dead);
    $('voucher-title').textContent = current.used ? 'Vaučer je iskorišćen' : left ? 'Procep je zatvoren. Kuća časti.' : 'Vaučer je istekao';
    $('voucher-lead').textContent = current.used ? 'Živeli. Baba Škripa je čula čašu i prevrnula očima.'
      : left ? `Pokaži konobaru u roku od ${CONFIG.voucher.minutes} minuta za ${CONFIG.voucher.reward}.`
      : 'Baba Škripa pamti svaki korak, a tvoji su kasnili.';
    $('voucher-timer-label').textContent = current.used ? 'Status' : 'Ističe za';
    $('voucher-timer').textContent = current.used ? 'Poništen' : `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
    $('voucher-bar').style.width = current.used ? 0 : left / total * 100 + '%';
    if (dead) clearInterval(ticking);
  }

  /* Konobar drži dugme 2 sekunde, da ga igrač ne poništi slučajno */
  function init() {
    const b = $('btn-redeem');
    const start = () => {
      if (hold) return;
      b.classList.add('holding');
      hold = setTimeout(() => { cancel(); if (Date.now() < current.expires) { current.used = true; save(current); Sound.right(); } render(); }, 2000);
    };
    const cancel = () => { clearTimeout(hold); hold = null; b.classList.remove('holding'); };
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(e => b.addEventListener(e, cancel));
    b.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); start(); } });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  return { create, show, init };
})();
