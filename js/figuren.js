/* Inselklinge – Figuren: Skelett, Gang, Kampf- und Fallbewegungen, Waffen */
'use strict';
const SL = 0, SR = 1, HL = 2, HR = 3, KO = 4, EL = 5, DL = 6, ER = 7, DR = 8, KL = 9, FL = 10, KR = 11, FR = 12; /* Schulter, Hüfte, Kopf, Ellbogen, Hand, Knie, Fuß; x+ = links */
const _a = V3(), _b = V3(), _c = V3(), _d = V3(), _x = V3(), _y = V3(), _z = V3(), _n = V3(), _mm = new THREE.Matrix4();
/* zwei Knochen: Mittelgelenk berechnen, Ziel wird auf Reichweite gekürzt */
function knick(a, ziel, l1, l2, pol, mitte) { _d.subVectors(ziel, a); let d = _d.length() || .001; const mx = (l1 + l2) * .998; if (d > mx) { _d.multiplyScalar(mx / d); ziel.copy(a).add(_d); d = mx; } _d.normalize(); const c = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), s = Math.sqrt(1 - c * c); _n.copy(pol).addScaledVector(_d, -pol.dot(_d)).normalize(); mitte.copy(a).addScaledVector(_d, l1 * c).addScaledVector(_n, l1 * s); }
const VORN = V3(0, .1, 1), HINTEN = V3(0, -.45, -1);
class Figur {
  constructor(m, S = 1) {
    this.m = m; this.S = S; this.pos = V3(); this.v = V3(); this.yaw = 0; this.l = Array.from({ length: 13 }, () => V3()); this.z = this.l.map(() => V3()); this.w = this.l.map(() => V3()); this.p0 = this.l.map(() => V3());
    this.phase = R() * 6; this.tempo = 0; this.anim = 'boden'; this.schlag = -1; this.schlagArt = 0; this.salto = 0; this.kipp = 0; this.traegt = false; this.rede = 0; this.rag = false; this.steif = 0; this.t = R() * 9; this.kopfY = 0; this.kopfN = 0; this.kopfZ = 0; this.wehr = 0; this.block = 0; this.lage = 0; this.yawAlt = 0; this.hacke = false; this.rueckw = 1;
    this.klinge = V3(0, 0, 1); this.kw = V3(0, 0, 1); this.fv = [V3(0, 0, 1), V3(0, 0, 1)]; this.fz = [0, 0]; this.fw = [V3(0, 0, 1), V3(0, 0, 1)];
    this.ziel(); this.l.forEach((p, i) => p.copy(this.z[i])); this.stangen(); this.welt();
  }
  stangen() { const l = this.l, S = this.S; this.st = [[SL, SR], [HL, HR], [SL, HL], [SR, HR], [SL, HR], [SR, HL], [KO, SL], [KO, SR], [KO, HL], [KO, HR], [SL, EL], [EL, DL], [SR, ER], [ER, DR], [HL, KL], [KL, FL], [HR, KR], [KR, FR]].map(([a, b]) => [a, b, l[a].distanceTo(l[b]) * S]); }
  /* Länge eines Doppelschritts bei Tempo v */
  schrittlaenge(v) { return v < 2.4 ? .72 + .42 * v : lerp(1.73, 3.55, clamp((v - 2.4) / 7.4, 0, 1)); }
  ziel() {
    const m = this.m, z = this.z, v = this.tempo, t = this.t, bein = m.os + m.us, arm = m.oa + m.ua, r = stufe(2.3, 4.6, v), g = clamp(v / 1.1, 0, 1), P2 = Math.PI * 2, u = this.phase / P2, duty = lerp(.62, .33, r), halb = Math.min(this.schrittlaenge(v) * duty * .5, .6), wk = this.wehr, auf = this.schlag >= 0, st = this.schlag, art = this.schlagArt;
    const k = auf ? stufe(.24, .5, st) : 0, holt = auf ? stufe(0, .2, st) * (1 - k) : 0, rueck = auf ? stufe(.66, 1, st) : 0, kraft = auf ? (k * (1 - rueck)) : 0;
    const cu = Math.cos(P2 * u), cm = Math.cos(P2 * 2 * (u - duty / 2)), sm = Math.cos(P2 * (u - duty / 2)), atem = Math.sin(t * 1.7) * .006, ruhe = 1 - g;
    let hu = m.hu - .012 - r * .07 - wk * .075 - kraft * .06 + g * lerp(.018 * cm, -.04 * cm, r), hx = g * lerp(.022, .008, r) * sm + ruhe * Math.sin(t * .55) * .022 * (1 - wk), hz = kraft * .13 - wk * .02, lehn = v * .011 + r * .08 + wk * .1 + kraft * .28 - holt * .1, tp = -g * lerp(.10, .17, r) * cu - wk * .35, tc = g * lerp(.10, .24, r) * cu - wk * .5, bank = clamp(this.lage, -.35, .35);
    if (auf) { const a = [1, -1, .25, .2][art]; tc = lerp(-a * 1.0 * holt + a * .95 * k, tc, rueck) + (art < 2 ? 0 : 0); tp = tp * .5 + tc * .35; }
    const an = this.anim; if (an === 'luft') { hu = m.hu; lehn = .16; tp = tc = 0; hx = 0; hz = 0; } if (an === 'rolle') { hu = m.hu * .62; lehn = 1.15; tp = tc = 0; } if (an === 'klettern') { lehn = .06; tc = Math.sin(this.phase) * .16; tp = -tc * .6; hx = Math.sin(this.phase) * .03; hz = -.12; } if (an === 'gleiten') { hu = m.hu; lehn = .1; tp = tc = 0; hx = 0; hz = -.05; } if (an === 'schwimmen') { lehn = .05; tc = Math.sin(t * 4.2) * .35; tp = tc * .2; }
    const cs = Math.cos(tc), sn = Math.sin(tc), cp = Math.cos(tp), sp = Math.sin(tp), hg = m.su - m.hu, sy = hu + hg * Math.cos(lehn) * Math.cos(bank) + atem, sz = hz + hg * Math.sin(lehn), sx = hx * .4 + hg * Math.sin(bank), abf = g * lerp(.016, .01, r) * sm;
    z[SL].set(sx + m.sb * cs, sy - abf * .6 + atem, sz - m.sb * sn); z[SR].set(sx - m.sb * cs, sy + abf * .6 + atem, sz + m.sb * sn); z[HL].set(hx + m.hb * cp, hu + abf, hz - m.hb * sp); z[HR].set(hx - m.hb * cp, hu - abf, hz + m.hb * sp);
    const kn = -lehn * .75 + this.kopfN; z[KO].set(sx * 1.05, sy + m.ko * Math.cos(lehn + kn), sz + m.ko * Math.sin(lehn + kn) + .012);
    for (const [H, K, F, S, E, D, q, i] of [[HL, KL, FL, SL, EL, DL, 1, 0], [HR, KR, FR, SR, ER, DR, -1, 1]]) {
      const f = z[F], d = z[D], s = z[S], A = arm * .985; let pitch = 0, fk = false;
      /* Beine */
      if (an === 'luft') { const auf2 = clamp(this.v.y / 8, -1, 1); f.set(q * m.hb * 1.15, hu - bein * (q > 0 ? .72 : .86 - .1 * auf2), q > 0 ? .24 : -.2); pitch = -.55; }
      else if (an === 'gleiten') { f.set(q * m.hb * 1.15, hu - bein * (q > 0 ? .9 : .84), .22 + Math.sin(t * 1.6 + q) * .06); pitch = -.6; }
      else if (an === 'rolle') { f.set(q * m.hb * 1.2, hu - .3, .16); pitch = -.4; }
      else if (an === 'klettern') { const c = Math.sin(this.phase + (q > 0 ? 0 : Math.PI)); f.set(q * m.hb * 1.9, hu - bein * (.76 - .17 * c), .04); pitch = -.35; }
      else if (an === 'schwimmen') { const c = Math.sin(t * 9 + q * 1.57); f.set(q * m.hb * .9, hu - bein * .97, c * .16); pitch = -1.15; }
      else {
        let ul = (u + (q > 0 ? 0 : .5)) % 1; if (ul < 0) ul++; let fz, fy = 0; if (ul < duty) { const T = ul / duty; fz = lerp(halb, -halb, T); const ab = stufe(.52, 1, T); pitch = lerp(.32, .12, r) * (1 - stufe(0, .16, T)) - ab * lerp(.62, .85, r); fy = Math.sin(ab * lerp(.62, .85, r)) * .13; fz += ab * .035; }
        else { const T = (ul - duty) / (1 - duty), e = T * T * (3 - 2 * T); fz = lerp(-halb + .035, halb, e); fy = lerp(.08, .1, r) * (1 - T) ** 2 + Math.sin(Math.PI * Math.pow(T, lerp(.85, .72, r))) * lerp(.07, .36 * clamp(v / 8, .5, 1), r); pitch = lerp(-lerp(.62, 1.1, r), lerp(.32, .12, r), stufe(.05, .9, T)); if (r > .3) fz -= Math.sin(Math.PI * T) * .1 * r * (1 - T); }
        const steh = ruhe * (1 - wk), gx = q * m.hb * lerp(.9, .45, r); f.set(gx * g + ruhe * q * (.112 + .05 * wk), m.kn + fy * g, fz * g * this.rueckw + ruhe * (steh * (q > 0 ? .05 : -.045)) + wk * (q > 0 ? .21 : -.2) * (1 - g * .75) + kraft * (q > 0 ? .22 : -.1) * ruhe); f.x += wk * q * .055; pitch *= g; if (kraft && q < 0) pitch -= kraft * .5, f.y += kraft * .06;
      }
      this.fz[i] = pitch;
      /* Arme */
      if (an === 'luft') d.set(s.x + q * A * .62, s.y - A * (.12 - .16 * Math.sin(t * 9 + q)), s.z + A * .34);
      else if (an === 'gleiten') d.set(s.x + q * .09, s.y + A * .9, s.z + .1);
      else if (an === 'rolle') d.set(q * .1, hu - .02, .34);
      else if (an === 'klettern') { const c = Math.sin(this.phase + (q > 0 ? Math.PI : 0)); d.set(s.x + q * .05, s.y + A * (.34 + .46 * c), s.z + A * .4); }
      else if (an === 'schwimmen') { const w = t * 4.2 + (q > 0 ? 0 : Math.PI); d.set(s.x + q * (.08 + .1 * Math.max(0, -Math.sin(w))), s.y + Math.cos(w) * A * .92, s.z + Math.sin(w) * A * .62); }
      else {
        const sw = -cu * q * lerp(.36, .72, r) * g - r * .12 + ruhe * .05 * Math.sin(t * .9 + q), fl = lerp(.22, 1.5, r) + Math.max(0, sw) * lerp(.55, .35, r) + ruhe * .1, ab = q * lerp(.15, .2, r), al = sw + .04, el = z[E]; el.set(s.x + Math.sin(ab) * m.oa, s.y - Math.cos(al) * Math.cos(ab) * m.oa, s.z + Math.sin(al) * m.oa - .012); const b2 = al + fl; d.set(el.x + Math.sin(ab * .25 - q * r * .32) * m.ua, el.y - Math.cos(b2) * m.ua, el.z + Math.sin(b2) * m.ua * .96); fk = true;
        if (wk > .01 && !auf) { q < 0 ? _c.set(s.x - .1, s.y - A * .5, s.z + A * .5) : this.schild ? _c.set(s.x + .02, s.y - A * .42, s.z + A * .6) : _c.set(s.x + .02, s.y - A * .55, s.z + A * .42); d.lerp(_c, wk); fk = wk < .05; }
        if (this.rede > 0 && !auf && !(wk > .2)) { const w = t * 2.4 + q * .8; d.set(s.x + q * (.05 + .06 * Math.sin(w)), s.y - A * (.5 - .16 * Math.sin(w * 1.3)), s.z + A * (.52 + .12 * Math.cos(w))); fk = false; }
      }
      if (this.block > 0 && !auf) { q > 0 ? d.set(s.x - .1, s.y - .04, s.z + A * .68) : d.set(s.x + (this.schild ? -.12 : .1), s.y - A * (this.schild ? .3 : -.18), s.z + A * .55); fk = false; }
      if (this.traegt) { d.set(s.x * .82, s.y - A * .22, s.z + A * .72); fk = false; }
      if (auf && (q < 0 || art >= 2)) {
        const a = art === 0 ? lerp(-2.05, 1.15, k) : art === 1 ? lerp(1.35, -1.75, k) : lerp(-.1, .05, k), h = art === 0 ? lerp(.62, -.42, k) : art === 1 ? lerp(-.25, .3, k) : lerp(1.75, -.62, k), rad = A * lerp(.72, .97, Math.sin(k * Math.PI) * .5 + k * .5), B = q < 0 ? s : z[SR]; _c.set(Math.sin(a) * Math.cos(h) * rad, Math.sin(h) * rad, Math.cos(a) * Math.cos(h) * rad).add(B); if (q > 0) { _c.x += .05; _c.y -= .06; } d.lerp(_c, stufe(0, .14, st) * (1 - rueck)); fk = false;
      } else if (auf && q > 0) { _c.set(s.x + .1, s.y - A * .55, s.z + A * (this.schild ? .55 : .1)); d.lerp(_c, 1 - rueck); fk = false; }
      knick(z[H], f, m.os, m.us, _a.set(q * .16, .1, 1), z[K]); if (!fk) knick(s, d, m.oa, m.ua, _a.set(q * (an === 'klettern' ? .9 : .38), -.5, -.8), z[E]);
    }
    /* Klinge: im Schlag zieht sie der Hand nach und überholt sie dann */
    if (auf) { const a = _x.subVectors(z[DR], z[SR]).normalize(), nach = lerp(-1, .55, k); if (art === 0) _y.set(Math.cos(0) * a.z, -.15, -a.x); else if (art === 1) _y.set(-a.z, .12, a.x); else _y.set(0, -Math.abs(a.z) - .2, a.y); _y.normalize(); _c.copy(a).multiplyScalar(lerp(.55, .95, k)).addScaledVector(_y, nach).normalize(); this.klinge.lerp(_c, rueck > .5 ? .2 : .6); }
    else this.klinge.lerp(this.block > 0 ? _c.set(.95, .3, .1) : wk > .3 ? _c.set(.16, .72, .62) : r > .4 ? _c.set(-.12, .62, .55) : _c.set(-.08, -.5, .85), .16); this.klinge.normalize();
  }
  tick(dt) {
    this.t += dt; if (this.rag) return this.fallTick(dt);
    const dy = winkelDiff(this.yawAlt, this.yaw); this.yawAlt = this.yaw; this.lage = lerp(this.lage, clamp(-dy / Math.max(dt, .004) * this.tempo * .006, -.3, .3), Math.min(1, dt * 7));
    this.phase += this.anim === 'klettern' ? dt * this.tempo * 1.7 : dt * this.rueckw * Math.PI * 2 * this.tempo / (this.schrittlaenge(this.tempo / this.S) * this.S); this.kopfZ += dt; this.block = Math.max(0, this.block - dt); this.ziel(); this.steif = Math.max(0, this.steif - dt);
    const f = 1 - Math.exp(-(this.steif > 0 ? 4.5 : this.schlag >= 0 ? 34 : this.anim === 'boden' && this.tempo > 1 ? 42 : 13) * dt), l = this.l, m = this.m; for (let i = 0; i < 13; i++) l[i].lerp(this.z[i], f); for (let i = 0; i < 2; i++) { const p = this.fz[i]; this.fv[i].lerp(_c.set(0, Math.sin(p), Math.cos(p)), f).normalize(); }
    if (this.steif <= 0) for (const [H, K, F, S, E, D, q] of [[HL, KL, FL, SL, EL, DL, 1], [HR, KR, FR, SR, ER, DR, -1]]) { knick(l[H], l[F], m.os, m.us, _a.set(q * .16, .1, 1), l[K]); _c.subVectors(l[E], l[S]).setLength(m.oa); l[E].copy(l[S]).add(_c); _c.subVectors(l[D], l[E]).setLength(m.ua); l[D].copy(l[E]).add(_c); }
    this.kipp = lerp(this.kipp, this.anim === 'schwimmen' ? 1.2 : 0, Math.min(1, dt * 6)); this.welt();
  }
  welt() {
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), a = this.kipp + this.salto, ca = Math.cos(a), sa = Math.sin(a), h = this.anim === 'rolle' ? .5 : this.m.hu + .1;
    const um = (p, o, dreh) => { let y = p.y, z = p.z; if (a) { if (!dreh) y -= h; const q = y * ca - z * sa; z = y * sa + z * ca; y = q + (dreh ? 0 : h); } o.set(p.x * c + z * s, y, -p.x * s + z * c); };
    for (let i = 0; i < 13; i++) { um(this.l[i], this.w[i]); this.w[i].multiplyScalar(this.S).add(this.pos); } um(this.klinge, this.kw, true); um(this.fv[0], this.fw[0], true); um(this.fv[1], this.fw[1], true);
  }
  umfallen(vx = 0, vy = 3, vz = 0, spin = 2) { if (!this.rag) { this.rag = true; this.rest = 0; this.bew = 3; } for (let i = 0; i < 13; i++) { const h = (this.w[i].y - this.pos.y) / (this.m.su * this.S); this.p0[i].set(this.w[i].x - (vx * (.5 + h * .65) + rnd(-spin, spin) * .6) / 60, this.w[i].y - (vy + rnd(-spin, spin) * .6) / 60, this.w[i].z - (vz * (.5 + h * .65) + rnd(-spin, spin) * .6) / 60); } }
  stoss(vx, vy, vz) { for (let i = 0; i < 13; i++) { this.p0[i].x -= vx / 60; this.p0[i].y -= vy / 60; this.p0[i].z -= vz / 60; } }
  fallTick(dt) {
    const h = 1 / 60; this.acc = (this.acc || 0) + dt; let n = 0; const w = this.w;
    while (this.acc >= h && n++ < 4) {
      this.acc -= h; let bew = 0;
      for (let i = 0; i < 13; i++) {
        const p = w[i], q = this.p0[i]; let vx = (p.x - q.x) * .994, vy = (p.y - q.y) * .994 - 20 * h * h, vz = (p.z - q.z) * .994; const wasser = p.y < -.2 && wasserBei(p.x, p.z); if (wasser) { vx *= .93; vz *= .93; vy = vy * .88 + 25 * h * h; } vx = clamp(vx, -.9, .9); vy = clamp(vy, -.9, 1.2); vz = clamp(vz, -.9, .9); q.copy(p); p.x += vx; p.y += vy; p.z += vz; bew += Math.abs(vx) + Math.abs(vz) + Math.abs(vy) * .5;
      }
      if (this.zug) w[this.zug.i].lerp(this.zug.p, .35);
      /* Knie und Ellbogen knicken nur in die richtige Richtung */
      _x.subVectors(w[SL], w[SR]); _y.addVectors(w[SL], w[SR]).sub(w[HL]).sub(w[HR]); _z.crossVectors(_x, _y).normalize(); for (const [A, M, B, s] of [[HL, KL, FL, 1], [HR, KR, FR, 1], [SL, EL, DL, -1], [SR, ER, DR, -1]]) { _a.addVectors(w[A], w[B]).multiplyScalar(.5); const e = _b.subVectors(w[M], _a).dot(_z) * s; if (e < .02) { const d = (.02 - e) * .3; w[M].addScaledVector(_z, d * s); w[B].addScaledVector(_z, -d * s * .5); w[A].addScaledVector(_z, -d * s * .5); } }
      for (let k = 0; k < 6; k++) for (const [a, b, L] of this.st) { const A = w[a], B = w[b], dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz) || .001, e = (d - L) / d * .5; A.x += dx * e; A.y += dy * e; A.z += dz * e; B.x -= dx * e; B.y -= dy * e; B.z -= dz * e; }
      for (let i = 0; i < 13; i++) {
        const p = w[i], q = this.p0[i], r = (i === KO ? .11 : i < 4 ? .12 : .06) * this.S, b = boden(p.x, Math.max(p.y, q.y), p.z, .05), y = b.y + r;
        if (p.y < y) { const steil = b.art === 'land' && gefaelle(p.x, p.z, _n).y < .7, vy = p.y - q.y; if (steil && y - p.y > .05) { p.x += _n.x * .05; p.z += _n.z * .05; } p.y = y; q.y = y + vy * .15; const f = steil ? .06 : .34; q.x += (p.x - q.x) * f; q.z += (p.z - q.z) * f; }
        if (i < 5) { _a.set(p.x, p.y - r, p.z); if (ausHindernissen(_a, r, r * 2, .15)) { p.x = _a.x; p.z = _a.z; } }
      }
      this.bew = lerp(this.bew ?? 1, bew / 13 * 60, .1);
    }
    this.pos.set((w[HL].x + w[HR].x) / 2, 0, (w[HL].z + w[HR].z) / 2); const y = (w[HL].y + w[HR].y) / 2, by = boden(this.pos.x, y + .2, this.pos.z).y; this.pos.y = by < -50 ? y - 1 : Math.max(by, -1.1); this.hoch = y - this.pos.y; this.rest += dt;
  }
  aufstehen() {
    if (!this.rag) return; this.rag = false; this.zug = null; const w = this.w; _x.subVectors(w[SL], w[SR]); _y.addVectors(w[SL], w[SR]).sub(w[HL]).sub(w[HR]); _z.crossVectors(_x, _y); if (Math.hypot(_z.x, _z.z) < Math.hypot(_y.x, _y.z)) _z.copy(_y); this.yaw = this.yawAlt = Math.atan2(_z.x, _z.z); this.v.set(0, 0, 0); this.kipp = this.salto = 0;
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw); for (let i = 0; i < 13; i++) { const x = (w[i].x - this.pos.x) / this.S, y = (w[i].y - this.pos.y) / this.S, z = (w[i].z - this.pos.z) / this.S; this.l[i].set(x * c - z * s, y, x * s + z * c); } this.steif = .85; this.schlag = -1; this.anim = 'boden'; this.tempo = 0;
  }
  /* 15 Knochen als Weltmatrizen, M[15] = Waffe; mit roh=true ohne Grundhaltungs-Ausgleich */
  matrizen(M, roh) {
    const w = this.w, S = this.S, set = (i, p) => { M[i].makeBasis(_x, _y, _z).scale(_c.set(S, S, S)).setPosition(p); }, hm = _a.addVectors(w[HL], w[HR]).multiplyScalar(.5), sm = _b.addVectors(w[SL], w[SR]).multiplyScalar(.5), v1 = this._v1 || (this._v1 = V3()), v2 = this._v2 || (this._v2 = V3());
    _y.subVectors(sm, hm).normalize(); _x.subVectors(w[HL], w[HR]); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); v1.copy(_z); set(0, hm); _x.subVectors(w[SL], w[SR]); _z.crossVectors(_x, _y).normalize(); _x.crossVectors(_y, _z); v2.copy(_z); set(1, sm);
    _y.subVectors(w[KO], sm).normalize(); if (!this.rag) { _z.lerp(v1, .35).normalize(); if (this.kopfY) _z.applyAxisAngle(_y, this.kopfY); } _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); set(2, sm);
    const gl = (i, a, b, v) => { _y.subVectors(w[a], w[b]).normalize(); _z.copy(v); const n = _y.dot(_z); if (Math.abs(n) > .8) { _z.addScaledVector(_d.subVectors(sm, hm).normalize(), (n > 0 ? 1 : -1) * (Math.abs(n) - .8) * 4); } _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); set(i, w[a]); };
    /* Beine drehen ihre Achse mit der Knieebene */
    const bein = (i, H, K, F) => { _z.subVectors(w[K], w[H]).add(_d.subVectors(w[K], w[F])).multiplyScalar(3).add(v1).normalize(); const v = this._v3 || (this._v3 = V3()); v.copy(_z); gl(i, H, K, v); gl(i + 2, K, F, v); };
    gl(3, SL, EL, v2); gl(4, SR, ER, v2); gl(5, EL, DL, v2); gl(6, ER, DR, v2); bein(7, HL, KL, FL); bein(8, HR, KR, FR);
    /* Hände */
    for (const [i, E, D] of [[11, EL, DL], [12, ER, DR]]) { _y.subVectors(w[E], w[D]).normalize(); if (i === 12 && !this.rag) { _z.copy(this.kw); const n = _y.dot(_z); _y.addScaledVector(_z, -n); if (_y.lengthSq() < .3) _y.addScaledVector(_d.subVectors(sm, hm).normalize().addScaledVector(_z, -_d.dot(_z)), .6); _y.normalize(); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); } else { if (i === 11 && this.schild && !this.rag) _y.lerp(_d.set(0, 1, 0), .85).normalize(); _z.copy(v2); if (Math.abs(_y.dot(_z)) > .85) _z.addScaledVector(_d.subVectors(sm, hm).normalize(), .8); _x.crossVectors(_y, _z).normalize(); _z.crossVectors(_x, _y); } set(i, w[D]); }
    if (M[15]) { const e = M[12].elements, k = 1 / S; _x.set(-e[0] * k, -e[1] * k, -e[2] * k); _y.set(e[8] * k, e[9] * k, e[10] * k); _z.set(-e[4] * k, -e[5] * k, -e[6] * k); _x.crossVectors(_y, _z); const q = this.m === MENSCH ? .083 * S : .06; _d.copy(w[DR]).addScaledVector(_z, q); M[15].makeBasis(_x, _y, _z).scale(_c.set(S, S, S)).setPosition(_d); }
    for (const [i, F, K, n] of [[13, FL, KL, 0], [14, FR, KR, 1]]) { if (this.rag) { _y.subVectors(w[K], w[F]).normalize(); _z.copy(v1).addScaledVector(_y, -v1.dot(_y)); if (_z.lengthSq() < .1) _z.copy(_y).negate(); } else { _z.copy(this.fw[n]); _y.copy(M[0].elements[4] ? _d.setFromMatrixColumn(M[0], 1) : _d.set(0, 1, 0)); } _x.crossVectors(_y, _z).normalize(); _z.normalize(); _y.crossVectors(_z, _x); set(i, w[F]); }
    if (!roh) for (let i = 0; i < 15; i++) M[i].multiply(BINDINV[i]);
  }
}
/* Ausgleich für die Grundhaltung */
const BINDINV = (() => { const f = Object.create(Figur.prototype); f.m = MENSCH; f.S = 1; f.rag = false; f.kopfY = 0; f.kw = V3(0, 0, 1); f.fw = [V3(0, 0, 1), V3(0, 0, 1)]; f.w = Array.from({ length: 13 }, () => V3()); const B = BIND; [[SL, 'SL'], [SR, 'SR'], [HL, 'HL'], [HR, 'HR'], [EL, 'EL'], [DL, 'DL'], [ER, 'ER'], [DR, 'DR'], [KL, 'KL'], [FL, 'FL'], [KR, 'KR'], [FR, 'FR']].forEach(([i, n]) => f.w[i].set(...B[n])); f.w[KO].set(0, MENSCH.su + MENSCH.ko, .012); const M = Array.from({ length: 15 }, () => new THREE.Matrix4()); f.matrizen(M, true); return M.map(m => m.invert()); })();

