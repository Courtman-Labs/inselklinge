/* Inselklinge – die große Welt unter den Inseln: Wiesen, Berge, Seen. Sie liegt weit neben den Inseln (x um 2000) und wird stückweise geladen. */
'use strict';
const UX = 2000, UN = 700, UG = 2, U0X = UX - UN, U0Z = -UN; /* 701 x 701 Punkte, alle 2 m */
const U = { an: false, fertig: false, g: null, H: null, S: null, tex: null, stuecke: [], pools: [], wind: [], ringe: [] };
const uAn = x => x > 1000;
/* Orte, gemessen von der Mitte aus */
const SEEN = [{ n: 'Blausee', x: -190, z: -120, r: 75 }, { n: 'Langsee', x: 260, z: 180, r: 60 }, { n: 'Schilfteich', x: -60, z: 330, r: 42 }];
const BERGE = [{ n: 'Grauhorn', x: 330, z: -300, r: 150, h: 92 }, { n: 'Zackenkamm', x: -420, z: -330, r: 128, h: 78 }, { n: 'Weißkuppe', x: -480, z: 180, r: 108, h: 66 }, { n: 'Adlerfels', x: 120, z: 430, r: 92, h: 56 }, { n: 'Nebelzahn', x: 500, z: 60, r: 88, h: 52 }];
const RASTEN = [{ n: 'Wiesenhof', x: 0, z: 60, r: 34, hof: true }, { n: 'Rast am Blausee', x: -215, z: -8, r: 9 }, { n: 'Rast am Grauhorn', x: 215, z: -190, r: 9 }, { n: 'Rast Südwind', x: 30, z: 330, r: 9 }, { n: 'Rast Westkap', x: -425, z: 25, r: 9 }, { n: 'Rast Nordkap', x: 10, z: -400, r: 9 }, { n: 'Rast Ostwind', x: 420, z: 180, r: 9 }];
const LAGER = [
  { n: 'Lager Distelfeld', x: 120, z: -90, art: 'klein', ry: .6 }, { n: 'Lager Krähenbusch', x: -130, z: 170, art: 'klein', ry: 2.2 }, { n: 'Lager Rotklee', x: 105, z: 205, art: 'klein', ry: -.5 }, { n: 'Lager Hohenweide', x: 235, z: -20, art: 'gross', ry: 1.6 },
  { n: 'Lager Silberbach', x: -60, z: -295, art: 'klein', ry: .2 }, { n: 'Lager Windbuche', x: 385, z: -95, art: 'gross', ry: 2 }, { n: 'Lager Mohnwiese', x: -280, z: 360, art: 'gross', ry: .9 },
  { n: 'Arena Staubring', x: -305, z: 60, art: 'arena', ry: 1.5, boss: 'brakko' }, { n: 'Graufellbau', x: -335, z: -170, art: 'gross', ry: -.9, boss: 'graufell' }, { n: 'Adlerhorst', x: 300, z: 385, art: 'gross', ry: 2.7, boss: 'falko' }, { n: 'Eisenwerk', x: 140, z: -430, art: 'gross', ry: 1.2, boss: 'eisenfaust' }, { n: 'Nachtburg', x: -100, z: -520, art: 'burg', ry: .3, boss: 'nachtkrone' },
];
LAGER.forEach((l, i) => { l.nr = i; l.r = { klein: 23, gross: 29, arena: 25, burg: 33 }[l.art]; });
const WEGE = [['Wiesenhof', 'Lager Distelfeld'], ['Wiesenhof', 'Lager Krähenbusch'], ['Wiesenhof', 'Lager Rotklee'], ['Lager Distelfeld', 'Lager Hohenweide'], ['Lager Hohenweide', 'Lager Windbuche'], ['Wiesenhof', 'Rast am Blausee'], ['Rast am Blausee', 'Arena Staubring'], ['Arena Staubring', 'Rast Westkap'], ['Lager Distelfeld', 'Lager Silberbach'], ['Lager Silberbach', 'Rast Nordkap'], ['Rast Nordkap', 'Eisenwerk'], ['Rast Nordkap', 'Nachtburg'], ['Lager Distelfeld', 'Rast am Grauhorn'], ['Lager Rotklee', 'Rast Südwind'], ['Lager Rotklee', 'Adlerhorst'], ['Adlerhorst', 'Rast Ostwind'], ['Lager Krähenbusch', 'Lager Mohnwiese'], ['Rast am Blausee', 'Graufellbau']];
/* Tore zeigen zu den Wegen: Tor q = 1 vorn, -1 hinten (die Burg hat nur eins vorn) */
{ const o = n => LAGER.find(l => l.n === n) || RASTEN.find(r => r.n === n); for (const l of LAGER) { const W = WEGE.filter(w => w.includes(l.n)).map(w => { const p = o(w[0] === l.n ? w[1] : w[0]); return Math.atan2(p.x - l.x, p.z - l.z); }); if (!W.length) continue; if (l.art === 'burg') { l.ry = W[0]; continue; } let b = -1; for (const a of W) { const s = W.reduce((q, c) => q + Math.abs(Math.cos(c - a)), 0); if (s > b) { b = s; l.ry = a; } } } }
const torPunkt = (o, zu, weit = 8) => { if (!o.art) return [o.x, o.z]; const s = Math.sin(o.ry), c = Math.cos(o.ry), q = o.art === 'burg' || (zu.x - o.x) * s + (zu.z - o.z) * c > 0 ? 1 : -1; return [o.x + s * q * (o.r + weit), o.z + c * q * (o.r + weit)]; };

