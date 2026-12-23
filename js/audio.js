/* Zvuk: šum i efekti (WebAudio) + šapat duha (Web Speech API). */
const Sound = (() => {
  let ctx, noise, noiseGain;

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

  function clap() {
    if (!ctx) return;
    const length = 0.09, buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / d.length * 7);
    const s = ctx.createBufferSource(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    s.buffer = buffer; band.type = 'bandpass'; band.frequency.value = 1100 + Math.random() * 700; gain.gain.value = 0.8;
    s.connect(band).connect(gain).connect(ctx.destination); s.start();
  }

  /* Škripa stare daske */
  function creak() {
    if (!ctx) return;
    const t = ctx.currentTime, osc = ctx.createOscillator(), band = ctx.createBiquadFilter(), gain = ctx.createGain();
    osc.type = 'sawtooth'; osc.frequency.setValueAtTime(38, t); osc.frequency.linearRampToValueAtTime(95, t + 0.35); osc.frequency.linearRampToValueAtTime(52, t + 0.7);
    band.type = 'bandpass'; band.Q.value = 7; band.frequency.setValueAtTime(700, t); band.frequency.linearRampToValueAtTime(1500, t + 0.4); band.frequency.linearRampToValueAtTime(900, t + 0.7);
    gain.gain.setValueAtTime(0.5, t); gain.gain.linearRampToValueAtTime(0.0001, t + 0.75);
    osc.connect(band).connect(gain).connect(ctx.destination); osc.start(t); osc.stop(t + 0.8);
  }
  const coo = () => [[310, 0], [260, 0.16], [290, 0.34]].forEach(([f, t]) => tone(f, t, 0.2, 'sine', 0.12));
  /* Otkucaj sata; stop = poslednji, posle koga je tišina */
  const tick = (high = true, stop = false) => { tone(high ? 2100 : 1650, 0, 0.05, 'square', stop ? 0.3 : 0.09); tone(high ? 190 : 150, 0, 0.09, 'triangle', stop ? 0.4 : 0.12); if (stop) tone(55, 0.02, 1.6, 'sine', 0.4); };
  /* Pod puca: tutnjava koja raste, pa prasak */
  function rumble() {
    if (!ctx) return;
    const t = ctx.currentTime, long = 3.4, buffer = ctx.createBuffer(1, ctx.sampleRate * long, ctx.sampleRate), d = buffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) { const s = i / ctx.sampleRate; d[i] = (Math.random() * 2 - 1) * (s < 1.1 ? 0.2 + s * 0.3 : Math.exp(-(s - 1.1) * 1.5)); }
    const n = ctx.createBufferSource(), low = ctx.createBiquadFilter(), gain = ctx.createGain();
    n.buffer = buffer; low.type = 'lowpass'; low.frequency.setValueAtTime(110, t); low.frequency.setValueAtTime(900, t + 1.1); low.frequency.exponentialRampToValueAtTime(90, t + 2.4); gain.gain.value = 0.9;
    n.connect(low).connect(gain).connect(ctx.destination); n.start();
  }
  const clink = () => [2093, 2637, 3520].forEach((f, i) => tone(f, i * 0.03, 0.9, 'sine', 0.08));

  function startNoise() {
    if (!ctx || noise) return;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noise = ctx.createBufferSource(); noise.buffer = buffer; noise.loop = true;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1500; band.Q.value = 0.6;
    noiseGain = ctx.createGain(); noiseGain.gain.value = 0.08;
    noise.connect(band).connect(noiseGain).connect(ctx.destination);
    noise.start();
  }
  const setNoise = level => { if (noiseGain) noiseGain.gain.value = 0.008 + 0.09 * level; };
  function stopNoise() { if (noise) { noise.stop(); noise.disconnect(); noise = null; } }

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

  /* Vraća true ako duh zaista govori, false ako ostaje samo efekat + titl. */
  function whisper(text, { rate = 0.75, pitch = 0.5 } = {}) {
    const v = voice();
    if (!v) {
      for (let i = 0; i < 14; i++) tone(170 + Math.random() * 160, i * 0.17, 0.2, 'triangle', 0.05);
      return false;
    }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.voice = v; u.lang = v.lang; u.rate = rate; u.pitch = pitch;
    speechSynthesis.speak(u);
    return true;
  }
  function silence() { stopNoise(); if (window.speechSynthesis) speechSynthesis.cancel(); }

  return { unlock, tone, clap, creak, coo, clink, tick, rumble, found, right, wrong, win, startNoise, setNoise, whisper, silence };
})();
