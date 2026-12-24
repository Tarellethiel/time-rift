/* Svi predmeti i Puž Brzić, napravljeni od jednostavnih 3D oblika. Nema fajlova za preuzimanje.
   Novi predmet: dodaj funkciju u ITEMS i upiši njeno ime kao item.id u config.js. */
import * as T from '../vendor/three.module.min.js';

const RED = '#e5432e', BLUE = '#2f6fd6', INK = '#22315e', YEL = '#ffc22e', WHITE = '#fffdf6', GREEN = '#3f9d54', BROWN = '#9a5b34', TAN = '#e0a868', PINK = '#ff9fb0', GOLD = '#f0b232', STEEL = '#b9c6d3', TEAL = '#21a3a3', PURPLE = '#8257c9';
const PI = Math.PI;

const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
const shiny = c => mat(c, { roughness: 0.28, metalness: 0.35 });
function put(g, geo, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  const mesh = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m);
  mesh.position.set(...p); mesh.rotation.set(...r); Array.isArray(s) ? mesh.scale.set(...s) : mesh.scale.setScalar(s);
  g.add(mesh); return mesh;
}
const ball = (r = 1, a) => new T.SphereGeometry(r, 32, 20, ...(a || []));
const tube = (a, b, h, n = 36, open = false) => new T.CylinderGeometry(a, b, h, n, 1, open);
const ring = (R, r, arc = PI * 2) => new T.TorusGeometry(R, r, 14, 48, arc);
const cap = (r, h) => new T.CapsuleGeometry(r, h, 8, 20);
const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), 48);
const rope = (pts, r, closed = false, n = 120) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), closed), n, r, 10, closed);
function rr(w, h, r) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
}
const blob = pts => new T.Shape(new T.SplineCurve([...pts, pts[0]].map(p => new T.Vector2(...p))).getPoints(60));
const poly = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
function slab(shape, depth, bevel = 0.05) {
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4, curveSegments: 20 });
  g.translate(0, 0, -depth / 2); return g;
}