/* ---------- Höhen ---------- */
function uRoh(x, z) {
  const n1 = fbm(x * .0042 + 31, z * .0042 + 17, 3), n2 = fbm(x * .017 + 80, z * .017 + 60, 3); let y = 5 + (n1 - .3) * 24 + (n2 - .5) * 4.5; y = Math.max(y, 1.5 + (y - 1.5) * .25);
  for (const s of SEEN) { const d = Math.hypot(x - s.x, z - s.z) / s.r; if (d < 1.7) y = lerp(-3.4, y, stufe(.62, 1.35, d + (n2 - .5) * .6)); }
  for (const b of BERGE) {
    const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); if (d > b.r * 1.25) continue; const a = fbm(x * .022 + 7, z * .022 + 3, 4), q = clamp(1 - (d / b.r + (a - .5) * .45), 0, 1), k = 1 - Math.abs(fbm(x * .03 + 50, z * .03 + 90, 3) * 2 - 1);
    let m = q * q * (3 - 2 * q); m = b.h * (m * .82 + .18 * Math.pow(q, .6) * m) + m * (k - .6) * 26; m += Math.sin(m * .42 + a * 8) * 1.5 * stufe(.1, .3, q); m = lerp(b.h + 2, m, stufe(4.5, 14, d)); y += Math.max(0, m) * stufe(b.r * 1.25, b.r * .9, d); if (d < 4.5) y = b.oben ?? y;
  }
  const w = Math.hypot(x, z) + (n1 - .5) * 110; y = lerp(y, -5.5, stufe(592, 652, w)); return y;
}
const uOrte = [...LAGER, ...RASTEN];
function* uHoehenBauen() {
  const n = UN + 1, H = U.H = new Float32Array(n * n), S = U.S = new Uint8Array(n * n * 4);
  for (const b of BERGE) { b.oben = undefined; b.oben = uRoh(b.x, b.z); } for (const o of uOrte) o.y = Math.max(3, uRoh(o.x, o.z));
  const ort = N => uOrte.find(o => o.n === N), W = WEGE.map(([a, b]) => { const A = ort(a), B = ort(b), [ax, az] = torPunkt(A, B), [bx, bz] = torPunkt(B, A); return { a: A, b: B, ax, az, bx, bz, x0: Math.min(A.x, B.x) - 45, x1: Math.max(A.x, B.x) + 45, z0: Math.min(A.z, B.z) - 45, z1: Math.max(A.z, B.z) + 45 }; }); const weg = new Float32Array(n * n);
  for (let j = 0; j < n; j++) { for (let i = 0; i < n; i++) {
    const x = i * UG - UN, z = j * UG - UN, k = j * n + i; let y = uRoh(x, z), sand = 0; for (const o of uOrte) { const d = Math.hypot(x - o.x, z - o.z), r = o.r + 5; if (d < r + 26) { y = lerp(o.y, y, stufe(r, r + 26, d)); const na = (fbm(x * .1, z * .1, 2) - .5) * 9; sand = Math.max(sand, stufe(o.hof ? 17 : o.r > 10 ? o.r * .8 : 7, o.hof ? 11 : o.r > 10 ? o.r * .5 : 3, d + na)); } }
    { const s = (fbm(x * .03 + 9, z * .03, 2) - .5) * 26, t = (fbm(x * .03, z * .03 + 70, 2) - .5) * 26; for (const w of W) if (x > w.x0 && x < w.x1 && z > w.z0 && z < w.z1) { const e = Math.min(Math.hypot(x - w.ax, z - w.az), Math.hypot(x - w.bx, z - w.bz)), f = stufe(4, 45, e); sand = Math.max(sand, stufe(4.6, 1.9, Math.min(streckeAbstand(x + s * f, z + t * f, w.ax, w.az, w.bx, w.bz), w.a.art ? streckeAbstand(x, z, w.a.x, w.a.z, w.ax, w.az) : 99, w.b.art ? streckeAbstand(x, z, w.b.x, w.b.z, w.bx, w.bz) : 99))); } } H[k] = y; weg[k] = sand;
  } if (j % 90 === 89) yield 'Die große Welt wächst'; }
  const daten = new Uint16Array(n * n * 4), hf = THREE.DataUtils.toHalfFloat, c = (i, j) => H[clamp(j, 0, UN) * n + clamp(i, 0, UN)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, y = H[k], nx = c(i - 1, j) - c(i + 1, j), nz = c(i, j - 1) - c(i, j + 1), ny = 4 / Math.hypot(nx, 4, nz), f = Math.max(stufe(.86, .70, ny), stufe(26, 62, y) * .55), sand = Math.max(weg[k], stufe(1.5, .55, y)) * (1 - f), g = Math.max(0, 1 - f - sand); S[k * 4] = sand * 255; S[k * 4 + 1] = g * 255; S[k * 4 + 2] = f * 255;
    daten[k * 4] = hf(y); daten[k * 4 + 1] = hf(y < .5 ? 0 : g); daten[k * 4 + 2] = hf(clamp(fbm(i * .02, j * .02, 2) * 1.5 - .45, 0, 1));
  }
  U.tex = new THREE.DataTexture(daten, n, n, THREE.RGBAFormat, THREE.HalfFloatType); U.tex.magFilter = U.tex.minFilter = THREE.LinearFilter; U.tex.needsUpdate = true;
}
/* genau die Fläche der Dreiecke, damit die Füße auf dem Boden stehen */
function uHoehe(x, z) {
  const H = U.H; if (!H) return 0; const n = UN + 1, a = clamp((x - U0X) / UG, 0, UN - .001), b = clamp((z - U0Z) / UG, 0, UN - .001), i = Math.floor(a), j = Math.floor(b), fx = a - i, fz = b - j, k = j * n + i;
  return fx + fz <= 1 ? H[k] + (H[k + 1] - H[k]) * fx + (H[k + n] - H[k]) * fz : H[k + n + 1] + (H[k + n] - H[k + n + 1]) * (1 - fx) + (H[k + 1] - H[k + n + 1]) * (1 - fz);
}
const uSplat = (x, z, q) => U.S[(clamp(Math.round((z - U0Z) / UG), 0, UN) * (UN + 1) + clamp(Math.round((x - U0X) / UG), 0, UN)) * 4 + q] / 255;

