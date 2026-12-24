/* Diploma sa svih pet marki iz parka. Pravi se u telefonu, bez imena i bez slika dece. */
import { picture } from './items.js';
const W = 1080, H = 1350, INK = '#22315e', RED = '#cf3421', BLUE = '#2f6fd6';
const load = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

export async function draw(park) {
  await Promise.all(['800 90px Grandstander', '700 40px Grandstander', '400 36px Andika'].map(f => document.fonts.load(f, 'ŠšĆćŽž'))).catch(() => {});
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const text = (s, x, y, font, color = INK, align = 'center') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); };
  // Koverta sa avionskom ivicom
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(44, 44, W - 88, H - 88); g.clip('evenodd');
  for (let x = -H, i = 0; x < W + 100; x += 62, i++) { g.fillStyle = i % 2 ? BLUE : RED; g.beginPath(); g.moveTo(x, H); g.lineTo(x + 36, H); g.lineTo(x + 36 + H * .7, 0); g.lineTo(x + H * .7, 0); g.fill(); } g.restore();
  text('DIPLOMA', W / 2, 188, '800 112px Grandstander', RED); text('za pomoćnike najbržeg poštara', W / 2, 250, '700 44px Grandstander');
  // Marke
  const pics = await Promise.all(park.missions.map(m => load(picture(m.item.id, 320)))), w = 270, h = 316, at = [[118, 318, -.03], [405, 300, .02], [692, 318, .04], [256, 662, .03], [554, 662, -.03]];
  at.forEach(([x, y, a], i) => {
    g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(a); g.shadowColor = '#22315e55'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = '#fff'; g.beginPath();
    // Zupci: niz malih polukrugova oko ivice
    const n = 12, k = 14, sx = w / n, sy = h / k; g.moveTo(-w / 2, -h / 2);
    for (let j = 0; j < n; j++) g.arc(-w / 2 + sx * (j + .5), -h / 2, sx * .28, Math.PI, 0, true); g.lineTo(w / 2, -h / 2);
    for (let j = 0; j < k; j++) g.arc(w / 2, -h / 2 + sy * (j + .5), sy * .28, -Math.PI / 2, Math.PI / 2, true); g.lineTo(w / 2, h / 2);
    for (let j = 0; j < n; j++) g.arc(w / 2 - sx * (j + .5), h / 2, sx * .28, 0, Math.PI, true); g.lineTo(-w / 2, h / 2);
    for (let j = 0; j < k; j++) g.arc(-w / 2, h / 2 - sy * (j + .5), sy * .28, Math.PI / 2, -Math.PI / 2, true); g.fill();
    g.shadowColor = 'transparent'; g.fillStyle = park.color; g.fillRect(-w / 2 + 22, -h / 2 + 22, w - 44, h - 44); if (pics[i]) g.drawImage(pics[i], -112, -84, 224, 224);
    text('BRZIĆ', -w / 2 + 32, -h / 2 + 52, '700 22px Grandstander', INK, 'left'); text(String(i + 1), w / 2 - 32, -h / 2 + 52, '700 22px Grandstander', INK, 'right'); g.restore();
  });
  text(park.name, W / 2, 1056, '800 62px Grandstander'); text('Nađeno pet od pet paketa. Niko nije žurio.', W / 2, 1112, '400 36px Andika');
  const s = await load(picture('snail', 512)); if (s) g.drawImage(s, 88, 1088, 220, 220);
  text('Puž Brzić, lično', 330, 1218, '700 40px Grandstander', INK, 'left'); text(new Date().toLocaleDateString('sr-Latn-RS', { day: 'numeric', month: 'long', year: 'numeric' }), 330, 1264, '400 32px Andika', INK, 'left');
  return new Promise(r => c.toBlob(r, 'image/png'));
}
export async function diploma(park, toast) {
  const file = new File([await draw(park)], `diploma-${park.id}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) try { return await navigator.share({ files: [file] }); } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast('Diploma je sačuvana u telefonu.');
}