const ITEMS = {
  mitten(g) {
    put(g, slab(blob([[-.5, -.5], [.45, -.5], [.55, .2], [.4, .85], [0, 1.02], [-.42, .8], [-.55, .2]]), .3, .12), RED);
    put(g, cap(.2, .42), RED, [.74, .12, 0], [0, 0, -.6]);
    put(g, slab(rr(1.25, .38, .15), .36, .1), WHITE, [0, -.72, 0]);
    [[0, .2], [.24, .2], [-.24, .2], [0, .44], [0, -.04]].forEach(([x, y]) => { put(g, ball(.085), WHITE, [x, y, .27]); put(g, ball(.085), WHITE, [x, y, -.27]); });
  },
  umbrella(g) {
    for (let i = 0; i < 8; i++) put(g, new T.SphereGeometry(1, 10, 14, i * PI / 4, PI / 4, 0, PI / 2.25), mat(i % 2 ? YEL : BLUE, { side: T.DoubleSide }));
    put(g, tube(.04, .04, 1.9), BROWN, [0, .05, 0]); put(g, ball(.08), RED, [0, 1.05, 0]);
    put(g, ring(.18, .055, PI), RED, [.18, -.9, 0], [0, 0, PI]);
  },
  key(g) {
    const m = shiny(GOLD);
    put(g, ring(.42, .12), m, [0, .75, 0]); put(g, ball(.16), mat(TEAL), [0, .75, 0], [0, 0, 0], [1, 1.5, .6]);
    put(g, tube(.1, .1, 1.5), m, [0, -.35, 0]); put(g, tube(.17, .17, .12), m, [0, .27, 0]);
    put(g, slab(rr(.42, .2, .04), .14, .03), m, [.25, -.92, 0]); put(g, slab(rr(.3, .2, .04), .14, .03), m, [.2, -.58, 0]);
  },
  comb(g) {
    put(g, slab(rr(2, .42, .18), .16, .06), TEAL, [0, .42, 0]);
    for (let i = 0; i < 11; i++) if (i !== 7) put(g, cap(.055, .62), TEAL, [-.9 + i * .18, -.05, 0]);
    put(g, cap(.055, .2), TEAL, [.36, .15, 0]);   // jedan zubac je ostao kod ježa
    [-.6, 0, .6].forEach(x => put(g, ball(.09), YEL, [x, .45, .13], [0, 0, 0], [1, 1, .5]));
  },
  bell(g) {
    put(g, lathe([[0, .75], [.3, .7], [.45, .4], [.5, 0], [.62, -.35], [.82, -.5], [.8, -.56], [.55, -.45]]), mat(GOLD, { roughness: .3, metalness: .35, side: T.DoubleSide }));
    put(g, ball(.17), BROWN, [0, -.58, 0]); put(g, ring(.15, .05), RED, [0, .88, 0]);
    put(g, cap(.09, .32), RED, [-.24, .82, .12], [0, 0, 1.1]); put(g, cap(.09, .32), RED, [.24, .82, .12], [0, 0, -1.1]);
  },
  trumpet(g) {
    const m = mat(GOLD, { roughness: .3, metalness: .35, side: T.DoubleSide });
    put(g, lathe([[.07, 0], [.08, .5], [.16, .85], [.34, 1.1], [.58, 1.22]]), m, [.2, .15, 0], [0, 0, -PI / 2]);
    put(g, rope([[-1.1, .15, 0], [.5, .15, 0], [.82, 0, 0], [.75, -.25, 0], [0, -.3, 0], [-.6, -.25, 0], [-.68, 0, 0], [-.4, .15, .02]], .07), m);
    put(g, tube(.13, .07, .16), m, [-1.15, .15, 0], [0, 0, PI / 2]);
    [-.2, .05, .3].forEach(x => { put(g, tube(.08, .08, .55), shiny(STEEL), [x, -.02, .08]); put(g, tube(.1, .1, .06), RED, [x, .4, .08]); });
  },
  bulb(g) {
    put(g, ball(.62), mat('#ffe27a', { emissive: '#ffb300', emissiveIntensity: .45, roughness: .2 }), [0, .35, 0]);
    put(g, tube(.42, .25, .4), mat('#ffe27a', { emissive: '#ffb300', emissiveIntensity: .35, roughness: .2 }), [0, -.25, 0]);
    [0, 1, 2].forEach(i => put(g, ring(.24, .06), shiny(STEEL), [0, -.5 - i * .13, 0], [PI / 2, 0, 0])); put(g, tube(.23, .1, .5), shiny(STEEL), [0, -.7, 0]);
  },
  padlock(g) {
    put(g, slab(rr(1.3, 1, .22), .4, .09), RED, [0, -.3, 0]); put(g, ring(.4, .11, PI), shiny(STEEL), [0, .42, 0]);
    [-.4, .4].forEach(x => put(g, tube(.11, .11, .35), shiny(STEEL), [x, .28, 0]));
    put(g, ball(.17), INK, [0, -.2, .28], [0, 0, 0], [1, 1, .3]); put(g, slab(poly([[-.07, 0], [.07, 0], [.13, -.4], [-.13, -.4]]), .04, .01), INK, [0, -.24, .3]);
  },
  glasses(g) {
    [-.55, .55].forEach(x => { put(g, ring(.42, .1), RED, [x, 0, 0]); put(g, tube(.4, .4, .05), mat('#bfe6ff', { transparent: true, opacity: .6, roughness: .1 }), [x, 0, 0], [PI / 2, 0, 0]);
      put(g, rope([[x * 1.75, .1, 0], [x * 1.85, .1, -.4], [x * 1.85, .05, -1], [x * 1.8, -.25, -1.2]], .07), INK); });
    put(g, ring(.15, .07, PI), RED, [0, .02, 0]);
  },
  pillow(g) {
    const geo = new T.BoxGeometry(2, 1.4, .7, 30, 22, 6), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = (1 - x ** 4) * (1 - (y / .7) ** 4); p.setZ(i, p.getZ(i) * (.12 + .95 * k)); p.setX(i, x * (1 - .1 * (1 - (y / .7) ** 2))); p.setY(i, y * (1 - .13 * (1 - x * x))); }
    geo.computeVertexNormals(); put(g, geo, '#a9c8ff');
    [[-.45, .25], [.35, .3], [0, -.05], [-.5, -.3], [.5, -.25]].forEach(([x, y]) => [1, -1].forEach(z => put(g, slab(star(.13, .06), .02, .01), YEL, [x, y, z * .36])));
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => put(g, ball(.1), RED, [x * .98, y * .68, 0]));
  },
  skateboard(g) {
    put(g, slab(rr(2.1, .62, .3), .08, .04), BLUE, [0, 0, 0], [-PI / 2, 0, 0]); put(g, slab(rr(1.5, .16, .07), .02, .01), YEL, [0, .09, 0], [-PI / 2, 0, 0]);
    [-.65, .65].forEach(x => { put(g, tube(.05, .05, .6), shiny(STEEL), [x, -.2, 0], [PI / 2, 0, 0]); [-.3, .3].forEach(z => put(g, tube(.17, .17, .14), RED, [x, -.24, z], [PI / 2, 0, 0])); });
    g.rotation.set(.5, .35, .12);
  },
  boat(g) {
    const m = mat(WHITE, { side: T.DoubleSide, flatShading: true }), geo = new T.BufferGeometry();
    const L = [-1.1, .35, 0], R = [1.1, .35, 0], A = [-.55, -.35, 0], B = [.55, -.35, 0], F = [0, .15, .45], K = [0, .15, -.45], P = [0, 1, 0], Q = [-.5, .1, 0], S = [.5, .1, 0];
    geo.setAttribute('position', new T.Float32BufferAttribute([L, A, F, A, B, F, B, R, F, L, K, A, A, K, B, B, K, R, P, Q, F, P, F, S, P, K, Q, P, S, K].flat(), 3)); geo.computeVertexNormals(); put(g, geo, m);
    put(g, tube(.025, .025, .5), BROWN, [0, 1.15, 0]); put(g, slab(poly([[0, 0], [.42, .13], [0, .28]]), .02, .01), RED, [.02, 1.12, 0]);
    put(g, ball(.14), RED, [.62, .4, .2]); put(g, ball(.08), INK, [.72, .47, .26]); [[.6, .5, .29], [.54, .42, .31]].forEach(p => put(g, ball(.03), INK, p));
  },
  ladder(g) {
    [-.4, .4].forEach(x => put(g, slab(rr(.16, 2.2, .07), .12, .03), YEL, [x, 0, 0]));
    for (let i = 0; i < 5; i++) put(g, tube(.055, .055, .8), BROWN, [0, -.8 + i * .4, 0], [0, 0, PI / 2]);
    put(g, rope([[-.1, -.95, .3], [.2, -.6, .2], [-.05, -.35, .16], [.15, -.05, .15], [0, .15, .15]], .09), PINK); put(g, ball(.1), PINK, [0, .16, .15]);
    [-.04, .05].forEach(x => put(g, ball(.022), INK, [x, .2, .24]));
  },
  kite(g) {
    const q = [[[0, 1], [0, .15], [-.7, .15], RED], [[0, 1], [.7, .15], [0, .15], YEL], [[-.7, .15], [0, .15], [0, -.95], BLUE], [[0, .15], [.7, .15], [0, -.95], TEAL]];
    q.forEach(([a, b, c, col]) => put(g, slab(poly([a, b, c]), .05, .015), col));
    put(g, rope([[0, -.95, 0], [.25, -1.2, 0], [-.1, -1.45, 0], [.2, -1.7, 0]], .025), INK);
    [[.2, -1.17, RED], [-.05, -1.42, YEL]].forEach(([x, y, c]) => [1, -1].forEach(s => put(g, new T.ConeGeometry(.12, .24, 16), c, [x + s * .12, y, 0], [0, 0, s * PI / 2])));
  },
  yarn(g) {
    put(g, ball(.72), '#c93a63');
    const m = mat(PINK), v = new T.Vector3(1, 0, 0);
    for (let b = 0; b < 5; b++) for (let i = -2; i <= 2; i++) { const o = i * .15, r = Math.sqrt(.74 * .74 - o * o), hold = new T.Group(); hold.rotation.set(b * 1.3, b * 2.1, b * .8); put(hold, ring(r + b * .014, .055), b % 2 ? m : '#e4577f', [0, 0, o * (1 + b * .02)]); g.add(hold); }
    put(g, rope([[.5, -.55, .2], [.8, -.75, .3], [1.1, -.6, .2], [1.25, -.78, .1]], .05), m);
    [-1, 1].forEach(s => put(g, tube(.035, .035, 2.1), BROWN, [0, .25, -.25 * s], [0, 0, s * .8]));
  },
  cake(g) {
    put(g, tube(1, 1, .5), BROWN, [0, -.45, 0]); put(g, tube(1.03, 1.03, .16), PINK, [0, -.2, 0]); put(g, tube(.65, .65, .42), WHITE, [0, .08, 0]); put(g, tube(.68, .68, .12), GREEN, [0, .3, 0]);
    for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2; put(g, ball(.09), PINK, [Math.cos(a) * 1.02, -.3, Math.sin(a) * 1.02]); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, x = i ? Math.cos(a) * .45 : 0, z = i ? Math.sin(a) * .45 : 0; put(g, tube(.045, .045, .36), [RED, YEL, BLUE][i % 3], [x, .53, z]); put(g, ball(.06), mat(YEL, { emissive: '#ff9d00', emissiveIntensity: .7 }), [x, .78, z], [0, 0, 0], [1, 1.6, 1]); }
  },
  binoculars(g) {
    [-.4, .4].forEach(x => { put(g, tube(.27, .38, 1.1), INK, [x, 0, 0], [PI / 2.4, 0, 0]); const f = new T.Group(); f.position.set(x, 0, 0); f.rotation.x = PI / 2.4; put(f, tube(.41, .41, .14), RED, [0, -.5, 0]); put(f, tube(.35, .35, .02), mat('#9fd9ff', { roughness: .05 }), [0, -.575, 0]); put(f, tube(.3, .3, .16), RED, [0, .52, 0]); g.add(f); });
    put(g, tube(.1, .1, .5), shiny(GOLD), [0, .05, 0], [0, 0, PI / 2]);
    g.rotation.set(-1.9, .35, 0);
  },
  hat(g) {
    put(g, lathe([[0, .62], [.45, .6], [.55, .5], [.52, -.25], [1.05, -.3], [1.1, -.24], [1.05, -.18], [.5, -.12]]), mat(PURPLE, { side: T.DoubleSide }));
    put(g, tube(.555, .55, .2), YEL, [0, -.02, 0]); put(g, slab(blob([[0, 0], [.12, .35], [.05, .8], [-.12, .4]]), .04, .02), GREEN, [.5, -.02, .28], [0, -.6, -.4]);
  },
  suitcase(g) {
    put(g, slab(rr(1.9, 1.25, .2), .5, .08), TAN); [-.55, .55].forEach(x => put(g, slab(rr(.18, 1.42, .05), .56, .07), BROWN, [x, 0, 0]));
    put(g, ring(.24, .06, PI), BROWN, [0, .7, 0]); [-.55, .55].forEach(x => put(g, slab(rr(.16, .2, .03), .04, .02), shiny(GOLD), [x, .3, .4]));
    put(g, tube(.22, .22, .04), RED, [.02, .15, .34], [PI / 2, 0, 0]); put(g, slab(rr(.5, .3, .03), .02, .01), BLUE, [-.05, -.3, .34], [0, 0, .2]);
  },
  clock(g) {
    put(g, tube(.8, .8, .4), TEAL, [0, 0, 0], [PI / 2, 0, 0]); put(g, tube(.67, .67, .03), WHITE, [0, 0, .2], [PI / 2, 0, 0]);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; put(g, ball(i % 3 ? .035 : .065), INK, [Math.sin(a) * .54, Math.cos(a) * .54, .22]); }
    put(g, cap(.035, .3), INK, [.02, -.17, .25]); put(g, cap(.03, .4), RED, [.17, .14, .26], [0, 0, -.9]); put(g, ball(.07), RED, [0, 0, .26]);
    [-1, 1].forEach(s => { put(g, ball(.3, [0, PI * 2, 0, PI / 2]), shiny(GOLD), [s * .5, .74, 0], [0, 0, -s * .6]); put(g, cap(.07, .25), INK, [s * .5, -.83, 0], [0, 0, s * .5]); });
    put(g, ring(.2, .05, PI), INK, [0, .95, 0]);
  },
  sock(g) {
    const pts = [[-.4, 1], [.3, 1], [.32, .1], [.75, -.15], [1.05, -.5], [.85, -.85], [.2, -.8], [-.3, -.6], [-.42, 0]];
    put(g, slab(blob(pts), .26, .1), YEL); put(g, slab(rr(.92, .32, .1), .34, .08), RED, [-.05, 1, 0]);
    put(g, ball(.34), RED, [.86, -.55, 0], [0, 0, 0], [.95, .95, .74]); put(g, ball(.33), RED, [-.16, -.44, 0], [0, 0, 0], [.95, .95, .74]);
    [.6, .32].forEach(y => put(g, slab(rr(.74, .12, .04), .44, .03), BLUE, [-.05, y, 0]));
  },
  lens(g) {
    put(g, ring(.6, .11), RED, [0, .4, 0]); put(g, tube(.58, .58, .06), mat('#c9ecff', { transparent: true, opacity: .55, roughness: .05 }), [0, .4, 0], [PI / 2, 0, 0]);
    put(g, tube(.1, .1, .2), shiny(GOLD), [0, -.35, 0]); put(g, cap(.13, .65), BROWN, [0, -.85, 0]);
    put(g, ball(.17), INK, [.12, .4, .08], [0, 0, 0], [1, .85, .8]); put(g, ball(.2), RED, [-.08, .42, .1], [0, 0, 0], [1, .85, .7]); [[-.12, .5], [-.02, .36], [-.18, .37]].forEach(([x, y]) => put(g, ball(.035), INK, [x, y, .24]));
  },
  compass(g) {
    put(g, tube(.85, .85, .24), shiny(GOLD), [0, 0, 0], [PI / 2, 0, 0]); put(g, tube(.72, .72, .03), WHITE, [0, 0, .12], [PI / 2, 0, 0]); put(g, ring(.17, .06), shiny(GOLD), [0, 1, 0]);
    put(g, slab(poly([[-.12, 0], [.12, 0], [0, .55]]), .04, .01), RED, [0, 0, .17], [0, 0, -.6]); put(g, slab(poly([[-.12, 0], [.12, 0], [0, -.55]]), .04, .01), BLUE, [0, 0, .17], [0, 0, -.6]);
    put(g, ball(.07), INK, [0, 0, .2]); for (let i = 0; i < 4; i++) put(g, ball(.05), INK, [Math.sin(i * PI / 2) * .6, Math.cos(i * PI / 2) * .6, .14]);
  },
  button(g) {
    const s = new T.Shape(); s.absarc(0, 0, .9, 0, PI * 2);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, y]) => { const h = new T.Path(); h.absarc(x * .22, y * .22, .12, 0, PI * 2); s.holes.push(h); });
    put(g, slab(s, .16, .05), BLUE); put(g, ring(.84, .12), '#1f56b3', [0, 0, .06]);
    put(g, rope([[-.22, -.22, .1], [0, 0, .22], [.22, .22, .1]], .05), YEL); put(g, rope([[.22, -.22, .1], [0, 0, .26], [-.22, .22, .1]], .05), YEL);
  },
  rocket(g) {
    put(g, lathe([[0, -.7], [.32, -.7], [.45, -.2], [.42, .3], [.25, .75], [0, 1.05]]), WHITE); put(g, lathe([[.27, .72], [.14, .92], [0, 1.08]]), RED);
    put(g, ring(.17, .05), RED, [0, .22, .42]); put(g, ball(.16), mat('#8fd4ff', { roughness: .1 }), [0, .22, .38], [0, 0, 0], [1, 1, .5]);
    for (let i = 0; i < 3; i++) { const f = new T.Group(); f.rotation.y = i * PI * 2 / 3 + PI / 6; put(f, slab(blob([[.35, -.1], [.75, -.55], [.72, -.95], [.32, -.65]]), .06, .03), BLUE); g.add(f); }
    put(g, new T.ConeGeometry(.24, .6, 24), mat(YEL, { emissive: '#ff8a00', emissiveIntensity: .6 }), [0, -1, 0], [PI, 0, 0]);
  }
};
function star(R, r) { return poly(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5, k = i % 2 ? r : R; return [Math.sin(a) * k, Math.cos(a) * k]; })); }