/* ---------- Gelände in Stücken: nah fein, fern grob ---------- */
const STK = 50, STN = UN / STK;
function stueckBauen(s, st) {
  const N = STK / st + 1, m = N + 2, pos = new Float32Array(m * m * 3), nor = new Float32Array(m * m * 3), sp = new Float32Array(m * m * 4), ra = new Float32Array(m * m).fill(1), idx = [], H = U.H, n = UN + 1, c = (i, j) => H[clamp(j, 0, UN) * n + clamp(i, 0, UN)];
  for (let b = 0; b < m; b++) for (let a = 0; a < m; a++) {
    const i = s.i * STK + clamp(a - 1, 0, N - 1) * st, j = s.j * STK + clamp(b - 1, 0, N - 1) * st, q = b * m + a, k = j * n + i, rand = a === 0 || b === 0 || a === m - 1 || b === m - 1, nx = c(i - 1, j) - c(i + 1, j), nz = c(i, j - 1) - c(i, j + 1), l = Math.hypot(nx, 4, nz);
    pos[q * 3] = U0X + i * UG; pos[q * 3 + 1] = H[k] - (rand ? 1 + st * .9 : 0); pos[q * 3 + 2] = U0Z + j * UG; nor[q * 3] = nx / l; nor[q * 3 + 1] = 4 / l; nor[q * 3 + 2] = nz / l; sp[q * 4] = U.S[k * 4] / 255; sp[q * 4 + 1] = U.S[k * 4 + 1] / 255; sp[q * 4 + 2] = U.S[k * 4 + 2] / 255;
    if (a < m - 1 && b < m - 1) idx.push(q, q + m, q + 1, q + 1, q + m, q + m + 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.setAttribute('aKante', new THREE.BufferAttribute(ra, 1)); g.setIndex(idx); g.computeBoundingSphere();
  if (s.m) s.m.geometry.dispose(); else { s.m = new THREE.Mesh(g, MAT.boden); s.m.receiveShadow = true; U.g.add(s.m); } s.m.geometry = g; s.m.castShadow = st === 1; s.st = st;
}
const stWunsch = d => d < 105 ? 1 : d < 250 ? 2 : d < 470 ? 5 : 10;
/* höchstens so viele Millisekunden je Bild; alles = sofort fertig */
function stueckeTick(k, alles) {
  if (!alles && (U.stZ = (U.stZ || 0) + 1) % 6 === 0 || alles) { U.reihe = []; for (const s of U.stuecke) { const d = Math.max(0, Math.hypot(s.x - k.x, s.z - k.z) - 40), w = stWunsch(d); if (w !== s.st && !(s.st && w > s.st && stWunsch(d - 18) === s.st)) U.reihe.push([d, s, w]); } U.reihe.sort((a, b) => a[0] - b[0]); }
  const t0 = performance.now(); while (U.reihe?.length && (alles || performance.now() - t0 < 2.5)) { const [, s, w] = U.reihe.shift(); if (s.st !== w) stueckBauen(s, w); }
}

/* ---------- Pflanzen: nur was in der Nähe steht, wird gemalt ---------- */
function uPool(netze, L, von, bis, max, schatten) {
  const n = L.length, M = new Float32Array(n * 16), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V3(), s = V3(); L.forEach((l, i) => { e.set(l.rx || 0, l.ry, l.rz || 0); m4.compose(p.set(l.x, l.y, l.z), q.setFromEuler(e), s.set(l.s, l.s * (l.sy || 1), l.s)); M.set(m4.elements, i * 16); });
  const P = { L, M, von, bis, max, m: netze.map(([g, mat]) => { const m = new THREE.InstancedMesh(g, mat, max); m.count = 0; m.frustumCulled = false; m.castShadow = schatten; m.receiveShadow = schatten; U.g.add(m); return m; }) }; U.pools.push(P); return P;
}
function poolsFuellen(x, z) {
  for (const P of U.pools) { const a = P.von * P.von, b = P.bis * P.bis, z0 = P.m[0].instanceMatrix.array; let c = 0; for (let i = 0; i < P.L.length && c < P.max; i++) { const l = P.L[i], dx = l.x - x, dz = l.z - z, d = dx * dx + dz * dz; if (d < a || d >= b) continue; const o = c++ * 16, q = i * 16; for (let k = 0; k < 16; k++) z0[o + k] = P.M[q + k]; } P.voll = c; for (const m of P.m) { if (m !== P.m[0]) m.instanceMatrix.array.set(z0.subarray(0, c * 16)); m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; } }
}
/* Wiesenblumen wachsen rund um den Helden */
const BLUME = 1.5; let blumen;
function blumenBauen() {
  const t = blattTextur((x, w, h) => { const r = zufall(8); for (let s = 0; s < 7; s++) { const px = w * (.14 + s * .12), py = h * (.16 + r() * .34); x.strokeStyle = '#46702a'; x.lineWidth = 5; x.beginPath(); x.moveTo(px + (r() - .5) * 24, h); x.quadraticCurveTo(px, h * .7, px, py); x.stroke(); for (let k = 0; k < 6; k++) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(px + Math.cos(k * 1.047) * 11, py + Math.sin(k * 1.047) * 11, 10, 6.5, k * 1.047, 0, 7); x.fill(); } x.fillStyle = '#f2c23a'; x.beginPath(); x.arc(px, py, 6.5, 0, 7); x.fill(); } });
  const g = karten([0, 1.05, 2.1].map(a => ({ p: V3(0, .27, 0), n: V3(0, 1, .1), e: new THREE.Euler(-.75, a * 2, 0, 'YXZ'), b: .72, h: .6 }))), N = TOUCH ? 260 : 460; blumen = new THREE.InstancedMesh(g, laubMat(t), N); blumen.count = 0; blumen.frustumCulled = false; blumen.receiveShadow = true; for (let i = 0; i < N; i++) blumen.setColorAt(i, WEISSF); U.g.add(blumen);
}
const WEISSF = { r: 1, g: 1, b: 1, isColor: true, toArray(a, o) { a[o] = a[o + 1] = a[o + 2] = 1; return a; } }, BLF = [[1, .16, .1], [1, .82, .2], [.95, .93, 1], [.42, .36, 1], [1, .42, .66]];
function blumenFuellen(x, z) {
  const M = blumen.instanceMatrix.array, C = blumen.instanceColor.array, N = blumen.instanceMatrix.count, r = 34, i0 = Math.floor((x - r) / BLUME), j0 = Math.floor((z - r) / BLUME), n = Math.ceil(2 * r / BLUME); let c = 0;
  for (let j = j0; j < j0 + n && c < N; j++) for (let i = i0; i < i0 + n && c < N; i++) { const h = h2(i, j); if (h > .34) continue; const X = (i + h2(i, j + 5000)) * BLUME, Z = (j + h2(i + 5000, j)) * BLUME, f = fbm(X * .045, Z * .045, 2); if (f < .53 || (X - x) ** 2 + (Z - z) ** 2 > r * r || uSplat(X, Z, 1) < .8) continue; const s = .75 + h * 1.5, w = h * 60, co = Math.cos(w) * s, si = Math.sin(w) * s, o = c * 16, b = BLF[Math.min(4, Math.floor(rausch(X * .05 + 9, Z * .05, 0) * 3.4 + h * 5))]; M.set([co, 0, -si, 0, 0, s, 0, 0, si, 0, co, 0, X, uHoehe(X, Z) - .05, Z, 1], o); C.set(b, c++ * 3); }
  blumen.count = c; blumen.instanceMatrix.needsUpdate = true; blumen.instanceColor.needsUpdate = true;
}
function uPflanzen() {
  const rng = zufall(2024), eiche = [], kiefer = [], busch = [], fels = [], frei = (x, z, a) => uSplat(x, z, 0) < .2 && !uOrte.some(o => Math.hypot(x - UX - o.x, z - o.z) < o.r + a), nv = V3(), ein = (L, x, z, y, s, o = {}) => L.push({ x, z, y, s, ry: rng() * 6.28, ...o });
  for (let j = -UN + 6; j < UN; j += 11) for (let i = -UN + 6; i < UN; i += 11) {
    const X = UX + i + rng() * 9, Z = j + rng() * 9, y = uHoehe(X, Z), p = rng(), s = .85 + rng() * .5; if (y < 1.6) continue; const ny = gefaelle(X, Z, nv).y, hain = fbm(X * .0085, Z * .0085, 3), berg = BERGE.some(b => Math.hypot(X - UX - b.x, Z - b.z) < b.r);
    if (berg) { if (ny > .8 && p < (y > 55 ? .1 : .34) && frei(X, Z, 5)) ein(kiefer, X, Z, y, s); } else if (ny > .9 && p < (hain > .6 ? .62 : hain > .56 ? .2 : .028) && frei(X, Z, 5)) ein(hain > .6 && fbm(X * .004 + 90, Z * .004, 2) > .55 ? kiefer : eiche, X, Z, y, s);
  }
  for (let j = -UN + 6; j < UN; j += 13) for (let i = -UN + 6; i < UN; i += 13) { const X = UX + i + rng() * 12, Z = j + rng() * 12, y = uHoehe(X, Z), p = rng(); if (y < 1.4 || !frei(X, Z, 3)) continue; const ny = gefaelle(X, Z, nv).y, hain = fbm(X * .0085, Z * .0085, 3); if (ny > .86 && p < (hain > .55 ? .4 : .05)) ein(busch, X, Z, y - .05, .8 + rng() * .7); else if (p > (ny < .9 ? .62 : .965)) { const g = .5 + rng() * rng() * 2.6; ein(fels, X, Z, y - g * .16, g, { rx: (rng() - .5) * .5, rz: (rng() - .5) * .5 }); } }
  for (const l of eiche) hindernis({ x: l.x, z: l.z, r: .4 * l.s, y0: l.y - 1, y1: l.y + 4.5 * l.s }); for (const l of kiefer) hindernis({ x: l.x, z: l.z, r: .3 * l.s, y0: l.y - 1, y1: l.y + 5 * l.s }); for (const l of fels) hindernis({ x: l.x, z: l.z, r: l.s * .72, y0: l.y - 1, y1: l.y + l.s * .7 });
  const stamm = (pts, r0, r1, c, seg) => faerben(rohr(pts.map(p => V3(...p)), r0, r1, seg), c), mL = laubMat(MAT.tLaub), mN = laubMat(MAT.tNadel), C4 = [{ p: V3(.1, 5, 0), r: 2 }, { p: V3(1.6, 4.3, .6), r: 1.6 }, { p: V3(-1.6, 4.5, -.9), r: 1.6 }, { p: V3(-.2, 4.2, 1.4), r: 1.5 }];
  const e1 = verbinden([stamm([[0, -.5, 0], [.1, 1.4, .05], [-.1, 2.8, .1], [.1, 4.4, 0]], .38, .14, '#5b4836', 7), stamm([[0, 1.9, 0], [.9, 3, .5], [1.7, 3.9, .6]], .2, .07, '#5b4836', 5), stamm([[0, 2.3, 0], [-.9, 3.2, -.5], [-1.6, 4.1, -.9]], .18, .06, '#5b4836', 5)]), fernSt = (h, r) => faerben(wuerfelUV(new THREE.CylinderGeometry(r * .5, r, h, 5, 1, true).translate(0, h / 2 - .4, 0), 1.6), '#5b4836');
  const nadeln = (k, je, b0) => { const L = []; for (let i = 0; i < k; i++) { const t = i / k, h = 1.7 + t * 6.5, r = 2.1 * (1 - t * .9); for (let j = 0; j < je; j++) { const a = j / je * 6.28 + i; L.push({ p: V3(Math.cos(a) * r * .5, h - .15, Math.sin(a) * r * .5), n: V3(Math.cos(a), .8, Math.sin(a)).normalize(), e: new THREE.Euler(-1.2, -a + Math.PI / 2, 0, 'YXZ'), b: r * b0, h: r * b0 * 1.12 }); } } return karten(L); };
  const nah = TOUCH ? 48 : 70, fern = TOUCH ? 620 : 1500, r2 = zufall(91), viel = 1000; const rinde = MAT.holz;
  uPool([[e1, rinde], [kugelLaub(r2, 96, C4, 1.6), mL]], eiche, 0, nah, 90, true); uPool([[fernSt(4.4, .34), rinde], [kugelLaub(r2, 20, C4, 3.1), mL]], eiche, nah, fern, viel, false);
  uPool([[stamm([[0, -.5, 0], [.05, 2.5, 0], [0, 5, .05], [0, 7.6, 0]], .3, .05, '#5e4636', 6), rinde], [nadeln(9, 6, 1.12), mN]], kiefer, 0, nah, 90, true); uPool([[fernSt(7, .26), rinde], [nadeln(5, 4, 1.7), mN]], kiefer, nah, fern, viel, false);
  uPool([[kugelLaub(r2, 18, [{ p: V3(0, .45, 0), r: .75 }], 1.05), mL]], busch, 0, TOUCH ? 75 : 110, 160, true);
  const fg = new THREE.IcosahedronGeometry(1, 2), fp = fg.attributes.position, fv = V3(); for (let i = 0; i < fp.count; i++) { fv.fromBufferAttribute(fp, i); fv.multiplyScalar(.62 + fbm(fv.x * 1.4 + 9, fv.y * 1.4 + fv.z * 1.7 + 9, 4) * .75); fp.setXYZ(i, fv.x, Math.max(fv.y, -.4) * .85, fv.z); } fg.computeVertexNormals(); fg.deleteAttribute('uv'); wuerfelUV(fg, 1.6); faerben(fg, '#c0b5a6'); uPool([[fg, MAT.fels]], fels, 0, TOUCH ? 130 : 190, 200, true);
  U.zahlen = { eiche: eiche.length, kiefer: kiefer.length, busch: busch.length, fels: fels.length };
}

/* ---------- Rastplätze mit Aufwind, der Wiesenhof ---------- */
const AUFWIND = 150;
function uRasten() {
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uZeit, tDet: { value: tDetail } },
    vertexShader: 'varying vec3 vN,vV; varying vec2 vU; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; vU=vec2(uv.x,position.y); gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vN,vV; varying vec2 vU; uniform float uZeit; uniform sampler2D tDet; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.3); float n=texture2D(tDet,vec2(vU.x*2.+vU.y*.006,vU.y*.012-uZeit*.22)).b; gl_FragColor=vec4(vec3(.55,.85,1.)*f*smoothstep(.45,.8,n)*(1.-vU.y/' + AUFWIND + '.)*smoothstep(0.,3.,vU.y)*.42,1.); }' }), saeule = new THREE.CylinderGeometry(5.5, 4.2, AUFWIND, 24, 1, true).translate(0, AUFWIND / 2, 0);
  for (const r of RASTEN) {
    const x = UX + r.x, z = r.z, y = r.y, b = new Bau(), wx = r.hof ? x - 19 : x, wz = r.hof ? z - 16 : z; r.wx = wx; r.wz = wz; r.X = x;
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; b.an(wx + Math.cos(a) * 5, uHoehe(wx + Math.cos(a) * 5, wz + Math.sin(a) * 5) - .2, wz + Math.sin(a) * 5, -a).kasten('stein', .55, 1 + h2(i, r.x) * .8, .4, 0, 0, 0, 0, '#c9c6bd').kasten('leucht', .3, .3, .42, 0, .6, 0, 0, '#7fd4ff', false); }
    if (!r.hof) { b.an(x + 7, y - .05, z - 1, 1.2).kasten('holz', 2, .12, .5, 0, .45, 0, 0, '#a27c55').kasten('holz', .12, .5, .45, -.8, 0, 0, 0, '#7d5c3e', false).kasten('holz', .12, .5, .45, .8, 0, 0, 0, '#7d5c3e', false); b.an(x + 5, y - .1, z + 5, .4).kasten('holz', .16, 2.6, .16, 0, 0, 0, 0, '#6b4a2e').kasten('holz', 1.5, .42, .08, .3, 1.9, .1, 0, '#b58e62', false).kasten('leucht', .24, .3, .24, 0, 2.65, 0, 0, '#ffc060', false); }
    const s = new THREE.Mesh(saeule, mat); s.position.set(wx, uHoehe(wx, wz), wz); s.renderOrder = 4; U.g.add(s); U.wind.push({ x: wx, z: wz, y: uHoehe(wx, wz), rast: r }); if (r.hof) hofBauen(b, r); b.fertig(U.g);
  }
}
const windBei = p => { for (const w of U.wind) if (Math.hypot(w.x - p.x, w.z - p.z) < 5.6) return w; return null; };
function hofBauen(b, r) {
  const I = { x: UX + r.x, z: r.z }, st = STAENDE.length; [[21, 6, -1.75, 8, 6.5, '#a8563c', '#50684a'], [4, 24, Math.PI, 8.5, 7, '#8c4a38', '#4d6275'], [-20, 12, 1.9, 7, 6.5, '#a0583f', '#7a3f32'], [16, -17, -.7, 7, 6, '#93503a', '#50684a']].forEach(([x, z, ry, w, t, c, l], i) => fachwerk(b, I, x, z, ry, w, t, { dach: c, laden: l, putz: ['#f2e6cb', '#e9d3ae', '#efe9dc'][i % 3], rauch: i % 2 === 0 }));
  const y = hoehe(I.x, I.z); b.an(I.x, y, I.z, .4).zyl('stein', 1.35, 1.45, 1, 0, 0, 0, '#a89d8d', true, 20).geo('stein', new THREE.CylinderGeometry(1.05, 1.05, .04, 20), 0, 1.01, 0, 0, '#18222a'); for (const q of [-1, 1]) b.kasten('holz', .16, 2.6, .16, q * 1.15, .9, 0, 0, '#6b4a2e', false); for (const q of [-1, 1]) ziegel(b, 1.7, 3.1, 0, 3.75, q * .68, Math.PI / 2, q * .62, '#a8563c');
  marktstand(b, I, 9, 6, -2.2, '#c9962f', '#f1e6cf', b => { for (let i = 0; i < 9; i++) b.kugel('stoff', .15, -1.2 + (i % 5) * .33, 1.08 + (i > 4 ? .16 : 0), i > 4 ? 0 : (i % 2) * .22 - .1, '#b8762f', 1.35, .75, .85); }); marktstand(b, I, -8, 8, 2.4, '#3f6b57', '#efe3cc', b => { for (let i = 0; i < 4; i++) b.kasten('gold', .05, .95, .015, -.9 + i * .5, 1.03, 0, 0, '#9aa1a9', false, 1.5); });
  for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (i % 10 < 2) continue; const x = I.x + Math.cos(a) * 32, z = I.z + Math.sin(a) * 32; b.an(x, uHoehe(x, z) - .1, z, -a + Math.PI / 2).kasten('holz', 4.7, .12, .1, 0, .95, 0, 0, '#a98a64', false).kasten('holz', 4.7, .12, .1, 0, .5, 0, 0, '#94754f', false).kasten('holz', .16, 1.3, .16, 0, 0, 0, 0, '#7d5c3e', false).hind(4.7, 1.1, .2, 0, 0, 0); }
  U.staende = [STAENDE[st], STAENDE[st + 1]];
}

