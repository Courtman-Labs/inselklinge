/* Inselklinge – Grundlagen: Mathe, Rauschen, Texturen, Materialien, Bau-Helfer, Hindernisse */
'use strict';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const stufe = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const winkelDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const TOUCH = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 1 && !matchMedia('(hover:hover)').matches;
function zufall(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = Math.random, rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- Rauschen ---------- */
function h2(x, y) { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
function rausch(x, y, p) {
  const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  let x0 = xi, x1 = xi + 1, y0 = yi, y1 = yi + 1;
  if (p) { x0 = (x0 % p + p) % p; x1 = (x1 % p + p) % p; y0 = (y0 % p + p) % p; y1 = (y1 % p + p) % p; }
  return lerp(lerp(h2(x0, y0), h2(x1, y0), fx), lerp(h2(x0, y1), h2(x1, y1), fx), fy);
}
function fbm(x, y, o = 4, p = 0) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * rausch(x, y, p); n += a; a *= .5; x *= 2; y *= 2; p *= 2; } return s / n; }

/* ---------- Texturen (alle selbst berechnet) ---------- */
const TEX = TOUCH ? 256 : 512;
function textur(fn, staerke = 2) {
  const N = TEX, c = new Uint8Array(N * N * 4), n = new Uint8Array(N * N * 4), h = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const q = fn(x / N, y / N), i = y * N + x;
    c[i * 4] = clamp(q[0], 0, 1) * 255; c[i * 4 + 1] = clamp(q[1], 0, 1) * 255; c[i * 4 + 2] = clamp(q[2], 0, 1) * 255; c[i * 4 + 3] = 255; h[i] = q[3];
  }
  const k = staerke * N / 64;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * k, dy = (h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x]) * k, l = 1 / Math.hypot(dx, dy, 1);
    n[i * 4] = (-dx * l * .5 + .5) * 255; n[i * 4 + 1] = (-dy * l * .5 + .5) * 255; n[i * 4 + 2] = (l * .5 + .5) * 255; n[i * 4 + 3] = 255;
  }
  const mk = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  return { map: mk(c, true), normalMap: mk(n) };
}
const grau = (g, h, r = 0, b = 0) => [g + r, g, g + b, h];
const TEXFN = {
  stein(u, v) { const row = Math.floor(v * 4), off = row % 2 * .25, cu = (u + off) * 2 % 1, ci = Math.floor((u + off) * 2) % 2, cv = v * 4 % 1, e = Math.min(Math.min(cu, 1 - cu) * 2, Math.min(cv, 1 - cv)), k = stufe(.02, .09, e), f = fbm(u * 12, v * 12, 4, 12), t = h2(ci + 7, row + 3); return grau((.55 + t * .16 + (f - .5) * .3) * (.5 + .5 * k), k * .5 + f * .28, .03, -.04); },
  marmor(u, v) { const f = fbm(u * 5, v * 5, 5, 5), a = 1 - Math.abs(Math.sin((u + v) * Math.PI * 2 + f * 9)), ad = Math.pow(a, 6); return grau(.88 - ad * .16 + (f - .5) * .09, .5 - ad * .02 + f * .03, .02, -.03); },
  holz(u, v) { const i = Math.floor(u * 4), cu = u * 4 % 1, k = stufe(0, .06, Math.min(cu, 1 - cu)), g = fbm(u * 40 + i * 13, v * 3 + i * 5, 4, 0), g2 = rausch(u * 96, v * 4, 96), rim = stufe(0, .06, Math.min(v, 1 - v)); const l = (.62 + h2(i, 5) * .16 + (g * rim + .5 * (1 - rim) - .5) * .4 + (g2 - .5) * .12) * (.35 + .65 * k); return [l, l * .88, l * .75, k * .4 + g2 * .15]; },
  dach(u, v) { const cu = u * 8 % 1, cv = v * 6 % 1, w = Math.sin(cu * Math.PI), f = fbm(u * 16, v * 16, 3, 16), t = h2(Math.floor(u * 8), Math.floor(v * 6)); const l = (.5 + t * .2 + (f - .5) * .25) * (.4 + .6 * w) * (.6 + .4 * stufe(0, .2, cv)); return grau(l + .1, w * .6 + (1 - cv) * .35); },
  putz(u, v) { const f = fbm(u * 6, v * 6, 5, 6), g = rausch(u * 64, v * 64, 64); return grau(.86 + (f - .5) * .22, f * .3 + g * .1, .01, -.03); },
  stoff(u, v) { const a = Math.sin(u * Math.PI * 128), b = Math.sin(v * Math.PI * 128), f = fbm(u * 4, v * 4, 4, 4); return grau(.82 + (f - .5) * .25 + a * b * .04, a * b * .06 + f * .5); },
  fels(u, v) { const f = fbm(u * 5, v * 5, 6, 5), r = 1 - Math.abs(fbm(u * 8 + 3, v * 8, 4, 8) * 2 - 1); return grau(.5 + (f - .5) * .55 - Math.pow(r, 12) * .25, f - Math.pow(r, 10) * .3, .02, -.02); },
  schuppen(u, v) { const N = 8; let best = 0, id = 0; for (let k = 0; k < 2; k++) { const row = Math.floor(v * N) - k, off = (row & 1) * .5, x = u * N + off, cx = x - Math.floor(x) - .5, cy = v * N - row, d = 1 - Math.hypot(cx * 1.5, cy * .72); if (d > 0 && (k === 0 || !best)) { if (d > .02 || k) { best = Math.max(d, .02) + (1 - k) * .15; id = h2(((Math.floor(x) % N) + N) % N, (row + N * 2) % N); } } } const f = fbm(u * 16, v * 16, 3, 16); return grau(.45 + id * .2 + best * .4 + (f - .5) * .2, best * .9 + f * .08); },
};
/* Detailtextur fürs Gelände: rg = Neigung, b = Höhe, a = zweites Rauschen */
function detailTextur() {
  const N = 256, h = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = fbm(x / N * 8, y / N * 8, 5, 8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x];
    d[i * 4] = clamp(dx * 4 + .5, 0, 1) * 255; d[i * 4 + 1] = clamp(dy * 4 + .5, 0, 1) * 255; d[i * 4 + 2] = clamp((h[i] - .5) * 1.7 + .5, 0, 1) * 255; d[i * 4 + 3] = fbm(x / N * 4 + 9, y / N * 4 + 5, 4, 4) * 255;
  }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

