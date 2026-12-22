// Нүктелерден құралған жарқыраған лалагүлдер. Әр «Ия» сайын өсіп, соңында ашылады (WebGL2, кітапханасыз)
window.Flower = (() => {
  const canvas = document.getElementById("flower");
  const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
  if (!gl) return { stage() {} };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HEAD = `#version 300 es
  precision highp float;
  float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
  float h1(float n){return fract(sin(n*127.1)*43758.5453);}
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<4;i++){r+=a*vn(p);p=p*2.03+7.1;a*=.5;}return r;}
  `;
  const VS = HEAD + `
  layout(location=0) in vec2 a_g;
  layout(location=1) in vec4 a_i;   // түрі, гүл/сабақ нөмірі, бұрыш, тұқым
  layout(location=2) in vec4 a_j;   // түріне қарай параметрлер
  uniform float u_t,u_grow,u_bloom,u_base;
  uniform vec2 u_px;                // бірлік -> clip
  out vec3 v_n; out vec3 v_p; out vec2 v_g; flat out vec4 v_i;

  vec3 stem(float i,float h){
    vec3 a=vec3(.06+.05*(i-1.)*(i>1.5?1.:-1.),-.25,0.),b,c;
    if(i<.5){b=vec3(.02,.95,-.1);c=vec3(.08,1.93,-.15);}
    else if(i<1.5){b=vec3(.02,.62,.1);c=vec3(-.40,1.02,.35);}
    else{b=vec3(.14,.35,.05);c=vec3(.40,.80,.15);}
    vec3 p=mix(mix(a,b,h),mix(b,c,h),h);
    p.x+=.022*sin(u_t*.6+i*1.7)*h*h; return p;
  }
  float front(float i){return max(.02,clamp(u_grow*1.25-(i<.5?0.:.12+.1*(i-1.)),0.,1.));}
  float bloomOf(float i){return i>1.5?.05*u_bloom:clamp(u_bloom*1.2-(i<.5?0.:.2),0.,1.);}
  vec3 facing(float i,float b){
    vec3 up=i<.5?vec3(.05,1.,.12):i<1.5?vec3(-.45,1.,.25):vec3(.42,1.,.12);
    vec3 op=i<.5?vec3(.06,.66,.76):vec3(-.30,.42,.86);
    return normalize(mix(up,op,sst(0.,.8,b)));
  }
  vec3 orient(vec3 p,vec3 n){
    vec3 x=normalize(cross(n,vec3(0.,0.,1.)+vec3(0.,.001,0.))),z=cross(x,n);
    return x*p.x+n*p.y+z*p.z;
  }
  vec3 place(vec2 g){
    float ty=a_i.x,id=a_i.y,az=a_i.z,sd=a_i.w,u=g.x,s=g.y,PI=3.14159;
    if(ty<1.5){                                    // 0 күлте, 1 аталық
      float f=front(id),b=bloomOf(id);
      float sc=mix(.16,1.,sst(.35,1.,f))*(id<.5?1.:id<1.5?.94:.98);
      vec3 p; float r=.035,y=0.,k=a_j.x,st=u/14.;
      if(ty<.5){
        u=sin(clamp(u,0.,1.)*1.5708); st=u/14.;
        float len=mix(.90,.86,k);
        for(int i=0;i<14;i++){
          float q=(float(i)+.5)*st;
          float cl=.36-.62*sst(.1,1.,q);
          float op=.30+.50*sst(.1,.5,q)+1.15*sst(.42,1.,q)+.10*sin(sd*40.)-.12*k;
          float th=mix(cl,op,b); r+=sin(th)*len*st; y+=cos(th)*len*st;
        }
        float W=mix(.19,.285,k)*mix(.62,1.,b);
        float w=W*pow(max(sin(PI*pow(u*.94+.06,.88)),0.),.8)+.012*(1.-u);
        float e=s*s;
        y+=e*.07*b*sst(.1,.5,u)+.022*sin(u*15.+sd*30.+sign(s)*1.3)*e*b*u;
        float R=max(r,.03)+mix(.02,.22,b);
        float ph=s*w/R;
        p=vec3((r+R*(cos(ph)-1.))*1.,y,R*sin(ph));
        r=1.;
      }else{
        float L=(a_j.x>.5?.66:.55)*mix(.5,1.,b),sp=a_j.x>.5?.05:.30+.08*sin(sd*30.);
        float x=L*u*(sp*.7+sp*u*.9)*b; y=L*u*(1.-.12*u);
        float an=sst(.86,.89,u)*(1.-sst(.985,1.,u));
        float rad=a_j.x>.5?.016+.018*an:.010+.020*an;
        rad*=1.-sst(.985,1.,u);
        float a=s*PI; p=vec3(x+cos(a)*rad,y,sin(a)*rad);
      }
      float c=cos(az),q=sin(az); p=vec3(c*p.x-q*p.z,p.y,q*p.x+c*p.z);
      return stem(id,f)+orient(p*sc,facing(id,b));
    }
    if(ty<2.5){                                    // сабақ
      float f=front(id),h=u*f; vec3 c=stem(id,h),d=stem(id,min(h+.02,1.02))-c;
      vec2 n=normalize(vec2(-d.y,d.x)); float a=s*PI,r=mix(.042,.026,h)*sst(0.,.2,f);
      return c+vec3(n*cos(a)*r,sin(a)*r);
    }
    if(ty<3.5){                                    // жапырақ
      float h=a_j.x,gr=sst(h,h+.4,front(id)),L=a_j.y*gr;
      vec3 b=stem(id,h); float ang=az-a_j.z*u*u+.03*sin(u_t*.7+sd*20.)*u;
      vec2 d=vec2(cos(ang),sin(ang)),n=vec2(-d.y,d.x);
      float w=.075*gr*pow(max(sin(PI*pow(u*.95+.05,.7)),0.),.9);
      return b+vec3(d*L*u+n*s*w,.10*u+abs(s)*w*.8+.05);
    }
    // жіңішке талшық
    float f=sst(.05+.3*sd,.6+.4*sd,u_grow),L=a_j.y*f,ang=az-a_j.z*u;
    vec2 d=vec2(cos(ang),sin(ang)); float r=.0065*(1.-.6*u)*sst(0.,.1,f);
    return vec3(.06+a_j.x,-.2,-.2)+vec3(d*L*u+vec2(-d.y,d.x)*s*r+vec2(.02*sin(u*9.+sd*40.+u_t*.5)*u,0.),0.);
  }
  void main(){
    vec3 p=place(a_g); float e=.012,du=a_g.x>.9?-e:e,ds=a_g.y>.9?-e:e;
    v_n=cross((place(a_g+vec2(du,0.))-p)/du,(place(a_g+vec2(0.,ds))-p)/ds);
    v_p=p; v_g=a_g; v_i=a_i;
    float w=1.-p.z*.10;
    gl_Position=vec4(p.x*u_px.x,p.y*u_px.y+u_base*w,-p.z*.4*w,w);
  }`;
  const FS = HEAD + `
  in vec3 v_n; in vec3 v_p; in vec2 v_g; flat in vec4 v_i;
  uniform float u_t,u_bloom; out vec4 o;
  void main(){
    vec3 N=normalize(v_n+vec3(1e-6)); if(N.z<0.)N=-N;
    float d=clamp(dot(N,normalize(vec3(-.35,.65,.65)))*.6+.4,0.,1.),rim=pow(1.-N.z,2.5);
    float ty=v_i.x,u=v_g.x,s=abs(v_g.y); vec3 c;
    if(ty<.5){
      u=sin(u*1.5708);
      float vein=.5+.5*sin(v_g.y*22.+sin(u*7.+v_i.w*9.)*.8),n=fbm(vec2(u*6.+v_i.w*30.,v_g.y*3.));
      vec3 body=mix(vec3(.36,.05,.22),vec3(.82,.30,.57),d*(.45+.75*n));
      body*=.80+.28*vein;
      float open=v_i.y>1.5?.0:sst(.15,.7,u_bloom);
      float throat=(1.-sst(.16,.52,u+.12*s))*open;
      body=mix(body,vec3(.93,.90,.84)*(.55+.5*d),throat*.92);
      if(open<.9)body=mix(body,vec3(.42,.52,.28)*(.4+.7*d),(1.-sst(.0,.35,u))*(1.-open)*.8);
      body+=vec3(.45,.25,.38)*exp(-s*13.)*(1.-u)*.6;
      float edge=max(sst(.78,.97,s),sst(.955,1.,u));
      c=mix(body,vec3(1.,.84,.94),edge*.92)+vec3(.55,.2,.42)*rim*.35;
    }else if(ty<1.5){
      c=mix(vec3(.72,.80,.58),vec3(.95,.95,.82),d);
      c=mix(c,vec3(.95,.47,.14)*(.6+.6*d),sst(.855,.88,u)*step(v_i.w,.9));
    }else if(ty<3.5){
      float y=sst(1.5,-.1,v_p.y);
      c=mix(vec3(.16,.34,.17),vec3(.46,.66,.38),d);
      c=mix(c,vec3(.80,.86,.58)*(.5+.6*d),y*(ty<2.5?.85:.35));
      if(ty>2.5){c*=.72+.28*sst(.0,.14,s);c+=vec3(.42,.55,.36)*sst(.72,.98,s)*.7;}
      c+=vec3(.4,.5,.3)*rim*.3;
    }else c=mix(vec3(.40,.50,.28),vec3(.30,.12,.22),u)*.85*(1.-u*.6);
    o=vec4(c,1.);
  }`;
  const QUAD = `#version 300 es
  void main(){gl_Position=vec4(vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.),.999,1.);}`;
  const SMOKE = HEAD + `
  uniform vec2 u_res; uniform float u_t,u_smoke,u_mid; out vec4 o;
  void main(){
    vec2 p=(gl_FragCoord.xy-vec2(.5,u_mid)*u_res)/min(u_res.x*1.15,u_res.y*.7);
    vec2 q=p*vec2(2.5,1.7)+vec2(0.,-u_t*.055);
    vec2 w=vec2(fbm(q+u_t*.03),fbm(q+vec2(5.2,1.3)-u_t*.02));
    float n=fbm(q+2.6*w);
    float veil=sst(.42,.72,n)*.42,line=exp(-pow((n-.50)/.016,2.))*.55+exp(-pow((n-.62)/.012,2.))*.35;
    float m=1.-sst(.25,.82,length(p*vec2(1.,.82)));
    vec3 c=(vec3(.46,.15,.32)*veil+vec3(.62,.30,.48)*line)*m*u_smoke*1.55;
    o=vec4(vec3(.012,.004,.010)+c,1.);
  }`;
  const POST = HEAD + `
  uniform sampler2D u_tex; uniform vec2 u_res,u_cells; uniform float u_t,u_spark,u_mid; out vec4 o;
  void main(){
    vec2 uv=gl_FragCoord.xy/u_res,g=uv*u_cells,id=floor(g),f=fract(g)-.5;
    vec3 c=textureLod(u_tex,(id+.5)/u_cells,0.).rgb;
    float l=max(c.r,max(c.g,c.b));
    // әр ұяшық бір алмас: жарық болған сайын үлкенірек
    float tw=h2(id),z=.5+.5*sin(u_t*(1.+2.*tw)+tw*60.);
    float r=mix(.24,.52,sqrt(clamp(l,0.,1.))),d=length(f*vec2(1.,1.12));
    float m=1.-smoothstep(r-.13,r+.05,d);
    vec3 col=c*m*(1.12+.35*(tw-.5));
    col+=vec3(1.,.86,.95)*m*step(.955,tw)*pow(z,6.)*smoothstep(.22,.6,l)*.8;
    col+=c*exp(-dot(f+vec2(.12,-.12),f+vec2(.12,-.12))*34.)*.35;
    vec3 gl=vec3(0.); vec2 px=1./u_cells;
    for(int i=0;i<8;i++){float a=float(i)*.7854+.3;vec2 v=vec2(cos(a),sin(a));
      gl+=textureLod(u_tex,uv+v*px*2.2,2.).rgb*.55+textureLod(u_tex,uv+v*px*6.5,3.5).rgb*.45;}
    gl/=8.; col+=gl*gl*1.15+gl*.10;
    // төрт қырлы ұшқындар
    for(int i=0;i<16;i++){float n=float(i)+1.;
      vec2 q=vec2(.06+.88*h1(n),u_mid+(h1(n+40.)-.5)*.62);
      vec2 e=(uv-q)*u_res/u_res.y*844.; if(abs(e.x)>13.||abs(e.y)>13.)continue;
      float b=pow(.5+.5*sin(u_t*(.7+h1(n+9.))+n*2.4),5.),R=5.+6.*h1(n+70.);
      vec2 t=abs(e); float st=exp(-t.x*1.5)*max(0.,1.-t.y/R)+exp(-t.y*1.5)*max(0.,1.-t.x/R)+exp(-dot(e,e)*.18)*.5;
      col+=vec3(1.,.9,.96)*st*b*u_spark;}
    o=vec4(col,1.);
  }`;
  const make = (v, f) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    }
    gl.linkProgram(p);
    const cache = {};
    return { p, u: n => cache[n] ??= gl.getUniformLocation(p, "u_" + n) };
  };
  const plant = make(VS, FS), smoke = make(QUAD, SMOKE), post = make(QUAD, POST);

  const NU = 26, NS = 14, verts = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NS; j++) verts.push(i / NU, j / NS * 2 - 1);
  for (let i = 0; i < NU; i++) for (let j = 0; j < NS; j++) {
    const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const rnd = n => { const x = Math.sin(n * 91.7) * 43758.5453; return x - Math.floor(x); };
  const inst = [], add = (...a) => inst.push(...a, ...Array(8 - a.length).fill(0));
  for (let h = 0; h < 3; h++) {
    for (let i = 0; i < 6; i++) add(0, h, i * Math.PI / 3 + .35 + h * .4, rnd(h * 7 + i), i % 2);
    if (h < 2) { for (let i = 0; i < 6; i++) add(1, h, i * Math.PI / 3 + .1 + h, rnd(h * 9 + i + 50) * .85); add(1, h, 0, .95, 1); }
    add(2, h, 0, 0);
  }
  //       сабақ бұрыш  тұқым  биіктік ұзындық иілу
  add(3, 0, .55, .1, .74, .78, .25); add(3, 0, 2.75, .3, .34, .72, -.35); add(3, 2, .95, .5, .34, .80, .5);
  add(3, 1, 2.5, .7, .26, .74, -.55); add(3, 2, .45, .9, .18, .72, .3); add(3, 0, 2.2, .6, .5, .5, -.4);
  for (let i = 0; i < 34; i++) {
    const a = (rnd(i + 200) - .5) * 1.7;
    add(4, 0, Math.PI / 2 - a, rnd(i + 300), a * .06, .8 + 1.1 * rnd(i + 400), a * .7 + (rnd(i + 500) - .5) * .5);
  }
  const vao = gl.createVertexArray(), empty = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const buf = (t, d) => { gl.bindBuffer(t, gl.createBuffer()); gl.bufferData(t, d, gl.STATIC_DRAW); };
  buf(gl.ARRAY_BUFFER, new Float32Array(verts)); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  buf(gl.ARRAY_BUFFER, new Float32Array(inst));
  for (const l of [1, 2]) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, (l - 1) * 16); gl.vertexAttribDivisor(l, 1); }
  buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx));

  const tex = gl.createTexture(), out = gl.createFramebuffer(), ms = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer();
  let W = 0, H = 0, fw = 0, fh = 0, cw = 0, ch = 0;
  function resize(w, h, cssW, cssH) {
    canvas.width = W = w; canvas.height = H = h;
    const cell = Math.max(3, Math.min(4, cssW / 125));
    cw = Math.round(cssW / cell); ch = Math.round(cssH / cell); fw = cw * 2; fh = ch * 2;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, fw, fh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, out);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    gl.bindFramebuffer(gl.FRAMEBUFFER, ms);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.RGBA8, fw, fh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc);
    gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, fw, fh);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd);
  }

  // base: гүл түбінің экрандағы орны (0 — төменгі шет), mid: түтін ортасы
  const S = [
    { grow: .34, bloom: 0,   base: .02, mid: .30, smoke: .35, spark: .25, size: .17 },
    { grow: .66, bloom: 0,   base: .02, mid: .30, smoke: .45, spark: .35, size: .17 },
    { grow: 1,   bloom: .06, base: .02, mid: .32, smoke: .55, spark: .5, size: .17 },
    { grow: 1,   bloom: .3,  base: .02, mid: .34, smoke: .7,  spark: .7, size: .17 },
    { grow: 1,   bloom: 1,   base: .33, mid: .64, smoke: 1,   spark: 1, size: .205 }
  ];
  const cur = { ...S[0], grow: 0, smoke: 0, spark: 0 }; let goal = S[0], last = 0, time = 0;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!calm) time += dt;
    for (const k in cur) cur[k] += (goal[k] - cur[k]) * (calm ? 1 : 1 - Math.exp(-dt * (k === "bloom" ? .65 : 1.1)));
    const dpr = Math.min(devicePixelRatio || 1, 2), cssW = canvas.clientWidth, cssH = canvas.clientHeight;
    const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (w !== W || h !== H) resize(w, h, cssW, cssH);
    const t = time + 5, unit = Math.min(cssW / 2.45, cssH * cur.size);

    gl.bindFramebuffer(gl.FRAMEBUFFER, ms); gl.viewport(0, 0, fw, fh);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty); gl.useProgram(smoke.p);
    gl.uniform2f(smoke.u("res"), fw, fh); gl.uniform1f(smoke.u("t"), t);
    gl.uniform1f(smoke.u("smoke"), cur.smoke); gl.uniform1f(smoke.u("mid"), cur.mid);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(vao); gl.useProgram(plant.p);
    gl.uniform1f(plant.u("t"), t); gl.uniform1f(plant.u("grow"), cur.grow); gl.uniform1f(plant.u("bloom"), cur.bloom);
    gl.uniform2f(plant.u("px"), 2 * unit / cssW, 2 * unit / cssH); gl.uniform1f(plant.u("base"), cur.base * 2 - 1);
    gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, inst.length / 8);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, ms); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, out);
    gl.blitFramebuffer(0, 0, fw, fh, 0, 0, fw, fh, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(empty); gl.useProgram(post.p);
    gl.uniform2f(post.u("res"), w, h); gl.uniform2f(post.u("cells"), cw, ch); gl.uniform1f(post.u("t"), t);
    gl.uniform1f(post.u("spark"), cur.spark); gl.uniform1f(post.u("mid"), cur.mid);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { stage(i) { goal = S[i]; } };
})();