/* ---------- alles zusammen ---------- */
function wasserBauen() {
  const alt = meer.material, w = new THREE.ShaderMaterial({ transparent: true, uniforms: { ...alt.uniforms, tWelt: { value: U.tex }, uNebel: { value: .0017 } }, vertexShader: alt.vertexShader, fragmentShader: alt.fragmentShader.replace(WELT_UV, `vec2 wUV(vec2 p){ return ((p-vec2(${U0X}.,${U0Z}.))/${UG}.+.5)/${UN + 1}.; }`) }), m = new THREE.Mesh(new THREE.CircleGeometry(1400, 64).rotateX(-Math.PI / 2), w); m.position.set(UX, 0, 0); m.renderOrder = 2; m.frustumCulled = false; U.g.add(m);
}
function* untenBauen() {
  if (U.fertig) return; U.g = new THREE.Group(); U.g.visible = false; for (const t of uHoehenBauen()) yield t;
  for (let j = 0; j < STN; j++) for (let i = 0; i < STN; i++) U.stuecke.push({ i, j, x: U0X + (i + .5) * STK * UG, z: U0Z + (j + .5) * STK * UG, st: 0, m: null }); wasserBauen(); yield 'Wiesen säen';
  uPflanzen(); blumenBauen(); yield 'Rastplätze anlegen'; uRasten(); yield 'Lager aufschlagen';
  for (const t of lagerAlle()) yield t; { const f = ferne.clone(); f.position.set(UX, 330, 0); f.visible = true; U.g.add(f); }
  uKarteBauen(); szene.add(U.g); U.g.traverse(o => [].concat(o.material || []).forEach(wolkig)); U.fertig = true; yield 'Fast geschafft';
}
function weltSetzen(an) {
  U.an = an; uTief.value = an ? 1 : 0; obenG.visible = !an; an ? (szene.fog.density = .0017, szene.fog.color.setRGB(.66, .75, .83)) : (szene.fog.density = .0032, szene.fog.color.setRGB(.74, .76, .77)); if (U.g) U.g.visible = an; uGras.tWelt.value = an ? U.tex : tWelt; an ? uGras.uWU.value.set(U0X, U0Z, 1 / UG / (UN + 1), .5 / (UN + 1)) : uGras.uWU.value.set(HO, HOZ, 1 / (HN + 1), .5 / (HN + 1));
  SP.angreifer.clear(); SP.kampf = SP.samWut = 0; SP.insel = null; SP.sicher = null; SP.ziel = null; SP.ort = null; if (SP.drache.modus !== 'schlaf') SP.drache.neustart(); STAND.unten.da = an; U.pz = null; gegnerAnzeige();
}
function untenTick(dt) {
  const h = SP.held.pos, k = kamera.position; stueckeTick(k); if (!U.pz || Math.hypot(U.pz[0] - h.x, U.pz[1] - h.z) > 9) { U.pz = [h.x, h.z]; poolsFuellen(h.x, h.z); } if (!U.bz || Math.hypot(U.bz[0] - h.x, U.bz[1] - h.z) > 5) { U.bz = [h.x, h.z]; if (h.y - uHoehe(h.x, h.z) < 60) blumenFuellen(h.x, h.z); }
  blumen.visible = gras.visible = k.y - uHoehe(k.x, k.z) < 55; lagerTick(dt); ringeTick(dt);
  for (const w of U.wind) if (Math.hypot(w.x - k.x, w.z - k.z) < 90 && R() < dt * 22) { const a = R() * 6.28, r = rnd(1, 5); TEILCHEN.neu(w.x + Math.cos(a) * r, w.y + rnd(0, 3), w.z + Math.sin(a) * r, 0, rnd(6, 12), 0, 1.6, .16, .05, .7, 1.3, 1.8, 0); }
  /* Namen der Orte */
  let o = null; for (const q of uOrte) if (Math.hypot(h.x - UX - q.x, h.z - q.z) < q.r + 12) o = q; if (!o) for (const q of BERGE) if (Math.hypot(h.x - UX - q.x, h.z - q.z) < q.r * .8) o = q; if (!o) for (const q of SEEN) if (Math.hypot(h.x - UX - q.x, h.z - q.z) < q.r) o = q;
  if (o && o !== SP.ort && !SP.held.schirm) { SP.ort = o; ortZeigen(o.n); }
  TON.gebiet = SP.bossDa ? 'boss' : SP.kampf > 0 ? 'kampf' : 'wiesen';
}
function ortZeigen(n) { const g = $('gebiet'); g.textContent = n; g.style.opacity = 1; clearTimeout(SP.gT); SP.gT = setTimeout(() => g.style.opacity = 0, 2600); }