/* ---------- Materialien ---------- */
const MAT = {}, uZeit = { value: 0 };
let tDetail;
function materialienBauen() {
  tDetail = detailTextur();
  const m = (name, tex, rep, rough, extra = {}, ns = 1) => { MAT[name] = new THREE.MeshStandardMaterial({ ...TEXCACHE(tex), vertexColors: true, roughness: rough, metalness: 0, normalScale: new THREE.Vector2(ns, ns), ...extra }); MAT[name].userData.rep = rep; };
  const cache = {}; const TEXCACHE = n => cache[n] || (cache[n] = textur(TEXFN[n], { stein: 1.6, holz: 1, dach: 1.6, fels: 2.2, schuppen: 1, stoff: .5, putz: .6 }[n] || .8));
  m('stein', 'stein', 2.4, .92); m('marmor', 'marmor', 4, .32); m('holz', 'holz', 1.6, .8); m('dach', 'dach', 2.4, .62, { side: THREE.DoubleSide });
  m('putz', 'putz', 4, .95); m('stoff', 'stoff', 3, .95, { side: THREE.DoubleSide }); m('fels', 'fels', 5, .95); m('schuppen', 'schuppen', 1.6, .42);
  MAT.gold = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 1, roughness: .28 }); MAT.gold.userData.rep = 1;
  MAT.leucht = new THREE.MeshBasicMaterial({ vertexColors: true }); MAT.leucht.userData.rep = 1;
  /* Figuren: Metall und Rauheit stecken im Attribut mr */
  MAT.figur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 });
  MAT.figur.onBeforeCompile = s => {
    s.uniforms.tDet = { value: tDetail };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mr; varying vec2 vMr; varying vec3 vOp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMr=mr; vOp=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tDet; varying vec2 vMr; varying vec3 vOp;')
      .replace('#include <map_fragment>', 'float dN=texture2D(tDet,vOp.xy*1.7+vOp.z).b; diffuseColor.rgb*=.78+.44*dN;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMr.y+(dN-.5)*.3,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMr.x;');
  };
}
/* sanftes Schwanken der Brücken; Attribut sw = (Stärke, Strecke) */
function schwankPatch(mat) {
  const m = mat.clone(); m.userData = mat.userData;
  m.onBeforeCompile = s => { s.uniforms.uZeit = uZeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sw; uniform float uZeit;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=sw.x*sin(uZeit*1.4+sw.y*.17);'); };
  return m;
}

/* ---------- Geometrie zusammenfügen ---------- */
function verbinden(gs) {
  let nv = 0, ni = 0; const namen = Object.keys(gs[0].attributes);
  for (const g of gs) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const out = new THREE.BufferGeometry(), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  for (const n of namen) { const s = gs[0].attributes[n].itemSize, a = new Float32Array(nv * s); let o = 0; for (const g of gs) { a.set(g.attributes[n].array, o); o += g.attributes[n].count * s; } out.setAttribute(n, new THREE.BufferAttribute(a, s)); }
  let o = 0, b = 0; for (const g of gs) { const c = g.attributes.position.count; if (g.index) { const q = g.index.array; for (let i = 0; i < q.length; i++) idx[o++] = q[i] + b; } else for (let i = 0; i < c; i++) idx[o++] = i + b; b += c; }
  out.setIndex(new THREE.BufferAttribute(idx, 1)); return out;
}
const farbe = c => c instanceof THREE.Color ? c : new THREE.Color(c);
function faerben(g, col) {
  const p = g.attributes.position, a = new Float32Array(p.count * 3), f = typeof col === 'function' ? null : farbe(col);
  for (let i = 0; i < p.count; i++) { const c = f || farbe(col(p.getX(i), p.getY(i), p.getZ(i))); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function wuerfelUV(g, rep) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v; if (ay > ax && ay > az) { u = p.getX(i); v = p.getZ(i); } else if (ax > az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); } uv[i * 2] = u / rep; uv[i * 2 + 1] = v / rep; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}

/* ---------- Hindernisse ---------- */
const HIND = [], ZELLE = 8, HGRID = new Map();
function hindernis(o) {
  const r = o.r || Math.hypot(o.hw, o.hd); HIND.push(o);
  for (let i = Math.floor((o.x - r - 1) / ZELLE); i <= Math.floor((o.x + r + 1) / ZELLE); i++) for (let j = Math.floor((o.z - r - 1) / ZELLE); j <= Math.floor((o.z + r + 1) / ZELLE); j++) { const k = i * 1000 + j; (HGRID.get(k) || HGRID.set(k, []).get(k)).push(o); }
  return o;
}
const LEER = [];
const nahe = (x, z) => HGRID.get(Math.floor(x / ZELLE) * 1000 + Math.floor(z / ZELLE)) || LEER;
/* liegt (x,z) mit Rand r im Hindernis? */
function drin(o, x, z, r) { const dx = x - o.x, dz = z - o.z; if (o.r) return dx * dx + dz * dz < (o.r + r) * (o.r + r); const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; return Math.abs(lx) < o.hw + r && Math.abs(lz) < o.hd + r; }
const STUFE = .55;
/* schiebt den Punkt p (Füße) aus Hindernissen; liefert die Wandnormale oder null */
const _wn = { x: 0, z: 0, top: 0 };
function ausHindernissen(p, r, h, schritt = STUFE) {
  let hit = null;
  for (const o of nahe(p.x, p.z)) {
    if (o.aus || p.y + schritt >= o.y1 || p.y + h <= o.y0 || !drin(o, p.x, p.z, r)) continue;
    const dx = p.x - o.x, dz = p.z - o.z; let nx, nz, t;
    if (o.r) { const d = Math.hypot(dx, dz) || .001; nx = dx / d; nz = dz / d; t = o.r + r - d; }
    else {
      const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c, ax = o.hw + r - Math.abs(lx), az = o.hd + r - Math.abs(lz); let mx = 0, mz = 0;
      if (ax < az) { mx = Math.sign(lx) || 1; t = ax; } else { mz = Math.sign(lz) || 1; t = az; }
      nx = mx * o.c + mz * o.s; nz = -mx * o.s + mz * o.c;
    }
    p.x += nx * t; p.z += nz * t; _wn.x = nx; _wn.z = nz; _wn.top = o.y1; hit = _wn;
  }
  return hit;
}

/* ---------- Bau-Helfer: sammelt Teile pro Material ---------- */
class Bau {
  constructor() { this.t = {}; this.m = new THREE.Matrix4(); this.ry = 0; this.o = V3(); }
  an(x, y, z, ry = 0) { this.o.set(x, y, z); this.ry = ry; this.m.makeRotationY(ry).setPosition(x, y, z); return this; }
  geo(mat, g, x = 0, y = 0, z = 0, ry = 0, tint = '#fff', rx = 0, rz = 0) {
    if (g.index === undefined) g.index = null;
    faerben(g, tint); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    const m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z).premultiply(this.m);
    g.applyMatrix4(m); (this.t[mat] || (this.t[mat] = [])).push(g); return g;
  }
  hind(w, h, d, x, y, z, ry = 0) { const a = this.ry + ry, p = V3(x, y, z).applyMatrix4(this.m); return (this.fang ? o => { this.fang.push(o); return o; } : hindernis)({ x: p.x, z: p.z, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a), y0: p.y, y1: p.y + h }); }
  rundHind(r, h, x, y, z) { const p = V3(x, y, z).applyMatrix4(this.m); return (this.fang ? o => { this.fang.push(o); return o; } : hindernis)({ x: p.x, z: p.z, r, y0: p.y, y1: p.y + h }); }
  /* y = Unterkante */
  kasten(mat, w, h, d, x, y, z, ry = 0, tint, fest = true, rx = 0, rz = 0) { this.geo(mat, wuerfelUV(new THREE.BoxGeometry(w, h, d), MAT[mat].userData.rep), x, y + h / 2, z, ry, tint, rx, rz); if (fest) this.hind(w, h, d, x, y, z, ry); return this; }
  zyl(mat, ro, ru, h, x, y, z, tint, fest = true, seg = 14) { const g = new THREE.CylinderGeometry(ro, ru, h, seg), u = g.attributes.uv, k = MAT[mat].userData.rep, um = Math.max(1, Math.round(ru * 6.28 / k)); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * um, u.getY(i) * h / k); this.geo(mat, g, x, y + h / 2, z, 0, tint); if (fest) this.rundHind(Math.max(ro, ru), h, x, y, z); return this; }
  kugel(mat, r, x, y, z, tint, sx = 1, sy = 1, sz = 1) { this.geo(mat, new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz), x, y, z, 0, tint); return this; }
  /* Giebelkörper: Dreieck w×h, Länge d entlang z */
  giebel(mat, w, h, d, x, y, z, ry = 0, tint) { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, h); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); this.geo(mat, wuerfelUV(g, MAT[mat].userData.rep), x, y, z, ry, tint); return this; }
  /* geschwungenes Dach */
  dach(w, d, h, x, y, z, ry, tint, lift = .7) {
    const pos = [], uv = [], idx = [], W = w / 2, D = d / 2, G = Math.max(0, W - D), nu = 14, nv = 7, rep = 2.4;
    const seiten = [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]];
    for (const [ax, az, bx, bz] of seiten) {
      const b = pos.length / 3, lang = ax !== bx, L = lang ? w : d, run = Math.hypot(D, h);
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const s = i / nu, t = j / nv, k = s * 2 - 1, ex = lerp(ax, bx, s) * W, ez = lerp(az, bz, s) * D, gx = lang ? lerp(ax, bx, s) * G : ax * G;
        pos.push(lerp(ex, gx, t), h * Math.pow(t, 1.45) + lift * Math.pow(Math.abs(k), 4) * (1 - t) * (1 - t), lerp(ez, 0, t)); uv.push(k * L / 2 * (1 - t * (lang ? 1 - G / W : 1)) / rep, t * run / rep);
      }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; idx.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.attributes.normal && 0;
    this.geo('dach', g, x, y, z, ry, tint);
    this.kasten('holz', G * 2 + .7, .32, .36, x, y + h - .1, z, ry, '#5a3a2a', false);
    for (let i = 0; i < 4; i++) { const f = 1 - i * .23; this.hind(lerp(G * 2, w, f * .92), .5, d * f * .92, x, y + h * Math.pow(1 - f * .92, 1.45) - .35, z, ry); }
    return this;
  }
  fertig(ziel) { for (const k in this.t) { const G = {}; for (const g of this.t[k]) { g.computeBoundingSphere(); const c = g.boundingSphere.center; (G[naheInsel(c.x, c.z)] ||= []).push(g); } for (const i in G) { const me = new THREE.Mesh(verbinden(G[i].map(g => { if (!g.attributes.uv) wuerfelUV(g, 1); const o = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv', 'color']) o.setAttribute(n, g.attributes[n]); o.setIndex(g.index); return o; })), MAT[k]); me.castShadow = k !== 'leucht'; me.receiveShadow = true; ziel.add(me); } } this.t = {}; }
}

/* ---------- Teilchen: Rauch, Feuer, Staub, Funken, Blüten ---------- */
const TEILCHEN = {
  N: 700, i: 0, init(ziel) {
    const N = this.N, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(N * 3); this.c = new Float32Array(N * 4); this.s = new Float32Array(N); this.d = Array.from({ length: N }, () => ({ l: 0 }));
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('fa', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('gr', new THREE.BufferAttribute(this.s, 1));
    this.u = { uH: { value: 800 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 fa; attribute float gr; varying vec4 vC; uniform float uH; void main(){ vC=fa; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=min(uH*gr/max(.3,-p.z),420.); if(gr<=0.) gl_Position=vec4(2.,2.,2.,1.); }',
      fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,d); a*=a; gl_FragColor=vec4(vC.rgb*a,vC.a*a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; ziel.add(o);
  },
  /* art: a = Deckkraft (0 = leuchtend) */
  neu(x, y, z, vx, vy, vz, leben, gr, gr2, r, g, b, a, zug = 0) { const i = this.i = (this.i + 1) % this.N, d = this.d[i]; d.l = d.L = leben; d.vx = vx; d.vy = vy; d.vz = vz; d.g1 = gr; d.g2 = gr2; d.r = r; d.g = g; d.b = b; d.a = a; d.z = zug; this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; },
  staub(p, n = 6, k = 1) { for (let i = 0; i < n; i++) this.neu(p.x + rnd(-.3, .3), p.y + .1, p.z + rnd(-.3, .3), rnd(-1.5, 1.5) * k, rnd(.3, 1.6) * k, rnd(-1.5, 1.5) * k, rnd(.5, 1), .3 * k, 1.3 * k, .5, .43, .32, .35, .4); },
  funken(p, n = 10, c = [3, 2, .7]) { for (let i = 0; i < n; i++) this.neu(p.x, p.y, p.z, rnd(-5, 5), rnd(0, 6), rnd(-5, 5), rnd(.2, .5), .16, .03, ...c, 0, 12); },
  feuer(p, v, k = 1) { const h = R(); this.neu(p.x, p.y, p.z, v.x + rnd(-1, 1) * k, v.y + rnd(-1, 1) * k, v.z + rnd(-1, 1) * k, rnd(.5, .9), .4 * k, 2.2 * k, 2.6, .55 + h * .7, .08, .05, -2); },
  rauch(p, n = 10, k = 1) { for (let i = 0; i < n; i++) this.neu(p.x + rnd(-.4, .4), p.y + rnd(0, 1.2), p.z + rnd(-.4, .4), rnd(-1, 1) * k, rnd(.4, 2) * k, rnd(-1, 1) * k, rnd(.6, 1.3), .6 * k, 2 * k, .75, .75, .8, .5, -.3); },
  sprung(p) { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; this.neu(p.x, p.y + .1, p.z, Math.cos(a) * 3, .3, Math.sin(a) * 3, .4, .3, .9, .6, .55, .45, .3, 0); } },
  tick(dt) {
    for (let i = 0; i < this.N; i++) { const d = this.d[i]; if (d.l <= 0) { this.s[i] = 0; continue; } d.l -= dt; d.vy -= d.z * dt; const k = i * 3; this.p[k] += d.vx * dt; this.p[k + 1] += d.vy * dt; this.p[k + 2] += d.vz * dt; const t = clamp(d.l / d.L, 0, 1), f = Math.min(1, t * 2.5); this.s[i] = lerp(d.g2, d.g1, t); const q = i * 4, w = d.a > .1 ? d.a * f : f; this.c[q] = d.r * w; this.c[q + 1] = d.g * w; this.c[q + 2] = d.b * w; this.c[q + 3] = d.a * f; }
    for (const n of ['position', 'fa', 'gr']) this.g.attributes[n].needsUpdate = true;
  }
};