/* Puž Brzić: poštanska kapa, torba preko kućice i jedna noga */
function snail() {
  const g = new T.Group(), skin = '#ffcf8f', eyes = new T.Group();
  put(g, rope([[-1.35, -.92, 0], [-.7, -.84, 0], [.2, -.82, 0], [.75, -.6, 0], [.95, 0, 0], [1, .3, 0]], .27), skin); put(g, new T.ConeGeometry(.27, .6, 24), skin, [-1.6, -.95, 0], [0, 0, PI / 2 + .1]);
  put(g, ball(.44), skin, [1.02, .42, 0]);
  // Kućica: spirala koja se debljanjem uvija
  const N = 90, coil = []; for (let i = 0; i < N; i++) { const k = i / N, a = -.9 + k * PI * 4.6, R = .82 * (1 - k * .9); coil.push([a, R, .36 * (1 - k * .62), k]); }
  coil.forEach(([a, R, r, k]) => put(g, new T.SphereGeometry(r, 18, 12), Math.floor(k * 13) % 2 ? '#e8693f' : '#d9502e', [-.32 + Math.cos(a) * R, .12 + Math.sin(a) * R, 0], [0, 0, 0], [1, 1, 1.25 + k * .9]));
  // Oči na dršci
  [-1, 1].forEach(s => { put(eyes, rope([[1.05, .7, s * .22], [1.16, 1.05, s * .4], [1.2, 1.25, s * .46]], .065), skin); put(eyes, ball(.25), WHITE, [1.22, 1.36, s * .47]); put(eyes, ball(.13), INK, [1.4, 1.37, s * .43]); put(eyes, ball(.035), WHITE, [1.51, 1.43, s * .4]); });
  g.add(eyes);
  put(g, rope([[1.36, .3, -.2], [1.43, .19, 0], [1.36, .3, .2]], .032), INK); [-1, 1].forEach(s => put(g, ball(.09), PINK, [1.27, .38, s * .33], [0, 0, 0], [.6, .8, .6]));
  // Kapa
  const hat = new T.Group(); hat.position.set(.93, .85, 0); hat.rotation.z = -.05;
  put(hat, tube(.4, .34, .2), BLUE); put(hat, ball(.42), BLUE, [0, .1, 0], [0, 0, 0], [1, .36, 1]); put(hat, tube(.35, .35, .07), RED, [0, -.09, 0]); put(hat, ball(.3), INK, [.27, -.1, 0], [0, 0, -.15], [1, .16, 1]); put(hat, ball(.08), shiny(GOLD), [.36, .06, 0]); g.add(hat);
  // Torba, razjapljena
  const bag = new T.Group(); bag.position.set(-.3, -.32, .72); bag.rotation.z = .1;
  put(bag, slab(rr(.95, .68, .14), .26, .05), BLUE); put(bag, slab(rr(1.02, .3, .1), .06, .04), '#2559b0', [0, .3, .16], [-.5, 0, 0]); put(bag, slab(rr(.4, .26, .02), .02, .01), WHITE, [-.12, .5, .02], [0, 0, .25]); put(bag, slab(rr(.36, .24, .02), .02, .01), YEL, [.22, .47, -.04], [0, 0, -.2]); put(bag, tube(.09, .09, .05), shiny(GOLD), [0, .02, .22], [PI / 2, 0, 0]); g.add(bag);
  g.userData.eyes = eyes;
  return g;
}