/* ---------- Karten: klein oben rechts und groß im Menü ---------- */
function uKarteBauen() {
  const N = 350, c = U.bild = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), im = x.createImageData(N, N), n = UN + 1; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * 2 * n + i * 2, y = U.H[k], s = clamp(1 + (U.H[k - 1] - U.H[k + 1] || 0) * .11, .55, 1.4), w = y < 0, S = U.S, q = k * 4, a = S[q] / 255, g = S[q + 1] / 255, f = S[q + 2] / 255, o = (j * N + i) * 4; im.data.set(w ? [84 + y * 6, 148 + y * 8, 178 + y * 5, 255] : [(214 * a + 128 * g + 150 * f) * s, (186 * a + 164 * g + 142 * f) * s, (128 * a + 78 * g + 130 * f) * s, 255], o); } x.putImageData(im, 0, 0);
}
const lagerFrei = l => STAND.unten.lager.includes(l.nr);
function uZeichen(x, m) { /* m = Größe */
  for (const w of U.wind) { x.fillStyle = '#7fd4ff'; x.strokeStyle = '#1d3a52'; x.lineWidth = m * .3; x.beginPath(); x.arc((w.x - U0X) / 4, (w.z - U0Z) / 4, m * .9, 0, 7); x.fill(); x.stroke(); }
  for (const l of LAGER) { const X = (UX + l.x - U0X) / 4, Z = (l.z - U0Z) / 4, g = m * (l.boss ? 1.5 : 1.1); x.fillStyle = lagerFrei(l) ? '#58b84a' : l.boss ? '#7a2bc0' : '#d8302a'; x.strokeStyle = '#fff'; x.lineWidth = m * .3; x.beginPath(); x.moveTo(X, Z - g * 1.2); x.lineTo(X + g, Z + g * .8); x.lineTo(X - g, Z + g * .8); x.closePath(); x.fill(); x.stroke(); }
  for (const t of TRUHEN) if (t.unten && !t.auf) { x.fillStyle = '#ffd23f'; x.strokeStyle = '#3a2410'; x.lineWidth = m * .2; x.beginPath(); x.rect((t.x - U0X) / 4 - m * .6, (t.z - U0Z) / 4 - m * .6, m * 1.2, m * 1.2); x.fill(); x.stroke(); }
}
function uKarte() {
  const c = $('karte'), x = c.getContext('2d'), h = SP.held.pos, Z = 3.1, X = (h.x - U0X) / 4, Y = (h.z - U0Z) / 4; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#5490b0'; x.fillRect(0, 0, 264, 264); x.setTransform(Z, 0, 0, Z, 132 - X * Z, 132 - Y * Z); x.drawImage(U.bild, 0, 0); uZeichen(x, 3);
  for (const w of WESEN) if (w.lager && !w.weg && w.hp > 0 && w.pos.distanceTo(h) < 170) { x.fillStyle = '#ff4030'; x.beginPath(); x.arc((w.pos.x - U0X) / 4, (w.pos.z - U0Z) / 4, w.boss ? 1.6 : .9, 0, 7); x.fill(); }
  x.translate(X, Y); x.rotate(-SP.held.yaw + Math.PI); x.scale(.42, .42); x.fillStyle = '#fff'; x.strokeStyle = '#000'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(0, -10); x.lineTo(7, 7.500); x.lineTo(0, 3.800); x.lineTo(-7, 7.500); x.closePath(); x.fill(); x.stroke();
}
function uTafel(I, zeile) {
  const c = document.createElement('canvas'); c.id = 'doppel'; c.width = c.height = 1050; const x = c.getContext('2d'); x.save(); x.scale(3, 3); x.drawImage(U.bild, 0, 0); uZeichen(x, 4.6); x.restore(); x.textAlign = 'center'; x.font = '700 30px "Grenze Gotisch",serif'; x.lineWidth = 6; x.lineJoin = 'round';
  const schrift = (t, X, Z, f) => { x.strokeStyle = '#1a1420cc'; x.strokeText(t, X, Z); x.fillStyle = f; x.fillText(t, X, Z); }, um = (a, b) => [(UX + a - U0X) * .75, (b - U0Z) * .75]; for (const o of uOrte) { const [X, Z] = um(o.x, o.z); schrift(o.n.replace('Lager ', '').replace('Rast am ', '').replace('Rast ', ''), X, Z + 44, '#fff'); } for (const o of BERGE) { const [X, Z] = um(o.x, o.z); schrift(o.n, X, Z, '#ffe9a0'); }
  { const p = SP.held.pos, X = (p.x - U0X) * .75, Z = (p.z - U0Z) * .75; x.fillStyle = '#fff'; x.strokeStyle = '#b3261e'; x.lineWidth = 7; x.beginPath(); x.arc(X, Z, 13, 0, 7); x.fill(); x.stroke(); } I.append(c);
  const S = STAND.unten, n = S.lager.length, b = S.bosse.length; zeile('Alle Lager befreien', n < LAGER.length ? 'Rot und lila sind besetzte Lager. Besiege dort jeden Gegner einmal.' + (S.runde ? ' Schon ' + S.runde + '-mal geschafft!' : '') : 'Geschafft! Gleich kommen alle Gegner wieder.', n < LAGER.length ? 'trag' : 'fertig', [n + '\u00a0/\u00a0' + LAGER.length]);
  for (const id in BOSSE) { const B = BOSSE[id], da = S.bosse.includes(id); zeile(B.name, da ? 'Besiegt!' : 'Wartet hier: ' + LAGER.find(l => l.boss === id).n, da ? 'fertig' : '', [da ? 'geschafft' : 'offen']); } zeile('Truhen der großen Welt', 'Auf den Berggipfeln und in den Lagern', S.truhen.length >= U_TRUHEN.length ? 'fertig' : '', [S.truhen.length + '\u00a0/\u00a0' + U_TRUHEN.length]);
  zeile('Zurück zu den Inseln', 'Geht auch an jedem Rastplatz mit dem Aufwind.', '', ['Hinauf', () => { menue(false); untenWeg(); }]);
}

