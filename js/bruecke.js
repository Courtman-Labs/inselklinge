/* Inselklinge – Axt, kaputte Hängebrücken und die Brückenbauer */
'use strict';
const BAU_WARTE = 60, BAU_HOCH = 2.6, BAU_PLANKEN = 11, HAENGT = 1.46;
const brueckeHeil = b => b.sp.every(s => !s.kaputt);
const axtForm = () => new Form().zy(.016, .02, .86, 0, .27, 0, '#7a5230', 0, .75).tu(new THREE.CylinderGeometry(.17, .17, .022, 20, 1, false, -.62, 1.24).rotateZ(Math.PI / 2), '#a4adb6', 1, .3, 0, .62, .015).ka(.046, .1, .075, 0, .62, 0, '#5d636b', 1, .45).ka(.04, .07, .06, 0, .62, -.05, '#5d636b', 1, .45);
const hammerForm = () => new Form().zy(.014, .017, .44, 0, .12, 0, '#8a6238', 0, .75).ka(.06, .065, .17, 0, .34, 0, '#5d636b', 1, .45);

/* ---------- die Axt steckt nah am Start in einem Hackklotz ---------- */
let axtOrt = null;
function axtHinlegen(szene) {
  const S = startOrt(), p = freierPlatz(INS.kristall, S[0] - 5, S[1] + 2, 1.3, 9) || { x: S[0] - 5, z: S[1] + 2, y: hoehe(S[0] - 5, S[1] + 2) }, b = new Bau(); b.an(p.x, p.y - .1, p.z, 1).zyl('holz', .42, .47, .62, 0, 0, 0, '#a57c50', true, 16); b.fertig(szene);
  const m = new THREE.Mesh(axtForm().fertig(), MAT.figur); m.castShadow = true; m.position.set(p.x + .1, p.y + 1.05, p.z - .3); m.rotation.set(2.25, 0, 0); m.scale.setScalar(1.15); m.visible = !STAND.axt; szene.add(m); axtOrt = { ...p, m };
}
function axtNehmen() { STAND.axt = 1; axtOrt.m.visible = false; TON.truhe(); zaehle('axt'); melde('Axt gefunden! Geh an den Anfang einer Brücke, dann kannst du sie kappen.', 6000); sichern(); }