/* Predmet uklopljen u kocku sa stranicom 2, sa središtem u nuli */
export function build(id) {
  const g = id === 'snail' ? snail() : new T.Group();
  if (id !== 'snail') (ITEMS[id] || ITEMS.button)(g);
  g.updateMatrixWorld(true);
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3()), k = 2 / Math.max(s.x, s.y, s.z), out = new T.Group(), inner = new T.Group();
  inner.add(g); g.position.sub(c); inner.scale.setScalar(k); out.add(inner); out.userData.eyes = g.userData.eyes;
  return out;
}
export function light(scene) {
  scene.add(new T.HemisphereLight('#ffffff', '#c9b8d8', 2.1));
  const sun = new T.DirectionalLight('#fff3dc', 2.6); sun.position.set(2.5, 4, 5); scene.add(sun);
}

/* Slika predmeta za marku. Sve crta jedan mali renderer, a rezultat se pamti. */
let shot; const cache = {};
export function picture(id, size = 320) {
  const name = id + size; if (cache[name]) return cache[name];
  try {
    if (!shot) { const r = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(28, 1, .1, 50); light(scene); cam.position.set(0, 0, 5); shot = { r, scene, cam }; }
    shot.r.setSize(size, size, false); const o = build(id); o.rotation.set(.22, id === 'snail' ? -.8 : -.38, 0); shot.scene.add(o); shot.r.render(shot.scene, shot.cam); shot.scene.remove(o); free(o);
    return cache[name] = shot.r.domElement.toDataURL('image/webp', .92);
  } catch (e) { console.warn('3D nije dostupan:', e); return ''; }
}
export function free(o) { o.traverse(m => { m.geometry?.dispose(); m.material?.dispose(); }); }
export { T };
