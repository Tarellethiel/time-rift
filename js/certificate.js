/* Potvrda o vraćenom minutu: slika koju igrač deli sa društvom ili čuva u telefonu. */
const Certificate = (() => {
  const W = 1080, H = 1350, GOLD = '#ffd166', BONE = '#eaf5f2', MIST = '#a9c2c0', INK = '#ff8f7a';

  async function draw(whole, bonus) {
    await Promise.all(['700 60px "Chakra Petch"', '500 40px "Spectral"', 'italic 500 40px "Spectral"'].map(f => document.fonts.load(f, 'ŠšĆćŽž'))).catch(() => {});
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    const text = (s, y, font, color = BONE) => { g.font = font; g.fillStyle = color; g.textAlign = 'center'; g.fillText(s, W / 2, y); };
    const wrap = (s, y, font, color, step, width = 800) => {
      g.font = font; let line = '';
      for (const word of s.split(' ')) { if (g.measureText(line + ' ' + word).width > width) { text(line, y, font, color); y += step; line = word; } else line = line ? line + ' ' + word : word; }
      text(line, y, font, color); return y + step;
    };
    const glow = g.createRadialGradient(W / 2, 560, 40, W / 2, 560, 800); glow.addColorStop(0, '#12384f'); glow.addColorStop(1, '#071012');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.strokeStyle = GOLD; g.lineWidth = 4; g.strokeRect(48, 48, W - 96, H - 96); g.lineWidth = 1.5; g.strokeRect(64, 64, W - 128, H - 128);

    text('Time Rift: Novi Sad', 150, '600 34px "Chakra Petch"', MIST);
    text('Potvrda', 250, '700 92px "Chakra Petch"', GOLD);
    text('o vraćenom minutu', 316, '700 50px "Chakra Petch"', GOLD);

    // Sat kome je minut vraćen: pun krug od 60 podeoka
    const cx = W / 2, cy = 560, R = 165;
    g.lineCap = 'round';
    for (let i = 0; i < 60; i++) { const a = i * Math.PI / 30, r = i % 5 ? R - 14 : R - 28; g.strokeStyle = GOLD; g.lineWidth = i % 5 ? 4 : 8; g.beginPath(); g.moveTo(cx + Math.sin(a) * r, cy - Math.cos(a) * r); g.lineTo(cx + Math.sin(a) * R, cy - Math.cos(a) * R); g.stroke(); }
    text(String(whole + bonus), cy + 30, '700 120px "Chakra Petch"', BONE); text('sekundi', cy + 78, '600 34px "Chakra Petch"', MIST);

    let y = wrap('Ko nosi ovu potvrdu ume da stane, gleda i broji. Tako je Novom Sadu vraćen ukradeni minut.', 820, '500 42px "Spectral"', BONE, 56);
    if (bonus) y = wrap(bonus === 1 ? 'Jedna sekunda je nađena usput. Niko je nije prijavio.' : `Usput nađeno još ${bonus} sekunde. Niko ih nije prijavio.`, y + 10, 'italic 500 34px "Spectral"', MIST, 46);
    wrap('Važi do daljeg. Žurbom se poništava.', y + 10, 'italic 500 34px "Spectral"', MIST, 46);

    g.textAlign = 'left'; g.fillStyle = BONE; g.font = 'italic 500 40px "Spectral"'; g.fillText('Kapetan Perica', 130, 1175);
    g.fillStyle = MIST; g.font = '400 28px "Chakra Petch"'; g.fillText('arhivar, golubija pošta', 130, 1215);
    g.fillText(new Date().toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' }), 130, 1255);

    // Pečat
    g.save(); g.translate(850, 1182); g.rotate(-0.2); g.scale(0.85, 0.85); g.globalAlpha = 0.9; g.strokeStyle = g.fillStyle = INK;
    g.lineWidth = 6; g.beginPath(); g.arc(0, 0, 112, 0, 7); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 78, 0, 7); g.stroke();
    g.textAlign = 'center'; g.font = '700 22px "Chakra Petch"';
    const ring = 'GOLUBIJA POŠTA · ČEKANO OD 1895 · ';
    [...ring].forEach((ch, i) => { g.save(); g.rotate(i / ring.length * Math.PI * 2); g.fillText(ch, 0, -88); g.restore(); });
    g.font = '700 34px "Chakra Petch"'; g.fillText('MINUT', 0, -4); g.fillText('VRAĆEN', 0, 32); g.restore();
    return new Promise(r => c.toBlob(r, 'image/png'));
  }

  async function share(whole, bonus) {
    const file = new File([await draw(whole, bonus)], 'vraceni-minut.png', { type: 'image/png' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file], text: 'Vratio se minut Novom Sadu.' }); return; }
      catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    App.toast('Potvrda je sačuvana među preuzetim fajlovima.');
  }
  return { draw, share };
})();
