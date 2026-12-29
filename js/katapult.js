/* Inselklinge – Katapulte zum Draufstellen, dazu die Wege der Krieger über die Brücken */
'use strict';
/* ---------- Katapulte: auf jeder Insel eins ---------- */
const KATAPULTE = [], LOEFFEL = 2.7;
let zielPunkte, zielRing, zielLicht;
/* freier, ebener Platz: in Kreisen um den Wunschort suchen */
function freierPlatz(I, wx, wz, frei, rand) {
  const orte = Object.values(TRUHEN_ORT);
  for (let i = 0; i < 420; i++) {
    const a = i * 2.4, r = Math.sqrt(i) * 1.5, x = wx + Math.cos(a) * r, z = wz + Math.sin(a) * r; if (kante(x, z) < rand || inselBei(x, z) !== I) continue; const y = hoehe(x, z); if (y < 1.8) continue; let ok = true;
    for (let k = 0; k < 16 && ok; k++) { const q = k / 16 * 6.283, rr = k % 2 ? frei : frei * .55, X = x + Math.cos(q) * rr, Z = z + Math.sin(q) * rr; if (Math.abs(hoehe(X, Z) - y) > .75 || nahe(X, Z).some(o => o.y1 > y + .3 && o.y0 < y + 3 && drin(o, X, Z, .6))) ok = false; }
    if (ok && nahe(x, z).some(o => o.y1 > y + .3 && o.y0 < y + 3 && drin(o, x, z, .8))) ok = false;
    if (ok && (I.anker.some(q => Math.hypot(q[0] - x, q[1] - z) < 7) || orte.some(o => Math.hypot(o.x - x, o.z - z) < 5) || KATAPULTE.some(o => Math.hypot(o.x - x, o.z - z) < 8))) ok = false;
    if (ok) return { x, y, z };
  }
  return null;
}
function katapulteBauen(szene) {
  const g = new THREE.Group(), a = new Bau(); a.an(0, 0, 0);
  for (const q of [-1, 1]) { a.kasten('holz', .3, .35, 4.6, q * 1.1, .3, 0, 0, '#8d6a48', false).kasten('holz', .26, 2, .26, q * 1.1, .5, .9, 0, '#8d6a48', false).kasten('holz', .2, 2.3, .2, q * 1.1, .5, 1.5, 0, '#7d5c3e', false, -.5); for (const w of [-1.7, 1.7]) a.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.62, .62, .2, 16), 1.6), q * 1.35, .62, w, 0, '#7d5c3e', 0, Math.PI / 2); }
  a.kasten('holz', 2.4, .26, .26, 0, 2.3, .9, 0, '#8d6a48', false).kasten('holz', 2.4, .24, .24, 0, .45, .6, 0, '#8d6a48', false).kasten('holz', 2.4, .2, .3, 0, .3, -2, 0, '#8d6a48', false).kasten('stoff', .5, .8, .04, 0, 1.45, 1.06, 0, '#c2452f', false); a.fertig(g);
  const arm = new THREE.Group(), c = new Bau(); c.an(0, 0, 0).kasten('holz', .26, .22, 3.2, 0, 0, -1.4, 0, '#a98258', false).zyl('holz', .95, .7, .3, 0, 0, -3.3, '#a98258', false, 18).kasten('stoff', .34, .3, .3, 0, -.03, -.6, 0, '#c9b48a', false); c.fertig(arm); arm.position.set(0, .7, .6); g.add(arm);
  const S = startOrt(), wo = { kristall: [S[0] + 3, S[1] + 13], dorf: [INS.dorf.x - 24, INS.dorf.z - 12], berg: [INS.berg.x - 30, INS.berg.z + 26], drache: [INS.drache.x + 12, INS.drache.z + 34], lager: [9, -9.5], markt: [INS.markt.x + 26, INS.markt.z + 14] };
  for (const I of INSELN) {
    const p = I.id === 'lager' ? { x: 9, z: -9.5, y: hoehe(9, -9.5) } : freierPlatz(I, ...wo[I.id], 3.6, 9); if (!p) continue;
    const m = g.clone(), ry = Math.atan2(I.id === 'lager' ? INS.berg.x - p.x : -p.x, I.id === 'lager' ? INS.berg.z - p.z : -p.z); m.position.set(p.x, p.y, p.z); m.rotation.y = ry; szene.add(m);
    KATAPULTE.push({ ...p, I, m, arm: m.children[m.children.length - 1], ry, dreh: ry, spann: 0 }); hindernis({ x: p.x, z: p.z, r: 1.5, y0: p.y - 1, y1: p.y + .95 });
  }
  /* sichere Landeplätze: Mitte der Zielinsel, ein Stück auf den Abflugort zu */
  for (const K of KATAPULTE) { K.nach = []; for (const I of INSELN) { if (I === K.I) continue; const w = Math.atan2(K.x - I.x, K.z - I.z); let p; if (I.id === 'berg') { const r = GEISTER.palast.ry; p = { x: I.x + Math.sin(r) * 14, z: I.z + Math.cos(r) * 14, y: GIPFEL }; } else p = freierPlatz(I, I.x + Math.sin(w) * I.r * .3, I.z + Math.cos(w) * I.r * .3, 3.2, 14); if (p) K.nach.push({ I, ...p, d: Math.hypot(p.x - K.x, p.z - K.z), a: Math.atan2(p.x - K.x, p.z - K.z) }); }
    /* so hoch fliegen, dass kein Fels und kein Haus im Weg ist */
    K.nach = K.nach.filter(n => { for (let T = clamp(2.3 + n.d / 95, 2.6, 5); T < 8.5; T += .35) { n.T = T; K.dreh = n.a; if (freieBahn(flug(K, n))) { K.dreh = K.ry; return true; } } K.dreh = K.ry; return false; }); }
  const mat = f => new THREE.MeshBasicMaterial({ color: f, fog: false, transparent: true, opacity: .95, depthWrite: false });
  zielPunkte = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat('#fff1c4'), 30); zielRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 3.2, 40).rotateX(-Math.PI / 2), mat('#7dff7a')); zielRing.material.side = THREE.DoubleSide; zielRing.material.depthTest = false;
  zielLicht = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.4, 60, 20, 1, true).translate(0, 30, 0), new THREE.MeshBasicMaterial({ color: '#7dff7a', fog: false, transparent: true, opacity: .3, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  for (const o of [zielPunkte, zielRing, zielLicht]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 5; szene.add(o); }
}
const loeffel = K => [K.x - Math.sin(K.dreh) * LOEFFEL, K.z - Math.cos(K.dreh) * LOEFFEL];
function katapultNah(p) { for (const K of KATAPULTE) if (Math.abs(p.y - K.y) < 2 && Math.hypot(K.x - p.x, K.z - p.z) < 3.9) return K; return null; }
function aufsteigen(K) {
  const h = SP.held; loslassen(); SP.ziel = K; SP.zielNr = 0; SP.stufe = true; SP.anderes = null; h.v.set(0, 0, 0); h.rolleT = 0; h.schlag = -1; EIN.sprung = 0; TON.klick();
  if (K.I.id === 'lager') KAM.yaw = K.ry; else { let b = null; for (const n of K.nach) if (!b || Math.abs(winkelDiff(KAM.yaw, n.a)) < Math.abs(winkelDiff(KAM.yaw, b.a))) b = n; KAM.yaw = b.a; } KAM.nick = .3; melde('Schau dorthin, wo du landen willst. Mit Springen steigst du wieder ab.', 5500);
}
/* Flugbahn zum Landeplatz: Anfangsgeschwindigkeit und Dauer */
function flug(K, n) { const [x, z] = loeffel(K), y = K.y + 1.3, d = Math.hypot(n.x - x, n.z - z), T = n.T || clamp(2.3 + d / 95, 2.6, 5); return { x, y, z, T, vx: (n.x - x) / T, vy: (n.y + .3 - y) / T + 11 * T, vz: (n.z - z) / T }; }
function freieBahn(f) {
  for (let t = .1; t < f.T - .12; t += .03) { const x = f.x + f.vx * t, y = f.y + f.vy * t - 11 * t * t, z = f.z + f.vz * t, e = t > f.T - .6 ? .3 : 1.2; if (y < hoehe(x, z) + e * .8) return false; if (t > .3 && nahe(x, z).some(o => y < o.y1 + .5 && y > o.y0 - 1.9 && drin(o, x, z, e * .6))) return false; }
  return true;
}
function zielTick(dt, ix, iy) {
  const h = SP.held, K = SP.ziel; KAM.yaw -= ix * dt * 1.3; const L = K.nach.filter(n => Math.abs(winkelDiff(KAM.yaw, n.a)) < .3).sort((a, b) => a.d - b.d);
  /* liegen zwei Inseln hintereinander, wählt man mit vor und zurück */
  const s = Math.abs(iy) > .5 ? Math.sign(iy) : 0; if (s && !SP.stufe) SP.zielNr = clamp(SP.zielNr + s, 0, Math.max(0, L.length - 1)); SP.stufe = !!s; SP.zielNr = clamp(SP.zielNr, 0, Math.max(0, L.length - 1)); const n = SP.landung = L[SP.zielNr] || null; SP.mehrZiele = L.length > 1; if (SP.mehrZiele) { const o = L[SP.zielNr ? SP.zielNr - 1 : 1].I.name; if (o !== SP.anderes) { SP.anderes = o; melde('Es gibt noch ein Ziel in dieser Richtung. Steuere ' + (SP.zielNr ? 'zurück' : 'nach vorn') + ': ' + o, 5000); } } else SP.anderes = null;
  K.dreh += winkelDiff(K.dreh, n ? n.a : KAM.yaw) * Math.min(1, dt * 7); const [x, z] = loeffel(K); h.pos.set(x, K.y + .62, z); h.v.set(0, 0, 0); h.amBoden = true; h.klett = false; h.schw = false; h.yaw = h.yawAlt = K.dreh; h.anim = 'boden'; h.tempo = 0; h.tick(dt);
  if (n) {
    const f = flug(K, n), M = zielTick.M ||= new THREE.Matrix4(), N = zielPunkte.count; for (let i = 0; i < N; i++) { const t = (i + 1 + uZeit.value * 1.6 % 1) / (N + 1) * f.T, r = .16 + t * .16; M.makeScale(r, r, r).setPosition(f.x + f.vx * t, f.y + f.vy * t - 11 * t * t, f.z + f.vz * t); zielPunkte.setMatrixAt(i, M); } zielPunkte.instanceMatrix.needsUpdate = true;
    const p = 1.25 + Math.sin(uZeit.value * 4) * .15; zielRing.position.set(n.x, n.y + .4, n.z); zielRing.scale.setScalar(p); zielLicht.position.copy(zielRing.position);
  }
  zielPunkte.visible = zielRing.visible = zielLicht.visible = !!n; EIN.schlag = EIN.pack = EIN.rolle = EIN.fall = 0;
  if (EIN.sprung) { EIN.sprung = 0; SP.ziel = null; h.pos.set(K.x - Math.sin(K.dreh) * 4.3, K.y + .3, K.z - Math.cos(K.dreh) * 4.3); h.pos.y = boden(h.pos.x, K.y + 1, h.pos.z).y; return; }
  kontext();
}
function zielKnopf() { const n = SP.landung; return n ? ['Los! ' + n.I.name, schleudern] : ['Hier ist keine Insel', () => TON.klick()]; }
function schleudern() {
  const h = SP.held, K = SP.ziel, n = SP.landung; if (!K || !n) return; K.dreh = n.a; const f = flug(K, n); SP.ziel = null; h.pos.set(f.x, f.y, f.z); h.v.set(f.vx, f.vy, f.vz); h.schleuder = true; h.amBoden = false; h.sprungZeit = .2; h.yaw = KAM.yaw = n.a; h.doppel = true; K.spann = 1; TON.hoi(); TON.wumm(); SP.beben = .5; melde('Juhuuuu!');
}
function katapultTick(dt) {
  for (const K of KATAPULTE) { K.spann = Math.max(0, K.spann - dt * .5); const t = K.spann; K.arm.rotation.x = -.12 + (t > .92 ? (1 - t) / .08 : t / .92) * 1.45 * (t > 0 ? 1 : 0); if (SP.ziel !== K && !K.spann) K.dreh += winkelDiff(K.dreh, K.ry) * Math.min(1, dt * 1.5); K.m.rotation.y = K.dreh; }
  if (!SP.ziel) { zielPunkte.visible = false; zielRing.visible = zielLicht.visible = !!SP.held.schleuder; }
}

/* ---------- Wege: Krieger finden über die Brücken, statt in den Abgrund zu laufen ---------- */
const HOPS = {};
function hopsNeu() { for (const A of INSELN) { const H = HOPS[A.id] = { [A.id]: 0 }, q = [A.id]; while (q.length) { const i = q.shift(); for (const b of BRUECKEN) { const o = !b.sp.every(s => !s.kaputt) ? null : b.a === i ? b.b : b.b === i ? b.a : null; if (o && H[o] === undefined) { H[o] = H[i] + 1; q.push(o); } } } } }
hopsNeu();
/* Weg versperrt: stehen bleiben */
const steht = (x, z) => { const p = [x, z]; p.steht = true; return p; };
function ortVon(x, y, z) { if (kante(x, z) < 0) { const br = brueckeBei(x, z, y); return br ? BRUECKEN.find(b => b.a === br.s.a && b.b === br.s.b) : null; } return inselBei(x, z); }
const hopsZu = (id, B) => B.id ? HOPS[id][B.id] ?? 99 : Math.min(HOPS[id][B.a] ?? 99, HOPS[id][B.b] ?? 99);
/* nächster Zwischenpunkt auf dem Weg, oder null, wenn es geradeaus geht */
function umweg(w, tx, ty, tz) {
  const x = w.pos.x, z = w.pos.z, A = ortVon(x, w.pos.y, z), B = ortVon(tx, ty, tz); if (!A || !B) return null;
  const ende = (b, id, rein) => { const s = b.a === id ? -1 : 1; return s < 0 ? [b.ax + b.ux * s * rein, b.az + b.uz * s * rein] : [b.bx + b.ux * rein, b.bz + b.uz * rein]; };
  if (!A.id) { if (A === B) return null; const id = (brueckeHeil(A) ? hopsZu(A.a, B) <= hopsZu(A.b, B) : Math.hypot(x - A.ax, z - A.az) < Math.hypot(x - A.bx, z - A.bz)) ? A.a : A.b; return ende(A, id, id === 'lager' ? 13 : 5); }
  const ueber = (b, durch) => { const s = b.a === A.id ? 1 : -1, px = s > 0 ? b.ax : b.bx, pz = s > 0 ? b.az : b.bz, dx = x - px, dz = z - pz, l = (dx * b.ux + dz * b.uz) * s, q = Math.abs(dx * b.uz - dz * b.ux); if (l > -2 && q < 1.2) return durch ? ende(b, s > 0 ? b.b : b.a, 5) : null; if (A.id === 'lager' && Math.hypot(x, z) < 35 && q > 2) return [px - b.ux * s * 13, pz - b.uz * s * 13]; return [px, pz]; };
  if (A === B) {
    if (A.id !== 'lager') return null; const r = Math.hypot(x, z), rt = Math.hypot(tx, tz); if (r < 34 === rt < 34) return null; let b = null, bd = 9, wx = r < 34 ? tx : x, wz = r < 34 ? tz : z; for (const q of BRUECKEN) if (q.a === 'lager' || q.b === 'lager') { const s = q.a === 'lager' ? 1 : -1, d = Math.abs(winkelDiff(Math.atan2(wx, wz), Math.atan2(q.ux * s, q.uz * s))); if (d < bd) { bd = d; b = q; } }
    if (r < 34) return ueber(b, false); const s = b.a === 'lager' ? 1 : -1, q = Math.abs(x * b.uz - z * b.ux); return q > 2 ? [s > 0 ? b.ax : b.bx, s > 0 ? b.az : b.bz] : [b.ux * s * 27, b.uz * s * 27];
  }
  if (!B.id && !brueckeHeil(B)) return steht(x, z); if (!B.id && (B.a === A.id || B.b === A.id)) return ueber(B, false);
  let best = null, bh = 99; for (const b of BRUECKEN) { const o = !brueckeHeil(b) ? null : b.a === A.id ? b.b : b.b === A.id ? b.a : null; if (o) { const n = hopsZu(o, B); if (n < bh) { bh = n; best = b; } } } return best ? ueber(best, true) : steht(x, z);
}
/* Streifen: immer zwei Legionäre laufen vom Lager über eine Brücke und wieder zurück */
function streifenEinteilen() {
  const l = WESEN.filter(w => w.art === 'roemer' && !w.chef), ziele = ['kristall', 'dorf', 'markt'];
  [2, 3, 8, 11, 4, 7].forEach((nr, i) => { const w = l[nr], id = ziele[i >> 1], b = BRUECKEN.find(b => b.a === id && b.b === 'lager' || b.b === id && b.a === 'lager'), s = b.a === id ? -1 : 1, q = i % 2 ? 1.1 : -1.1, px = s < 0 ? b.ax : b.bx, pz = s < 0 ? b.az : b.bz; w.streife = { hin: [px + b.ux * s * 14 + b.uz * q, pz + b.uz * s * 14 - b.ux * q], raus: true, warte: 6 + (i >> 1) * 14 + i % 2 * 1.2 }; });
}
/* liefert das Laufziel der Streife oder null, wenn sie gerade steht */
function streifeZiel(w, dt) {
  const S = w.streife; if (S.warte > 0) { S.warte -= dt; return null; } const z = S.raus ? S.hin : [w.heim.x, w.heim.z]; if (Math.hypot(z[0] - w.pos.x, z[1] - w.pos.z) < 1.6) { S.warte = S.raus ? 12 : 20; S.raus = !S.raus; return null; } return z;
}