/* ---------- Brücke kappen ---------- */
function spanneNah(p) {
  for (const s of SPANNEN) { if (s.kaputt) continue; const dx = p.x - s.x0, dz = p.z - s.z0, l = dx * s.ux + dz * s.uz, q = dx * s.uz - dz * s.ux; if (l < -1 || l > s.L + 1 || Math.abs(q) > BB + .6) continue; if (Math.abs(spannY(s, clamp(l / s.L, 0, 1)) - p.y) < 1.3) return { s, l }; }
  return null;
}
function axtKontext(p) { const n = spanneNah(p); if (!n) return null; const fest = n.l < n.s.l0 || n.l > n.s.l1; return [fest ? 'Brücke kappen' : 'Kappen? Du fällst!', () => kappen(n.s, n.l)]; }
function kappen(s, l) { const h = SP.held; loslassen(); SP.abbau = { axt: s, l, n: 0, von: 3 }; h.yaw = Math.atan2(s.ux, s.uz) + (l > s.L / 2 ? Math.PI : 0); h.schlag = 0; h.schlagArt = 2; h.hacke = 'axt'; h.rennschlag = false; }
function axtTreffer() {
  const A = SP.abbau, h = SP.held, s = A.axt; if (s.kaputt) { A.fertig = true; return; } A.n++; TON.hack(); SP.beben = Math.max(SP.beben, .2); const x = h.pos.x + Math.sin(h.yaw) * .9, z = h.pos.z + Math.cos(h.yaw) * .9; for (let i = 0; i < 14; i++) TEILCHEN.neu(x, h.pos.y + .4, z, rnd(-3, 3), rnd(1, 4.5), rnd(-3, 3), .8, .1, .04, .62, .42, .22, 1, 12);
  if (A.n >= A.von) { A.fertig = true; brueckeBricht(s, A.l); }
}
function brueckeBricht(s, l) {
  const h = SP.held; s.kaputt = true; s.t = 0; s.schnitt = clamp(l, s.l0 + 1.2, s.l1 - 1.2); s.links = s.l0 + .2; s.rechts = s.l1 - .2; s.phase = 'kaputt'; s.leute = [];
  TON.wumm(); TON.r('lowpass', 900, 120, .9, .5); SP.beben = Math.max(SP.beben, .5);
  const auf = p => { const dx = p.x - s.x0, dz = p.z - s.z0, L = dx * s.ux + dz * s.uz; return L > s.links && L < s.rechts && Math.abs(dx * s.uz - dz * s.ux) < BB + .6 && Math.abs(p.y - spannY(s, L / s.L)) < 2.5; };
  for (const w of WESEN) if (!w.weg && !w.rag && auf(w.pos)) w.umfallen(rnd(-1, 1), 1.5, rnd(-1, 1), 3); for (const d of DINGE) if (!d.weg && auf(d.p)) d.wach = 3;
  seileSchneiden(s, true); hopsNeu(); zaehle('kappen'); melde(auf(h.pos) ? 'Uiuiui!' : 'Die Brücke ist ab! In einer Minute kommen die Brückenbauer.', 5000);
}
/* ---------- Bild der Brücke: jede Hälfte klappt um ihre Kante nach unten ---------- */
const _bT = [new THREE.Matrix4(), new THREE.Matrix4()], _bM = new THREE.Matrix4(), _bA = V3(), _bN = new THREE.Matrix4();
function klappen(s, phi) { _bA.set(s.uz, 0, -s.ux); for (const q of [0, 1]) { const l = q ? s.l1 : s.l0, x = s.x0 + s.ux * l, y = spannY(s, l / s.L, false), z = s.z0 + s.uz * l; _bT[q].makeTranslation(x, y, z).multiply(_bN.makeRotationAxis(_bA, q ? -phi : phi)).multiply(_bN.makeTranslation(-x, -y, -z)); } }
function seileSchneiden(s, ab) {
  const g = s.seil.geometry; if (!ab) { g.setIndex(new THREE.BufferAttribute(s.idx, 1)); return; }
  const P = s.basis, L = i => (P[i * 3] - s.x0) * s.ux + (P[i * 3 + 2] - s.z0) * s.uz, neu = []; for (let i = 0; i < s.idx.length; i += 3) { const a = L(s.idx[i]) < s.schnitt; if (L(s.idx[i + 1]) < s.schnitt === a && L(s.idx[i + 2]) < s.schnitt === a) neu.push(s.idx[i], s.idx[i + 1], s.idx[i + 2]); } g.setIndex(neu);
}
function brueckeZeichnen(s, phi, faellt) {
  klappen(s, phi); const A = s.seil.geometry.attributes.position, P = s.basis; for (let i = 0; i < A.count; i++) { const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2], l = (x - s.x0) * s.ux + (z - s.z0) * s.uz; if (l > s.l0 && l < s.l1) { _bA.set(x, y, z).applyMatrix4(_bT[l < s.schnitt ? 0 : 1]); A.setXYZ(i, _bA.x, _bA.y, _bA.z); } else A.setXYZ(i, x, y, z); } A.needsUpdate = true;
  for (let i = 0; i <= s.n; i++) {
    const l = i / s.n * s.L; _bM.fromArray(s.planken, i * 16);
    if (l > s.l0 && l < s.l1) {
      const los = h2(i, 77) < .55 || Math.abs(l - s.schnitt) < 1.6, da = l <= s.links || l >= s.rechts;
      if (los && !da) { if (faellt < 3.5) { const t = Math.max(0, faellt - h2(i, 5) * .5); _bN.makeRotationAxis(_bA.set(s.uz, .3, -s.ux).normalize(), t * (2 + h2(i, 9) * 5)); const x = _bM.elements[12], y = _bM.elements[13], z = _bM.elements[14]; _bM.setPosition(0, 0, 0).premultiply(_bN).setPosition(x + (h2(i, 3) - .5) * t * 5, y - 10 * t * t, z + (h2(i, 4) - .5) * t * 5); } else _bM.makeScale(0, 0, 0); } else if (phi) _bM.premultiply(_bT[l < s.schnitt ? 0 : 1]);
    }
    s.pm.setMatrixAt(s.von + i, _bM);
  }
  s.pm.instanceMatrix.needsUpdate = true;
}
function brueckeGanz(s) { s.kaputt = false; s.phase = null; s.links = s.rechts = 0; seileSchneiden(s, false); brueckeZeichnen(s, 0, 9); }
function alleBrueckenGanz() { for (const s of SPANNEN) if (s.kaputt) { brueckeGanz(s); for (const a of s.leute) a.weg = true; s.leute = []; } for (const a of ARBEITER) a.weg = true; hopsNeu(); }

