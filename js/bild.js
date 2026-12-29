/* Inselklinge – Bild: Wolkenschatten, weiche Eckenschatten, Leuchten, Farbstimmung */
'use strict';
/* Wolkenschatten wandern über alles, was Sonne abbekommt */
function wolkig(m) {
  if (!m || !m.isMeshStandardMaterial || m.userData.wolkig) return m; m.userData.wolkig = true; const alt = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = function (s, r) { alt.call(m, s, r); s.uniforms.uWoZ = uZeit; s.uniforms.uWoT = { value: tDetail }; const ch = THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); directLight.color *= wolke;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform float uWoZ; uniform sampler2D uWoT;\nvoid main() {').replace('#include <lights_fragment_begin>', 'vec3 woP=cameraPosition-vViewPosition*mat3(viewMatrix); vec2 woU=(woP.xz-woP.y*vec2(.6,.4))*.0021+vec2(uWoZ*.0016,uWoZ*.0007); float wolke=mix(.42,1.,smoothstep(.40,.56,texture2D(uWoT,woU).b*.75+texture2D(uWoT,woU*2.7+.3).b*.25));\n' + ch); };
  m.customProgramCacheKey = () => key + '|wolke'; return m;
}
const BILDTEIL = {
  an: false, kaputt: false,
  bauen() {
    if (this.ziel || this.kaputt) return !this.kaputt; const gl = bildner.getContext(); if (!bildner.extensions.has('EXT_color_buffer_float') && !bildner.extensions.has('EXT_color_buffer_half_float')) { this.kaputt = true; return false; }
    const T = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, ...o }); this.ziel = T({ depthBuffer: true, samples: 4 }); this.ziel.depthTexture = new THREE.DepthTexture(4, 4); this.ziel.depthTexture.type = THREE.UnsignedIntType;
    this.ao = T({ type: THREE.UnsignedByteType }); this.b = [T(), T(), T(), T(), T(), T()]; this.sz = new THREE.Scene(); this.kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sz.add(this.q);
    const M = (uniforms, f, o = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vU;\n' + f, ...o });
    const tief = 'uniform highp sampler2D tT; uniform vec2 uNF; float tiefe(vec2 u){ float d=texture2D(tT,u).x; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }\n';
    /* weiche Schatten in Ecken, unter Dächern, zwischen Füßen und Boden */
    this.mAo = M({ tT: { value: this.ziel.depthTexture }, uNF: { value: new THREE.Vector2(.1, 900) }, uF: { value: new THREE.Vector2() }, uPx: { value: new THREE.Vector2() } }, tief + `uniform vec2 uF,uPx; vec3 ort(vec2 u){ float z=tiefe(u); return vec3((u*2.-1.)*uF*z,-z); }
      void main(){ vec3 p=ort(vU); if(-p.z>130.){ gl_FragColor=vec4(1.); return; } vec2 dx=vec2(uPx.x,0.),dy=vec2(0.,uPx.y); vec3 r=ort(vU+dx)-p,l=p-ort(vU-dx),o=ort(vU+dy)-p,u=p-ort(vU-dy); vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(o.z)<abs(u.z)?o:u));
        float R=mix(.55,1.6,smoothstep(3.,40.,-p.z)); vec2 rad=min(R/(uF*-p.z)*.5,vec2(.11)); float w0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832, a=0.;
        for(int i=0;i<8;i++){ float t=(float(i)+.5)/8., w=w0+float(i)*2.39996; vec3 v=ort(vU+vec2(cos(w),sin(w))*rad*t)-p; float d2=dot(v,v), vn=dot(v,n)-.012*-p.z*.12-.015; a+=max(vn,0.)/(d2+.02)*pow(max(1.-d2/(R*R),0.),2.); }
        gl_FragColor=vec4(vec3(clamp(1.-a*R*.36,0.,1.)),1.); }`);
    this.mHell = M({ tB: { value: null }, uPx: { value: new THREE.Vector2() } }, 'uniform sampler2D tB; uniform vec2 uPx; vec3 h(vec2 o){ vec3 c=min(texture2D(tB,vU+o*uPx).rgb,vec3(12.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(1.05,2.4,l); } void main(){ gl_FragColor=vec4((h(vec2(-1.,-1.))+h(vec2(1.,-1.))+h(vec2(-1.,1.))+h(vec2(1.,1.)))*.25,1.); }');
    this.mWeich = M({ tB: { value: null }, uR: { value: new THREE.Vector2() } }, 'uniform sampler2D tB; uniform vec2 uR; void main(){ vec3 c=texture2D(tB,vU).rgb*.227; c+=(texture2D(tB,vU+uR*1.385).rgb+texture2D(tB,vU-uR*1.385).rgb)*.316; c+=(texture2D(tB,vU+uR*3.231).rgb+texture2D(tB,vU-uR*3.231).rgb)*.0702; gl_FragColor=vec4(c,1.); }');
    this.mEnde = M({ tB: { value: this.ziel.texture }, tA: { value: this.ao.texture }, tL1: { value: null }, tL2: { value: null }, tL3: { value: null }, tT: { value: this.ziel.depthTexture }, uNF: this.mAo.uniforms.uNF, uPx: { value: new THREE.Vector2() } }, tief + `uniform sampler2D tB,tA,tL1,tL2,tL3; uniform vec2 uPx;
      void main(){ vec3 c=texture2D(tB,vU).rgb; float z=tiefe(vU),s=0.,w=0.; for(int i=0;i<4;i++) for(int j=0;j<4;j++){ vec2 u=vU+(vec2(float(i),float(j))-1.5)*uPx; float g=1./(.02+abs(tiefe(u)-z)/z*9.); s+=texture2D(tA,u).r*g; w+=g; } float ao=mix(s/w,1.,smoothstep(45.,120.,z)); float hell=dot(c,vec3(.3,.6,.1)); c*=mix(ao,1.,smoothstep(.7,2.2,hell)*.6)*mix(vec3(1.),vec3(1.03,1.,.96),1.-ao);
        c+=texture2D(tL1,vU).rgb*.10+texture2D(tL2,vU).rgb*.09+texture2D(tL3,vU).rgb*.08; vec2 v=(vU-.5)*vec2(1.,.85); c*=1.-dot(v,v)*.5; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        vec3 k=gl_FragColor.rgb; float l=dot(k,vec3(.3,.59,.11)); k=mix(vec3(l),k,1.07); k=mix(k,k*k*(3.-2.*k),.16); k*=mix(vec3(.985,1.,1.03),vec3(1.025,1.,.965),smoothstep(.08,.6,l)); gl_FragColor=vec4(max(k,0.),1.);
        #include <colorspace_fragment>
      }`, { toneMapped: true });
    return true;
  },
  groesse(w, h, fein) { if (!this.ziel) return; this.ziel.samples = fein ? 4 : 2; this.ziel.setSize(w, h); const a = v => Math.max(2, Math.round(v)); this.ao.setSize(a(w / 2), a(h / 2)); [4, 4, 8, 8, 20, 20].forEach((t, i) => this.b[i].setSize(a(w / t), a(h / t))); this.mAo.uniforms.uPx.value.set(1 / w, 1 / h); this.mEnde.uniforms.uPx.value.set(2 / w, 2 / h); this.mHell.uniforms.uPx.value.set(1 / w, 1 / h); },
  lauf(m, ziel) { this.q.material = m; bildner.setRenderTarget(ziel); bildner.render(this.sz, this.kam); },
  malen(szene, kamera) {
    if (!this.an) { bildner.setRenderTarget(null); bildner.render(szene, kamera); return; }
    bildner.setRenderTarget(this.ziel); bildner.render(szene, kamera); const auto = bildner.shadowMap.autoUpdate; bildner.shadowMap.autoUpdate = false; const u = this.mAo.uniforms, t = Math.tan(kamera.fov * Math.PI / 360); u.uNF.value.set(kamera.near, kamera.far); u.uF.value.set(t * kamera.aspect, t); this.lauf(this.mAo, this.ao);
    const B = this.b, weich = (von, zu, x, y) => { this.mWeich.uniforms.tB.value = von.texture; this.mWeich.uniforms.uR.value.set(x / zu.width, y / zu.height); this.lauf(this.mWeich, zu); }; this.mHell.uniforms.tB.value = this.ziel.texture; this.lauf(this.mHell, B[0]); weich(B[0], B[1], 1, 0); weich(B[1], B[0], 0, 1); weich(B[0], B[3], 1, 0); weich(B[3], B[2], 0, 1); weich(B[2], B[5], 1, 0); weich(B[5], B[4], 0, 1);
    const e = this.mEnde.uniforms; e.tL1.value = B[0].texture; e.tL2.value = B[2].texture; e.tL3.value = B[4].texture; this.lauf(this.mEnde, null); bildner.shadowMap.autoUpdate = auto;
  },
  /* klappt es auf diesem Gerät nicht, malt das Spiel einfach ohne diese Stufe weiter */
  pruefen() { try { const gl = bildner.getContext(); while (gl.getError()) ; bildner.setRenderTarget(this.ziel); const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE; bildner.setRenderTarget(null); if (!ok) { this.an = false; this.kaputt = true; } } catch (e) { this.an = false; this.kaputt = true; } },
};
