/* Inselklinge – Welt: schwebende Inseln, Himmel, Gras, Brücken, Gebäude, Pflanzen */
'use strict';
const INSELN = [
  { id: 'kristall', name: 'Kristallwüste', x: -150, z: 95, r: 58 },
  { id: 'dorf', name: 'Dorf Bambusheim', x: 150, z: 95, r: 60 },
  { id: 'berg', name: 'Palastberg', x: 135, z: -75, r: 63 },
  { id: 'drache', name: 'Dracheninsel', x: 0, z: -185, r: 60 },
  { id: 'lager', name: 'Römerlager', x: 0, z: 0, r: 48 },
  { id: 'markt', name: 'Silberhafen', x: -135, z: -75, r: 50 },
];
const INS = Object.fromEntries(INSELN.map(i => [i.id, i]));
const GIPFEL = 44;
/* ---------- Brücken ---------- */
const BRUECKEN = [], SPANNEN = [];
[['kristall', 'dorf', 3], ['dorf', 'berg', 1], ['berg', 'drache', 1], ['kristall', 'lager', 1], ['dorf', 'lager', 1], ['berg', 'lager', 1], ['drache', 'lager', 1], ['kristall', 'markt', 1], ['markt', 'drache', 1], ['markt', 'lager', 1]].forEach(([a, b, n]) => {
  const A = INS[a], B = INS[b], d = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d, fa = A.r * .86, fb = B.r * .86;
  const p = { ax: A.x + ux * fa, az: A.z + uz * fa, bx: B.x - ux * fb, bz: B.z - uz * fb, ux, uz, a, b }; BRUECKEN.push(p);
  (A.anker || (A.anker = [])).push([p.ax, p.az]); (B.anker || (B.anker = [])).push([p.bx, p.bz]);
  const y = t => t === 0 || t === 1 ? 3.15 : 6.5;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, s = { x0: lerp(p.ax, p.bx, t0), z0: lerp(p.az, p.bz, t0), x1: lerp(p.ax, p.bx, t1), z1: lerp(p.az, p.bz, t1), y0: y(t0), y1: y(t1), ux, uz, a, b, nr: i }; s.L = Math.hypot(s.x1 - s.x0, s.z1 - s.z0); s.hang = Math.min(2.4, s.L * .035); s.off = SPANNEN.length * 11; SPANNEN.push(s); (p.sp ||= []).push(s); }
});
const spannY = (s, t, wank = true) => lerp(s.y0, s.y1, t) - s.hang * 4 * t * (1 - t) + (wank ? .16 * 4 * t * (1 - t) * Math.sin(uZeit.value * 1.4 + (t * s.L + s.off) * .17) : 0);
const BB = 1.55; /* halbe Brückenbreite */
const _br = { y: 0, quer: 0, s: null };
function brueckeBei(x, z, hy = 99) { if (x > 1000) return null; let da = false; for (const s of SPANNEN) { const dx = x - s.x0, dz = z - s.z0, l = dx * s.ux + dz * s.uz; if (l < -.6 || l > s.L + .6) continue; const q = dx * s.uz - dz * s.ux; if (Math.abs(q) > BB + .15) continue; if (s.kaputt && l > s.links && l < s.rechts) continue; const y = spannY(s, clamp(l / s.L, 0, 1)); if (da && (y > hy + .9 || _br.y > y && _br.y <= hy + .9)) continue; da = true; _br.y = y; _br.quer = q; _br.t = l / s.L; _br.s = s; } return da ? _br : null; }

/* ---------- Höhen ---------- */
const HN = 520, HO = -250, HG = new Float32Array((HN + 1) * (HN + 1)); /* 1-m-Raster, x: -250..270, z ebenso */
const HOZ = -265, LEERE = -200, HK = new Float32Array((HN + 1) * (HN + 1)).fill(-99); /* HK = Meter bis zur Abbruchkante, negativ = Luft */
const randWeite = (I, a) => I.r * (1 + .2 * (fbm(Math.cos(a) * 1.7 + I.x, Math.sin(a) * 1.7 + I.z, 3) - .5));
function streckeAbstand(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, t = clamp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }
let _hk = 0;
function inselHoehe(I, x, z) {
  const dx = x - I.x, dz = z - I.z, dist = Math.hypot(dx, dz), a = Math.atan2(dz, dx), rr = randWeite(I, a), d = dist / rr, n = fbm(x * .06, z * .06, 4);
  let y = 2.5 - stufe(.92, 1.02, d) * .9 + (n - .5) * 1.2 * stufe(.86, .96, d); _hk = (1 - d) * rr;
  if (I.id === 'kristall') y += stufe(.92, .6, d) * (fbm(x * .035, z * .035, 3) * 6 - 1.2 + Math.abs(Math.sin(x * .12 + n * 4)) * .7);
  else if (I.id === 'dorf') { y += stufe(.9, .75, d) * .8 + stufe(.62, .8, d) * stufe(1, .85, d) * n * 3; y = lerp(-1.7, y, stufe(5, 10.5, Math.hypot(dx + 20, dz - 21) + (n - .5) * 3)); }
  else if (I.id === 'lager') y += stufe(.95, .8, d) + (n - .5) * .3;
  else if (I.id === 'markt') y += stufe(.94, .8, d) + (n - .5) * 1.8 * stufe(17, 25, dist) * stufe(1, .85, d) + 5 * stufe(12, 4, Math.hypot(dx + 7, dz + 33));
  else if (I.id === 'berg') {
    const q = dist + (fbm(x * .09, z * .09, 4) - .5) * 9, w = stufe(24, 27, dist); y += (n - .3) * 1.2 * stufe(1, .85, d);
    y += stufe(50, 46.5, q) * 10 + stufe(43.5, 40, q) * 11 + stufe(37, 33.5, q) * 10.5 + stufe(30.5, 27.5, lerp(dist, q, w)) * (GIPFEL - 34.3);
    if (dist < 27) y = lerp(GIPFEL, y, stufe(24.5, 27, dist)); else y += (fbm(x * .2, z * .2, 3) - .5) * 2 * stufe(52, 47, q);
  } else { y += stufe(.92, .8, d) * .7 + stufe(.5, .62, d) * stufe(.86, .74, d) * (9 + n * 13) + (n - .5) * .5; }
  if (I.anker) for (const [ax, az] of I.anker) {
    const e = Math.hypot(x - ax, z - az); y = lerp(y, 3, stufe(9, 4, e));
    if (I.id === 'drache' || I.id === 'kristall') y = lerp(y, 3.2, stufe(9, 4.5, streckeAbstand(x, z, ax, az, lerp(ax, I.x, .62), lerp(az, I.z, .62))));
  }
  if (I.id === 'markt') y = lerp(y, 2.95, stufe(8, 3.5, streckeAbstand(x, z, I.x - 38, I.z - 4.7, I.x - 56, I.z - 6.9)));
  return y;
}
function hoehenBauen() { HG.fill(0); for (const I of INSELN) { const r = Math.ceil(I.r * 1.32); for (let j = I.z - r; j <= I.z + r; j++) for (let i = I.x - r; i <= I.x + r; i++) { const k = (j - HOZ) * (HN + 1) + i - HO, y = inselHoehe(I, i, j); if (_hk > HK[k]) { HK[k] = _hk; HG[k] = y; } } } }
const hg = (i, j) => HG[clamp(j, 0, HN) * (HN + 1) + clamp(i, 0, HN)];
const hkw = (i, j) => HK[clamp(j, 0, HN) * (HN + 1) + clamp(i, 0, HN)];
function kante(x, z) { if (x > 1000) return 50; /* große Welt, siehe unten.js */ x -= HO; z -= HOZ; const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; return lerp(lerp(hkw(i, j), hkw(i + 1, j), fx), lerp(hkw(i, j + 1), hkw(i + 1, j + 1), fx), fz); }
const hoehe = (x, z) => kante(x, z) < 0 ? LEERE : hoeheRoh(x, z);
const wasserBei = (x, z) => { const h = hoehe(x, z); return h < -.2 && h > -50; };
function hoeheRoh(x, z) { if (x > 1000) return uHoehe(x, z); x -= HO; z -= HOZ; const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j; return lerp(lerp(hg(i, j), hg(i + 1, j), fx), lerp(hg(i, j + 1), hg(i + 1, j + 1), fx), fz); }
function gefaelle(x, z, out) { const e = .7; return out.set(hoeheRoh(x - e, z) - hoeheRoh(x + e, z), 2 * e, hoeheRoh(x, z - e) - hoeheRoh(x, z + e)).normalize(); }
/* Boden unter den Füßen: Gelände, Brücke oder Oberseite eines Hindernisses */
const _bo = { y: 0, art: 'land', br: null };
function boden(x, y, z, r = .2) {
  _bo.y = hoehe(x, z); if (y < -1 && _bo.y > y + 1.2 && x < 1000) _bo.y = LEERE; _bo.art = 'land'; _bo.br = null;
  const b = brueckeBei(x, z, y); if (b && b.y <= y + .9 && b.y > _bo.y - .2) { _bo.y = b.y; _bo.art = 'bruecke'; _bo.br = b; }
  for (const o of nahe(x, z)) if (!o.aus && o.y1 > _bo.y && o.y1 <= y + STUFE && drin(o, x, z, r)) { _bo.y = o.y1; _bo.art = 'bau'; _bo.br = null; _bo.o = o; }
  return _bo;
}
const inselBei = (x, z) => { for (const I of INSELN) if (Math.hypot(x - I.x, z - I.z) < I.r * 1.1) return I; return null; };

