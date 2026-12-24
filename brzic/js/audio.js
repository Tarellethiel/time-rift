/* Zvuk: efekti (WebAudio) i čitanje naglas (Web Speech API). Preuzeto iz igre Time Rift. */
const Sound = (() => {
  let ctx;

  // Mora da se pozove iz klika, inače iOS ne pušta zvuk.
  function unlock() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) ctx = new AC();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function tone(freq, start = 0, length = 0.15, type = 'sine', volume = 0.15) {
    if (!ctx) return;
    const t = ctx.currentTime + start, osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t); osc.stop(t + length + 0.05);
  }

  const found = () => [196, 294, 440].forEach((f, i) => tone(f, i * 0.12, 0.5, 'triangle'));
  const right = () => [523, 659, 784].forEach((f, i) => tone(f, i * 0.09, 0.3));
  const wrong = () => { tone(140, 0, 0.3, 'sawtooth', 0.08); tone(104, 0.12, 0.35, 'sawtooth', 0.08); };
  const win = () => [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.6, 'triangle'));

  const coo = () => [[310, 0], [260, 0.16], [290, 0.34]].forEach(([f, t]) => tone(f, t, 0.2, 'sine', 0.12));
  const clink = () => [2093, 2637, 3520].forEach((f, i) => tone(f, i * 0.03, 0.9, 'sine', 0.08));

  /* Traži srpski glas, pa bliske. Ako ih telefon nema, vraća null. */
  function voice() {
    const all = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    for (const lang of ['sr', 'hr', 'bs', 'sh']) {
      const hit = all.find(v => v.lang.toLowerCase().startsWith(lang));
      if (hit) return hit;
    }
    return null;
  }
  if (window.speechSynthesis) speechSynthesis.getVoices(); // pokreće učitavanje liste

  /* Čita naglas, za decu koja još ne čitaju */
  function read(text) {
    const v = voice(); if (!v) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = 0.92; u.pitch = 1.25;
    speechSynthesis.speak(u);
  }
  const silence = () => window.speechSynthesis?.cancel();
  const tick = () => tone(880, 0, 0.06, 'triangle', 0.06);
  /* Pečat na marku */
  const stamp = () => { tone(120, 0, 0.12, 'square', 0.25); tone(70, 0.01, 0.2, 'sine', 0.4); };

  return { unlock, coo, clink, found, right, wrong, win, tick, stamp, voice, read, silence };
})();
