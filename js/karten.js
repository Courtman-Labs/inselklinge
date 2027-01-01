/* Inselklinge – Karten: Gegner zählen, Tor am Tempel, zweite Karte links nebendran */
'use strict';
/* gehört zu einer Karte; alles andere (Einstellungen) gilt überall. Namen nie umbenennen. */
const KARTENFELDER = () => ({ schwert: 'pfote', ruestung: 'keine', truhen: [], ninja: 'neutral', auftrag: false, auftragZahl: 0, begleiter: false, zaehler: {}, pos: null, taler: 0, inv: {}, hacke: 0, axt: 0, schliff: 0, panzer: 0, gekauft: [], besucht: [], besiegt: [], tipp: 0 });
const GEGNER = [];
const andere = () => STAND.karte === 2 ? 1 : 2, kartenName = k => k === 2 ? 'Linke Karte' : 'Rechte Karte';
function gegnerMerken() {
  let r = 0; for (const w of WESEN) if (w.art === 'roemer') w.key = w.chef ? 'zenturio' : 'r' + r++;
  BANDEN.forEach((b, i) => b.l.forEach((w, j) => w.key = 'b' + i + '-' + j)); for (const w of WESEN) if (w.key) GEGNER.push(w.key); GEGNER.push('drache');
  if (STAND.karte !== 2) STAND.karte = 1;
  if (!Array.isArray(STAND.besiegt)) { /* alter Spielstand: was sicher geschafft ist, zählt */ const z = STAND.zaehler || {}; STAND.besiegt = GEGNER.filter(k => k === 'drache' ? z.drache : k === 'zenturio' ? z.zenturio : k[0] === 'r' && z.roemer >= 15); }
}
const offen = () => GEGNER.filter(k => !STAND.besiegt.includes(k));
const torOffen = () => !!STAND.karten[andere()] || !offen().length;
/* beide Karten geschafft: dann liegt im Tempel der Gleitschirm */
const gleiterFrei = () => { const a = STAND.karten[andere()]; return !!a && !offen().length && Array.isArray(a.besiegt) && GEGNER.every(k => a.besiegt.includes(k)); };
function gegnerAnzeige() { if (U.an) { $('gegner').textContent = 'Lager befreit: ' + STAND.unten.lager.length + ' von ' + LAGER.length; return; } const n = GEGNER.length; $('gegner').textContent = 'Besiegt: ' + (n - offen().length) + ' von ' + n; }
function abhaken(key) {
  if (STAND.besiegt.includes(key)) return; STAND.besiegt.push(key); gegnerAnzeige(); sichern(); const n = offen().length;
  if (!n) setTimeout(() => { TON.erfolg(); melde(gleiterFrei() ? STAND.unten.gleiter ? 'Alle Gegner besiegt! Du hast beide Karten geschafft!' : 'Alle Gegner zweimal besiegt! Im Tempel auf dem Palastberg wartet ein Gleitschirm auf dich!' : 'Alle Gegner besiegt! Lauf zum Tempel auf dem Palastberg!', 9000); }, 2600);
  else if (n <= 5) setTimeout(() => melde(n === 1 ? 'Nur noch ein Gegner!' : 'Noch ' + n + ' Gegner!'), 2600);
}
function fehlt() {
  const o = offen(), r = o.filter(k => k[0] === 'r' || k === 'zenturio').length, b = o.filter(k => k[0] === 'b').length, t = [];
  if (r) t.push(r + ' Römer im Lager oder auf Streife'); if (b) t.push(b + ' Wegelagerer auf den Brücken'); if (o.includes('drache')) t.push('Glutzahn, der Drache');
  return t.length > 1 ? t.slice(0, -1).join(', ') + ' und ' + t.at(-1) : t[0] || 'niemand';
}