/* ---------- Gelände ---------- */
function boeden(x, z, y, ny, I) { /* Sand, Gras, Fels, Asche */
  const n = fbm(x * .11 + 40, z * .11, 4), dist = Math.hypot(x - I.x, z - I.z); let s = 0, g = 0, f = stufe(.86, .68, ny), a = 0;
  if (I.id === 'kristall') s = 1; else if (I.id === 'drache') { a = 1; f = stufe(.85, .6, ny) * .7; }
  else {
    const kn = kante(x, z); g = (I.id === 'dorf' ? stufe(1.3, 2.4, y + (n - .5) * 1.4) : 1); s = 1 - g;
    if (I.id === 'lager') { let w = stufe(17, 10, dist + (n - .5) * 9); for (const [ax, az] of I.anker) w = Math.max(w, stufe(4.5, 2, streckeAbstand(x, z, ax, az, 0, 0) + (n - .5) * 4)); g *= 1 - w; s = Math.max(s, w); }
    if (I.id === 'markt') { let w = stufe(20, 14, dist + (n - .5) * 7); for (const [ax, az] of [...I.anker, [I.x - 46, I.z - 6], [I.x - 7, I.z - 30]]) w = Math.max(w, stufe(3.6, 1.9, streckeAbstand(x, z, ax, az, I.x, I.z) + (n - .5) * 2.5)); g *= 1 - w; s = Math.max(s, w); }
    if (I.id === 'dorf') { let w = stufe(13, 8, Math.hypot(x - I.x - 4, z - I.z + 2) + (n - .5) * 7); for (const [ax, az] of I.anker) w = Math.max(w, stufe(3.4, 1.8, streckeAbstand(x, z, ax, az, I.x + 4, I.z - 2) + (n - .5) * 2.5)); g *= 1 - w; s = Math.max(s, w); }
  }
  g *= 1 - f; s *= 1 - f; a *= 1 - f; const t = g + s + f + a || 1; return [s / t, g / t, f / t, a / t];
}
let tWelt; /* r = Höhe, g = Gras, b = Insel-Trockenheit */
const SONNE = V3(-.52, .58, .5).normalize();
function gelaendeBauen(ziel) {
  const mat = MAT.boden = new THREE.MeshStandardMaterial({ roughness: .95, metalness: 0 });
  mat.onBeforeCompile = s => {
    s.uniforms.tDet = { value: tDetail }; s.uniforms.uZeit = uZeit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 splat; attribute float aKante; varying float vR; varying vec4 vS; varying vec3 vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS=splat; vR=aKante; vWp=position; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tDet; uniform float uZeit; varying float vR; varying vec4 vS; varying vec3 vWp,vWn;
      vec4 tri(float k,vec3 b){ return texture2D(tDet,vWp.zy*k)*b.x+texture2D(tDet,vWp.xz*k)*b.y+texture2D(tDet,vWp.xy*k)*b.z; }`)
      .replace('#include <map_fragment>', `
      if(vR<0.) discard;
      vec3 tb=pow(abs(normalize(vWn)),vec3(4.)); tb/=dot(tb,vec3(1.));
      vec4 d1=tri(.42,tb), d2=tri(.067,tb), d3=texture2D(tDet,vWp.xz*.013);
      vec4 w=vS; float hh=d1.b*.55+d2.b*.45;
      w=max(w*w*(vec4(1.-hh,hh,hh*1.3,.6)+.25),0.); w/=dot(w,vec4(1.));
      float ripp=sin(vWp.x*3.1+vWp.z*1.6+d2.a*14.)*.5+.5;
      vec3 cS=mix(vec3(.46,.29,.14),vec3(.80,.60,.36),hh*.75+ripp*.12+d3.b*.2);
      vec3 cG=mix(vec3(.035,.075,.014),vec3(.16,.23,.045),hh*.7+d3.b*.45);
      float schicht=sin(vWp.y*1.7+d2.b*6.)*.5+.5;
      vec3 cF=mix(vec3(.10,.09,.082),vec3(.44,.39,.33),hh*.8+schicht*.2)*(.65+.5*d3.a);
      cF=mix(cF,vec3(.09,.12,.035),smoothstep(.5,.8,normalize(vWn).y+(d2.a-.5)*.7)*.6);
      vec3 cA=mix(vec3(.02,.018,.02),vec3(.13,.115,.11),hh);
      vec3 col=cS*w.x+cG*w.y+cF*w.z+cA*w.w;
      float nass=(1.-smoothstep(.15,1.1,vWp.y+(d2.b-.5)*.6))*step(length(vWp.xz-vec2(130.,116.)),14.); col*=mix(1.,.5,nass); if(vWp.y<0.) col*=mix(vec3(1.),vec3(.35,.8,.75),clamp(-vWp.y*.4,0.,1.));
      diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.96,.8,w.z),.35,nass*.8);')
      .replace('#include <normal_fragment_maps>', `
      { float k=.9*w.x+1.1*w.y+2.6*w.z+1.8*w.w; vec2 e=(d1.rg-.5)*1.1+(d2.rg-.5)*1.6; e.x+=cos(vWp.x*3.1+vWp.z*1.6+d2.a*14.)*.12*w.x;
        vec3 q=vec3(e.x,0.,e.y)*tb.y+vec3(0.,e.y,e.x)*tb.x+vec3(e.x,e.y,0.)*tb.z; normal=normalize((viewMatrix*vec4(normalize(normalize(vWn)-q*k),0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `float riss=smoothstep(.022,0.,abs(d2.a-.5))*smoothstep(.45,.7,d3.b+.12)*w.w; totalEmissiveRadiance+=vec3(3.2,.55,.06)*riss*(.75+.35*sin(uZeit*1.3+d3.a*20.));`);
  };
  const daten = new Uint16Array((HN + 1) * (HN + 1) * 4), hf = THREE.DataUtils.toHalfFloat; for (let i = 0; i < HG.length; i++) { daten[i * 4] = hf(HG[i]); }
  const nv = V3();
  for (const I of INSELN) {
    const r = Math.ceil(I.r * 1.3), n = r * 2 + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), sp = new Float32Array(n * n * 4), ra = new Float32Array(n * n), idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const k = j * n + i, x = I.x - r + i, z = I.z - r + j, y = hoeheRoh(x, z), da = Math.hypot(x - I.x, z - I.z) < I.r * 1.13; nv.set(hoeheRoh(x - 1, z) - hoeheRoh(x + 1, z), 2, hoeheRoh(x, z - 1) - hoeheRoh(x, z + 1)).normalize(); ra[k] = kante(x, z);
      pos.set([x, y, z], k * 3); nor.set([nv.x, nv.y, nv.z], k * 3); const s = boeden(x, z, y, nv.y, I); sp.set(s, k * 4);
      const q = ((z - HOZ) * (HN + 1) + x - HO) * 4; if (da) daten[q + 1] = hf(ra[k] < .35 ? 0 : I.id === 'lager' ? s[1] * .8 : s[1]); if (da) daten[q + 2] = hf(I.id === 'berg' ? .7 : I.id === 'lager' ? .5 : 0);
      if (i < n - 1 && j < n - 1 && da && Math.max(ra[k], kante(x + 1, z), kante(x, z + 1), kante(x + 1, z + 1)) > 0) idx.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('splat', new THREE.BufferAttribute(sp, 4)); g.setAttribute('aKante', new THREE.BufferAttribute(ra, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = I.id === 'berg' || I.id === 'drache'; ziel.add(m); I.mesh = m;
    I.unten = scholle(ziel, { x: I.x, z: I.z, rand: a => randWeite(I, a), oben: hoeheRoh, tief: I.r * .66, glut: I.id === 'drache' ? 1 : 0, sand: I.id === 'kristall' ? 1 : 0 });
  }
  for (const s of SPANNEN) if (s.y1 > 6) { const k = s.off * .37; scholle(ziel, { x: s.x1, z: s.z1, rand: a => 4.6 + 1.6 * (fbm(Math.cos(a) * 1.5 + k, Math.sin(a) * 1.5 + k, 3) - .5), oben: () => 2.6, tief: 11, glut: 0, sand: 0, deckel: true, nA: 44, nR: 12 }); hindernis({ x: s.x1, z: s.z1, r: 4.2, y0: -6, y1: 2.6 }); }
  tWelt = new THREE.DataTexture(daten, HN + 1, HN + 1, THREE.RGBAFormat, THREE.HalfFloatType); tWelt.magFilter = tWelt.minFilter = THREE.LinearFilter; tWelt.needsUpdate = true; uGras.tWelt.value = tWelt; uGras.uWU.value.set(HO, HOZ, 1 / (HN + 1), .5 / (HN + 1));
}
/* ---------- Unterseite: wie aus dem Boden gerissen. Oben Erde, darunter Fels in Schichten, nach unten zerfranst ---------- */
function schollenMat() {
  if (MAT.scholle) return MAT.scholle; const m = MAT.scholle = new THREE.MeshStandardMaterial({ roughness: .97, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.tDet = { value: tDetail }; s.uniforms.uZeit = uZeit;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 tf; varying vec3 vT,vWp,vWn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=tf; vWp=position; vWn=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D tDet; uniform float uZeit; varying vec3 vT,vWp,vWn;
      vec4 tri(float k,vec3 b){ return texture2D(tDet,vWp.zy*k)*b.x+texture2D(tDet,vWp.xz*k)*b.y+texture2D(tDet,vWp.xy*k)*b.z; }`)
      .replace('#include <map_fragment>', `
      vec3 tb=pow(abs(normalize(vWn)),vec3(4.)); tb/=dot(tb,vec3(1.)); vec4 d1=tri(.34,tb), d2=tri(.06,tb); float hh=d1.b*.55+d2.b*.45, tief=vT.x+(d2.b-.5)*2.6+(d1.b-.5)*.7;
      float fels=smoothstep(3.6,6.4,tief), krume=1.-smoothstep(.25,.75,vT.x+(d1.b-.5)*.5), stein=smoothstep(.64,.76,d1.b)*(1.-fels)*(1.-krume);
      vec3 cE=mix(vec3(.055,.030,.016),vec3(.21,.125,.068),hh)*mix(.6,1.,smoothstep(.4,2.6,tief)); cE=mix(cE,mix(vec3(.40,.25,.12),vec3(.66,.47,.27),hh),vT.z);
      float schicht=sin(vWp.y*1.15+d2.b*7.+d2.a*3.)*.5+.5; vec3 cF=mix(vec3(.085,.075,.068),vec3(.37,.32,.27),hh*.75+schicht*.25)*mix(vec3(1.),vec3(1.16,.92,.76),smoothstep(.6,.9,schicht)*.7); cF=mix(cF,cF*vec3(1.25,1.02,.8),vT.z);
      vec3 cO=mix(mix(vec3(.05,.085,.02),vec3(.15,.19,.05),hh),vec3(.62,.45,.26),vT.z); cO=mix(cO,vec3(.06,.05,.05),vT.y); cE=mix(cE,cE*.45,vT.y); cF=mix(cF,cF*.42,vT.y);
      vec3 col=mix(mix(cE,vec3(.20,.165,.13)*(.5+hh*.6),stein*.7),cF,fels); col=mix(col,cO,krume); float dunst=smoothstep(-20.,-62.,vWp.y)*.5; diffuseColor.rgb=col*(1.-dunst);`)
      .replace('#include <normal_fragment_maps>', `{ vec2 e=(d1.rg-.5)*1.3+(d2.rg-.5)*2.; vec3 q=vec3(e.x,0.,e.y)*tb.y+vec3(0.,e.y,e.x)*tb.x+vec3(e.x,e.y,0.)*tb.z; vec3 nn=normalize(normalize(vWn)-q*2.2); normal=normalize((viewMatrix*vec4(nn,0.)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `float riss=smoothstep(.026,0.,abs(d2.a-.5))*smoothstep(.4,.62,d2.b)*vT.y*smoothstep(4.,9.,vT.x); totalEmissiveRadiance+=vec3(3.2,.55,.06)*riss*(.75+.35*sin(uZeit*1.3+vWp.y))+vec3(.52,.58,.64)*dunst;`);
  }; return m;
}
function scholle(ziel, o) {
  const nA = o.nA || 176, nR = o.nR || 30, kl = Math.min(1, o.tief / 26), L = [[-1.6, .3], [.12, .02], [.38, .36], [-.25, .95], [-.6, 1.9], [-.75, 3.1], [-1.5, 4.9]].map(q => [q[0] * (.4 + .6 * kl), q[1] * (.4 + .6 * kl)]), pos = [], tf = [], idx = [], nL = L.length + (o.deckel ? 1 : 0), RI = nL + nR, tE = L[L.length - 1][1], k0 = o.x * .13 + 40, k1 = o.z * .13 + 40;
  for (let j = 0; j < RI; j++) for (let i = 0; i <= nA; i++) {
    const a = (i % nA) / nA * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), rr = o.rand(a), ob = o.oben(o.x + c * rr, o.z + s * rr); let r, t; const jj = o.deckel ? j - 1 : j;
    if (jj < 0) { r = 0; t = -.15; }
    else if (jj < L.length) { const z = fbm(c * 9 + k0, s * 9 + jj * .7 + k1, 3) - .5; r = rr + L[jj][0] + (jj > 2 ? z * 2.6 * kl : 0); t = L[jj][1] * (jj > 2 ? 1 + z * .7 : 1); }
    else {
      const u = (jj - L.length + 1) / nR, q = Math.pow(1 - u, .82), rb = (rr - 1.5 * kl) * q, x = c * rb, z = s * rb, f = kl < 1 ? .16 : .052, gr = fbm(x * f + k0, z * f + k1, 4), sp = Math.pow(1 - Math.abs(fbm(x * f * 2.3 + k1, z * f * 2.3 + k0, 3) * 2 - 1), 4);
      t = tE + o.tief * Math.pow(1 - q, .6) * (.42 + 1.05 * gr) + o.tief * .3 * sp * Math.min(1, (1 - q) * 4); const riss = Math.pow(1 - Math.abs(fbm(c * 5 + k0 + t * .012, s * 5 + k1, 4) * 2 - 1), 7);
      r = rb + (fbm(c * 4 + t * .11 + k0, s * 4 - t * .08 + k1, 4) - .5) * 9 * kl * Math.min(1, q * 3) - riss * 3.4 * kl * Math.min(1, q * 2); r = u === 1 ? 0 : Math.max(0, r);
    }
    pos.push(o.x + c * r, ob - t, o.z + s * r); tf.push(t, o.glut, o.sand); if (j < RI - 1 && i < nA) { const q = j * (nA + 1) + i; idx.push(q, q + 1, q + nA + 1, q + 1, q + nA + 2, q + nA + 1); }
  }
  /* unterster Punkt für alle gleich hoch */
  { const p = (RI - 1) * (nA + 1); let m = 0; for (let i = 0; i <= nA; i++) m += pos[(p + i) * 3 + 1] / (nA + 1); for (let i = 0; i <= nA; i++) pos[(p + i) * 3 + 1] = m; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tf', new THREE.Float32BufferAttribute(tf, 3)); g.setIndex(idx); g.computeVertexNormals();
  { const N = g.attributes.normal; for (let j = 0; j < RI; j++) { const p = j * (nA + 1), q = p + nA, x = N.getX(p) + N.getX(q), y = N.getY(p) + N.getY(q), z = N.getZ(p) + N.getZ(q), l = Math.hypot(x, y, z) || 1; N.setXYZ(p, x / l, y / l, z / l); N.setXYZ(q, x / l, y / l, z / l); } }
  const m = new THREE.Mesh(g, schollenMat()); m.receiveShadow = true; ziel.add(m); g.userData = { nA, nL, nR }; return g;
}
/* Wurzeln hängen aus der Erde, Brocken schweben darunter */
function unterseiteSchmuecken(ziel) {
  const rng = zufall(4711), wurzel = v => { const p = (n, w) => { const l = [V3(0, .1, -.9), V3(0, 0, .05)]; let x = 0, y = 0, z = .1; for (let i = 0; i < n; i++) { x += (rng() - .5) * .55; y -= .5 + rng() * .45; z += (rng() - .35) * .4; l.push(V3(x, y, z)); } return faerben(rohr(l, w, .012, 5), v % 2 ? '#6b4a30' : '#4e3625'); }; return verbinden([p(5, .13), p(3, .07).translate(.12, -.1, 0), p(4, .05).translate(-.15, .05, 0)]); };
  for (let v = 0; v < 3; v++) { const l = []; for (const I of INSELN) { const n = { kristall: 9, drache: 14, berg: 30, dorf: 30, lager: 24, markt: 26 }[I.id]; for (let i = 0; i < n; i++) { const a = rng() * 6.283, r = randWeite(I, a) - .55 - rng() * .5, x = I.x + Math.cos(a) * r, z = I.z + Math.sin(a) * r; l.push({ x, z, y: hoeheRoh(x, z) - .8 - rng() * 2.8, s: .8 + rng() * 1.1, sy: .8 + rng() * 1, ry: Math.PI / 2 - a + (rng() - .5) * .9 }); } } verstreut(ziel, wurzel(v), MAT.holz, l, false); }
  const b = [], bc = []; for (const I of INSELN) for (let i = 0; i < 15; i++) { const a = rng() * 6.283, d = I.r * (.55 + rng() * .8), s = .5 + rng() * rng() * 3.6; b.push({ x: I.x + Math.cos(a) * d, z: I.z + Math.sin(a) * d, y: -13 - rng() * 26 - (d < I.r ? I.r * .55 : 0), s, sy: 1.2 + rng() * .8, ry: rng() * 6, rx: rng() * 3, rz: rng() * 3 }); bc.push(I.id === 'drache' ? '#4a4342' : I.id === 'kristall' ? '#c9a37c' : '#8f8172'); } verstreut(ziel, FELSGEO, MAT.fels, b, false, bc);
}
const WELT_UV = `vec2 wUV(vec2 p){ return (p-vec2(${HO}.,${HOZ}.)+.5)/${HN + 1}.; }`;

/* ---------- Himmel und Meer ---------- */
const HIMMEL_GLSL = `
  uniform vec3 uSonne;
  vec3 himmel(vec3 d){ float h=max(d.y,0.); float s=max(dot(d,uSonne),0.);
    vec3 c=mix(vec3(.66,.77,.86),vec3(.10,.29,.68),1.-exp(-h*3.4)); c=mix(c,vec3(.95,.80,.62),exp(-h*7.)*(.25+.55*pow(s,3.)));
    c+=vec3(1.,.72,.42)*(pow(s,10.)*.22+pow(s,120.)*.5); return c; }`;
let himmelMesh, meer; const uTief = { value: 0 };
function himmelBauen(ziel) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uSonne: { value: SONNE }, uZeit, tDet: { value: tDetail }, uTief: uTief },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: HIMMEL_GLSL + `varying vec3 vD; uniform float uZeit,uTief; uniform sampler2D tDet;
      float w(vec2 p){ return texture2D(tDet,p).a*.55+texture2D(tDet,p*2.3+.3).b*.28+texture2D(tDet,p*5.7+.7).b*.17; }
      void main(){ vec3 d=normalize(vD); vec3 c=himmel(d); float s=max(dot(d,uSonne),0.); c+=vec3(24.,19.,12.)*smoothstep(.9993,.9997,s);
        if(d.y>.02){ vec2 p=d.xz/(d.y+.12)*.085+uZeit*.0006; float a=w(p), b=w(p+uSonne.xz*.012); float k=smoothstep(.47,.68,a)*smoothstep(.02,.2,d.y);
          vec3 wc=mix(vec3(.52,.58,.68),vec3(1.25,1.16,1.04),clamp(.55+(a-b)*7.,0.,1.))+vec3(1.,.8,.5)*pow(s,8.)*.35; c=mix(c,wc,k*.9); }
        if(d.y<0.&&uTief<.5){ vec3 hz=c; float dy=max(-d.y,.004); for(int i=0;i<2;i++){ float hoch=i==0?165.:105., gr=i==0?.00085:.0012; float tt=(cameraPosition.y+hoch)/dy; vec2 p=(cameraPosition.xz+d.xz*tt)*gr+uZeit*.0007+float(i)*.37; float a=w(p), b=w(p+uSonne.xz*.02); float k=i==0?smoothstep(.30,.56,a):smoothstep(.46,.64,a);
          vec3 wc=mix(vec3(.50,.59,.72),vec3(1.12,1.06,.98),clamp(.5+(a-b)*6.+(a-.5)*1.2,0.,1.)); if(i==0) c=mix(vec3(.22,.38,.58),wc*.9,k); else c=mix(c,wc,k*.88); c=mix(hz,c,exp(-tt*.0011)); } }
        gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  himmelMesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); himmelMesh.frustumCulled = false; himmelMesh.renderOrder = -1; ziel.add(himmelMesh);
  const w = new THREE.ShaderMaterial({ transparent: true, uniforms: { uSonne: { value: SONNE }, uZeit, tDet: { value: tDetail }, tWelt: { value: tWelt }, uNebel: { value: .0042 } },
    vertexShader: 'varying vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader: HIMMEL_GLSL + WELT_UV + `varying vec3 vP; uniform float uZeit,uNebel; uniform sampler2D tDet,tWelt;
      void main(){ vec3 v=vP-cameraPosition; float dist=length(v); v/=dist; float t=uZeit; vec2 p=vP.xz;
        vec2 n=(texture2D(tDet,p*.045+vec2(t*.012,t*.007)).rg-.5)*1.1+(texture2D(tDet,p*.13-vec2(t*.02,-t*.014)).rg-.5)*.8+(texture2D(tDet,p*.011+t*.002).rg-.5)*1.3;
        vec3 N=normalize(vec3(-n.x*.62,1.,-n.y*.62)); float hW=texture2D(tWelt,wUV(p)).r, tief=max(0.,-hW);
        float F=.02+.98*pow(1.-max(dot(-v,N),0.),5.); vec3 r=reflect(v,N); r.y=abs(r.y);
        vec3 grund=mix(vec3(.10,.42,.40),vec3(.006,.062,.105),1.-exp(-tief*.42)); grund*=.75+.25*max(dot(N,uSonne),0.);
        grund+=vec3(.02,.13,.11)*pow(max(dot(v,uSonne),0.),3.)*.6;
        vec3 c=mix(grund,himmel(r),F); c+=vec3(1.,.82,.55)*pow(max(dot(r,uSonne),0.),260.)*9.;
        float ns=texture2D(tDet,p*.21+t*.01).b, welle=sin(tief*3.2+t*1.1+ns*3.)*.5+.5; float sch=smoothstep(1.25,.0,tief)*smoothstep(.42,.75,ns*.6+welle*.55)+smoothstep(.28,.0,tief)*.7;
        c=mix(c,vec3(.92,.96,.97),clamp(sch,0.,.92)); float al=mix(.42,.97,1.-exp(-tief*.95)); al=max(al,F); al=max(al,clamp(sch,0.,.9));
        float f=1.-exp(-uNebel*uNebel*dist*dist); vec3 h=normalize(vec3(v.x,.015,v.z)); c=mix(c,himmel(h),f); al=mix(al,1.,f);
        gl_FragColor=vec4(c,al);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
  meer = new THREE.Mesh(new THREE.CircleGeometry(13, 40).rotateX(-Math.PI / 2), w); meer.position.set(INS.dorf.x - 20, 0, INS.dorf.z + 21); meer.renderOrder = 2; ziel.add(meer); /* nur noch der Teich */
}

/* ---------- Gras: folgt der Kamera, Höhe kommt aus der Weltkarte ---------- */
/* tWelt und uWU (Ursprung, Maßstab) werden beim Wechsel in die große Welt getauscht */
const uGras = { uMitte: { value: V3() }, uFuss: { value: V3() }, tWelt: { value: null }, uWU: { value: new THREE.Vector4() } };
let gras;
function grasBauen(ziel, anzahl) {
  if (gras) { ziel.remove(gras); gras.geometry.dispose(); }
  const g = new THREE.InstancedBufferGeometry(), A = 46;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -.8, .45, 0, .8, .45, 0, 0, 1, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const o = new Float32Array(anzahl * 4); for (let i = 0; i < o.length; i++) o[i] = R(); g.setAttribute('oz', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = anzahl;
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uGras, { uZeit, tDet: { value: tDetail } });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 oz; uniform vec3 uMitte,uFuss; uniform float uZeit; uniform sampler2D tWelt,tDet; varying vec3 vG; uniform vec4 uWU; vec2 wUV(vec2 p){ return (p-uWU.xy)*uWU.z+uWU.w; }`)
      .replace('#include <begin_vertex>', `
        vec2 q=mod(oz.xy*${A}.-uMitte.xz,${A}.)-${A / 2}.+uMitte.xz; vec4 we=textureLod(tWelt,wUV(q),0.); vec4 nz=textureLod(tDet,q*.02,0.);
        float rand=1.-smoothstep(${(A * .32).toFixed(2)},${(A * .5).toFixed(2)},distance(q,uMitte.xz)); float gr=smoothstep(.45+oz.z*.3,.85,we.g)*rand; float hG=gr*(.17+.33*oz.w)*(.55+nz.b*.9);
        float an=oz.z*6.283; vec3 seite=vec3(cos(an),0.,sin(an)); float hb=position.y; vec3 transformed=vec3(q.x,we.r-.04,q.y)+seite*position.x*.016*step(.02,hG)*(1.+oz.w);
        vec2 wind=(textureLod(tDet,q*.012+vec2(uZeit*.025,uZeit*.015),0.).rg-.5)*1.6+vec2(sin(uZeit*2.+oz.z*20.),cos(uZeit*1.7+oz.w*20.))*.06; vec2 weg=q-uFuss.xz; float nah=exp(-dot(weg,weg)*1.6)*step(abs(uFuss.y-we.r),1.2);
        vec2 bieg=wind+vec2(oz.w-.5,oz.z-.5)*.6+normalize(weg+.001)*nah*1.6; transformed.xz+=bieg*hb*hb*hG; transformed.y+=hb*hG*(1.-nah*.65);
        vec3 spitze=mix(vec3(.20,.33,.05),vec3(.36,.34,.09),clamp(we.b*.8+nz.a*.5-.2,0.,1.)); vG=mix(vec3(.022,.05,.01),spitze*(.75+.5*oz.w),hb);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vG;').replace('#include <map_fragment>', 'diffuseColor.rgb=vG;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vG*vec3(.42,.50,.60);').replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);');
  };
  gras = new THREE.Mesh(g, m); gras.frustumCulled = false; gras.receiveShadow = true; ziel.add(gras);
}

/* ---------- Pflanzen ---------- */
function blattTextur(malen, w = 256, h = 256) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); malen(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function laubMat(tex) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .42, side: THREE.DoubleSide, roughness: .85 });
  m.onBeforeCompile = s => { s.uniforms.uZeit = uZeit; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uZeit;').replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING\n vec3 wo=instanceMatrix[3].xyz+position; transformed+=vec3(sin(uZeit*1.5+wo.x*.6+wo.y),sin(uZeit*2.1+wo.z)*.5,cos(uZeit*1.3+wo.z*.7))*.018*position.y;\n#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);').replace('#include <map_fragment>', 'float nahK=length(vViewPosition); if(nahK<3.4&&fract(sin(dot(floor(gl_FragCoord.xy),vec2(12.99,78.23)))*43758.5)>(nahK-1.6)/1.8) discard;\n#include <map_fragment>\ndiffuseColor.rgb*=1.15;'); };
  return m;
}
function karten(liste) { /* {p,n,u,b,h}: Mittelpunkt, Normale fürs Licht, Drehung, Breite, Höhe */
  const pos = [], nor = [], uv = [], idx = [], q = new THREE.Quaternion(), v = V3();
  for (const k of liste) { const b = pos.length / 3; q.setFromEuler(k.e); [[-.5, -.5], [.5, -.5], [-.5, .5], [.5, .5]].forEach(([a, c]) => { v.set(a * k.b, c * k.h, 0).applyQuaternion(q).add(k.p); pos.push(v.x, v.y, v.z); nor.push(k.n.x, k.n.y, k.n.z); uv.push(a + .5, c + .5); }); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function rohr(punkte, r0, r1, seg = 8) { const k = new THREE.CatmullRomCurve3(punkte), g = new THREE.TubeGeometry(k, punkte.length * 3, 1, seg), p = g.attributes.position, n = punkte.length * 3, c = V3(); for (let i = 0; i <= n; i++) { k.getPointAt(i / n, c); const r = lerp(r0, r1, i / n); for (let j = 0; j <= seg; j++) { const q = i * (seg + 1) + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * r, c.y + (p.getY(q) - c.y) * r, c.z + (p.getZ(q) - c.z) * r); } } const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i) * 3); return g; }