/* ---------- die Brückenbauer ---------- */
const ARBEITER = [];
function arbeiterBauen() { for (let i = 0; i < 30; i++) { const a = new Figur(MENSCH, .97 + i % 3 * .03); a.ton = [[.86, .5, .14], [.3, .46, .58], [.62, .3, .2], [.42, .5, .24]][i % 4]; a.hautTon = .82 + h2(i, 4) * .25; a.art = 'arbeiter'; a.weg = true; a.nr = i; RUDEL.arbeiter.f.push(a); ARBEITER.push(a); } }
/* Stelle l Meter vom linken Brückenanfang, etwas seitlich */
function bauOrt(s, l, q, aus) { const x = s.x0 + s.ux * l + s.uz * q, z = s.z0 + s.uz * l - s.ux * q, y = l > s.l0 && l < s.l1 ? spannY(s, l / s.L) : Math.max(boden(x, Math.max(spannY(s, clamp(l / s.L, 0, 1)), 0) + .6, z).y, kante(x, z) > 0 ? hoehe(x, z) : -9); return aus.set(x, y, z); }
const _bo2 = V3();
function arbeiterGeht(a, s, l, q, dt, blick, tempo) {
  const d = l - a.bl; a.bl += clamp(d, -tempo * dt, tempo * dt); const geht = Math.abs(d) > .08; bauOrt(s, a.bl, q, _bo2); a.pos.x = _bo2.x; a.pos.z = _bo2.z; a.pos.y = a.neu ? _bo2.y : lerp(a.pos.y, _bo2.y, Math.min(1, dt * 14)); a.neu = false; a.tempo = geht ? Math.min(tempo, Math.abs(d) / dt) : 0; const w = Math.atan2(s.ux, s.uz) + ((geht && Math.abs(d) > .5 ? d > 0 : blick > 0) ? 0 : Math.PI); a.yaw += winkelDiff(a.yaw, w) * Math.min(1, dt * 8); return !geht;
}
function brueckenTick(dt) {
  if (axtOrt.m.visible && R() < dt * 5) TEILCHEN.neu(axtOrt.x + rnd(-.5, .5), axtOrt.y + rnd(.6, 1.3), axtOrt.z + rnd(-.5, .5), 0, .5, 0, 1, .12, .02, 2.4, 1.8, .6, 0);
  for (const s of SPANNEN) {
    if (!s.kaputt && !s.leute?.length) continue; s.t += dt; const h = SP.held;
    if (s.phase === 'kaputt') {
      if (s.t < 7) brueckeZeichnen(s, HAENGT * (1 - Math.exp(-s.t * 1.1) * Math.cos(s.t * 2.2)), s.t); else if (!s.ruht) { s.ruht = true; brueckeZeichnen(s, HAENGT, 9); }
      if (s.t > BAU_WARTE - 4 && !s.leute.length && !s.gerufen) { s.gerufen = true; const frei = ARBEITER.filter(a => a.weg).slice(0, SPANNEN.filter(q => q.kaputt).length > 3 ? 2 : 4); frei.forEach((a, i) => { a.weg = false; a.seite = i % 2; a.hinten = i > 1; a.neu = true; a.bl = a.seite ? s.L + (s.l1 < s.L - 3 ? 10 : 1.4) + (a.hinten ? .8 : 0) : -(s.l0 > 3 ? 10 : 1.4) - (a.hinten ? .8 : 0); a.start = a.bl; a.yaw = Math.atan2(s.ux, s.uz) + (a.seite ? Math.PI : 0); a.schlag = -1; bauOrt(s, a.bl, 0, a.pos); TEILCHEN.rauch(a.pos, 8); }); s.leute = frei; if (h.pos.distanceTo(bauOrt(s, s.L / 2, 0, _bo2)) < 130) melde('Die Brückenbauer kommen!', 3500); }
      if (s.t >= BAU_WARTE) { s.phase = 'hoch'; s.ruht = s.gerufen = false; TON.r('bandpass', 300, 700, 1.6, .25); }
    } else if (s.phase === 'hoch') {
      const k = clamp((s.t - BAU_WARTE) / BAU_HOCH, 0, 1); brueckeZeichnen(s, HAENGT * (1 - k * k * (3 - 2 * k)), 9); if (k >= 1) { s.phase = 'planken'; seileSchneiden(s, false); s.schritt = -1; }
    } else if (s.phase === 'planken') {
      const k = clamp((s.t - BAU_WARTE - BAU_HOCH) / BAU_PLANKEN, 0, 1), m = (s.l0 + s.l1) / 2; s.links = lerp(s.l0 + .2, m, k); s.rechts = lerp(s.l1 - .2, m, k); const n = Math.floor(k * s.n / 2); if (n !== s.schritt) { s.schritt = n; brueckeZeichnen(s, 0, 9); if (n % 3 === 0 && h.pos.distanceTo(bauOrt(s, s.links, 0, _bo2)) < 60) TON.hack(); }
      if (k >= 1) { brueckeGanz(s); hopsNeu(); s.phase = 'fertig'; s.t = 0; if (h.pos.distanceTo(bauOrt(s, s.L / 2, 0, _bo2)) < 130) { TON.erfolg(); melde('Die Brücke ist wieder ganz!', 3500); } }
    }
    const fertig = s.phase === 'fertig'; for (const a of s.leute) {
      const v = a.seite ? -1 : 1, rand = a.seite ? s.rechts : s.links, q = a.hinten ? (a.seite ? -.7 : .7) : 0;
      if (fertig) { a.traegt = false; a.schlag = -1; if (arbeiterGeht(a, s, a.start, q, dt, -v, 5.5) || s.t > 9) { TEILCHEN.rauch(a.pos, 8); a.weg = true; } }
      else { const da = arbeiterGeht(a, s, rand - v * (a.hinten ? 2.1 : .75), q, dt, v, 3.4), baut = s.phase === 'planken'; a.traegt = a.hinten && s.phase !== 'hoch'; if (!a.hinten && baut) { if (a.schlag < 0) { a.schlag = 0; a.schlagArt = 2; } a.schlag += dt / .6; if (a.schlag >= 1) a.schlag = 0; if (R() < dt * 5) { const p = bauOrt(s, rand, 0, _bo2); TEILCHEN.neu(p.x, p.y + .1, p.z, rnd(-1.5, 1.5), rnd(1, 2.5), rnd(-1.5, 1.5), .5, .06, .02, .7, .5, .28, 1, 10); } } else a.schlag = -1; if (da) a.tempo = 0; }
      if (a.pos.distanceTo(h.pos) < 90) a.tick(dt);
    }
    if (fertig) { s.leute = s.leute.filter(a => !a.weg); if (!s.leute.length) s.phase = null; }
  }
}
function brueckenKarte(x) { for (const s of SPANNEN) if (s.kaputt) { x.lineWidth = 5; x.strokeStyle = '#6f9dba'; x.beginPath(); x.moveTo(s.x0 + s.ux * s.links - HO, s.z0 + s.uz * s.links - HOZ); x.lineTo(s.x0 + s.ux * s.rechts - HO, s.z0 + s.uz * s.rechts - HOZ); x.stroke(); const mx = (s.x0 + s.x1) / 2 - HO, mz = (s.z0 + s.z1) / 2 - HOZ; x.lineWidth = 2; x.strokeStyle = '#b3261e'; x.beginPath(); x.moveTo(mx - 3, mz - 3); x.lineTo(mx + 3, mz + 3); x.moveTo(mx + 3, mz - 3); x.lineTo(mx - 3, mz + 3); x.stroke(); } }
