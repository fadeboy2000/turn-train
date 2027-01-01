// 小型 3D 引擎（WebGL 1）：用球、方塊、圓柱拼出玩具模型，合併後一次畫完，電視盒也跑得動
const GL3=(()=>{
const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));
// 矩陣（直行排列）
const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o};
// 位置、轉向（yaw、pitch、roll）、縮放
function mat(x,y,z,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx){const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
  return new Float32Array([(a*e+b*d*f)*sx,c*f*sx,(-b*e+a*d*f)*sx,0,(-a*f+b*d*e)*sy,c*e*sy,(b*f+a*d*e)*sy,0,b*c*sz,-d*sz,a*c*sz,0,x,y,z,1])}
const persp=(fy,as,n,f)=>{const t=1/Math.tan(fy/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0])};
// 剛體矩陣的反矩陣（鏡頭用）
const inv=m=>{const o=new Float32Array(16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[i*4+j]=m[j*4+i];for(let i=0;i<3;i++)o[12+i]=-(m[12]*m[i*4]+m[13]*m[i*4+1]+m[14]*m[i*4+2]);o[15]=1;return o};
// 積木：每個頂點存位置、法線、外框方向、顏色（第四個值 255 受光，0 自己發亮）
class Build{
  constructor(seg=10){this.p=[];this.n=[];this.e=[];this.c=[];this.i=[];this.seg=seg;this.lit=255}
  get size(){return this.p.length/3}
  vert(P,N,E,c){this.p.push(P[0],P[1],P[2]);this.n.push(N[0],N[1],N[2]);this.e.push(E[0],E[1],E[2]);this.c.push(c[0],c[1],c[2],c.length>3?c[3]:this.lit)}
  put(c,m,pts,idx){const b=this.size,C=hex(c);for(const[P,N,E]of pts){const q=(v,w)=>[0,1,2].map(r=>m[r]*v[0]+m[4+r]*v[1]+m[8+r]*v[2]+w*m[12+r]),u=v=>{const l=Math.hypot(...v)||1;return v.map(a=>a/l)};this.vert(q(P,1),u(q(N,0)),u(q(E||N,0)),C)}const V=i=>this.p.slice((b+i)*3,(b+i)*3+3);for(let q=0;q<idx.length;q+=3){const A=V(idx[q]),B=V(idx[q+1]),D=V(idx[q+2]),u=B.map((v,r)=>v-A[r]),w=D.map((v,r)=>v-A[r]),z=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];let s=0;for(let r=0;r<3;r++)for(const i of[0,1,2])s+=z[r]*this.n[(b+idx[q+i])*3+r];s<0?this.i.push(b+idx[q],b+idx[q+2],b+idx[q+1]):this.i.push(b+idx[q],b+idx[q+1],b+idx[q+2])}return this}
  S(c,x,y,z,rx,ry=rx,rz=rx,rot=[0,0,0]){const s=this.seg,h=Math.max(4,Math.round(s*.65)),pts=[],ix=[];for(let j=0;j<=h;j++)for(let i=0;i<=s;i++){const a=j/h*Math.PI,b=i/s*6.28319,d=[Math.sin(a)*Math.cos(b),Math.cos(a),Math.sin(a)*Math.sin(b)];pts.push([[d[0]*rx,d[1]*ry,d[2]*rz],[d[0]/rx,d[1]/ry,d[2]/rz]]);if(j<h&&i<s){const k=j*(s+1)+i;if(j)ix.push(k,k+1,k+s+1);if(j<h-1)ix.push(k+1,k+s+2,k+s+1)}}return this.put(c,mat(x,y,z,rot[1],rot[0],rot[2]),pts,ix)}
  B(c,x,y,z,w,h,d,rot=[0,0,0]){const pts=[],ix=[];[[0,1,2],[1,2,0],[2,0,1]].forEach(([a,b,k])=>{for(const s of[-1,1]){const o=pts.length;for(const[u,v]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const q=[0,0,0],n=[0,0,0];q[a]=s;q[b]=u*s;q[k]=v;n[a]=s;pts.push([[q[0]*w/2,q[1]*h/2,q[2]*d/2],n,q])}ix.push(o,o+1,o+2,o,o+2,o+3)}});return this.put(c,mat(x,y,z,rot[1],rot[0],rot[2]),pts,ix)}
  C(c,x,y,z,r0,r1,h,rot=[0,0,0],cap=1){const s=this.seg,pts=[],ix=[],k=(r0-r1)/h;for(let i=0;i<=s;i++){const a=i/s*6.28319,C=Math.cos(a),D=Math.sin(a);pts.push([[C*r0,0,D*r0],[C,k,D]],[[C*r1,h,D*r1],[C,k,D]]);if(i<s)ix.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
    if(cap)for(const[r,y2,n]of[[r0,0,-1],[r1,h,1]])if(r>0){const o=pts.length;pts.push([[0,y2,0],[0,n,0]]);for(let i=0;i<=s;i++){const a=i/s*6.28319;pts.push([[Math.cos(a)*r,y2,Math.sin(a)*r],[0,n,0],[Math.cos(a),n,Math.sin(a)]]);if(i<s)n>0?ix.push(o,o+i+2,o+i+1):ix.push(o,o+i+1,o+i+2)}}return this.put(c,mat(x,y,z,rot[1],rot[0],rot[2]),pts,ix)}
  T(c,x,y,z,R,r,rot=[0,0,0],arc=6.28319,sx=1){const s=Math.max(12,this.seg*2),k=6,pts=[],ix=[];for(let i=0;i<=s;i++)for(let j=0;j<=k;j++){const a=i/s*arc,b=j/k*6.28319,n=[Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)];pts.push([[(Math.cos(a)*R+n[0]*r)*sx,Math.sin(a)*R+n[1]*r,n[2]*r],n]);if(i<s&&j<k){const q=i*(k+1)+j;ix.push(q,q+k+1,q+1,q+1,q+k+1,q+k+2)}}return this.put(c,mat(x,y,z,rot[1],rot[0],rot[2]),pts,ix)}
  glow(f){const o=this.lit;this.lit=0;f(this);this.lit=o;return this}
  add(b,m){const o=this.size,g=(a,i,w)=>[0,1,2].map(r=>m[r]*a[i]+m[4+r]*a[i+1]+m[8+r]*a[i+2]+w*m[12+r]);for(let i=0;i<b.p.length;i+=3){this.p.push(...g(b.p,i,1));for(const k of['n','e']){const v=g(b[k],i,0),l=Math.hypot(...v)||1;this[k].push(v[0]/l,v[1]/l,v[2]/l)}}for(const q of b.c)this.c.push(q);for(const q of b.i)this.i.push(o+q);return this}
  data(){const n=this.size,a=new ArrayBuffer(n*24),f=new Float32Array(a),b=new Int8Array(a),u=new Uint8Array(a);for(let i=0;i<n;i++){f[i*6]=this.p[i*3];f[i*6+1]=this.p[i*3+1];f[i*6+2]=this.p[i*3+2];for(let k=0;k<3;k++){b[i*24+12+k]=this.n[i*3+k]*127;b[i*24+16+k]=this.e[i*3+k]*127}for(let k=0;k<4;k++)u[i*24+20+k]=this.c[i*4+k]}return{v:a,i:new Uint16Array(this.i)}}
}
const VS=`attribute vec3 p,n,e;attribute vec4 c;uniform mat4 VP,M;uniform vec3 eye,sun;uniform vec4 o;uniform vec2 fg;varying vec4 col;varying vec2 k;
void main(){vec4 w=M*vec4(p,1.);if(o.y>0.)w.y+=o.y*(sin(w.x*.21+o.z*1.7)+sin(w.z*.27+o.z*1.3));float d=distance(w.xyz,eye);if(o.x>0.)w.xyz+=normalize((M*vec4(e,0.)).xyz)*o.x*(.35+d*.055);
vec3 N=normalize((M*vec4(n,0.)).xyz);float l=.62+.3*max(dot(N,sun),0.)+.16*N.y;col=vec4(c.rgb*mix(1.12,l,c.a),c.a);k=vec2(clamp((d-fg.x)/(fg.y-fg.x),0.,1.),1.-abs(dot(N,normalize(eye-w.xyz))));gl_Position=VP*w;}`;
const FS=`precision mediump float;varying vec4 col;varying vec2 k;uniform vec3 fog;uniform vec4 fx;uniform vec4 ink;
void main(){vec3 c=col.rgb;c=mix(c,vec3(dot(c,vec3(.33,.5,.17)))*.8+.12,fx.x);c=mix(c,vec3(1.),fx.y);c=mix(c,ink.rgb,ink.a);float a=fx.z;if(fx.w>0.){a=.14+.75*k.y*k.y;c=mix(c,vec3(1.),k.y*.6);}gl_FragColor=vec4(mix(c,fog,k.x),a);}`;
const SV=`attribute vec2 p;varying vec2 q;void main(){q=p;gl_Position=vec4(p,.9999,1.);}`,SF=`precision mediump float;varying vec2 q;uniform vec3 a,b,c;uniform float h;void main(){float y=clamp((q.y-h)*.9,0.,1.);gl_FragColor=vec4(y<.4?mix(c,b,y/.4):mix(b,a,(y-.4)/.6),1.);}`;
const PV=`attribute vec4 p;attribute vec4 c;attribute float s;uniform mat4 VP;uniform float h;varying vec4 col;varying float sh;void main(){col=c;sh=s;gl_Position=VP*vec4(p.xyz,1.);gl_PointSize=min(140.,p.w*h/gl_Position.w);}`,
PF=`precision mediump float;varying vec4 col;varying float sh;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q),a=atan(q.x,-q.y),m=sh<.5?1.:sh<1.5?.74+.26*cos(a*5.):1.;if(r>m||sh>1.5&&r<.72)discard;gl_FragColor=col;}`;
const TV=`attribute vec4 p;uniform mat4 VP,M;varying vec2 q;void main(){q=p.zw;gl_Position=VP*M*vec4(p.xy,0.,1.);}`,TF=`precision mediump float;varying vec2 q;uniform sampler2D t;void main(){vec4 c=texture2D(t,q);if(c.a<.08)discard;gl_FragColor=c;}`;
function open(canvas){
  let g=null;for(const[n,a]of[['webgl',{alpha:false,antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false}],['webgl',{alpha:false,antialias:false}],['webgl'],['experimental-webgl']]){try{g=canvas.getContext(n,a)}catch(e){}if(g)break}if(!g)return null;
  const prog=(v,f,at)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){const q=g.createShader(t);g.shaderSource(q,s);g.compileShader(q);if(!g.getShaderParameter(q,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(q));g.attachShader(p,q)}at.forEach((a,i)=>g.bindAttribLocation(p,i,a));g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p)||'link');const u={};for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){const q=g.getActiveUniform(p,i);u[q.name]=g.getUniformLocation(p,q.name)}return{p,u}};
  const main=prog(VS,FS,['p','n','e','c']),sky=prog(SV,SF,['p']),pts=prog(PV,PF,['p','c','s']),tex=prog(TV,TF,['p']);
  const quad=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,quad);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);
  const card=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,card);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-.5,0,0,1,.5,0,1,1,-.5,1,0,0,.5,1,1,0]),g.STATIC_DRAW);
  const pb=g.createBuffer(),PD=new ArrayBuffer(24*900),PX=new Float32Array(PD),PC=new Uint8Array(PD);
  let cur=null,VP,env,calls=0,tris=0;const arr=n=>{for(let i=0;i<4;i++)i<n?g.enableVertexAttribArray(i):g.disableVertexAttribArray(i)};
  const use=(P,n)=>{if(cur!=P){cur=P;g.useProgram(P.p);arr(n);bound=null}};let bound=null;
  const api={g,canvas,
    mesh(b){const d=b.data?b.data():b,m={v:g.createBuffer(),i:g.createBuffer(),n:d.i.length};g.bindBuffer(g.ARRAY_BUFFER,m.v);g.bufferData(g.ARRAY_BUFFER,d.v,g.STATIC_DRAW);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,d.i,g.STATIC_DRAW);bound=null;return m},
    free(m){g.deleteBuffer(m.v);g.deleteBuffer(m.i);bound=null},
    begin(e){env=e;calls=tris=0;g.viewport(0,0,canvas.width,canvas.height);g.clear(g.DEPTH_BUFFER_BIT|g.COLOR_BUFFER_BIT);g.disable(g.BLEND);g.disable(g.CULL_FACE);g.disable(g.DEPTH_TEST);use(sky,1);g.bindBuffer(g.ARRAY_BUFFER,quad);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);g.uniform3fv(sky.u.a,e.sky[0]);g.uniform3fv(sky.u.b,e.sky[1]);g.uniform3fv(sky.u.c,e.fog);g.uniform1f(sky.u.h,e.hz);g.drawArrays(g.TRIANGLES,0,3);g.enable(g.DEPTH_TEST);g.enable(g.CULL_FACE)},
    view(vp,eye,fog){VP=vp;use(main,4);g.uniformMatrix4fv(main.u.VP,false,vp);g.uniform3fv(main.u.eye,eye);g.uniform3fv(main.u.sun,env.sun);g.uniform3fv(main.u.fog,env.fog);g.uniform2fv(main.u.fg,fog||env.range)},
    draw(m,M,o){o=o||{};use(main,4);if(bound!=m){bound=m;g.bindBuffer(g.ARRAY_BUFFER,m.v);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.i);g.vertexAttribPointer(0,3,g.FLOAT,false,24,0);g.vertexAttribPointer(1,3,g.BYTE,true,24,12);g.vertexAttribPointer(2,3,g.BYTE,true,24,16);g.vertexAttribPointer(3,4,g.UNSIGNED_BYTE,true,24,20)}
      g.uniformMatrix4fv(main.u.M,false,M);g.uniform4f(main.u.fx,o.gray||0,o.glow||0,o.alpha===undefined?1:o.alpha,o.bubble||0);
      const bl=o.alpha!==undefined||o.bubble;if(bl){g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false)}
      if(o.line){g.cullFace(g.FRONT);g.uniform4f(main.u.o,o.line,0,0,0);g.uniform4f(main.u.ink,.23,.16,.16,1);g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0);g.cullFace(g.BACK);calls++}
      g.uniform4f(main.u.o,0,o.wave||0,o.t||0,0);g.uniform4f(main.u.ink,...(o.ink||[0,0,0,0]));g.drawElements(g.TRIANGLES,m.n,g.UNSIGNED_SHORT,0);calls++;tris+=m.n/3;if(bl){g.disable(g.BLEND);g.depthMask(true)}},
    points(l){const n=Math.min(900,l.length);if(!n)return;for(let i=0;i<n;i++){const q=l[i];PX[i*6]=q.x;PX[i*6+1]=q.y;PX[i*6+2]=q.z;PX[i*6+3]=q.s;PC[i*24+16]=q.c[0];PC[i*24+17]=q.c[1];PC[i*24+18]=q.c[2];PC[i*24+19]=255*Math.max(0,Math.min(1,q.a));PX[i*6+5]=q.k||0}
      use(pts,3);g.bindBuffer(g.ARRAY_BUFFER,pb);g.bufferData(g.ARRAY_BUFFER,new Uint8Array(PD,0,n*24),g.DYNAMIC_DRAW);g.vertexAttribPointer(0,4,g.FLOAT,false,24,0);g.vertexAttribPointer(1,4,g.UNSIGNED_BYTE,true,24,16);g.vertexAttribPointer(2,1,g.FLOAT,false,24,20);g.uniformMatrix4fv(pts.u.VP,false,VP);g.uniform1f(pts.u.h,canvas.height);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthMask(false);g.drawArrays(g.POINTS,0,n);g.depthMask(true);g.disable(g.BLEND);calls++},
    texture(src){const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,src);for(const[a,b]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,a,b);return t},
    card(t,M){use(tex,1);g.bindBuffer(g.ARRAY_BUFFER,card);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0);g.bindTexture(g.TEXTURE_2D,t);g.uniformMatrix4fv(tex.u.VP,false,VP);g.uniformMatrix4fv(tex.u.M,false,M);g.disable(g.CULL_FACE);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.drawArrays(g.TRIANGLE_STRIP,0,4);g.disable(g.BLEND);g.enable(g.CULL_FACE);calls++},
    near(){g.clear(g.DEPTH_BUFFER_BIT)},get stat(){return{calls,tris}}};
  return api}
return{hex,mul,mat,persp,inv,Build,open}
})();