function instanzen(ziel, g, mat, liste, schatten = true, farben) { const m = new THREE.InstancedMesh(g, mat, liste.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = V3(), p = V3(); liste.forEach((l, i) => { e.set(l.rx || 0, l.ry || 0, l.rz || 0); s.set(l.s * (l.sx || 1), l.s * (l.sy || 1), l.s * (l.sz || l.sx || 1)); M.compose(p.set(l.x, l.y, l.z), q.setFromEuler(e), s); m.setMatrixAt(i, M); if (farben) m.setColorAt(i, farbe(farben[i % farben.length])); }); m.castShadow = schatten; m.receiveShadow = true; m.computeBoundingSphere(); ziel.add(m); return m; }
/* wie instanzen, aber je Insel ein eigenes Netz: was man nicht sieht, wird nicht gemalt */
function naheInsel(x, z) { let b = 0, d = 1e9; INSELN.forEach((I, i) => { const e = Math.hypot(x - I.x, z - I.z) - I.r; if (e < d) { d = e; b = i; } }); return b; }
function verstreut(ziel, g, mat, liste, schatten = true, farben) { const G = {}; liste.forEach((l, i) => { if (farben) l = { ...l, fa: farben[i % farben.length] }; (G[naheInsel(l.x, l.z)] ||= []).push(l); }); for (const k in G) instanzen(ziel, g, mat, G[k], schatten, farben && G[k].map(l => l.fa)); }
/* freie Plätze suchen */
function plaetze(rng, I, n, ok, abstand = 3, bau = 1.5) {
  const out = []; for (let v = 0; v < n * 40 && out.length < n; v++) {
    const a = rng() * 6.283, d = Math.sqrt(rng()) * I.r * .97, x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, y = hoehe(x, z);
    if (kante(x, z) < 1.5 || !ok(y, d, gefaelle(x, z, V3()).y, x, z)) continue;
    if (I.anker.some(([ax, az]) => streckeAbstand(x, z, ax, az, I.x, I.z) < 3.6 && (I.id !== 'berg' || d > 45))) continue;
    if (nahe(x, z).some(o => drin(o, x, z, bau)) || out.some(o => Math.hypot(o.x - x, o.z - z) < abstand)) continue;
    out.push({ x, y, z, s: .8 + rng() * .5, ry: rng() * 6.28 });
  } return out;
}
function kugelLaub(rng, n, zentren, b) { const L = []; for (let i = 0; i < n; i++) { const c = zentren[i % zentren.length], d = V3(rng() - .5, (rng() - .35) * .9, rng() - .5).normalize(), p = d.clone().multiplyScalar(c.r * (.55 + rng() * .45)); p.y *= .7; L.push({ p: p.add(c.p), n: d.clone().add(V3(0, .5, 0)).normalize(), e: new THREE.Euler(rng() * 3, rng() * 6, rng() * 3), b: b * (.8 + rng() * .5), h: b * (.8 + rng() * .5) }); } return karten(L); }
function pflanzenBauen(ziel) {
  const rng = zufall(77), D = INS.dorf, B = INS.berg, K = INS.kristall, L = INS.lager, S = INS.drache;
  const blatt = (x, a, b, l, br, w, col) => { x.save(); x.translate(a, b); x.rotate(w); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -br, l, 0); x.quadraticCurveTo(l * .5, br, 0, 0); x.fill(); x.restore(); };
  const tKirsch = blattTextur((x, w, h) => { for (let i = 0; i < 190; i++) { const a = rng() * 6.28, r = Math.sqrt(rng()) * w * .43, l = 62 + rng() * 32; x.fillStyle = `hsl(${338 + rng() * 14} ${55 + rng() * 25}% ${l}%)`; for (let k = 0; k < 5; k++) { x.beginPath(); x.ellipse(w / 2 + Math.cos(a) * r + Math.cos(k * 1.257) * 5, h / 2 + Math.sin(a) * r + Math.sin(k * 1.257) * 5, 5.5, 4, k * 1.257, 0, 7); x.fill(); } } });
  const tLaub = blattTextur((x, w, h) => { for (let i = 0; i < 230; i++) { const a = rng() * 6.28, r = Math.sqrt(rng()) * w * .4; blatt(x, w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r, 26, 7, rng() * 6.28, `hsl(${78 + rng() * 26} ${38 + rng() * 22}% ${17 + rng() * 21}%)`); } });
  const tNadel = blattTextur((x, w, h) => { for (let k = 0; k < 9; k++) { const y0 = h * (.1 + k * .1), len = w * .46 * (1 - Math.abs(k - 5) * .09); for (const s of [-1, 1]) { x.strokeStyle = '#3b2c1c'; x.lineWidth = 3; x.beginPath(); x.moveTo(w / 2, y0); x.lineTo(w / 2 + s * len, y0 + 22); x.stroke(); for (let i = 0; i < 46; i++) { const t = i / 46; x.strokeStyle = `hsl(${105 + rng() * 25} ${28 + rng() * 18}% ${14 + rng() * 17}%)`; x.lineWidth = 2.6; x.beginPath(); const px = w / 2 + s * len * t, py = y0 + 22 * t; x.moveTo(px, py); x.lineTo(px + s * 9 + rng() * 6 - 3, py + (rng() < .5 ? -1 : 1) * (9 + rng() * 9)); x.stroke(); } } } });
  MAT.tLaub = tLaub; MAT.tNadel = tNadel;
  const tPalme = blattTextur((x, w, h) => { x.strokeStyle = '#6d6a2c'; x.lineWidth = 6; x.beginPath(); x.moveTo(w / 2, h); x.lineTo(w / 2, 0); x.stroke(); for (let i = 0; i < 44; i++) for (const s of [-1, 1]) { const t = i / 44; blatt(x, w / 2, h - t * h, w * .5 * Math.sin(Math.PI * (.18 + t * .8)), 5, s > 0 ? -.55 : Math.PI + .55, `hsl(${72 + rng() * 22} ${42 + rng() * 15}% ${24 + rng() * 16}%)`); } }, 256, 512);
  const tBambus = blattTextur((x, w, h) => { for (let i = 0; i < 70; i++) { const px = w * (.15 + rng() * .7), py = h * rng() * .7; blatt(x, px, py, 70, 7, 1.57 + (rng() - .5) * 1.7, `hsl(${76 + rng() * 22} ${40 + rng() * 20}% ${26 + rng() * 20}%)`); } });
  const stamm = (pts, r0, r1, c, seg) => faerben(rohr(pts.map(p => V3(...p)), r0, r1, seg), c), rinde = MAT.holz;
  const baum = (liste, st, laub, mat, r = .35, h = 4) => { if (!liste.length) return; verstreut(ziel, st, rinde, liste); verstreut(ziel, laub, mat, liste); for (const l of liste) hindernis({ x: l.x, z: l.z, r: r * l.s, y0: l.y - 1, y1: l.y + h * l.s }); };
  const gruen = (y, d, ny) => y > 3 && ny > .9;
  /* Kirschbäume und Bambus im Dorf */
  const stK = verbinden([stamm([[0, -.4, 0], [.2, 1.2, .1], [-.1, 2.2, 0], [.5, 3.6, .3]], .32, .12, '#6b4a3c'), stamm([[0, 1.5, 0], [-.9, 2.6, .4], [-1.6, 3.6, .3]], .18, .07, '#6b4a3c'), stamm([[0, 1.8, 0], [.5, 2.7, -.9], [.6, 3.7, -1.5]], .16, .06, '#6b4a3c')]);
  baum(plaetze(rng, D, 26, gruen, 6, 2.6), stK, kugelLaub(rng, 95, [{ p: V3(.5, 4.1, .3), r: 1.8 }, { p: V3(-1.6, 3.8, .3), r: 1.5 }, { p: V3(.6, 4, -1.5), r: 1.5 }, { p: V3(-.3, 4.8, -.3), r: 1.5 }], 1.5), laubMat(tKirsch));
  const bam = []; for (let i = 0; i < 170; i++) { const a = rng() * 6.28, d = 10 + rng() * 9, x = D.x + 27 + Math.cos(a) * d, z = D.z + 26 + Math.sin(a) * d, y = hoehe(x, z); if (y < 2.6 || Math.hypot(x - D.x, z - D.z) < 25 || nahe(x, z).some(o => drin(o, x, z, .8)) || Math.abs(Math.atan2(z - D.z - 26, x - D.x - 27) + 2.3) < .5) continue; bam.push({ x, y, z, s: .8 + rng() * .5, ry: rng() * 6, rx: (rng() - .5) * .12, rz: (rng() - .5) * .12 }); hindernis({ x, z, r: .1, y0: y - 1, y1: y + 6 }); }
  const halm = []; for (let i = 0; i < 8; i++) halm.push(faerben(new THREE.CylinderGeometry(.055 - i * .004, .06 - i * .004, .88, 7).translate(0, i * .9 + .2, 0), i % 2 ? '#a9c05a' : '#93ad48'), faerben(new THREE.CylinderGeometry(.07 - i * .004, .07 - i * .004, .05, 7).translate(0, i * .9 + .66, 0), '#d5d79a'));
  const bl = []; for (let i = 0; i < 22; i++) { const h = 2.8 + rng() * 4.4, a = rng() * 6.28; bl.push({ p: V3(Math.cos(a) * .5, h, Math.sin(a) * .5), n: V3(Math.cos(a), .7, Math.sin(a)).normalize(), e: new THREE.Euler(0, a, 0), b: 1.3, h: 1.3 }); }
  if (bam.length) { verstreut(ziel, verbinden(halm), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .45 }), bam); verstreut(ziel, karten(bl), laubMat(tBambus), bam); }
  /* Eichen im Silberhafen */
  { const r2 = zufall(303), M = INS.markt, stE = verbinden([stamm([[0, -.5, 0], [.1, 1.4, .05], [-.1, 2.8, .1], [.1, 4.4, 0]], .38, .14, '#5b4836'), stamm([[0, 1.9, 0], [.9, 3, .5], [1.7, 3.9, .6]], .2, .07, '#5b4836'), stamm([[0, 2.3, 0], [-.9, 3.2, -.5], [-1.6, 4.1, -.9]], .18, .06, '#5b4836')]);
    baum(plaetze(r2, M, 22, (y, d, ny) => y > 3 && ny > .88 && d > 26, 5.5, 2.2), stE, kugelLaub(r2, 120, [{ p: V3(.1, 5, 0), r: 2 }, { p: V3(1.6, 4.3, .6), r: 1.6 }, { p: V3(-1.6, 4.5, -.9), r: 1.6 }, { p: V3(-.2, 4.2, 1.4), r: 1.5 }], 1.5), laubMat(tLaub), .4, 4.5);
    verstreut(ziel, kugelLaub(r2, 26, [{ p: V3(0, .45, 0), r: .75 }], .95), laubMat(tLaub), plaetze(r2, M, 26, (y, d) => y > 3 && d > 24, 2.4, .8)); }
  /* Kiefern am Berg und beim Lager */
  const stN = stamm([[0, -.5, 0], [.05, 2.5, 0], [0, 5, .05], [0, 7.6, 0]], .3, .05, '#5e4636'), nl = [];
  for (let k = 0; k < 9; k++) { const h = 1.7 + k * .72, r = 2.1 * (1 - k / 10); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + k; nl.push({ p: V3(Math.cos(a) * r * .5, h - .15, Math.sin(a) * r * .5), n: V3(Math.cos(a), .8, Math.sin(a)).normalize(), e: new THREE.Euler(-1.2, -a + Math.PI / 2, 0, 'YXZ'), b: r * 1.1, h: r * 1.25 }); } }
  baum([...plaetze(rng, B, 46, (y, d, ny) => y > 3 && ny > .85 && d > 27, 3.6, 1.2), ...plaetze(rng, L, 14, (y, d, ny) => y > 2.6 && d > 38.5, 3.4, 1)], stN, karten(nl), laubMat(tNadel), .3, 5);
  /* Palmen in der Kristallwüste */
  const stP = stamm([[0, -.5, 0], [.25, 1.6, 0], [.8, 3.4, .1], [1.6, 5, .1]], .24, .14, '#9a7c58'), pw = [];
  { const pos = [], nor = [], uv = [], idx = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.28 + rng() * .3, k = .75 + rng() * .5, len = 2.6 + rng() * .5; for (let j = 0; j <= 6; j++) { const t = j / 6, r = len * Math.sin(t * 1.35) * .95, y = 5 + k * t * 1.5 - t * t * 3; for (const s of [-1, 1]) { pos.push(1.6 + Math.cos(a) * r - Math.sin(a) * s * .55, y - .14, .1 + Math.sin(a) * r + Math.cos(a) * s * .55); nor.push(Math.cos(a) * t * .7, 1, Math.sin(a) * t * .7); uv.push(s * .5 + .5, t); } if (j < 6) { const q = pos.length / 3 - 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.normalizeNormals(); pw.push(g); }
  baum(plaetze(rng, K, 22, (y, d, ny) => y > 1.2 && y < 3.6 && d > 34 && ny > .85, 5, 1.5), stP, pw[0], laubMat(tPalme), .25, 4.6);
  /* Büsche */
  const busch = [...plaetze(rng, D, 34, gruen, 2.5, 1), ...plaetze(rng, B, 40, (y, d, ny) => y > 3 && ny > .85 && d > 26, 2.5, .8), ...plaetze(rng, L, 12, (y, d) => y > 2.6 && d > 38, 2, .6)]; verstreut(ziel, kugelLaub(rng, 26, [{ p: V3(0, .45, 0), r: .75 }], .95), laubMat(tLaub), busch);
  /* verkohlte Bäume */
  const stT = verbinden([stamm([[0, -.5, 0], [.2, 1.5, .1], [-.2, 3, 0], [.4, 4.6, .3]], .3, .03, '#2a2523'), stamm([[0, 1.4, 0], [-1, 2.4, .3], [-1.3, 3.5, .8]], .14, .02, '#2a2523'), stamm([[0, 2.4, 0], [.8, 3, -.6], [1.5, 4, -.7]], .12, .02, '#2a2523')]);
  const tote = plaetze(rng, S, 26, (y, d, ny) => y > 1.5 && ny > .8 && d > 24, 4.5, 1.2); verstreut(ziel, stT, rinde, tote); for (const l of tote) hindernis({ x: l.x, z: l.z, r: .3, y0: l.y - 1, y1: l.y + 4 });
  /* Felsen */
  const fg = new THREE.IcosahedronGeometry(1, 4), fp = fg.attributes.position, fv = V3(); for (let i = 0; i < fp.count; i++) { fv.fromBufferAttribute(fp, i); const k = .62 + fbm(fv.x * 1.4 + 9, fv.y * 1.4 + fv.z * 1.7 + 9, 4) * .75; fv.multiplyScalar(k); fv.y = Math.max(fv.y, -.4); fp.setXYZ(i, fv.x, fv.y * .85, fv.z); } fg.deleteAttribute('uv');
  { const m = new Map(), nn = []; fg.computeVertexNormals(); const N = fg.attributes.normal; for (let i = 0; i < fp.count; i++) { const k = [fp.getX(i), fp.getY(i), fp.getZ(i)].map(q => Math.round(q * 1e3)).join(); const a = m.get(k) || m.set(k, V3()).get(k); a.x += N.getX(i); a.y += N.getY(i); a.z += N.getZ(i); nn.push(a); } nn.forEach((a, i) => { const l = Math.hypot(a.x, a.y, a.z) || 1; N.setXYZ(i, a.x / l, a.y / l, a.z / l); }); }
  wuerfelUV(fg, 1.6); faerben(fg, '#fff'); const fels = []; for (const [I, n] of [[K, 22], [D, 16], [B, 46], [L, 14], [S, 40], [INS.markt, 14]]) for (const p of plaetze(rng, I, n, (y, d, ny) => y > -1.5 && (I !== B || d > 27) && (I !== S || d > 24) && (I !== L || d > 38) && (I !== INS.markt || d > 30), 3, 1.6)) { p.s = .4 + rng() * rng() * 2; p.y -= p.s * .16; p.I = I.id; fels.push(p); hindernis({ x: p.x, z: p.z, r: p.s * .72, y0: p.y - 1, y1: p.y + p.s * .55 }); }
  const fc = { kristall: '#d9b48c', dorf: '#b9b6ae', berg: '#c2b5a4', lager: '#b8b2a6', drache: '#5a5352', markt: '#b9b2a6' }; FELSGEO = fg; const fm = instanzen(ziel, fg, MAT.fels, fels); fels.forEach((p, i) => fm.setColorAt(i, farbe(fc[p.I])));
}

let FELSGEO;
/* ---------- Kristalle ---------- */
const HUEPF = [];
function kristalleBauen(ziel) {
  const rng = zufall(5), K = INS.kristall, prof = [[0, 0], [.42, 0], [.5, .25], [.44, .74], [.3, .88], [0, 1]].map(p => new THREE.Vector2(...p)), g = new THREE.LatheGeometry(prof, 6).toNonIndexed(); g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ roughness: .07, metalness: .25, envMapIntensity: 1.7, transparent: true, opacity: .93 });
  m.onBeforeCompile = s => { s.uniforms.uZeit = uZeit; s.uniforms.tDet = { value: tDetail }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; uniform float uZeit; uniform sampler2D tDet;').replace('#include <emissivemap_fragment>', `float fr=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.); float ad=texture2D(tDet,vO.xy*vec2(1.3,.45)+vO.z*.7).b; totalEmissiveRadiance+=diffuseColor.rgb*(.05+.8*fr+.45*smoothstep(.55,.8,ad)+.3*(1.-vO.y))*(.85+.15*sin(uZeit+vO.y*3.));`); };
  const l = [], c = [], pal = ['#8a2be8', '#5a35f0', '#2563ff', '#19a4ff', '#b044f5', '#6d1fd0'];
  for (const p of plaetze(rng, K, 17, (y, d) => y > 1.6 && d > 8 && d < 50, 9, 2)) { const gr = 1 + rng() * 2.4, f = rng() < .5 ? 0 : 2, n = 5 + (rng() * 6 | 0); for (let i = 0; i < n; i++) { const a = rng() * 6.28, d = i ? gr * (.35 + rng() * .8) : 0, s = i ? gr * (.8 + rng() * 1.4) : gr * 3.1, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, k = i ? .5 : .12; l.push({ x, y: hoehe(x, z) - .3, z, s, sx: .33 + rng() * .12, rx: Math.sin(a) * k * rng() * 1.6, rz: -Math.cos(a) * k * rng() * 1.6, ry: rng() * 6 }); c.push(pal[(f + (rng() * 3 | 0)) % 6]); if (s > 1.4) hindernis({ x, z, r: s * .15, y0: p.y - 1, y1: p.y + s * .8 }); } }
  { const U = K.unten, { nA, nL, nR } = U.userData, P = U.attributes.position, N = U.attributes.normal, q = new THREE.Quaternion(), e = new THREE.Euler(), v = V3(); for (let i = 0; i < 46; i++) { const k = (nL + (rng() * nR * .85 | 0)) * (nA + 1) + (rng() * nA | 0); v.fromBufferAttribute(N, k); v.y -= .7; v.normalize(); for (let j = 0; j < 3; j++) { e.setFromQuaternion(q.setFromUnitVectors(V3(0, 1, 0), v.clone().add(V3(rng() - .5, rng() - .5, rng() - .5).multiplyScalar(j ? 1.1 : .2)).normalize())); const s = (j ? 1.6 : 3.4) * (.8 + rng() * 1.1); l.push({ x: P.getX(k) - v.x * .5, y: P.getY(k) - v.y * .5, z: P.getZ(k) - v.z * .5, s, sx: .3 + rng() * .1, rx: e.x, ry: e.y, rz: e.z }); c.push(pal[rng() * 6 | 0]); } } }
  const me = instanzen(ziel, g, m, l); l.forEach((_, i) => me.setColorAt(i, farbe(c[i])));
  /* Hüpfkristalle */
  const hp = [[-10, 12], [16, -8], [30, 20], [-26, -20]].map(([x, z]) => { x += K.x; z += K.z; return { x, z, y: hoehe(x, z) }; }), hg2 = new THREE.CylinderGeometry(1, 1.25, .5, 6).toNonIndexed(); hg2.computeVertexNormals(); hp.forEach(p => { HUEPF.push({ ...p, r: 1.6, v: 21 }); hindernis({ x: p.x, z: p.z, r: 1.35, y0: p.y - 1, y1: p.y + .3 }); });
  const hm = m.clone(); hm.onBeforeCompile = m.onBeforeCompile; hm.emissive = farbe('#3f7bff'); hm.emissiveIntensity = .7; instanzen(ziel, hg2, hm, hp.map(p => ({ ...p, y: p.y + .05, s: 1.35, sy: 1 })), false).material.color.set('#54b8ff');
}