/* ---------- Tor ---------- */
let torNetz, torStrahl, ferne;
function torBauen(szene) {
  const o = GEISTER.tor, s = new THREE.Shape(); s.moveTo(-1.62, 0); s.lineTo(1.62, 0); s.lineTo(1.62, 3.38); s.absarc(0, 3.38, 1.62, 0, Math.PI, false); s.closePath();
  torNetz = new THREE.Mesh(new THREE.ShapeGeometry(s, 24), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uZeit, tDet: { value: tDetail }, uAn: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy-vec2(0.,2.4); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 vP; uniform float uZeit,uAn; uniform sampler2D tDet;
      void main(){ float r=length(vP), a=atan(vP.y,vP.x)+r*1.3-uZeit*.7; float n=texture2D(tDet,vec2(cos(a),sin(a))*r*.11+uZeit*.012).b*.6+texture2D(tDet,vP*.23+uZeit*.03).a*.4;
        vec3 zu=vec3(.10,.09,.10)*(.6+n*.8); vec3 auf=mix(vec3(.12,.30,.85),vec3(1.,.82,.45),smoothstep(.42,.72,n))*.75+vec3(1.1,.85,.4)*exp(-r*2.2); gl_FragColor=vec4(mix(zu,auf,uAn),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  torNetz.position.set(o.x, o.y, o.z); torNetz.rotation.y = o.ry; szene.add(torNetz);
  torStrahl = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.3, 150, 24, 1, true).translate(0, 75, 0), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uZeit },
    vertexShader: 'varying vec3 vN,vV; varying float vH; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-p.xyz; vH=position.y/150.; gl_Position=projectionMatrix*p; }',
    fragmentShader: 'varying vec3 vN,vV; varying float vH; uniform float uZeit; void main(){ float f=pow(abs(dot(normalize(vN),normalize(vV))),1.6); gl_FragColor=vec4(vec3(1.,.82,.45)*f*(1.-vH)*smoothstep(0.,.05,vH)*(.17+.03*sin(uZeit*2.)),1.); }' }));
  torStrahl.position.set(o.x, o.y, o.z); torStrahl.frustumCulled = false; torStrahl.renderOrder = 4; szene.add(torStrahl);
  /* die andere Karte: Umrisse der gleichen Inseln am Horizont, ganz leicht gebaut */
  const gs = []; for (const I of INSELN) {
    const nA = 30, B = I.id === 'berg', D = I.id === 'drache', L = [[0, B ? GIPFEL : D ? 9 : 5], [.42, B ? GIPFEL : D ? 15 : 5], [.72, B ? 22 : 4], [1, 2], [.95, -5], [.72, -16], [.42, -30], [.16, -42], [0, -50]], p = [], ix = [];
    L.forEach(([q, y], j) => { for (let i = 0; i <= nA; i++) { const a = i % nA / nA * 6.2832, r = randWeite(I, a) * q * (1 + (q && q < 1 ? (h2(i % nA, j) - .5) * .25 : 0)); p.push(I.x + Math.cos(a) * r, y + (j > 3 && q ? (h2(i % nA, j + 9) - .5) * 9 : 0), I.z + Math.sin(a) * r); if (i < nA && j < L.length - 1) { const k = j * (nA + 1) + i; ix.push(k, k + 1, k + nA + 1, k + 1, k + nA + 2, k + nA + 1); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); gs.push(g);
  }
  ferne = new THREE.Mesh(verbinden(gs), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uSonne: { value: SONNE } },
    vertexShader: 'varying vec3 vN; varying float vY; void main(){ vN=normal; vY=position.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vN; varying float vY; uniform vec3 uSonne;
      void main(){ float l=max(dot(normalize(vN),uSonne),0.); vec3 c=mix(vec3(.44,.54,.66),vec3(.66,.70,.72),l*.8+smoothstep(-40.,30.,vY)*.2); c=mix(c,vec3(.80,.83,.85),smoothstep(-8.,-50.,vY)*.8); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); ferne.frustumCulled = false; szene.add(ferne);
}
function torTick(dt) {
  const an = torOffen(), u = torNetz.material.uniforms.uAn; u.value = lerp(u.value, an ? 1 : 0, Math.min(1, dt * 1.5)); torStrahl.visible = !offen().length && !STAND.karten[andere()]; ferne.visible = an; ferne.position.x = STAND.karte === 2 ? 640 : -640;
  const o = GEISTER.tor; if (an && Math.hypot(o.x - kamera.position.x, o.z - kamera.position.z) < 60 && R() < dt * 14) { const a = R() * 6.28, r = rnd(.4, 1.8); TEILCHEN.neu(o.x + Math.cos(a) * r, o.y + rnd(.2, 3), o.z + Math.sin(a) * r, 0, rnd(.4, 1.2), 0, 1.4, .1, .02, 2.2, 1.7, .7, 0); }
}
function torKarte(x) { const o = GEISTER.tor; x.fillStyle = torOffen() ? '#ffe9a0' : '#8d8778'; x.strokeStyle = '#3a2410'; x.lineWidth = 1.2; x.beginPath(); x.arc(o.x - HO, o.z - HOZ, torOffen() ? 5 : 3.4, 0, 7); x.fill(); x.stroke(); }
function torKontext(p) {
  const o = GEISTER.tor; if (Math.hypot(o.x - p.x, o.z - p.z) > 2.9 || Math.abs(o.y - p.y) > 2) return null;
  if (!torOffen()) return ['Tor ansehen', () => dialog('Das Tempeltor', 'Das Tor ist noch zu. Besiege zuerst alle Gegner einmal. Es fehlen noch: ' + fehlt() + '.', [['Mach ich']])];
  const neu = !STAND.karten[andere()]; return ['Durch das Tor gehen', () => dialog('Das Tempeltor', neu ? 'Dahinter liegt die gleiche Karte noch einmal, links nebendran. Dort startest du wieder mit nichts. Deine Sachen hier bleiben sicher liegen.' : 'Zurück zur anderen Karte? Alles bleibt so, wie du es verlassen hast.', [['Hindurch!', kartenWechsel], ['Noch nicht']])];
}

/* ---------- Karte wechseln: die Welt ist gleich, nur ihr Zustand wird getauscht. So muss nichts doppelt geladen werden. ---------- */
function kartenWechsel() {
  if (SP.wechsel) return; SP.wechsel = true; SP.pause = true; $('blende').classList.add('an'); TON.truhe();
  setTimeout(() => {
    const alt = STAND.karte, n = andere(), leer = KARTENFELDER(), pack = {}, neu = !STAND.karten[n], h = SP.held; loslassen(); if (SP.abbau) abbauEnde(); STAND.pos = [h.pos.x, h.pos.y, h.pos.z].map(v => +v.toFixed(2));
    for (const k in leer) pack[k] = STAND[k] ?? leer[k];
    const ziel = { ...leer, ...(STAND.karten[n] || {}) }; STAND.karten[alt] = JSON.parse(JSON.stringify(pack)); delete STAND.karten[n]; Object.assign(STAND, ziel); STAND.karte = n; zustandAnwenden(); sichern();
    SP.wechsel = false; SP.pause = false; $('blende').classList.remove('an'); const g = $('gebiet'); g.textContent = kartenName(n); g.style.opacity = 1; clearTimeout(SP.gT); SP.gT = setTimeout(() => g.style.opacity = 0, 3200); if (neu) melde('Alles auf Anfang! Du hast nur deine Fäuste.', 6000);
  }, 750);
}
function zustandAnwenden() {
  SP.kampf = SP.samWut = SP.aerger = SP.ko = 0; SP.sturz = false; SP.angreifer.clear(); SP.insel = inselBei(...startOrt()); SP.sicher = null; SP.ziel = null; EIN.x = EIN.y = 0; gewaehlt = null;
  for (const B of [...BANDEN, ...U_BANDEN]) { B.status = 'lauer'; B.t = 0; B.wartet = false; }
  for (const w of WESEN) { w.sauer = 0; w.folgt = false; w.gepackt = false; w.zug = null; w.gier = 1; w.flucht = 0; w.zurueck(); if (w.lager && ruheDa(w)) w.weg = true; }
  SP.freundlich = (STAND.zaehler.drache || 0) > 0; SP.drache.neustart();
  for (const t of TRUHEN) { if (t.unten !== undefined) continue; t.auf = STAND.truhen.includes(t.id); t.t = t.auf ? 9 : 0; t.dk.rotation.x = t.auf ? -1.9 : 0; }
  for (const a of ADERN) { a.leer = 0; aderSetzen(a); } hackeOrt.m.visible = !STAND.hacke; axtOrt.m.visible = !STAND.axt; alleBrueckenGanz();
  for (const d of DINGE) { d.weg = false; d.p.copy(d.start); d.v.set(0, 0, 0); d.w.set(0, 0, 0); d.q.identity(); d.neu = true; d.wach = .1; d.geworfen = false; }
  $('taler').textContent = STAND.taler; gegnerAnzeige(); begleiter(); SP.held.anlegen(STAND.schwert, STAND.ruestung, STAND.hacke); trachtText(); SP.hp = maxHp();
  if (STAND.pos) heldHin(STAND.pos[0], STAND.pos[2], STAND.pos[1]); else heldHin(...startOrt()); if (SP.held.pos.y < -.8) heldHin(...startOrt()); SP.held.yaw = KAM.yaw = 2.6;
}
/* Übersicht im Menü: links die zweite Karte, rechts die erste */
function kartenTafel(I, zeile) {
  if (U.an) return uTafel(I, zeile);
  const c = document.createElement('canvas'); c.id = 'doppel'; c.width = 1080; c.height = 520; const x = c.getContext('2d'); x.fillStyle = '#6f9dba'; x.fillRect(0, 0, 1080, 520); const frei = STAND.karte === 2 || !!STAND.karten[2];
  for (const [k, ox] of [[2, 0], [1, 540]]) {
    const da = k === 1 || frei; x.globalAlpha = da ? 1 : .25; x.drawImage(kGrund, ox + 10, -6); x.globalAlpha = 1; x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 40px "Grenze Gotisch",serif'; x.fillText(kartenName(k), ox + 270, 505);
    if (!da) { x.font = '700 150px "Grenze Gotisch",serif'; x.fillText('?', ox + 270, 300); }
    if (k === STAND.karte) { x.save(); x.translate(ox + 10, -6); torKarte(x); const p = SP.held.pos; x.fillStyle = '#fff'; x.strokeStyle = '#b3261e'; x.lineWidth = 5; x.beginPath(); x.arc(p.x - HO, p.z - HOZ, 9, 0, 7); x.fill(); x.stroke(); x.restore(); }
  }
  x.strokeStyle = '#f3e6c8'; x.lineWidth = 4; x.setLineDash([14, 12]); x.beginPath(); x.moveTo(540, 0); x.lineTo(540, 520); x.stroke(); I.append(c);
  const o = offen(), n = GEGNER.length; zeile('Alle Gegner besiegen', o.length ? 'Es fehlen noch: ' + fehlt() + (STAND.karten[andere()] ? '.' : '. Dann öffnet sich das Tor am Tempel.') : STAND.karten[andere()] ? 'Geschafft!' : 'Geschafft! Lauf jetzt zum Tor am Tempel auf dem Palastberg.', o.length ? 'trag' : 'fertig', [(n - o.length) + '\u00a0/\u00a0' + n]);
  if (STAND.unten.gleiter) zeile('Die große Welt', 'Spring mit dem Gleitschirm von einer Insel und flieg hinunter. Lager befreit: ' + STAND.unten.lager.length + ' von ' + LAGER.length, ''); else if (gleiterFrei()) zeile('Ein Gleitschirm!', 'Er wartet im Tempel auf dem Palastberg auf dich.', 'trag');
  if (STAND.karten[andere()]) zeile(kartenName(andere()), 'Alles bleibt so, wie du es verlassen hast.', '', ['Hinreisen', () => { menue(false); kartenWechsel(); }]);
}
