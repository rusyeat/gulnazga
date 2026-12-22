// Әр «Ия» сайын өсіп, соңында толық ашылатын гүл (WebGL2, кітапханасыз)
window.Flower = (() => {
  const canvas = document.getElementById("flower");
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl) return { stage() {} };
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const VS = `#version 300 es
  precision highp float;
  layout(location=0) in vec2 a_g;      // u: 0..1, s: -1..1
  layout(location=1) in vec4 a_i;      // түрі, k, азимут, тұқым
  uniform float u_t,u_grow,u_bloom,u_aspect,u_dist,u_ty,u_off,u_fall;
  out vec3 v_n; out vec3 v_p; out vec2 v_g; flat out vec4 v_i;
  const float H=3.1;
  mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 stem(float h){float w=.05*sin(u_t*.7)*h/H;return vec3(.16*sin(h*1.05)+w,h,.0);}
  float sst(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}

  vec3 petal(vec2 g,float k,float az,float sd,bool sepal){
    float u=sin(clamp(g.x,0.,1.)*1.5708),s=g.y;
    float b=sst(.0,1.,clamp(u_bloom*1.5-(1.-k)*.5,0.,1.));
    float len=mix(.62,1.18,k)*(.94+.12*fract(sd*7.3));
    float wid=mix(.34,.62,k);
    if(sepal){len=.72;wid=.17;b=u_bloom;}
    float r=.03+.05*k,y=0.,st=u/12.;
    for(int i=0;i<12;i++){
      float q=(float(i)+.5)*st;
      float cl=1.05-1.25*sst(0.,.55,q)-.12*q;
      float op=mix(.75,1.72,k)-mix(.95,.95,k)*sst(0.,.62,q)+mix(.12,1.0,k*k)*sst(.62,1.,q);
      if(sepal){cl=1.15-1.2*sst(0.,.5,q);op=1.9+.5*q;}
      float th=mix(cl,op,b)+.07*sin(sd*40.);
      r+=sin(th)*len*st; y+=cos(th)*len*st;
    }
    r=max(r,.012);
    float w=sepal?wid*sqrt(u+.02)*(1.-u*u):wid*pow(u+.01,.55)*sqrt(max(0.,1.-pow(u,5.)));
    float e=s*s;
    float ruf=(sin(s*5.+sd*60.)*.6+sin(s*11.+sd*31.)*.4)*.045*u*u*u*b*(.4+k);
    if(!sepal){r+=ruf-e*.05*b*u; y+=ruf*.8+e*.07*b*u-.05*(1.-abs(s))*sst(.8,1.,u)*b*-.6;}
    float ph=az+s*w/(r+.10);
    return vec3(r*cos(ph),y,r*sin(ph));
  }
  vec3 place(vec2 g){
    float ty=a_i.x,k=a_i.y,az=a_i.z,sd=a_i.w;
    float top=max(u_grow,.001)*H;
    if(ty<.5||ty>3.5&&ty<4.5){                      // күлте, тостағанша
      float sc=mix(.0,1.,sst(.2,.62,u_grow))*mix(.62,1.,u_bloom);
      vec3 p=petal(g,k,az,sd,ty>3.5);
      p.y-=.04; p*=sc;
      p.xz=rot(calmspin())*p.xz;
      p.yz=rot(mix(.18,.78,u_bloom))*p.yz;
      p.xy=rot(-.10+.03*sin(u_t*.7))*p.xy;
      return p+stem(top);
    }
    if(ty<1.5){                                     // жапырақ
      float h=k*H, gr=sst(k,k+.28,u_grow)*(k<.1?.5:1.);
      float u=g.x,L=1.15*gr,w=.23*gr*pow(sin(3.14159*pow(u,.72)),.9);
      float r=u*L,yy=L*(.62*u-.55*u*u)+.03*sin(u_t*.9+sd*9.)*u;
      vec3 p=vec3(r,yy+abs(g.y)*w*.45+.012*sin(u*26.)*abs(g.y),g.y*w);
      p.xz=rot(az)*p.xz;
      return p+stem(min(h,top));
    }
    if(ty<2.5){                                     // сабақ
      float h=g.x*top,a=g.y*3.14159,r=mix(.036,.046,1.-g.x)*sst(0.,.15,u_grow);
      return stem(h)+vec3(cos(a)*r,0.,sin(a)*r);
    }
    // ұшқан күлте
    float T=u_t*(.05+.03*fract(sd*5.))+sd,c=fract(T);
    vec3 p=vec3((g.x-.5)*.26,.0,g.y*.10*sqrt(max(0.,1.-pow(abs(g.x*2.-1.),3.))));
    p.y=.9*(p.x*p.x)+2.*p.z*p.z;
    p.xy=rot(u_t*(.6+k)+sd*20.)*p.xy; p.yz=rot(u_t*.7+sd*11.)*p.yz;
    p*=u_fall;
    return p+vec3((k-.5)*4.6+.35*sin(u_t*.8+sd*30.),u_ty+2.6-c*5.6,sin(sd*50.)*1.1);
  }
  `.replace("calmspin()", calm ? ".4" : "u_t*.07") + `
  void main(){
    vec3 p=place(a_g);
    float e=.012;
    float du=a_g.x>.9?-e:e, ds=a_g.y>.9?-e:e;
    vec3 a=(place(a_g+vec2(du,0.))-p)/du,b=(place(a_g+vec2(0.,ds))-p)/ds;
    v_n=cross(a,b); v_p=p; v_g=a_g; v_i=a_i;
    vec3 q=p-vec3(.08,u_ty,u_dist);
    float f=2.6;
    gl_Position=vec4(q.x*f/u_aspect,q.y*f+u_off*-q.z,(-q.z-.5)/19.5*2.*-q.z+q.z,-q.z);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 v_n; in vec3 v_p; in vec2 v_g; flat in vec4 v_i;
  uniform float u_dist,u_ty,u_bloom,u_fall;
  out vec4 o;
  void main(){
    vec3 V=normalize(vec3(.08,u_ty,u_dist)-v_p);
    vec3 N=normalize(v_n+vec3(1e-6)); if(dot(N,V)<0.)N=-N;
    vec3 L=normalize(vec3(-.45,.8,.6));
    float d=dot(N,L),wrap=clamp(d*.6+.4,0.,1.),back=clamp(-d,0.,1.);
    float rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
    float ty=v_i.x,u=v_g.x,s=v_g.y; vec3 c;
    if(ty<.5||ty>4.6){
      float k=ty<.5?v_i.y:.8;
      vec3 deep=vec3(.60,.05,.13),mid=vec3(.96,.30,.31),tip=vec3(1.,.72,.63);
      if(ty<.5)u=sin(u*1.5708);
      float g=smoothstep(.1,1.,u);
      c=mix(deep,mid,smoothstep(0.,.62,g)); c=mix(c,tip,smoothstep(.5,1.,g)*mix(.35,.85,k));
      c*=1.-.07*pow(.5+.5*sin(s*34.+u*5.),3.)*(1.-u*.5);
      float ao=mix(.34,1.,smoothstep(.05,.85,u))*mix(.72,1.,k);
      c=c*mix(vec3(.50,.13,.20),vec3(1.12),wrap*ao)+c*back*vec3(.5,.18,.16)+vec3(1.,.72,.62)*rim*.22*u;
    }else{
      vec3 lo=vec3(.07,.25,.17),hi=vec3(.36,.62,.36);
      c=mix(lo,hi,wrap*.85);
      if(ty<1.5){c*=1.-.35*exp(-abs(s)*22.);c*=.93+.07*sin((abs(s)*1.4-u)*46.);}
      c+=vec3(.5,.75,.55)*rim*.18;
    }
    o=vec4(pow(c,vec3(.92)),1.);
  }`;
  const prog = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
    const sh = gl.createShader(t); gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(sh));
    gl.attachShader(prog, sh);
  }
  gl.linkProgram(prog); gl.useProgram(prog);

  const NU = 30, NS = 20, verts = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NS; j++) verts.push(i / NU, j / NS * 2 - 1);
  for (let i = 0; i < NU; i++) for (let j = 0; j < NS; j++) {
    const a = i * (NS + 1) + j, b = a + NS + 1; idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const inst = [], rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  const N = 40;
  for (let i = 0; i < N; i++) inst.push(0, i / (N - 1), i * 2.39996 + rnd(i) * .3, rnd(i + 9));
  for (let i = 0; i < 5; i++) inst.push(4, 1, i * 1.2566 + .3, rnd(i + 70));
  inst.push(1, .05, .1, .4, 1, .09, 3.0, .7);
  inst.push(1, .20, .35, .2, 1, .36, 2.75, .6, 1, .55, -.45, .9);
  inst.push(2, 0, 0, 0);
  if (!calm) for (let i = 0; i < 16; i++) inst.push(5, rnd(i + 200), 0, rnd(i + 300));
  const buf = (target, data) => { gl.bindBuffer(target, gl.createBuffer()); gl.bufferData(target, data, gl.STATIC_DRAW); };
  buf(gl.ARRAY_BUFFER, new Float32Array(verts));
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  buf(gl.ARRAY_BUFFER, new Float32Array(inst));
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(1, 1);
  buf(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx));
  gl.enable(gl.DEPTH_TEST);

  const loc = {}; for (const n of ["t", "grow", "bloom", "aspect", "dist", "ty", "off", "fall"]) loc[n] = gl.getUniformLocation(prog, "u_" + n);
  // әр кезең: сабақ, ашылу, камера қашықтығы, көздеу биіктігі, экрандағы ығысу, ұшқан күлте
  const S = [
    { grow: .3, bloom: 0,   dist: 9,   ty: 1.7, off: -.46, fall: 0 },
    { grow: .5,  bloom: 0,   dist: 9,   ty: 1.7, off: -.46, fall: 0 },
    { grow: .78, bloom: .12, dist: 9,   ty: 1.7, off: -.46, fall: 0 },
    { grow: .86, bloom: .34, dist: 8.6, ty: 1.8, off: -.44, fall: 0 },
    { grow: 1,   bloom: 1,   dist: 6.6, ty: 3.2, off: .26,  fall: 1 }
  ];
  const cur = { ...S[0], grow: 0 }; let goal = S[0], last = 0, time = 0, slow = 1.1;
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; time += calm ? 0 : dt;
    for (const k in cur) cur[k] += (goal[k] - cur[k]) * (calm ? 1 : 1 - Math.exp(-dt * (k === "bloom" ? slow * .6 : slow)));
    const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(loc.t, time + 3); gl.uniform1f(loc.aspect, w / h);
    for (const k in cur) gl.uniform1f(loc[k], cur[k]);
    gl.drawElementsInstanced(gl.TRIANGLES, idx.length, gl.UNSIGNED_SHORT, 0, inst.length / 4);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { stage(i) { goal = S[i]; } };
})();