/* ---------- Bauwerke ---------- */
const FEUER = [], TRUHEN_ORT = {}, GEISTER = {}, DINGE_START = [], WASSERFONT = [];
let gongOrt;
const lok = (I, x, z, y) => ({ x: I.x + x, z: I.z + z, y: y ?? hoehe(I.x + x, I.z + z) });
function brueckenBauen(ziel, b) {
  const planken = [], seile = [], sw = [];
  for (const s of SPANNEN) {
    const n = Math.floor(s.L / .52), ry = Math.atan2(s.ux, s.uz); s.von = planken.length; s.n = n;
    /* l0/l1: ab hier hängt die Brücke frei in der Luft */
    s.l0 = 0; while (s.l0 < s.L / 3 && kante(s.x0 + s.ux * s.l0, s.z0 + s.uz * s.l0) > -.6) s.l0 += .25; s.l1 = s.L; while (s.l1 > s.L * 2 / 3 && kante(s.x0 + s.ux * s.l1, s.z0 + s.uz * s.l1) > -.6) s.l1 -= .25; if (s.nr > 0) s.l0 = 2.4; if (s.y1 > 6) s.l1 = s.L - 2.4;
    for (let i = 0; i <= n; i++) { const t = i / n; planken.push({ x: lerp(s.x0, s.x1, t), y: spannY(s, t, false) - .06, z: lerp(s.z0, s.z1, t), ry: ry + (h2(i, s.off) - .5) * .06, rx: 0, s: 1, sx: .96 + h2(i, 3) * .08, sz: 1 }); sw.push(.16 * 4 * t * (1 - t), t * s.L + s.off); }
    const px = s.uz, pz = -s.ux;
    for (const q of [-1, 1]) for (const [ho, r] of [[1.05, .045], [.55, .025], [-.08, .06]]) { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(V3(lerp(s.x0, s.x1, t) + px * q * BB, spannY(s, t, false) + ho + (ho > 0 ? .35 * Math.pow(t * 2 - 1, 4) : 0), lerp(s.z0, s.z1, t) + pz * q * BB)); } const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, r, 5); faerben(g, '#9c8156'); seile.push([g, s]); }
    for (let i = 1; i < s.L / 2; i++) { const t = i * 2 / s.L; for (const q of [-1, 1]) { const g = new THREE.CylinderGeometry(.018, .018, 1.15, 4).translate(lerp(s.x0, s.x1, t) + px * q * BB, spannY(s, t, false) + .5, lerp(s.z0, s.z1, t) + pz * q * BB); faerben(g, '#8a7048'); seile.push([g, s]); } }
  }
  const pg = wuerfelUV(new THREE.BoxGeometry(BB * 2 + .1, .09, .44), 1.6); faerben(pg, '#b58e62'); const pm = instanzen(ziel, pg, schwankPatch(MAT.holz), planken); pm.geometry.setAttribute('sw', new THREE.InstancedBufferAttribute(new Float32Array(sw), 2)); pm.frustumCulled = false; for (const s of SPANNEN) { s.pm = pm; s.planken = pm.instanceMatrix.array.slice(s.von * 16, (s.von + s.n + 1) * 16); }
  for (const [g, s] of seile) { const p = g.attributes.position, a = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const l = (p.getX(i) - s.x0) * s.ux + (p.getZ(i) - s.z0) * s.uz, t = clamp(l / s.L, 0, 1); a[i * 2] = .16 * 4 * t * (1 - t); a[i * 2 + 1] = l + s.off; } g.setAttribute('sw', new THREE.BufferAttribute(a, 2)); }
  const smat = schwankPatch(MAT.stoff); for (const s of SPANNEN) { const sm = s.seil = new THREE.Mesh(verbinden(seile.filter(q => q[1] === s).map(q => q[0])), smat); sm.castShadow = true; sm.frustumCulled = false; ziel.add(sm); s.basis = sm.geometry.attributes.position.array.slice(); s.idx = sm.geometry.index.array.slice(); }
  for (const p of BRUECKEN) for (const [x, z, k] of [[p.ax, p.az, 1], [p.bx, p.bz, -1]]) { b.an(x, 2, z, Math.atan2(p.ux * k, p.uz * k)); for (const q of [-1, 1]) { b.kasten('stein', .9, 1.7, .9, q * 2.15, 0, -.2, 0, '#cfc4b2').kasten('holz', .34, 3.4, .34, q * 2.15, 0, -.2, 0, '#8b6646', false).kugel('gold', .2, q * 2.15, 3.55, -.2, '#ffc65a'); } b.kasten('holz', BB * 2 + 1.6, .22, .26, 0, 5.05, -.2, 0, '#8b6646', false).kasten('stein', BB * 2 + .6, 1.12, 1.4, 0, 0, -.75, 0, '#cfc4b2'); }
  for (const s of SPANNEN) if (s.y1 > 6) { b.an(s.x1, 0, s.z1, Math.atan2(s.ux, s.uz)).zyl('stein', 2.4, 2.9, 3.6, 0, 2.3, 0, '#b9b1a4', false, 18).kasten('stein', 4.4, .3, 4.4, 0, 5.8, 0, 0, '#d2c8b8', false).rundHind(2.7, 3.55, 0, 2.3, 0); for (const q of [-1, 1]) { b.kasten('holz', .3, 2.4, .3, q * 1.75, 6.4, 0, 0, '#8b6646', false).kugel('leucht', .16, q * 1.75, 8.95, 0, '#ffd27a'); } }
}
function saeule(b, x, y, z, h, r = .5) { b.kasten('marmor', r * 2.6, .3, r * 2.6, x, y, z, 0, '#f3ead9', false); b.zyl('marmor', r * .84, r, h - .8, x, y + .3, z, '#f6eee0', true, 20); b.geo('marmor', new THREE.TorusGeometry(r * .9, .1, 8, 20), x, y + h - .52, z, 0, '#f3ead9', Math.PI / 2); b.kasten('marmor', r * 2.7, .4, r * 2.7, x, y + h - .4, z, 0, '#f3ead9', false); }
function chinaHaus(b, I, x, z, ry, w, d, h, dachfarbe, stock = 1) {
  const y = hoehe(I.x + x, I.z + z); b.an(I.x + x, y - .4, I.z + z, ry); b.kasten('stein', w + 1.6, .8, d + 1.6, 0, 0, 0, 0, '#c9c2b4'); let Y = .8, W = w, D = d;
  for (let s = 0; s < stock; s++) {
    b.kasten('putz', W, h, D, 0, Y, 0, 0, '#fff4e0');
    for (const px of [-1, -.34, .34, 1]) for (const pz of [-1, 1]) b.zyl('holz', .16, .18, h, px * W / 2, Y, pz * (D / 2 + .05), '#c2402c', false, 8);
    b.kasten('holz', W + .25, .28, D + .25, 0, Y + h - .3, 0, 0, '#a8372a', false).kasten('holz', W + .15, .3, D + .15, 0, Y, 0, 0, '#7a4630', false);
    for (const pz of [-1, 1]) { for (const px of [-.67, .67]) { b.kasten('leucht', W * .22, h * .38, .06, px * W / 2, Y + h * .36, pz * (D / 2 + .03), 0, '#e8b968', false); for (let i = -2; i <= 2; i++) b.kasten('holz', .06, h * .42, .1, px * W / 2 + i * W * .05, Y + h * .34, pz * (D / 2 + .06), 0, '#5b3322', false); b.kasten('holz', W * .24, .07, .1, px * W / 2, Y + h * .54, pz * (D / 2 + .06), 0, '#5b3322', false); } }
    if (!s) b.kasten('holz', W * .24, h * .72, .12, 0, Y, D / 2 + .05, 0, '#6d2f22', false).kugel('gold', .09, .2, Y + 1.1, D / 2 + .15, '#ffd070');
    b.dach(W + 2.6, D + 2.6, stock > 1 && s < stock - 1 ? 1.3 : 2.4, 0, Y + h - .05, 0, 0, dachfarbe, .8);
    for (const px of [-1, 1]) b.kugel('stoff', .3, px * (W / 2 + .7), Y + h - .75, D / 2 + .8, '#e2402a', 1, 1.15).kugel('leucht', .16, px * (W / 2 + .7), Y + h - 1.02, D / 2 + .8, '#ffb347');
    Y += h + (s < stock - 1 ? 1 : 0); W *= .78; D *= .78;
  }
}
function dorfBauen(b) {
  const I = INS.dorf;
  chinaHaus(b, I, 15, -27, -.25, 9, 6, 3.2, '#6f8f9c'); chinaHaus(b, I, 33, -12, -1.2, 8, 6, 3.2, '#4d7f74'); chinaHaus(b, I, -15, -31, .3, 7, 5.5, 3, '#8b5a48'); chinaHaus(b, I, 40, 5, -1.7, 7, 5.5, 3, '#6f8f9c'); chinaHaus(b, I, 5, 22, Math.PI, 7, 7, 3.1, '#3f6f66', 3); chinaHaus(b, I, -8, 42, 2.8, 8, 5.5, 3, '#8b5a48');
  /* Tor im Westen */
  { const p = lok(I, -40, 0); b.an(p.x, p.y - .2, p.z, Math.PI / 2); for (const q of [-1, 1]) b.zyl('holz', .3, .34, 5.4, q * 3, 0, 0, '#c2402c').kasten('stein', 1.1, .7, 1.1, q * 3, 0, 0, 0, '#c9c2b4').zyl('holz', .22, .26, 4.2, q * 5, 0, 0, '#c2402c'); b.kasten('holz', 11.4, .4, .4, 0, 4.1, 0, 0, '#a8372a', false).kasten('holz', 6.8, .5, .4, 0, 5.2, 0, 0, '#a8372a', false).dach(8.2, 2.2, 1, 0, 5.7, 0, 0, '#4d7f74', .6).dach(3.4, 1.7, .7, -5, 4.45, 0, 0, '#4d7f74', .4).dach(3.4, 1.7, .7, 5, 4.45, 0, 0, '#4d7f74', .4); }
  /* Ninja-Halle: offen, im Bambushain */
  { const p = lok(I, 27, 26); b.an(p.x, p.y - .3, p.z, -2.3); b.kasten('holz', 12, .7, 9, 0, 0, 0, 0, '#a27c55'); for (const x of [-5.4, -1.8, 1.8, 5.4]) for (const z of [-4, 4]) b.zyl('holz', .18, .2, 3.4, x, .7, z, '#3d3230', true, 10); b.kasten('holz', 11.4, .35, 8.6, 0, 3.9, 0, 0, '#3d3230', false).dach(14.4, 11.4, 3, 0, 4.2, 0, 0, '#3a4048', 1).kasten('putz', 11, 3.1, .2, 0, .7, -4, 0, '#f3ead8'); b.kasten('stoff', 1.3, 2.4, .06, 0, 1.1, -3.86, 0, '#27314f', false).kugel('gold', .32, 0, 2.5, -3.84, '#ffd070', 1, 1, .15); for (const x of [-3.5, 3.5]) b.kasten('stoff', 2.4, .06, 4.4, x, .7, .5, 0, '#b9b765', false); TRUHEN_ORT.samurai = { x: p.x + Math.sin(-2.3) * -2.6, y: p.y + .42, z: p.z + Math.cos(-2.3) * -2.6, ry: -2.3 }; GEISTER.halle = p; }
  /* Gong */
  { const p = lok(I, 4, -8); gongOrt = V3(p.x, p.y + 1.6, p.z); b.an(p.x, p.y - .1, p.z, .5); for (const q of [-1, 1]) b.zyl('holz', .1, .12, 3, q * 1.3, 0, 0, '#a8372a'); b.kasten('holz', 3.2, .2, .24, 0, 2.9, 0, 0, '#a8372a', false).dach(4, 1.3, .6, 0, 3.05, 0, 0, '#4d7f74', .35); b.geo('gold', new THREE.CylinderGeometry(.85, .85, .12, 28), 0, 1.65, 0, 0, '#d79a3a', Math.PI / 2); b.geo('gold', new THREE.TorusGeometry(.85, .07, 8, 28), 0, 1.65, 0, 0, '#c08430'); b.kugel('gold', .26, 0, 1.65, .07, '#ffcf70', 1, 1, .4); b.hind(1.8, 2.5, .3, 0, 0, 0); }
  /* Teichbrücke, Steg, Zäune, Laternen */
  { const p = lok(I, -20, 21, 0); b.an(p.x, 0, p.z, .4); for (let i = -7; i <= 7; i++) b.kasten('holz', .72, .16, 2, i * .7, 3.9 - i * i * .032 - .5, 0, 0, '#c2402c'); for (const q of [-1, 1]) for (let i = -6; i <= 6; i += 2) b.kasten('holz', .12, .8, .12, i * .7, 3.5 - i * i * .032, q * .95, 0, '#a8372a', false); }
  for (const [x, z] of [[-30, -4], [-30, 4], [-18, -4.5], [-9, 4.5], [12, -16], [20, -4], [14, 8], [-4, -18]]) { const p = lok(I, x, z); b.an(p.x, p.y - .1, p.z).kasten('stein', .7, .3, .7, 0, 0, 0, 0, '#c9c6bd').zyl('stein', .13, .17, 1, 0, .3, 0, '#c9c6bd', true, 8).kasten('stein', .56, .1, .56, 0, 1.28, 0, 0, '#c9c6bd', false).kasten('leucht', .32, .34, .32, 0, 1.38, 0, 0, '#ffc060', false); for (const q of [-1, 1]) for (const w of [-1, 1]) b.kasten('stein', .08, .34, .08, q * .2, 1.38, w * .2, 0, '#c9c6bd', false); b.geo('stein', new THREE.ConeGeometry(.56, .4, 4), 0, 1.9, 0, Math.PI / 4, '#c9c6bd'); }
  for (const [x, z, a] of [[10, -5, .3], [12, 2, 1.2], [-6, 9, .2]]) { const p = lok(I, x, z); b.an(p.x, p.y - .05, p.z, a).kasten('holz', 3, .1, 1.5, 0, .85, 0, 0, '#a27c55').kasten('holz', .1, .9, 1.3, -1.3, 0, 0, 0, '#7d5c3e', false).kasten('holz', .1, .9, 1.3, 1.3, 0, 0, 0, '#7d5c3e', false); for (const q of [-1, 1]) b.kasten('holz', .09, 2.5, .09, q * 1.4, 0, -.7, 0, '#7d5c3e', false).kasten('holz', .09, 2.1, .09, q * 1.4, 0, .9, 0, '#7d5c3e', false); b.kasten('stoff', 3.3, .05, 2.2, 0, 2.3, .1, 0, ['#d8503a', '#e8d9b8', '#3f7f8f'][(x + 6) % 3 | 0], false, .24); for (let i = 0; i < 9; i++) b.kugel('stoff', .13, -1.1 + i * .27, 1.06, (i % 3 - 1) * .3, ['#e0752a', '#c7352a', '#7fae3a'][i % 3]); }
  TRUHEN_ORT.eisen = { ...lok(I, -31, 30), ry: 2.2 };
}
function bergBauen(b) {
  const I = INS.berg, ry = Math.atan2(-I.x, -I.z); b.an(I.x, GIPFEL - .25, I.z, ry); GEISTER.palast = { ry };
  const Pz = -5; b.kasten('marmor', 29, 1.15, 21, 0, 0, Pz, 0, '#efe6d6'); b.kasten('marmor', 14, .85, 1.1, 0, 0, Pz + 11, 0, '#efe6d6').kasten('marmor', 15, .55, 1.1, 0, 0, Pz + 12, 0, '#efe6d6');
  b.kasten('marmor', 17, .28, 13, 0, 0, 14, 0, '#e6dac6');
  const F = 1.15; for (let i = 0; i < 9; i++) { const x = -13 + i * 3.25; if (i !== 4) saeule(b, x, F, Pz + 9.4, 7); saeule(b, x, F, Pz - 9.4, 7); } for (let i = 1; i < 6; i++) for (const q of [-1, 1]) saeule(b, q * 13, F, Pz - 9.4 + i * 3.13, 7);
  for (const q of [-1, 1]) b.kasten('marmor', 29, 1.1, 1.5, 0, F + 7, Pz + q * 9.4, 0, '#f6eee0', false).kasten('marmor', 1.5, 1.1, 21, q * 13, F + 7, Pz, 0, '#f6eee0', false);
  b.kasten('marmor', 30, .4, 21.6, 0, F + 8.1, Pz, 0, '#efe6d6'); b.giebel('dach', 30.4, 4.6, 21, 0, F + 8.5, Pz, 0, '#e08455').giebel('marmor', 29.4, 4.15, 21.7, 0, F + 8.5, Pz, 0, '#f3ead9'); for (let i = 0; i < 4; i++) b.hind(30 * (1 - i * .24), .5, 21, 0, F + 8.5 + i * 1.15, Pz);
  b.kugel('gold', .7, 0, F + 13.4, Pz + 10.4, '#ffcf6a').kugel('gold', 1, 0, F + 10.1, Pz + 10.8, '#ffcf6a', 1, 1, .12); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; b.kasten('gold', .12, .7, .06, Math.cos(a) * 1.35, F + 9.75 + Math.sin(a) * 1.35, Pz + 10.88, 0, '#ffcf6a', false, 0, a - Math.PI / 2); }
  /* Innenraum */
  b.kasten('putz', 19, 7, .5, 0, F, Pz - 6.5, 0, '#f0cfae').kasten('putz', .5, 7, 13, -9.5, F, Pz, 0, '#f0cfae').kasten('putz', .5, 7, 13, 9.5, F, Pz, 0, '#f0cfae').kasten('putz', 7, 7, .5, -6.2, F, Pz + 6.5, 0, '#f0cfae').kasten('putz', 7, 7, .5, 6.2, F, Pz + 6.5, 0, '#f0cfae').kasten('marmor', 6, 2, .7, 0, F + 5, Pz + 6.5, 0, '#f6eee0');
  b.kasten('stoff', 2.8, .05, 20, 0, F, Pz + 1, 0, '#a5202a', false).kasten('marmor', 6, .4, 3.4, 0, F, Pz - 4.6, 0, '#efe6d6').kasten('gold', 1.7, .7, 1.2, 0, F + .4, Pz - 5.2, 0, '#e8b04a').kasten('gold', 1.7, 2.4, .25, 0, F + .4, Pz - 5.9, 0, '#e8b04a').kasten('stoff', 1.4, .14, 1, 0, F + 1.1, Pz - 5.15, 0, '#a5202a', false); for (const q of [-1, 1]) b.kasten('gold', .22, .5, 1.1, q * .85, F + 1.1, Pz - 5.2, 0, '#e8b04a', false).kugel('gold', .17, q * .75, F + 2.9, Pz - 5.9, '#ffcf6a').kasten('stoff', 1.6, 4.6, .06, q * 5, F + 1.7, Pz - 6.2, 0, '#7a2bc0', false).kugel('gold', .4, q * 5, F + 4.4, Pz - 6.15, '#ffcf6a', 1, 1, .12);
  for (const [x, z] of [[-7.5, Pz + 3], [7.5, Pz + 3], [-5.5, 13], [5.5, 13]]) { const y = z > 10 ? .28 : F; b.zyl('stein', .5, .25, 1.1, x, y, z, '#6e6862', true, 10); const p = V3(x, y + 1.3, z).applyMatrix4(b.m); FEUER.push({ p, k: .5 }); }
  /* Brunnen mit goldenem Dachs */
  b.zyl('marmor', 2.6, 2.7, .75, 0, .28, 14, '#efe6d6', true, 24).zyl('marmor', .7, .9, 1.6, 0, .28, 14, '#efe6d6', false); const gd = '#f0b545'; b.kugel('gold', .55, 0, 2.6, 14, gd, 1, 1.1, .9).kugel('gold', .4, 0, 3.45, 14.1, gd).kugel('gold', .19, 0, 3.38, 14.48, gd, 1, .8, 1.3); for (const q of [-1, 1]) b.kugel('gold', .13, q * .3, 3.75, 14.05, gd).kugel('gold', .17, q * .55, 2.75, 14.15, gd, 1, 1.8, 1).kugel('gold', .2, q * .28, 2.05, 14.2, gd, 1, 1, 1.4); WASSERFONT.push(V3(0, 3.35, 14.8).applyMatrix4(b.m));
  /* Tor zur anderen Karte */
  { const o = V3(-6.6, .28, 17.4).applyMatrix4(b.m), w = ry + 2.45; b.an(o.x, o.y, o.z, w); b.kasten('marmor', 5.4, .22, 2.2, 0, 0, 0, 0, '#e6dac6'); for (const q of [-1, 1]) saeule(b, q * 1.95, .22, 0, 3.4, .36); b.geo('marmor', new THREE.TorusGeometry(1.95, .34, 10, 30, Math.PI), 0, 3.6, 0, 0, '#f3ead9'); for (let i = 0; i < 9; i++) { const a = (i + .5) / 9 * Math.PI; b.kasten('gold', .2, .3, .74, Math.cos(a) * 1.95, 3.45 + Math.sin(a) * 1.95, 0, 0, '#ffcf6a', false, 0, a - Math.PI / 2); } GEISTER.tor = { x: o.x, y: o.y + .22, z: o.z, ry: w }; b.an(I.x, GIPFEL - .25, I.z, ry); }
  for (const [x, z] of [[-10, 15], [10, 15], [-16.5, 8], [16.5, 8]]) { b.kasten('stein', 1.2, .9, 1.2, x, 0, z, 0, '#d8a37a'); b.geo('stoff', new THREE.ConeGeometry(.65, 4.2, 10).translate(0, 2.1, 0), x, .9, z, 0, '#3f6a35'); }
  const T = (x, y, z, r) => { const p = V3(x, y, z).applyMatrix4(b.m); return { x: p.x, y: p.y, z: p.z, ry: ry + r }; };
  TRUHEN_ORT.marmor = T(-6.5, F, Pz - 4.5, .5); GEISTER.kaiser = T(1.9, F, Pz + .5, 0); GEISTER.gipfel = T(0, .3, 18.5, 0); GEISTER.schirm = T(6, F, Pz - 3.4, -.5);
  { let best = null; for (let a = 0; a < 6.28; a += .05) for (let d = 38; d < 46; d += .5) { const x = I.x + Math.cos(a) * d, z = I.z + Math.sin(a) * d, n = gefaelle(x, z, V3()).y, y = hoehe(x, z); if (y > 11 && y < 18 && (!best || n > best.n)) best = { x, z, y, n, ry: -a + Math.PI / 2 }; } TRUHEN_ORT.kette = best; }
}
function lagerBauen(ziel, b) {
  const I = INS.lager, pal = [], tore = I.anker.map(([x, z]) => Math.atan2(z, x)), rad = 35.5;
  for (let a = 0; a < 6.283; a += .42 / rad) { if (tore.some(t => Math.abs(winkelDiff(t, a)) < 3.1 / rad)) continue; const x = Math.cos(a) * rad, z = Math.sin(a) * rad; pal.push({ x, y: hoehe(x, z) - .5, z, s: 1, sy: .92 + h2(a * 999, 1) * .16, ry: a * 9 }); }
  const lg = verbinden([faerben(wuerfelUV(new THREE.CylinderGeometry(.2, .23, 4, 7, 1, true).translate(0, 2, 0), 1.6), '#a07a52'), faerben(wuerfelUV(new THREE.ConeGeometry(.2, .6, 7, 1, true).translate(0, 4.3, 0), 1.6), '#c39a6b')]); verstreut(ziel, lg, MAT.holz, pal);
  for (let i = 0; i < 112; i++) { const a = i / 112 * 6.283; if (tore.some(t => Math.abs(winkelDiff(t, a)) < 4 / rad)) continue; b.an(Math.cos(a) * rad, 2.5, Math.sin(a) * rad, -a).hind(.5, 4.6, 2.05, 0, 0, 0); }
  for (const t of tore) { b.an(Math.cos(t) * rad, 3, Math.sin(t) * rad, -t + Math.PI / 2); for (const q of [-1, 1]) { b.kasten('holz', 2.4, 5.4, 2.4, q * 4.5, 0, 0, 0, '#8d6a48').kasten('holz', 3, .25, 3, q * 4.5, 5.4, 0, 0, '#a98258'); for (const [x, z] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) b.kasten('holz', .16, 1.9, .16, q * 4.5 + x, 5.6, z, 0, '#7d5c3e', false); b.dach(3.8, 3.8, 1.3, q * 4.5, 7.4, 0, 0, '#c8643e', .1); b.kasten('stoff', 1.2, 2.8, .05, q * 4.5, 2.2, 1.24, 0, '#a5202a', false).kugel('gold', .34, q * 4.5, 4, 1.25, '#ffcf6a', 1, 1, .12); } b.kasten('holz', 6.8, .4, .5, 0, 4.6, 0, 0, '#7d5c3e', false); }
  const zelt = (x, z, ry, w, d, h, c) => { const p = lok(I, x, z); b.an(p.x, p.y - .1, p.z, ry).giebel('stoff', w, h, d, 0, .5, 0, 0, c).kasten('stoff', w * .96, .6, d * .98, 0, 0, 0, 0, c, false); b.kasten('leucht', .9, h * .55, .04, 0, .2, d / 2 + .02, 0, '#2a1a12', false).kasten('holz', .12, h + .8, .12, 0, 0, d / 2 + .1, 0, '#7d5c3e', false).kasten('holz', .12, h + .8, .12, 0, 0, -d / 2 - .1, 0, '#7d5c3e', false); b.hind(w * .85, h * .4, d, 0, 0, 0); b.hind(w * .45, h * .8, d, 0, 0, 0); };
  for (const [x, z, a] of [[-11, 24, 3], [11, 24, 3.3], [-26, -4, 1.6], [-22, -13, 1.1], [-13, -23, .5], [26, 1, -1.6], [13, -23, -.5], [21, -17.5, -.9]]) zelt(x, z, a, 4.6, 5.6, 3, '#efe2c4');
  /* Feldherrnzelt */
  { const p = lok(I, 0, 21); b.an(p.x, p.y - .05, p.z, Math.PI); for (const x of [-4, 4]) for (const z of [-3, 3]) b.zyl('holz', .14, .16, 3.4, x, 0, z, '#7d5c3e', true, 8); b.kasten('stoff', 8.2, 3.3, .1, 0, 0, -3, 0, '#a5202a').kasten('stoff', .1, 3.3, 6, -4, 0, 0, 0, '#a5202a').kasten('stoff', .1, 3.3, 6, 4, 0, 0, 0, '#a5202a').dach(9.6, 7.4, 2.4, 0, 3.2, 0, 0, '#c93a35', 0).kasten('stoff', 7.6, .06, 5.6, 0, .02, 0, 0, '#c89a4a', false).kasten('holz', 2.6, .9, 1.1, 0, 0, -1, 0, '#8b6646').kugel('gold', .4, 0, 5.8, 0, '#ffcf6a'); const q = V3(-2.9, .08, -2).applyMatrix4(b.m); TRUHEN_ORT.centurio = { x: q.x, y: q.y, z: q.z, ry: Math.PI + .5 }; }
  { const p = lok(I, 0, 0); b.an(p.x, p.y, p.z); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; b.kugel('fels', .32, Math.cos(a) * 1.1, .05, Math.sin(a) * 1.1, '#8d867c'); } for (let i = 0; i < 5; i++) b.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.09, .11, 1.5, 6), 1.6), Math.cos(i * 1.257) * .3, .35, Math.sin(i * 1.257) * .3, -i * 1.257, '#4a3426', 0, .8); FEUER.push({ p: V3(p.x, p.y + .4, p.z), k: 1 }); }
  for (const [x, z] of [[-6, -12], [-3.5, -13.5], [6, -12.5]]) { const p = lok(I, x, z); b.an(p.x, p.y, p.z, x).zyl('holz', .09, .11, 1.9, 0, 0, 0, '#7d5c3e', true, 6).kugel('stoff', .36, 0, 1.25, 0, '#cbb06a', 1, 1.35, .8).kugel('stoff', .22, 0, 2, 0, '#cbb06a').kasten('holz', 1.5, .1, .1, 0, 1.45, 0, 0, '#7d5c3e', false); }
  for (const [x, z] of [[8, 6], [-9, 4], [15, -2]]) { const p = lok(I, x, z); b.an(p.x, p.y, p.z, x).kasten('holz', .1, 5, .1, 0, 0, 0, 0, '#7d5c3e').kasten('holz', 1.4, .1, .1, 0, 4.4, 0, 0, '#7d5c3e', false).kasten('stoff', 1.2, 2.2, .04, 0, 2.2, .02, 0, '#a5202a', false).kugel('gold', .28, 0, 3.6, .04, '#ffcf6a', 1, 1, .12).kugel('gold', .17, 0, 5.1, 0, '#ffcf6a'); }
  TRUHEN_ORT.gladius = { ...lok(I, 19, 9), ry: -2 };
}
const GEYSIRE = [];
function dracheninselBauen(ziel, b) {
  const I = INS.drache, rng = zufall(31);
  for (let i = 0; i < 7; i++) { const a = [.5, 1.05, 2.1, 2.7, 3.6, 4.4, 5.6][i], d = 27, p = lok(I, Math.cos(a) * d, Math.sin(a) * d); b.an(p.x, p.y - .5, p.z, rng() * 6); if (i % 3 === 1) b.zyl('marmor', .55, .65, 1.3 + rng(), 0, 0, 0, '#8d8580', true, 14); else { b.geo('marmor', new THREE.TorusGeometry(2.4, .17, 8, 20, Math.PI * .8), 0, .3, 0, 0, '#d9cdb4'); b.geo('marmor', new THREE.TorusGeometry(2.1, .15, 8, 20, Math.PI * .7), 0, .3, 1.1, 0, '#d9cdb4'); b.rundHind(.25, 1.6, 2.4, 0, 0); } }
  /* Goldhaufen */
  { const p = lok(I, 0, -15); b.an(p.x, p.y, p.z); b.geo('gold', new THREE.SphereGeometry(1, 24, 12, 0, 6.29, 0, 1.6).scale(4.6, 1.5, 3.8), 0, -.1, 0, 0, '#e3a63c'); const m = []; for (let i = 0; i < 420; i++) { const a = rng() * 6.28, d = Math.sqrt(rng()) * 1.12, x = p.x + Math.cos(a) * d * 4.6, z = p.z + Math.sin(a) * d * 3.8; m.push({ x, z, y: Math.max(hoehe(x, z) + .03, p.y - .05 + 1.5 * Math.sqrt(Math.max(0, 1 - d * d))), s: 1, rx: rng() * 1.2 - .6, rz: rng() * 1.2 - .6, ry: rng() * 6 }); } verstreut(ziel, faerben(new THREE.CylinderGeometry(.14, .14, .035, 10), '#ffc64f'), MAT.gold, m, false); b.rundHind(3, .55, 0, 0, 0).y1; b.rundHind(1.8, 1.2, 0, 0, 0); }
  for (const [a, d] of [[.25, 43], [2.4, 44], [4, 42]]) { const p = lok(I, Math.cos(a) * d, Math.sin(a) * d); GEYSIRE.push({ ...p, t: a * 3 }); b.an(p.x, p.y - .1, p.z); for (let i = 0; i < 11; i++) { const w = i / 11 * 6.28; b.kugel('fels', .42, Math.cos(w) * 1.5, .05, Math.sin(w) * 1.5, '#6b5f5a', 1, .7, 1); } b.geo('leucht', new THREE.CircleGeometry(1.25, 20).rotateX(-Math.PI / 2), 0, .16, 0, 0, '#ff7a1e'); }
  TRUHEN_ORT.drachenklinge = { ...lok(I, 3.8, -20), ry: 0 }; TRUHEN_ORT.drachenpanzer = { ...lok(I, -3.8, -20), ry: 0 };
  { const p = lok(I, -22, 47); let q = p, best = 9e9; for (let a = 0; a < 6.28; a += .1) { const c = lok(I, Math.cos(a) * 49, Math.sin(a) * 49); const w = Math.hypot(c.x - p.x, c.z - p.z) + (c.y < 1 ? 99 : 0); if (w < best && !I.anker.some(([ax, az]) => Math.hypot(ax - c.x, az - c.z) < 8)) { best = w; q = c; } } TRUHEN_ORT.katana = { ...q, ry: 1 }; } TRUHEN_ORT.kristall = { ...lok(I, 21, 7), ry: -1.9 };
}
/* ---------- Silberhafen: Fachwerkhäuser, Markt, Schmiede, Steg, Kogge, Leuchtturm ---------- */
const RAUCH = [], STAENDE = [];
function ziegel(b, lang, tief, x, y, z, ry, rz, tint) { const g = new THREE.BoxGeometry(lang, .16, tief, 1, 1, 1); wuerfelUV(g, 2.4); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i), u.getX(i) * (rz > 0 ? 1 : -1)); b.geo('dach', g, x, y, z, ry, tint, 0, rz); }
function fachwerk(b, I, x, z, ry, w, d, o = {}) {
  const hz = o.holz || '#4b3323', pz = o.putz || '#f2e6cb', h1 = 2.8, h2 = 2.6, y = hoehe(I.x + x, I.z + z); b.an(I.x + x, y - .5, I.z + z, ry); b.kasten('stein', w + .35, 1.05, d + .35, 0, 0, 0, 0, '#b3a999');
  const wand = (W, D, Y, H, unten) => {
    b.kasten('putz', W, H, D, 0, Y, 0, 0, pz);
    for (const [a, L, ab] of [[0, W, D / 2], [Math.PI, W, D / 2], [Math.PI / 2, D, W / 2], [-Math.PI / 2, D, W / 2]]) {
      const c = Math.cos(a), s = Math.sin(a), q = (mat, bw, bh, bt, l, yy, tint, vor = .03, rz = 0) => b.kasten(mat, bw, bh, bt, c * l + s * (ab + vor), Y + yy, -s * l + c * (ab + vor), a, tint, false, 0, rz);
      q('holz', L + .2, .22, .14, 0, -.04, hz); q('holz', L + .2, .2, .14, 0, H - .16, hz); q('holz', L, .12, .1, 0, H * .36, hz); const n = Math.max(2, Math.round(L / 1.35)); for (let i = 0; i <= n; i++) q('holz', .18, H, .13, -L / 2 + i * L / n, 0, hz);
      const f = L / n, dl = Math.hypot(f, H * .62), wk = Math.atan2(f, H * .62); for (const e of [0, n - 1]) q('holz', .14, dl - .2, .09, -L / 2 + (e + .5) * f, H * .38 + (H * .62 - dl) / 2 + .1, hz, .03, e ? wk : -wk);
      for (let i = 1; i < n - 1; i++) { if (unten && a === 0 && i === (n >> 1)) { q('holz', f * .8, H * .8, .1, -L / 2 + (i + .5) * f, .02, '#6a4527', .07); q('gold', .07, .07, .1, -L / 2 + (i + .5) * f + f * .28, H * .38, '#c9973f', .12); continue; } const m = -L / 2 + (i + .5) * f; q('stein', f * .62, H * .4, .06, m, H * .42, '#2c3238', .03); q('holz', .05, H * .4, .1, m, H * .42, '#e7dcc0', .05); q('holz', f * .62, .05, .1, m, H * .6, '#e7dcc0', .05); for (const e of [-1, 1]) q('holz', f * .17, H * .44, .06, m + e * f * .4, H * .4, o.laden || '#50684a', .09); if (!unten) { q('holz', f * .7, .16, .24, m, H * .33, '#6a4527', .16); for (let k = -2; k <= 2; k++) b.geo('stoff', new THREE.SphereGeometry(.095, 6, 4), c * (m + k * f * .13) + s * (ab + .2), Y + H * .33 + .2, -s * (m + k * f * .13) + c * (ab + .2), 0, ['#c43a3a', '#e8b23c', '#d9d2e8'][(k + 5) % 3]); } }
    } };
  wand(w, d, 1, h1, true); const W = w + .6, D = d + .6; wand(W, D, 1 + h1, h2, false); const Y = 1 + h1 + h2, dh = W * .56, sl = Math.hypot(W / 2, dh), wi = Math.atan2(dh, W / 2);
  b.giebel('putz', W, dh, D, 0, Y, 0, 0, pz); for (const q of [-1, 1]) { b.kasten('holz', .16, dh * .92, .1, 0, Y, q * (D / 2 + .03), 0, hz, false); for (const e of [-1, 1]) b.kasten('holz', .14, dh * .62, .1, e * W * .2, Y + .02, q * (D / 2 + .03), 0, hz, false, 0, e * .55); b.kasten('stein', .6, .7, .06, 0, Y + dh * .3, q * (D / 2 + .05), 0, '#2c3238', false); }
  for (const q of [-1, 1]) ziegel(b, sl + .7, D + 1.1, q * (W / 4 + .16), Y + dh / 2 - .02, 0, 0, -q * wi, o.dach || '#a8563c'); b.kasten('holz', .24, .16, D + 1.15, 0, Y + dh + .02, 0, 0, '#7b4230', false); for (let i = 0; i < 4; i++) { const t = i / 4; b.hind(W * (1 - t) + .3, dh / 4 + .06, D + .8, 0, Y + dh * t, 0); }
  const sx = W * .27; b.kasten('stein', .75, 2.3, .75, sx, Y + dh * .3, -D * .22, 0, '#a89684'); b.kasten('stein', .9, .18, .9, sx, Y + dh * .3 + 2.3, -D * .22, 0, '#8d7e6f', false); if (o.rauch !== false) RAUCH.push(V3(sx, Y + dh * .3 + 2.6, -D * .22).applyMatrix4(b.m));
}
function marktstand(b, I, x, z, ry, f1, f2, waren) {
  const y = hoehe(I.x + x, I.z + z); b.an(I.x + x, y, I.z + z, ry); b.kasten('holz', 3.2, .1, 1.3, 0, .92, 0, 0, '#a27c55').kasten('holz', 3.1, .85, .08, 0, .06, .55, 0, '#8a6745', false); for (const q of [-1, 1]) { b.kasten('holz', .1, .95, 1.2, q * 1.5, 0, 0, 0, '#7d5c3e', false).kasten('holz', .1, 2.7, .1, q * 1.6, 0, -.9, 0, '#7d5c3e', false).kasten('holz', .1, 2.3, .1, q * 1.6, 0, .95, 0, '#7d5c3e', false); }
  const n = 9, g = new THREE.PlaneGeometry(3.7, 2.5, 36, 8).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i), pz = p.getZ(i); p.setY(i, 2.55 - pz * .16 - Math.sin((pz + 1.25) / 2.5 * Math.PI) * .1 - (pz > 1.2 ? .22 + .07 * Math.abs(Math.sin(px * 7.6)) : 0)); } g.computeVertexNormals(); wuerfelUV(g, 3); b.geo('stoff', g, 0, 0, 0, 0, (px) => Math.floor((px + 1.85) / 3.7 * n) % 2 ? f2 : f1); waren(b); STAENDE.push({ x: I.x + x - Math.sin(ry) * 1.35, z: I.z + z - Math.cos(ry) * 1.35, y, ry });
}
function kogge(b, x, z, ry, y0) {
  b.an(x, y0, z, ry); const L = 17, B2 = 2.7, nx = 26, ny = 12, pos = [], idx = [], breit = t => B2 * Math.pow(Math.sin(Math.PI * clamp(t * .93 + .035, 0, 1)), .55), bord = t => 1.75 + 2.1 * Math.pow(Math.abs(t * 2 - 1), 2.6);
  for (const aus of [0, .12]) { const s0 = pos.length / 3; for (let i = 0; i <= nx; i++) { const t = i / nx; for (let j = 0; j <= ny; j++) { const a = (j / ny - .5) * Math.PI, w = Math.max(.02, breit(t) - aus), e = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), .62), yy = lerp(-1.5 + aus, bord(t), 1 - Math.pow(Math.cos(a), .7)); pos.push(e * w, yy, (t - .5) * L * (1 + .05 * (yy > 0 ? yy / 3 : 0))); } } for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = s0 + i * (ny + 1) + j; aus ? idx.push(q, q + 1, q + ny + 1, q + 1, q + ny + 2, q + ny + 1) : idx.push(q, q + ny + 1, q + 1, q + 1, q + ny + 1, q + ny + 2); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); wuerfelUV(g, 1.6); { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 1.6, u.getX(i) * .8); } b.geo('holz', g, 0, 0, 0, 0, (px, py) => py < .1 ? '#3b2a1f' : py > 1.55 ? '#5d3a22' : '#8a623c');
  for (let i = 0; i < 12; i++) { const t = (i + 1.4) / 14, w = breit(t); b.kasten('holz', w * 1.94, .1, L / 14 + .03, 0, .85, (t - .5) * L, 0, '#b08a5c'); for (const q of [-1, 1]) b.hind(.22, 1.1 + bord(t) - 1.75, L / 14, q * (w - .1), .85, (t - .5) * L); }
  for (const q of [-1, 1]) for (let i = 2; i < 13; i++) { const t = i / 14; b.kasten('holz', .12, .3, .12, q * (breit(t) - .06), bord(t) - .1, (t - .5) * L, 0, '#5d3a22', false); }
  b.kasten('holz', 3.4, 1.5, 3, 0, .95, -L * .33, 0, '#7d5636').kasten('holz', 3.8, .12, 3.4, 0, 2.45, -L * .33, 0, '#a27c55'); b.zyl('holz', .13, .2, 11, 0, .9, .4, '#6b4a2e', true, 10); b.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.09, .09, 6.6, 8), 1.6), 0, 10.2, .55, 0, '#6b4a2e', 0, Math.PI / 2);
  const s = new THREE.PlaneGeometry(6.2, 5.6, 24, 16), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const px = p.getX(i) / 3.1, py = p.getY(i) / 2.8; p.setZ(i, (1 - px * px * .8) * (1 - Math.pow(Math.abs(py + .15), 2.2)) * 1.25); p.setX(i, p.getX(i) * (1 - (1 - py) * .04)); } s.computeVertexNormals(); wuerfelUV(s, 3); b.geo('stoff', s, 0, 7.3, .7, 0, px => Math.floor((px + 3.1) / 1.03) % 2 ? '#a63a2c' : '#ece0c6'); b.zyl('holz', .75, .6, .8, 0, 10.6, .4, '#7d5636', false, 12);
  for (const q of [-1, 1]) for (const [dz, zz] of [[-L * .3, 0], [L * .32, .4]]) { const a = V3(q * 1.9, 1.9, dz), e = V3(0, 11, .4), l = a.distanceTo(e), c = new THREE.CylinderGeometry(.025, .025, l, 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), e.clone().sub(a).normalize())); wuerfelUV(c, 1); b.geo('stoff', c, (a.x + e.x) / 2, (a.y + e.y) / 2, (a.z + e.z) / 2, 0, '#8a7048'); }
  for (const [bx, bz] of [[-1, 3], [.2, 3.6], [1, 2.6]]) b.kasten('holz', .8, .7, .8, bx, .95, bz, bx, '#c9985f');
  /* der Ballon hält das Schiff in der Luft */
  { const g = new THREE.SphereGeometry(1, 56, 24).rotateX(Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const w = Math.atan2(p.getY(i), p.getX(i)), k = 1 + .035 * Math.abs(Math.sin(w * 7)); p.setXYZ(i, p.getX(i) * 3.5 * k, p.getY(i) * 3.2 * k, p.getZ(i) * 7.6); } g.computeVertexNormals(); wuerfelUV(g, 3); b.geo('stoff', g, 0, 15.6, .2, 0, (px, py) => Math.floor((Math.atan2(py, px) + Math.PI) / Math.PI * 7) % 2 ? '#a63a2c' : '#ece0c6');
    for (const q of [-1, 1]) for (const dz of [-5.6, -2.4, 2.4, 5.6]) { const a = V3(q * 2.2, 2, dz), e = V3(q * 3.3 * Math.sqrt(1 - dz * dz / 62), 15, dz * .95), l = a.distanceTo(e), c = new THREE.CylinderGeometry(.03, .03, l, 4); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), e.clone().sub(a).normalize())); wuerfelUV(c, 1); b.geo('stoff', c, (a.x + e.x) / 2, (a.y + e.y) / 2, (a.z + e.z) / 2, 0, '#8a7048'); } }
}
function marktBauen(b) {
  const I = INS.markt, y0 = hoehe(I.x, I.z), G = Math.PI / 180, an = (a, d) => [Math.cos(a * G) * d, Math.sin(a * G) * d], zurMitte = a => Math.atan2(-Math.cos(a * G), -Math.sin(a * G));
  /* Pflaster */
  { const g = new THREE.CircleGeometry(15.5, 60).rotateX(-Math.PI / 2), u = new Float32Array(g.attributes.position.count * 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / .95; u[i * 2 + 1] = p.getZ(i) / .95; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); b.an(I.x, y0 + .06, I.z).geo('stein', g, 0, 0, 0, 0, '#b8ad9c'); b.geo('stein', wuerfelUV(new THREE.CylinderGeometry(15.75, 15.9, .3, 60, 1, true), 1.7), 0, -.12, 0, 0, '#978c7d'); b.rundHind(15.6, 1.06, 0, -1, 0); }
  /* Ziehbrunnen */
  b.an(I.x, y0, I.z, .4).zyl('stein', 1.35, 1.45, 1, 0, 0, 0, '#a89d8d', true, 20).geo('stein', new THREE.CylinderGeometry(1.05, 1.05, .04, 20), 0, 1.01, 0, 0, '#18222a'); for (const q of [-1, 1]) b.kasten('holz', .16, 2.6, .16, q * 1.15, .9, 0, 0, '#6b4a2e', false); b.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.1, .1, 2.4, 8), 1.6), 0, 2.4, 0, 0, '#7d5c3e', 0, Math.PI / 2); for (const q of [-1, 1]) ziegel(b, 1.7, 3.1, 0, 3.75, q * .68, Math.PI / 2, q * .62, '#a8563c'); b.zyl('holz', .17, .14, .3, 0, 1.6, 0, '#8a6745', false, 10);
  [[62, 23, 8, 7, '#a8563c', '#50684a'], [128, 22, 7.5, 6.5, '#8c4a38', '#4d6275'], [155, 25, 7, 6.5, '#a0583f', '#7a3f32'], [213, 23, 8, 6.5, '#93503a', '#50684a'], [245, 25, 7, 6.5, '#a8563c', '#7a5a2e'], [288, 23, 8.5, 7, '#8c4a38', '#4d6275'], [-5, 24, 7.5, 7, '#a0583f', '#7a3f32']].forEach(([a, d, w, t, c, l], i) => { const [x, z] = an(a, d); fachwerk(b, I, x, z, zurMitte(a), w, t, { dach: c, laden: l, putz: ['#f2e6cb', '#e9d3ae', '#efe9dc'][i % 3], rauch: i % 2 === 0 }); });
  const kr = (b, l) => l.forEach(([x, z, c, s = .12]) => { for (let i = 0; i < 3; i++) b.geo('marmor', new THREE.ConeGeometry(s * .35, s * (2.4 - i * .5), 6), x + (i - 1) * s * .5, 1.02 + s * .9, z + (i % 2) * s * .5, i, c, (i - 1) * .3, (i - 1) * -.35); });
  const st = (a, f1, f2, fn) => { const [x, z] = an(a, 10); marktstand(b, I, x, z, zurMitte(a), f1, f2, fn); };
  st(125, '#7a3fa0', '#efe3cc', b => { kr(b, [[-1.1, 0, '#8a4be0'], [-.7, .25, '#4b7bff'], [-.2, -.1, '#8a4be0', .16], [.3, .2, '#4b7bff', .14]]); b.kugel('fels', .17, .75, 1.12, .1, '#9a7a62').kugel('gold', .13, 1.1, 1.1, .2, '#d9a53c').kugel('fels', .16, 1.15, 1.1, -.2, '#7d756d'); b.kasten('gold', .5, .03, .03, .1, 1.5, -.35, 0, '#c9973f', false).kasten('gold', .03, .5, .03, .1, 1.02, -.35, 0, '#c9973f', false); });
  st(212, '#c9962f', '#f1e6cf', b => { for (let i = 0; i < 9; i++) b.kugel('stoff', .15, -1.2 + (i % 5) * .33, 1.08 + (i > 4 ? .16 : 0), i > 4 ? 0 : (i % 2) * .22 - .1, '#b8762f', 1.35, .75, .85); for (let i = 0; i < 5; i++) b.zyl('marmor', .035, .08, .2, .65 + i * .16, 1.02, (i % 2) * .2, ['#c22c3c', '#c22c3c', '#3f8f4f', '#c22c3c', '#3f6fae'][i], false, 10).zyl('holz', .025, .025, .06, .65 + i * .16, 1.22, (i % 2) * .2, '#b58e62', false, 6); });
  st(285, '#3f6b57', '#efe3cc', b => { for (let i = 0; i < 4; i++) { b.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.022, .026, .95, 7), 1.6), -1 + i * .42, 1.08, 0, 0, '#7d5c3e', 1.45, 0); b.geo('gold', new THREE.CylinderGeometry(.012, .035, .5, 6), -1 + i * .42, 1.12, .42, 0, '#8d949c', 0, Math.PI / 2); } for (let i = 0; i < 3; i++) b.geo('stoff', new THREE.TorusGeometry(.15, .045, 8, 16), .85, 1.08 + i * .07, 0, i, '#b49a63', Math.PI / 2); b.kasten('holz', .4, .3, .3, 1.25, 1.02, .1, .3, '#8a6745', false); });
  /* Schmiede */
  { const [x, z] = an(62, 10.5), y = hoehe(I.x + x, I.z + z), ry = zurMitte(62); b.an(I.x + x, y, I.z + z, ry); for (const q of [-1, 1]) for (const e of [-1, 1]) b.kasten('holz', .2, 3, .2, q * 2.4, 0, e * 1.8, 0, '#5b4030'); for (const q of [-1, 1]) ziegel(b, 2.6, 5.8, 0, 3.55, q * 1.12, Math.PI / 2, q * .5, '#7d4a38'); b.kasten('stein', 1.8, 1, 1.3, -1.3, 0, -1.1, 0, '#8d8074').kasten('stein', 1.4, 2.4, .8, -1.3, 1.9, -1.3, 0, '#8d8074', false).kasten('stein', .8, 1.6, .8, -1.3, 4, -1.3, 0, '#8d8074', false).kasten('leucht', 1, .06, .7, -1.3, 1, -1, 0, '#ff7a1e', false); FEUER.push({ p: V3(-1.3, 1.1, -1).applyMatrix4(b.m), k: .45 }); RAUCH.push(V3(-1.3, 5.7, -1.3).applyMatrix4(b.m));
    b.zyl('holz', .34, .38, .6, .5, 0, .3, '#6b4a2e', true, 12).kasten('gold', .7, .16, .26, .5, .78, .3, 0, '#4a4e54', false).kasten('gold', .3, .18, .2, .5, .6, .3, 0, '#4a4e54', false).geo('gold', new THREE.ConeGeometry(.12, .34, 8), .98, .86, .3, 0, '#4a4e54', 0, -Math.PI / 2); b.zyl('holz', .4, .36, .7, 1.7, 0, -.9, '#7d5636', true, 14).geo('stein', wuerfelUV(new THREE.CylinderGeometry(.42, .42, .14, 20), 1), 1.8, .95, .9, 0, '#a39a8c', 0, Math.PI / 2); b.kasten('holz', .1, .9, .5, 1.62, 0, .9, 0, '#6b4a2e').kasten('holz', .1, .9, .5, 1.98, 0, .9, 0, '#6b4a2e'); for (let i = 0; i < 4; i++) b.kasten('gold', .05, .95, .015, .2 + i * .3, 1.4, -1.75, 0, '#9aa1a9', false).kasten('gold', .2, .04, .04, .2 + i * .3, 2.2, -1.75, 0, '#a8812f', false); b.kasten('holz', 1.6, .1, .08, .65, 2.3, -1.8, 0, '#6b4a2e', false); const s = V3(.4, 0, -.75).applyMatrix4(b.m); STAENDE.unshift({ x: s.x, z: s.z, y, ry }); }
  /* Steg und Kogge im Westen */
  { const a = 187, [x, z] = an(a, 41), ry = Math.atan2(Math.cos(a * G), Math.sin(a * G)); b.an(I.x + x, .85, I.z + z, ry); for (let i = 0; i < 54; i++) b.kasten('holz', 3.1, .12, .46, 0, 2.05, i * .5, (h2(i, 4) - .5) * .05, i % 3 ? '#a98a64' : '#94754f', false); b.hind(3.1, .5, 27.4, 0, 1.67, 13.3); for (let i = 0; i < 7; i++) for (const q of [-1, 1]) { b.zyl('holz', .15, .17, 2.1, q * 1.5, .9, i * 4.3 + .4, '#6b5138', true, 9); if (i > 1) b.geo('holz', wuerfelUV(new THREE.CylinderGeometry(.09, .11, 5.4, 7), 1.6), q * 1.3, -.2, i * 4.3 - 1.6, 0, '#5b4430', .95); if (i % 2) b.geo('stoff', new THREE.TorusGeometry(.19, .035, 6, 14), q * 1.5, 2.7, i * 4.3 + .4, 0, '#b49a63', Math.PI / 2); } for (const [px, pz] of [[1, 8], [-.9, 15], [-.7, 15.9]]) b.kasten('holz', .8, .75, .8, px, 2.17, pz, px, '#c9985f'); const k = V3(-4.6, 0, 17).applyMatrix4(b.m); kogge(b, k.x, k.z, ry, .85); }
  /* Leuchtturm */
  { const x = -7, z = -33, y = hoehe(I.x + x, I.z + z); b.an(I.x + x, y - .6, I.z + z, .5); b.zyl('stein', 3.3, 3.7, 1.2, 0, 0, 0, '#a59a8a', true, 24); const r = i => 2.35 - i * .17; for (let i = 0; i < 5; i++) b.zyl('putz', r(i + 1), r(i), 2.8, 0, 1.2 + i * 2.8, 0, i % 2 ? '#a8382c' : '#f1e8d8', true, 28); b.zyl('stein', 2.35, 1.8, .4, 0, 15.2, 0, '#a59a8a', true, 24); for (let i = 0; i < 14; i++) { const w = i / 14 * 6.283; b.kasten('holz', .08, .9, .08, Math.sin(w) * 2.15, 15.6, Math.cos(w) * 2.15, w, '#4b3323', false); } b.geo('holz', new THREE.TorusGeometry(2.15, .05, 6, 40), 0, 16.5, 0, 0, '#4b3323', Math.PI / 2); b.zyl('leucht', .8, .8, 1.5, 0, 15.6, 0, '#ffd27a', true, 14); for (let i = 0; i < 6; i++) { const w = i / 6 * 6.283; b.kasten('holz', .1, 1.7, .1, Math.sin(w) * 1.05, 15.6, Math.cos(w) * 1.05, w, '#3a2a20', false); } b.geo('dach', new THREE.ConeGeometry(1.6, 1.7, 20), 0, 18.1, 0, 0, '#a8563c'); b.kugel('gold', .17, 0, 19.05, 0, '#ffcf6a'); b.kasten('holz', 1, 2, .12, 0, 1.2, 2.33, 0, '#6a4527', false); }
  for (const [a, d] of [[30, 17], [92, 17], [-38, 17], [178, 17]]) { const [x, z] = an(a + 9, d), p = lok(I, x, z); b.an(p.x, p.y, p.z, zurMitte(a)).kasten('holz', .14, 3.2, .14, 0, 0, 0, 0, '#5b4030').kasten('holz', .1, .1, .8, 0, 3, .35, 0, '#5b4030', false).kasten('leucht', .22, .3, .22, 0, 2.55, .68, 0, '#ffc060', false).kasten('gold', .28, .05, .28, 0, 2.86, .68, 0, '#4a4e54', false); }
}
function dingeVerteilen() {
  { const D = (art, ...l) => l.forEach(([x, z]) => DINGE_START.push({ art, ...lok(INS.markt, x, z) })); D('fass', [-13, 5], [-13.8, 6], [6, 14.5], [15, -5]); D('kiste', [-31, -7], [-32, -6], [-12, -12], [14, 6]); D('vase', [-2, -13.5], [2.5, -14]); D('melone', [-10, -9.5], [-9.4, -10.2]); D('heu', [18, 15], [-24, 20]); }
  const D = (art, I, ...l) => l.forEach(([x, z]) => DINGE_START.push({ art, ...lok(INS[I], x, z) }));
  D('fass', 'dorf', [-34, 5], [-33, 6.2], [8, -20], [9.2, -20.5], [26, -16], [25, -15], [0, 14]); D('kiste', 'dorf', [27, -4], [28, -3.4], [-12, -24], [-11, -23], [15, 3]); D('vase', 'dorf', [8, -13], [9, -12.5], [-2, 15], [-3, 15.5], [22, 14], [23, 13.5], [-24, -6], [32, -4]); D('melone', 'dorf', [10, -2.8], [10.7, -2.4], [11.3, -3], [13.5, 4.3], [-6, 11], [-5.3, 11.3], [-12, 11], [-13, 12]);
  D('fass', 'lager', [-7, 10], [-8, 10.6], [-7.6, 11.6], [18, 12], [17, 13], [-18, -18], [18, -12], [5, -26], [6, -26.6]); D('kiste', 'lager', [10, 12], [11, 12.4], [-15, 9], [-16, 9.4], [-4, -22], [22, 8], [-20, 2]); D('heu', 'lager', [-24, 10], [-22, 13], [5, -18], [25, -7], [16, 18]);
  D('vase', 'kristall', [6, 4], [7, 5], [-14, -4], [22, 6], [30, -12]); D('fass', 'kristall', [3, 9], [4.2, 9.4], [36, 2], [-8, -26]); D('kiste', 'kristall', [10, 14], [11, 14.7], [-24, 8]); D('melone', 'kristall', [12, 2], [13, 3], [-3, -8]);
  D('kiste', 'drache', [18, 14], [-20, 8], [16, -12]); D('fass', 'drache', [-16, 14], [-17, 15], [20, -4]); D('vase', 'drache', [6, -21], [-6, -21], [8, -17]);
  const p = GEISTER.palast.ry, I = INS.berg; for (const [x, z] of [[-6, 9], [6, 9], [-12, 9.5], [12, 9.5], [-4, 17], [4, 17], [-15.5, 2], [15.5, 2]]) DINGE_START.push({ art: 'vase', x: I.x + x * Math.cos(p) + z * Math.sin(p), z: I.z - x * Math.sin(p) + z * Math.cos(p), y: GIPFEL + 1.2 }); D('melone', 'berg', [50, -8], [49, -10]); D('heu', 'berg', [-46, 20]);
}
/* kein Gras unter Gebäuden */
function grasMaehen() { const d = tWelt.image.data; for (const o of HIND) { const r = (o.r || Math.hypot(o.hw, o.hd)) + 1; if (r > 30) continue; for (let z = Math.floor(o.z - r); z <= o.z + r; z++) for (let x = Math.floor(o.x - r); x <= o.x + r; x++) { const h = hoehe(x, z); if (o.y0 < h + .6 && o.y1 > h && drin(o, x, z, .5)) d[((z - HOZ) * (HN + 1) + x - HO) * 4 + 1] = 0; } } tWelt.needsUpdate = true; }
function* weltBauen(szene) {
  hoehenBauen(); yield 'Inseln wachsen';
  gelaendeBauen(szene); yield 'Inseln in die Luft heben';
  himmelBauen(szene); yield 'Brücken knüpfen';
  const b = new Bau(); brueckenBauen(szene, b); b.fertig(szene); yield 'Dorf bauen';
  dorfBauen(b); b.fertig(szene); yield 'Palast bauen';
  bergBauen(b); b.fertig(szene); yield 'Lager aufschlagen';
  lagerBauen(szene, b); b.fertig(szene); yield 'Drachenhöhle heizen';
  dracheninselBauen(szene, b); b.fertig(szene); yield 'Silberhafen gründen';
  marktBauen(b); b.fertig(szene); kristalleBauen(szene);
  TRUHEN_ORT.holz = { ...lok(INS.kristall, 2, -6), ry: 2.6 }; TRUHEN_ORT.leder = { ...lok(INS.kristall, -30, 14), ry: 1.5 };
  dingeVerteilen(); for (const k in TRUHEN_ORT) { const t = TRUHEN_ORT[k]; hindernis({ x: t.x, z: t.z, r: .75, y0: t.y - .5, y1: t.y + .8 }); } grasMaehen(); yield 'Bäume pflanzen';
  pflanzenBauen(szene); unterseiteSchmuecken(szene); yield 'Figuren aufwecken';
}