/* ---------- Gleitschirm: Aussehen ---------- */
function schirmForm() {
  const f = new Form(), nx = 44, L = [[-.4, 0], [-.36, .07], [-.2, .15], [.05, .17], [.35, .1], [.6, 0], [.3, -.01], [0, -.02], [-.25, -.03]], m = L.length, pos = [], idx = [], P = (a, z, y) => { const k = Math.cos(a * 1.05), c = 2.5 * Math.pow(Math.max(0, k), .45), r = 4.3 + y * c + .05 * Math.abs(Math.sin(a * 11)); return [Math.sin(a) * r, .3 + Math.cos(a) * r, -z * c]; };
  for (let i = 0; i <= nx; i++) for (const [z, y] of L) pos.push(...P((i / nx * 2 - 1) * 1.16, z, y)); for (let i = 0; i < nx; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const q = g.toNonIndexed(); q.computeVertexNormals(); { const N = g.clone(); N.computeVertexNormals(); const nn = q.attributes.normal; idx.forEach((v, i) => nn.setXYZ(i, N.attributes.normal.getX(v), N.attributes.normal.getY(v), N.attributes.normal.getZ(v))); }
  f.tu(q, (x, y) => { const a = Math.atan2(x, y - .3), k = Math.floor((a / 1.16 + 1) / 2 * 11 + .001); return [0, 10].includes(k) ? '#f3e6c8' : k % 2 ? '#c8321f' : k === 5 ? '#f0b02c' : '#f3e6c8'; }, 0, .8);
  const e = V3(), a = V3(), qu = new THREE.Quaternion(); for (const s of [-1, 1]) { for (const w of [.18, .5, .82, 1.1]) for (const z of [-.3, .25]) { a.set(s * .24, .12, 0); e.set(...P(s * w, z, -.02)); const l = a.distanceTo(e), c = new THREE.CylinderGeometry(.008, .008, l, 4); c.applyQuaternion(qu.setFromUnitVectors(V3(0, 1, 0), e.clone().sub(a).normalize())); f.tu(c, '#d8cfb8', 0, .9, (a.x + e.x) / 2, (a.y + e.y) / 2, (a.z + e.z) / 2); } f.zy(.016, .016, .2, s * .24, .02, 0, '#5b3820', 0, .7, 0, 0, Math.PI / 2); } return f;
}
let schirmNetz = null;
function schirmMalen(dt) {
  const h = SP.held; if (!schirmNetz) { if (!h.schirm) return; schirmNetz = new THREE.Mesh(schirmForm().fertig(), MAT.figur); schirmNetz.castShadow = true; schirmNetz.frustumCulled = false; szene.add(schirmNetz); }
  h.schirmA = clamp((h.schirmA || 0) + (h.schirm ? dt * 3.2 : -dt * 5), 0, 1); schirmNetz.visible = h.schirmA > 0; if (!schirmNetz.visible) return; const k = h.schirmA, e = 1 - (1 - k) ** 3; schirmNetz.position.copy(h.w[DL]).lerp(h.w[DR], .5); schirmNetz.rotation.set(h.schirmN || 0, h.yaw, -(h.schirmK || 0), 'YXZ'); schirmNetz.scale.set(lerp(.12, 1, e), lerp(.3, 1, e), lerp(.3, 1, e));
}
/* ---------- fliegen ---------- */
function schirmAuf() { const h = SP.held; loslassen(); h.schirm = true; h.doppel = true; h.saltoT = h.salto = 0; h.schlag = -1; h.schleuder = false; h.amBoden = false; h.schirmK = h.schirmN = 0; TON.schwung(); TON.r('lowpass', 300, 900, .5, .5); if (!SP.schirmTipp || SP.schirmTipp < 2) { SP.schirmTipp = (SP.schirmTipp || 0) + 1; melde('Links und rechts lenken. Vorne: schneller. Zurück: länger oben bleiben. Springen: loslassen.', 6500); } }
function schirmZu(sanft) { const h = SP.held; h.schirm = false; h.schirmK = 0; if (sanft) { TON.landung(); h.v.y = 0; } }
/* Springen in der Luft; liefert true, wenn der Sprung verbraucht ist */
function schirmSprung() {
  const h = SP.held, p = h.pos; if (h.schirm) { if (!U.an && hoehe(p.x, p.z) < -50) return true; schirmZu(); h.v.y = Math.min(h.v.y, 0); return true; }
  if (!STAND.unten.gleiter || h.amBoden || h.klett || h.schw || h.kojote > 0 || SP.wechsel) return false; const hoch = p.y - boden(p.x, p.y, p.z).y; if (h.doppel && hoch > 2.2 || hoch > 8) { schirmAuf(); return true; } return false;
}
function schirmTick(dt, ix, iy) {
  const h = SP.held, p = h.pos, w = U.an ? windBei(p) : null, tief = !U.an && hoehe(p.x, p.z) < -50 && p.y < 1; h.schirmK = lerp(h.schirmK || 0, ix * .5, Math.min(1, dt * 3)); h.schirmN = lerp(h.schirmN || 0, iy * .22, Math.min(1, dt * 3)); h.yaw -= h.schirmK * 2.7 * dt;
  const v = 13 + (iy > 0 ? iy * 6 : iy * 5.5); let s = -(iy > 0 ? 2.3 + iy * 3.6 : 2.3 + iy * .8) - Math.abs(h.schirmK) * 1.6; if (tief) s -= 3.5; /* im Aufwind: ohne Lenken bleibt man in der Mitte und steigt, mit vorne fliegt man hinaus */ if (w) s = clamp((w.y + AUFWIND + 2 - p.y) * .8, -2.3, 11); const mitte = w && Math.abs(ix) < .25 && Math.abs(iy) < .25, f = Math.min(1, dt * (mitte ? 3 : 1.8)); if (mitte) h.yaw += dt * .35; h.v.x = lerp(h.v.x, mitte ? clamp((w.x - p.x) * 1.4, -5, 5) : Math.sin(h.yaw) * v * (w ? .6 : 1), f); h.v.z = lerp(h.v.z, mitte ? clamp((w.z - p.z) * 1.4, -5, 5) : Math.cos(h.yaw) * v * (w ? .6 : 1), f); h.v.y = lerp(h.v.y, s, Math.min(1, dt * (h.v.y < s ? 3.5 : 2))); if (U.an) h.v.y = Math.min(h.v.y, Math.max(0, 235 - p.y));
  if (!KAM.hand) { KAM.yaw += winkelDiff(KAM.yaw, h.yaw) * Math.min(1, dt * 2.4); KAM.nick = lerp(KAM.nick, .3, Math.min(1, dt)); } if (!U.an && p.y < -45 && !SP.wechsel) untenHin();
}
function schirmKontext(p) {
  const h = SP.held, S = STAND.unten; if (U.an) { const w = windBei(p); if (!w) return null; if (h.schirm) return p.y > w.y + AUFWIND * .7 ? ['Hinauf zu den Inseln', untenWeg] : null; return ['Mit dem Aufwind fliegen', () => { h.pos.y += .2; h.v.y = 9; h.sprungZeit = .3; h.kojote = 0; schirmAuf(); }]; }
  const o = GEISTER.schirm; if (S.gleiter || !gleiterFrei() || Math.hypot(o.x - p.x, o.z - p.z) > 2.4 || Math.abs(o.y - p.y) > 2) return null; return ['Gleitschirm nehmen', gleiterNehmen];
}
/* ---------- der Gleitschirm im Tempel ---------- */
let gleiterG;
function gleiterBauen(ziel) {
  const o = GEISTER.schirm, b = new Bau(); gleiterG = new THREE.Group(); gleiterG.position.set(o.x, o.y, o.z); gleiterG.rotation.y = o.ry; b.an(0, 0, 0).kasten('marmor', 1.1, .7, 1.1, 0, 0, 0, 0, '#f3ead9', false).kasten('gold', 1.2, .08, 1.2, 0, .7, 0, 0, '#ffcf6a', false); b.fertig(gleiterG);
  const m = new THREE.Mesh(schirmForm().fertig(), MAT.figur); m.scale.setScalar(.34); m.position.y = 1.15; m.castShadow = true; gleiterG.add(m); gleiterG.m = m; const s = torStrahl.clone(); s.scale.set(.6, 1, .6); s.position.set(0, 0, 0); s.visible = true; gleiterG.add(s); gleiterG.visible = false; ziel.add(gleiterG); gleiterG.h = hindernis({ x: o.x, z: o.z, r: .72, y0: o.y - .2, y1: o.y + .78 }); gleiterG.h.aus = true;
}
function gleiterTick(dt) { const an = !STAND.unten.gleiter && gleiterFrei(); gleiterG.visible = an; gleiterG.h.aus = !an; if (!an) return; gleiterG.m.rotation.y += dt * .6; const o = GEISTER.schirm; if (Math.hypot(o.x - kamera.position.x, o.z - kamera.position.z) < 50 && R() < dt * 12) TEILCHEN.neu(o.x + rnd(-.9, .9), o.y + rnd(.6, 2.6), o.z + rnd(-.9, .9), 0, .6, 0, 1.2, .11, .02, 2.4, 1.8, .6, 0); }
const wartenText = t => { let e = $('wartet'); if (!e) { e = document.createElement('div'); e.id = 'wartet'; e.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:20px;font:700 clamp(30px,6vw,54px)/1.1 "Grenze Gotisch",serif;color:#6d1612;pointer-events:none'; document.body.append(e); } e.textContent = t; e.hidden = !t; };
/* baut die große Welt hinter dem weißen Bild auf, danach ist der Sprung ohne Warten */
async function untenLaden() { if (U.fertig) return; for (const t of untenBauen()) { wartenText(t + ' …'); await new Promise(r => setTimeout(r, 25)); } if (BILDTEIL.an) bildner.setRenderTarget(BILDTEIL.ziel); bildner.compile(szene, kamera); bildner.setRenderTarget(null); wartenText(''); }
const warte = ms => new Promise(r => setTimeout(r, ms));
async function gleiterNehmen() {
  if (SP.wechsel) return; SP.wechsel = true; SP.pause = true; STAND.unten.gleiter = 1; TON.truhe(); $('blende').classList.add('an'); await warte(750); try { await untenLaden(); } catch (e) { console.error(e); wartenText(''); } sichern(); SP.wechsel = false; SP.pause = false; $('blende').classList.remove('an'); TON.erfolg();
  melde('Du hast den Gleitschirm! Spring von einer Insel und drück in der Luft nochmal Springen.', 9000);
}
/* ---------- hinunter und wieder hinauf ---------- */
async function untenHin() {
  SP.wechsel = true; $('blende').classList.add('an'); await warte(750); const h = SP.held; SP.pause = true; try { await untenLaden(); } catch (e) { console.error(e); wartenText(''); SP.pause = false; SP.wechsel = false; $('blende').classList.remove('an'); heldHin(...startOrt()); melde('Das hat nicht geklappt. Versuch es bitte noch einmal.', 5000); return; }
  if (SP.ko || !STAND.unten.gleiter) { SP.wechsel = SP.pause = false; $('blende').classList.remove('an'); return; }
  const x = clamp(h.pos.x, -260, 260) * .55, z = clamp(h.pos.z + 30, -260, 260) * .55; weltSetzen(true); if (h.rag) h.aufstehen(); h.pos.set(UX + x, Math.max(uHoehe(UX + x, z), 0) + 165, z); h.schirm = true; h.schirmA = 1; h.v.set(Math.sin(h.yaw) * 13, -2, Math.cos(h.yaw) * 13); h.tick(.001); KAM.p.copy(h.pos); KAM.yaw = h.yaw; KAM.nick = .35; h.schw = h.klett = false; stueckeTick(h.pos, true); sichern(); await warte(120); SP.wechsel = false; SP.pause = false; $('blende').classList.remove('an'); ortZeigen('Die große Welt');
  if (!STAND.unten.war) { STAND.unten.war = 1; melde('Such dir einen Landeplatz! Rote Dreiecke auf der Karte sind Römerlager, blaue Punkte sind Rastplätze.', 9000); }
}
async function untenWeg() {
  if (SP.wechsel || !U.an) return; SP.wechsel = true; SP.pause = true; $('blende').classList.add('an'); await warte(750); const h = SP.held, o = GEISTER.gipfel; if (h.schirm) schirmZu(); if (SP.abbau) abbauEnde(); sichern(); weltSetzen(false); heldHin(o.x, o.z, o.y); h.yaw = h.yawAlt = KAM.yaw = o.ry - 1.3; SP.insel = null; h.amBoden = true; sichern(); SP.wechsel = false; SP.pause = false; $('blende').classList.remove('an'); melde('Zurück auf dem Palastberg. Spring einfach wieder hinunter!', 5000);
}
/* zum nächsten Rastplatz (nach dem Umkippen oder wenn man feststeckt) */
function rastHin(r) { const p = SP.held.pos; if (!r) { let bd = 1e9; for (const q of RASTEN) { const d = Math.hypot(q.X - p.x, q.z - p.z); if (d < bd) { bd = d; r = q; } } } const x = r.hof ? r.X : r.X + 6.5, z = r.hof ? r.z + 7 : r.z - 3; heldHin(x, z, uHoehe(x, z) + .2); SP.held.yaw = SP.held.yawAlt = KAM.yaw = Math.atan2(UX - x, -z); }