/* ---------- starre Formen: Rüstungsteile, Waffen, Dinge ---------- */
class Form {
  constructor() { this.g = []; }
  tu(g, c, m = 0, r = .85, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { if (g.index === null) { const n = g.attributes.position.count; g.setIndex([...Array(n).keys()]); } if (rx || ry || rz) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz))); g.translate(x, y, z); faerben(g, c); const a = new Float32Array(g.attributes.position.count * 2); for (let i = 0; i < a.length; i += 2) { a[i] = m; a[i + 1] = r; } g.setAttribute('mr', new THREE.BufferAttribute(a, 2)); this.g.push(g); return this; }
  ku(r, x, y, z, c, sx = 1, sy = 1, sz = 1, m = 0, ro = .85, d = 14) { return this.tu(new THREE.SphereGeometry(r, d + 4, d).scale(sx, sy, sz), c, m, ro, x, y, z); }
  ka(w, h, d, x, y, z, c, m = 0, ro = .85, rx = 0, ry = 0, rz = 0) { return this.tu(new THREE.BoxGeometry(w, h, d), c, m, ro, x, y, z, rx, ry, rz); }
  zy(a, b, h, x, y, z, c, m = 0, ro = .85, rx = 0, ry = 0, rz = 0, s = 12) { return this.tu(new THREE.CylinderGeometry(a, b, h, s), c, m, ro, x, y, z, rx, ry, rz); }
  dk(prof, tief, c, m = 0, ro = .85, seg = 18) { return this.tu(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), seg).scale(1, 1, tief), c, m, ro); }
  fertig() { return verbinden(this.g.map(g => { const o = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'mr']) o.setAttribute(n, g.attributes[n]); o.setIndex(g.index); return o; })); }
}
const F = () => new Form(), GOLDF = '#b8892f';
function schwertForm(L, klinge, griff, parier, m = 1, breit = .05, krumm = 0) {
  const f = F(), n = 14, pos = [], idx = [], D = .0045; for (let i = 0; i <= n; i++) { const t = i / n, w = breit * (1 - t * .22) * (t > .88 ? Math.sqrt((1 - t) / .12) : 1) * .5 + .0004, z = krumm * t * t, y = .1 + t * L; for (const [a, b] of [[0, 1], [D, .28], [D * .55, 0], [D, -.28], [0, -1], [-D, -.28], [-D * .55, 0], [-D, .28]]) pos.push(a, y, z + b * w); if (i < n) for (let k = 0; k < 8; k++) { const q = i * 8 + k, r = i * 8 + (k + 1) % 8; idx.push(q, r, q + 8, r, r + 8, q + 8); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals(); f.tu(g, klinge, m, m ? .2 : .7); f.zy(.0135, .015, .17, 0, .0, 0, griff, 0, .7); for (let i = 0; i < 7; i++) f.tu(new THREE.TorusGeometry(.0145, .0025, 5, 12), griff, 0, .6, 0, -.07 + i * .024, 0, Math.PI / 2 + .15); f.ka(.022, .018, krumm ? .085 : .2, 0, .094, 0, parier, 1, .32); if (!krumm) for (const q of [-1, 1]) f.ku(.014, 0, .094, q * .1, parier, 1, 1, 1, 1, .3, 8); f.ku(.022, 0, -.098, 0, parier, 1, .9, 1, 1, .3, 10); return f;
}
const hackenForm = (metall = '#7b8087', stiel = '#6d4a2c') => { const f = F().zy(.015, .018, .82, 0, .27, 0, stiel, 0, .75); for (const q of [-1, 1]) for (let i = 0; i < 5; i++) f.tu(new THREE.CylinderGeometry(.021 - i * .0036, .0245 - i * .0036, .07, 7), metall, 1, .42, 0, .66 - i * i * .0065, q * (.045 + i * .062), q * (1.57 + i * .13)); return f.ka(.045, .062, .07, 0, .66, 0, metall, 1, .45); };
const SCHWERTER = [
  { id: 'pfote', name: 'Fäuste', schaden: 8, reich: 1.45 },
  { id: 'holz', name: 'Holzschwert', schaden: 14, reich: 1.9, f: () => schwertForm(.66, '#8f6a40', '#5f4026', '#6f4d2e', 0, .055) },
  { id: 'eisen', name: 'Eisenschwert', schaden: 20, reich: 2, f: () => schwertForm(.76, '#a3a9b0', '#40281a', '#5f646b', 1, .052) },
  { id: 'gladius', name: 'Gladius', schaden: 26, reich: 1.95, f: () => schwertForm(.6, '#b9bfc6', '#c9b88e', '#a8812f', 1, .066) },
  { id: 'katana', name: 'Katana', schaden: 33, reich: 2.2, f: () => schwertForm(.86, '#c9d0d7', '#1d2436', '#a8812f', 1, .034, -.09) },
  { id: 'marmor', name: 'Kaiserklinge', schaden: 42, reich: 2.25, f: () => schwertForm(.88, '#d9b36a', '#e3dccb', '#c08a35', 1, .064) },
  { id: 'kristall', name: 'Kristallklinge', schaden: 52, reich: 2.3, glut: '#2a1890', f: () => schwertForm(.92, '#8466e0', '#211a38', '#7fa8d0', .35, .075) },
  { id: 'silber', name: 'Mondsilberklinge', schaden: 60, reich: 2.35, glut: '#1c2c3c', kauf: 'Beim Schmied auf der Händlerinsel', f: () => schwertForm(.98, '#e4eef6', '#26303c', '#b8c6d2', 1, .058) },
  { id: 'drachenklinge', name: 'Drachenklinge', schaden: 68, reich: 2.5, glut: '#8a1c02', f: () => schwertForm(1.02, '#c25a30', '#1c0e0c', '#33100e', .8, .082, -.05) },
];
const RUESTUNGEN = [
  { id: 'keine', name: 'Reisekleidung', leben: 0 }, { id: 'leder', name: 'Lederwams', leben: 30 }, { id: 'kette', name: 'Kettenhemd', leben: 60 }, { id: 'samurai', name: 'Samurai-Rüstung', leben: 100 }, { id: 'centurio', name: 'Centurio-Rüstung', leben: 140 }, { id: 'drachenpanzer', name: 'Drachenpanzer', leben: 220 },
];

/* ---------- Gruppen gleicher Personen: nah fein, fern grob ---------- */
class Rudel {
  constructor(bau, max, ziel, waffe) { this.f = []; this.M = Array.from({ length: 16 }, () => new THREE.Matrix4()); const g = verbinden(bau(TOUCH ? 1.8 : 1.45)); this.N = [Math.min(max, TOUCH ? 2 : 3), Math.min(max, TOUCH ? 5 : 8), max]; this.D = TOUCH ? [22, 170] : [40, 330]; const fern = vergroebern(g, .034); this.T = [new Truppe(g, this.N[0], ziel, fern), new Truppe(vergroebern(g, .016), this.N[1], ziel, fern), new Truppe(fern, max, ziel)]; this.W = null; if (waffe) { this.W = new THREE.InstancedMesh(waffe.fertig(), MAT.figur, max); this.W.castShadow = true; this.W.frustumCulled = false; this.W.count = 0; ziel.add(this.W); } }
  tick(kam, blick) {
    const L = [], T = this.T; for (const f of this.f) { if (f.weg) { f.sicht = false; continue; } const dx = f.pos.x - kam.x, dz = f.pos.z - kam.z, d = dx * dx + dz * dz; f.sicht = d < 110 * 110 && (d < 100 || dx * blick.x + dz * blick.z > 0); if (f.sicht) { f.kd = d; L.push(f); } } L.sort((a, b) => a.kd - b.kd); T.forEach(t => t.start()); let n = 0;
    for (const f of L) { f.matrizen(this.M); const s = T[0].n < this.N[0] && f.kd < this.D[0] ? 0 : T[1].n < this.N[1] && f.kd < this.D[1] ? 1 : 2; T[s].dazu(this.M, f); if (this.W) this.W.setMatrixAt(n++, this.M[15]); } T.forEach(t => t.ende()); if (this.W) { this.W.count = Math.min(n, this.W.instanceMatrix.count); this.W.visible = n > 0; this.W.instanceMatrix.needsUpdate = true; }
  }
}/* ---------- der Held ---------- */
class Held extends Figur {
  constructor(ziel) {
    super(MENSCH); this.ort = ziel; this.M = Array.from({ length: 16 }, () => new THREE.Matrix4()); this.koerper = {}; this.wm = null;
    this.spur = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexColors: true })); this.sn = 12; this.sp = new Float32Array(this.sn * 6); this.sc = new Float32Array(this.sn * 6); this.spur.geometry.setAttribute('position', new THREE.BufferAttribute(this.sp, 3)); this.spur.geometry.setAttribute('color', new THREE.BufferAttribute(this.sc, 3)); const ix = []; for (let i = 0; i < this.sn - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); this.spur.geometry.setIndex(ix); this.spur.frustumCulled = false; ziel.add(this.spur); this.spurAn = 0;
  }
  waffeNetz(s) { let mat = MAT.figur; if (s.glut) { mat = MAT.figur.clone(); mat.onBeforeCompile = MAT.figur.onBeforeCompile; mat.emissive = farbe(s.glut); mat.emissiveIntensity = 1; } const m = new THREE.Mesh(s.f().fertig(), mat); m.matrixAutoUpdate = false; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.ort.add(m); return m; }
  anlegen(schwert, ruest, hacke) {
    if (this.wm) { this.ort.remove(this.wm); this.wm.geometry.dispose(); this.wm = null; } if (this.hm) { this.ort.remove(this.hm); this.hm.geometry.dispose(); } this.am ||= this.waffeNetz({ f: axtForm }); this.hm = this.waffeNetz({ f: () => hackenForm(hacke > 1 ? '#a9b4c0' : '#6d7177', hacke > 1 ? '#3f2a1a' : '#6d4a2c') }); this.waffe = SCHWERTER.find(s => s.id === schwert); if (this.waffe.f) this.wm = this.waffeNetz(this.waffe);
    if (this.ruest !== ruest) { if (this.netz) { this.netz.m.visible = false; if (this.netz.s) this.netz.s.visible = false; } const vor = this.koerper; for (const k in vor) if (k !== ruest && Object.keys(vor).length > 2) { vor[k].weg(); delete vor[k]; } this.netz = vor[ruest] || (vor[ruest] = (g => new Truppe(g, 1, this.ort, vergroebern(g, .024)))(verbinden(TRACHT.held(TOUCH ? 1.6 : 1.3, ruest)))); this.ruest = ruest; }
  }
  malen() {
    this.matrizen(this.M); this.netz.start(); this.netz.dazu(this.M, this); this.netz.ende(); const hk = this.hacke, sch = !hk && !this.traegt && this.anim !== 'klettern' && this.anim !== 'schwimmen' && this.anim !== 'gleiten';
    if (this.wm) { this.wm.visible = !(this.traegt); this.wm.matrix.copy(sch ? this.M[15] : _mm.copy(this.M[1]).multiply(RUECKEN)); this.wm.matrixWorldNeedsUpdate = true; } if (this.am) { this.am.visible = hk === 'axt'; this.am.matrix.copy(this.M[15]); this.am.matrixWorldNeedsUpdate = true; } if (this.hm) { this.hm.visible = !!hk && hk !== 'axt'; this.hm.matrix.copy(this.M[15]); this.hm.matrixWorldNeedsUpdate = true; }
    const an = this.schlag > .22 && this.schlag < .6 && !this.rag && !hk; this.sp.copyWithin(6, 0); const L = this.waffe?.f ? this.waffe.reich * .42 : .25, h = this.w[DR]; for (let q = 0; q < 2; q++) { const l = q ? L : L * .45; this.sp[q * 3] = h.x + this.kw.x * l; this.sp[q * 3 + 1] = h.y + this.kw.y * l; this.sp[q * 3 + 2] = h.z + this.kw.z * l; } this.spurAn = an ? 1 : Math.max(0, this.spurAn - .16); const c = farbe(this.waffe?.glut ? '#b8a0ff' : '#cfe0ff'); for (let i = 0; i < this.sn; i++) { const a = this.spurAn * Math.pow(1 - i / (this.sn - 1), 1.6) * .3; for (let q = 0; q < 2; q++) { const w = i * 6 + q * 3, b = a * (q ? 1 : .1); this.sc[w] = c.r * b; this.sc[w + 1] = c.g * b; this.sc[w + 2] = c.b * b; } } this.spur.geometry.attributes.position.needsUpdate = this.spur.geometry.attributes.color.needsUpdate = true; this.spur.visible = this.spurAn > 0;
  }
}
/* Schwert auf dem Rücken: Grundhaltung → schräg hinter der Schulter */
const RUECKEN = new THREE.Matrix4().makeRotationZ(Math.PI - .55).setPosition(-.17, 1.5, -.175);
