// 3D 冒險：坐在載具裡往前開，發射泡泡把灰灰的朋友變回彩色。沒有失敗，也不打生物
const Ride3D=(()=>{
const{hex,mul,mat,persp,inv}=GL3,R=Math.random,clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[R()*a.length|0];
// 每種載具的世界：高度 alt、眼睛 eye、會遇到的朋友（模型、聲音與字取自 Art）、景物、要撿的東西
const WORLD={
train:{alt:0,eye:2.9,hill:1,pals:['cow','sheep','pig','hen','dog','frog'],near:['fence','flower','hay','flower'],far:['tree','barn','tree','mill','hay'],find:'fchick',way:'rail',arch:['#8d6a52','#ffe27a'],tone:'triangle'},
bus:{alt:0,eye:3,hill:.35,pals:['cat','dog','car','robot','hen'],near:['lamp','tree','flower','lamp'],far:['tower','shop','block','tower','tree'],find:'floon',way:'road',arch:['#4c5f91','#ffe27a'],tone:'square'},
boat:{alt:0,eye:2.8,hill:0,wave:.34,pals:['whale','turtle','octopus','fish','crab','dolphin'],near:['buoy','rock','buoy'],far:['palm','light','rock','palm'],find:'fstarfish',way:'foam',arch:['#2f8fbe','#d8f3fc'],tone:'sine'},
plane:{alt:13,eye:1.4,hill:.8,float:1,pals:['csheep','dragon','mini','owl','hen'],near:['puff','puff'],far:['isle','puff','bow','puff'],find:'fpaper',way:'dots',arch:['#ffffff','#fff6d0'],tone:'triangle'},
balloon:{alt:9,eye:1.5,hill:1.1,float:.6,pals:['bear','fox','owl','hedgehog','rabbit','frog'],near:['pine','mush','log','pine'],far:['pine','tree','pine','pine'],find:'facorn',way:'dots',arch:['#4d8a55','#ffe9a0'],tone:'sine'},
rocket:{alt:12,eye:1.3,hill:.7,float:1,pals:['alien','ufo','robot','planet','rabbit'],near:['aster','gem'],far:['aster','saturn','gem','aster'],find:'fstar',way:'glow',arch:['#6b4fc0','#9ff0ff'],tone:'sine'}};
const CARS=new Set(['car']),DIST=150,CH=24,V0=12;
let host,o={},cv,G=null,lay,ret,mir,ok=false,dead=false,why='',on=false,auto=false,paused=false,show=false,W=WORLD.train,vk='train',seed=1,driver=0,rng,
  s=0,v=0,lane=0,lat=0,roll=0,t=0,tl=0,cool=0,kick=0,chunks=new Map(),objs=[],shots=[],bits=[],lock=null,bias=0,saved=0,total=0,power=0,boss=null,bossAt=45,noteAt=30,talking=0,stop_=null,mesh={},P,VP,PV,env=null,envT=0,q=1,frames=0,ft=0,fps=0,slowN=0,lastTalk=-99,dist=0,line=1,tex={},first=0;
const sizeQ=[[1280,720],[960,540],[720,405],[544,306]];
// ---- 路線：方向慢慢左右彎，地面有高低
let A=[],ph=[0,0,0,0];
const yawAt=d=>.5*Math.sin(d/64+ph[0])+.22*Math.sin(d/29+ph[1])-.5*Math.sin(ph[0])-.22*Math.sin(ph[1]);
const ground=d=>W.hill*(3.2*Math.sin(d/52+ph[2])+1.5*Math.sin(d/21+ph[3]));
function track(d){const i=Math.max(0,d/2)|0;while(A.length<=i+1){const n=A.length,p=A[n-1]||[0,0],y=yawAt(n*2);A.push(n?[p[0]-Math.sin(y)*2,p[1]-Math.cos(y)*2]:[0,0])}const f=Math.max(0,d/2)-i,a=A[i],b=A[i+1];return{x:lerp(a[0],b[0],f),z:lerp(a[1],b[1],f),yaw:yawAt(d),y:ground(d)}}
const at=(d,u,h=0)=>{const p=track(d);return[p.x+Math.cos(p.yaw)*u,p.y+h,p.z-Math.sin(p.yaw)*u]};
const rough=(d,u)=>{const k=clamp((Math.abs(u)-6)/16,0,1);return W.wave?0:k*(2.4*Math.sin(d/11+u*.13)+1.8*Math.sin(u/7+d/37)+Math.abs(u)*.05*W.hill)};
const getMesh=n=>mesh[n]||(mesh[n]=G.mesh(Toys.make(n,W.arch)));
// ---- 顏色跟著真實時間與天氣（沿用 2D 天空算好的顏色）
function look(){const c=getComputedStyle(host.closest('[data-sky]')||host.querySelector('svg')||host),g=(k,d)=>{const q=c.getPropertyValue(k).trim();return/^#[0-9a-f]{6}$/i.test(q)?q:d},f=x=>hex(x).map(a=>a/255),s0=g('--s0','#3b95dc'),s1=g('--s1','#8acbf0'),s2=g('--s2','#e6f5f2');
  const L=f(s0).reduce((a,b)=>a+b)/3,sp=vk=='rocket';return{s0,sky:[f(s0),f(s1)],fog:sp?f('#2a2360'):f(s2).map((v,i)=>v*.86+f(s1)[i]*.14),sun:[.42,.78,.46],range:[55,DIST],hz:0,dark:L<.3,cols:[g('--h1','#9ed08a'),g('--h2','#7abf63'),g('--h3','#57a648')],mt:g('--mt','#8db7d2')}}
// ---- 一段路：地面、軌道、景物合成一塊
function makeChunk(i){
  const r=Scene.rng(seed+i*911),b=new GL3.Build(8),d0=i*CH,U=[-58,-40,-27,-17,-10,-5.5,0,5.5,10,17,27,40,58],rows=6,c=env.cols.map(hex),base=b.size;
  const sea=W.wave,ht=(d,u)=>ground(d)+rough(d,u),cl=hex(vk=='plane'?'#ffffff':env.cols[0]);
  for(let j=0;j<=rows;j++)for(const u of U){const d=d0+j*CH/rows,p=at(d,u);p[1]=ht(d,u);const e=1.2,nx=(ht(d,u-e)-ht(d,u+e))/(2*e),nz=(ht(d+e,u)-ht(d-e,u))/(2*e),y=yawAt(d),N=[nx*Math.cos(y)+nz*Math.sin(y),1,-nx*Math.sin(y)+nz*Math.cos(y)],l=Math.hypot(...N);
    const m=.5+.5*Math.sin(d/17+u*.31)*Math.sin(u/9-d/23),k=m<.5?[c[2],c[1],m*2]:[c[1],c[0],m*2-1];b.vert(p,N.map(a=>a/l),[0,1,0],k[0].map((a,q)=>lerp(a,k[1][q],k[2])))}
  const n=U.length;for(let j=0;j<rows;j++)for(let k=0;k<n-1;k++){const a=base+j*n+k;b.i.push(a,a+1,a+n,a+1,a+n+1,a+n)}
  const gnd=G.mesh(b),wb=new GL3.Build(6),sb=new GL3.Build(7),put=(name,d,u,h,sc=1,ry=0)=>{const p=at(d,u);sb.add(part(name),mat(p[0],(W.alt&&h!=null?ground(d)+h:ground(d)+rough(d,u)),p[2],yawAt(d)+ry,0,0,sc))};
  // 路
  const strip=(col,w,h,a,z,u0=0,em=255)=>{const k=hex(col).concat(em),S=6,o=wb.size;for(let j=0;j<=S;j++)for(const q of[-1,1]){const d=a+(z-a)*j/S,p=at(d,u0+q*w/2,h);wb.vert(p,[0,1,0],[0,1,0],k)}for(let j=0;j<S;j++){const q=o+j*2;wb.i.push(q,q+1,q+2,q+1,q+3,q+2)}};
  const d1=d0+CH;if(W.way=='rail'){strip('#b79b78',5,.05,d0,d1);for(let d=d0;d<d1;d+=1.5)strip('#6b4a35',3.6,.1,d,d+.6);for(const u of[-1.1,1.1])strip('#d6d2dc',.22,.2,d0,d1,u)}
  else if(W.way=='road'){strip('#6d6878',10.6,.05,d0,d1);for(const u of[-4.9,4.9])strip('#ffffff',.22,.09,d0,d1,u);for(let d=d0;d<d1;d+=6)strip('#fff3c4',.3,.09,d,d+3);for(const u of[-7.4,7.4])strip('#d9d3cb',2.8,.16,d0,d1,u)}
  else if(W.way=='foam'){for(let d=d0;d<d1;d+=8)for(const u of[-5,5])strip('#d8f3fc',.5,.55,d,d+4,u)}
  else for(let d=d0;d<d1;d+=6)for(const u of[-4.2,4.2]){const p=at(d,u,W.alt-1.6);wb.glow(q=>q.S(W.way=='glow'?'#ffe27a':'#ffffff',p[0],p[1],p[2],.2))}
  // 景物：近的矮、遠的高，路中間留空
  const sky=vk=='plane'||vk=='rocket';
  for(const side of[-1,1]){for(let k=0;k<(sky?1:2);k++){const u=side*(10+r()*5),nm=W.near[r()*W.near.length|0];put(nm,d0+k*12+r()*7,u,sky?W.alt-5+r()*8:null,.8+r()*.4,nm=='fence'?1.57:nm=='lamp'?(side>0?3.14:0):r()*6)}
    for(let k=0;k<(i%2?2:1);k++){const u=side*(20+r()*19),nm=W.far[r()*W.far.length|0],big=nm=='saturn'||nm=='bow';put(nm,d0+k*12+r()*8,big?side*(34+r()*8):u,sky?W.alt-7+r()*(big?16:11):null,.9+r()*.5,nm=='bow'?0:/tower|shop|block|barn/.test(nm)?-side*1.1:r()*6)}}
  const ch={gnd,way:G.mesh(wb),sc:G.mesh(sb),i};chunks.set(i,ch);fill(i,r)}
const parts={},part=n=>parts[n]||(parts[n]=Toys.make(n,W.arch));
// 朋友、氣球和要撿的東西
function fill(i,r){if(i<2||auto)return;const d0=i*CH,hi=W.float||0;
  const add=(kind,m,d,u,h,sc)=>{const p=at(d,u);objs.push({kind,m,d,u,h,sc,gray:kind=='pal'?1:0,x:p[0],y:W.alt+p[1]+h,z:p[2],yaw:yawAt(d),ph:r()*6,hp:1,t:0})};
  const nm=W.pals[(i+(r()*2|0))%W.pals.length];
  const ufly=/csheep|dragon|mini|owl|ufo|planet/.test(nm);
  const gy=W.alt?(hi==1||ufly?-.6+r()*2.4:-1.2+r()*2):0;
  const z=i%11,tunnel=z==8||z==9,side=i%2?-1:1;
  if(!tunnel)add('pal',nm,d0+5+r()*3,side*(5+r()*1.6),gy,nm=='whale'?1.5:1.75);
  if(!tunnel&&i%3==0)add('pal',W.pals[(i*3+1)%W.pals.length],d0+17+r()*3,-side*(5+r()*1.6),W.alt?-.8+r()*2.4:0,1.65);
  if(i%4==2&&!tunnel&&z!=6)add('pop','pop',d0+16+r()*3,-side*(3.5+r()*2),W.alt?.4+r()*2:1+r()*1.5,1);
  if(tunnel?z==8:i%3==1&&i%9!=5){const L=(r()*3|0)-1;for(let k=0;k<(r()<.3?3:1);k++)add('find',W.find,d0+12+k*3.4,L*3.3,W.alt?-.9:.7,1.35)}
  if(i%9==5)add('power','power',d0+14,((r()*3|0)-1)*3.3,W.alt?-.6:1,1);
  if(z==6)add('gate','gate',d0+12,0,W.alt?-3.2:0,1);if(z>=8&&z<=9)for(let k=0;k<6;k++)add('arch','arch',d0+k*4,0,W.alt?-2.6:0,1)}
const freeChunk=c=>{G.free(c.gnd);G.free(c.way);G.free(c.sc)};
function reset(){for(const c of chunks.values())freeChunk(c);chunks.clear();for(const k in mesh){G.free(mesh[k]);delete mesh[k]}for(const k in parts)delete parts[k];objs=[];shots=[];bits=[];A=[];lock=null;boss=null;stop_=null;talking=0;lay.querySelectorAll('.w3').forEach(e=>e.remove())}
// ---- 遠景：跟著相機走的山或大樓，還有雲
function backdrop(){const r=Scene.rng(seed+3),b=new GL3.Build(8),c=env.mt,city=vk=='bus',sp=vk=='rocket';
  if(!sp)for(let i=0;i<30;i++){const a=i/30*6.283,x=Math.cos(a)*138,z=Math.sin(a)*138,h=14+r()*22;city?b.B(c,x,h/2-10,z,20,h+14,20,[0,-a,0]):vk=='boat'?r()<.3&&b.S(c,x,-3,z,22,8+r()*8,10):b.S(c,x,-8,z,24,h,18)}
  const cl=new GL3.Build(8);if(!sp)for(let i=0;i<11;i++){const a=i/11*6.283+r()*.4,x=Math.cos(a)*120,z=Math.sin(a)*120,y=34+r()*30,k=5+r()*5;cl.glow(q=>{q.S(env.dark?'#7f93c4':'#ffffff',x,y,z,k*1.5,k*.75,k*1.1).S(env.dark?'#7f93c4':'#ffffff',x+Math.sin(a)*k*1.3,y-k*.12,z-Math.cos(a)*k*1.3,k,k*.55,k*.8).S(env.dark?'#7f93c4':'#ffffff',x-Math.sin(a)*k*1.3,y-k*.1,z+Math.cos(a)*k*1.3,k*1.05,k*.6,k*.8)})}
  else cl.glow(q=>{for(let i=0;i<150;i++){const a=r()*6.283,y=r()*1.5-.35,l=Math.cos(y);q.S(['#ffffff','#ffe9b0','#bfe0ff'][i%3],Math.cos(a)*l*140,Math.sin(y)*140,Math.sin(a)*l*140,.3+r()*.5)}});
  const sun=new GL3.Build(16);sun.glow(q=>q.S(sp?'#8fd6f5':env.dark?'#fff4c9':'#ffe27a',0,0,0,9));
  for(const k of['_bd','_cl','_sun'])if(mesh[k])G.free(mesh[k]);mesh._bd=G.mesh(b);mesh._cl=G.mesh(cl);mesh._sun=G.mesh(sun)}
function cab(){for(const[k,b]of[['_cab',Toys.cabin(vk)],['_wh',Toys.wheel(vk,driver)],['_gun',Toys.cannon()],['_prop',Toys.prop()]]){if(mesh[k])G.free(mesh[k]);mesh[k]=G.mesh(b)}}
function disc(){if(!mesh._sh){const b=new GL3.Build(14);b.lit=0;b.C('#1d2a3a',0,0,0,1,1,.02);mesh._sh=G.mesh(b)}return mesh._sh}
// 孩子的圖：從頁面上的角色圖轉成貼圖
function face(i,h){const k='k'+i+(h?'h':'');if(tex[k])return tex[k];const sy=document.getElementById(k);if(!sy)return null;const im=sy.querySelector('image'),src=im?im.getAttribute('href'):'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 148 202" width="296" height="404">${sy.innerHTML}</svg>`);tex[k]={};const I=new Image();I.onload=()=>{const c=document.createElement('canvas');c.width=256;c.height=350;c.getContext('2d').drawImage(I,0,0,256,350);if(G&&!dead)tex[k].t=G.texture(c)};I.src=src;return tex[k]}
// ---- 特效
const word=(txt,p)=>{const a=proj(p);if(!a)return;lay.querySelectorAll('.w3').forEach(q=>q.remove());const e=document.createElement('div');e.className='w3';e.textContent=txt;e.style.left=clamp(a[0],70,lay.clientWidth-70)+'px';e.style.top=clamp(a[1]-26,o.tv?185:60,lay.clientHeight-60)+'px';lay.appendChild(e);setTimeout(()=>e.remove(),1400)};
const RGB=['#ff6f7d','#ffc02e','#7ccb5f','#5bb5d6','#c99cf0','#ffffff'].map(hex);
function burst(p,n,sp=5,k=1,sz=.34){for(let i=0;i<n&&bits.length<150;i++){const a=R()*6.283,y=R()*1.6-.5,l=sp*(.5+R()*.7);bits.push({x:p[0],y:p[1],z:p[2],vx:Math.cos(a)*l,vy:y*l+2,vz:Math.sin(a)*l,g:5,c:RGB[i%6],s:sz*(.7+R()*.8),k:k==3?i%3:k,a:1,t:0,d:.8+R()*.7})}}
function proj(p){const x=VP[0]*p[0]+VP[4]*p[1]+VP[8]*p[2]+VP[12],y=VP[1]*p[0]+VP[5]*p[1]+VP[9]*p[2]+VP[13],w=VP[3]*p[0]+VP[7]*p[1]+VP[11]*p[2]+VP[15];return w>.1?[(x/w+1)/2*lay.clientWidth,(1-y/w)/2*lay.clientHeight,w]:null}
const NEAR=54,act=q=>q.kind=='pal'||q.kind=='pop'||q.kind=='find'||q.kind=='power';
const info=m=>Art.THING[m]||Art.LANE[m]||{s:'bells',t:'哇！'},mid=b=>[b.x,b.y+1.4*b.sc,b.z];
function say(k){if(t-lastTalk<7||talking)return;lastTalk=t;o.say&&o.say(k)}
function celebrate(){for(const g of[-1,1])burst(at(s+17,g*8,W.alt+4),26,6,1,.45);Scene.play(pick(['scale','balloon','bells']));Fun.flourish(.5)}
function hud(){const e=o.hud;if(!e)return;const n=saved%5||(saved&&performance.now()<hud.t?5:0);e.innerHTML=Array.from({length:5},(_,i)=>`<svg viewBox="0 0 24 24" class="${i<n?'got':''}"><g><use href="#i-star"/></g></svg>`).join('');e.classList.toggle('all',n==5)}
// 變回彩色
function wake(b){b.done=1;b.t=0;saved++;total++;const T=info(b.m);Scene.play(T.s,saved%3?1:Fun.rate());Fun.flourish(.4);word(T.t,[b.x,b.y+3.6,b.z]);burst(mid(b),12,4.5,1);
  if(saved%5==0){hud.t=performance.now()+2600;setTimeout(()=>{hud.t=0;show&&hud()},2700);setTimeout(celebrate,350);setTimeout(()=>on&&say('hue'),1100)}hud()}
function hit(b){if(b.done)return;b.bump=.35;
  if(b.kind=='pal'){wake(b)}
  else if(b.kind=='pop'){b.done=b.gone=1;Scene.play('pop',Fun.rate());Fun.flourish(.15);burst(mid(b),14,6,0,.38)}
  else if(b.kind=='boss'){b.hp--;Scene.play('bubbles',1+(8-b.hp)*.06);Fun.step(.24);burst([b.x,b.y+5,b.z],8,7,0,.5);if(b.hp<=0){b.done=1;b.t=0;word('變乾淨了！',[b.x,b.y+9,b.z]);setTimeout(celebrate,250);setTimeout(()=>on&&say('hue'),900);saved=saved-saved%5+5;total++;hud.t=performance.now()+2600;hud();setTimeout(()=>{hud.t=0;show&&hud()},2700)}}
  else if(b.kind=='note'){b.done=1;b.t=0;burst(mid(b),10,5,0);const m=b.msg,t0=performance.now();let over=0;const end=()=>{if(over)return;over=1;talking=0;b.gone=1};talking={end(){o.hushMsg&&o.hushMsg();end()}};b.talk=1;o.speakMsg(m,()=>setTimeout(end,Math.max(200,1800-(performance.now()-t0))));word(m.text,[b.x,b.y+4,b.z])}}
// ---- 鎖定：正前方最近的那個，左右鍵會換
function aim(){if(!on||auto||!VP)return null;let best=null,bs=1e9;const w=lay.clientWidth,cx=w/2+bias*w*.3;
  const c=(b,p)=>{const a=proj(p);if(!a||a[2]<6||a[2]>46||a[0]<w*.03||a[0]>w*.97)return;const g=Math.abs(a[0]-cx)/w+a[2]*.007-(b==lock?.07:0)-(b.kind=='boss'?.35:0)+(b.kind=='pop'?.08:b.kind=='note'?.12:0);if(g<bs){bs=g;best=b}};
  for(const b of objs)if(!b.done&&!b.aimed&&(b.kind=='pal'||b.kind=='pop'||b.kind=='note'))c(b,mid(b));if(boss&&!boss.done){best=null;bs=1e9;c(boss,[boss.x,boss.y+5,boss.z])}return best}
// 泡泡的軌跡：一條白邊的彩虹光帶，從炮口一路畫到泡泡，打中後尾巴再追上去
const TAIL=.55,along=(h,k)=>{const f=k*(2-k);return[0,1,2].map(i=>lerp(h.a[i],h.e[i],f)+(i==1?Math.sin(k*3.14)*1.1:0)+(i==0?Math.sin(k*3.14)*h.off*2:0))};
function trails(){const w=[],c=[],n=shots.length>3?20:34;for(const h of shots){if(!h.e)continue;const hd=Math.min(1,h.t/h.d),tl=clamp((h.t-TAIL*.55)/h.d,0,1);if(h.hit&&tl>=1)continue;for(let i=0;i<=n;i++){const u=i/n,p=along(h,lerp(tl,hd,u**1.8)),z=.14+.48*u;w.push({x:p[0],y:p[1],z:p[2],s:z*1.3,c:[255,255,255],a:.55+.4*u,k:0});c.push({x:p[0],y:p[1],z:p[2],s:z,c:RGB[((n-i>>1)+(t*14|0))%5],a:1,k:h.c&&i%3==0?1:0})}
  if(!h.hit){const p=h.p;w.push({x:p[0],y:p[1],z:p[2],s:1.25,c:[255,240,170],a:.45,k:0});c.push({x:p[0],y:p[1],z:p[2],s:.95,c:[255,255,255],a:1,k:1})}else{const g=(h.t-h.d)/TAIL;c.push({x:h.e[0],y:h.e[1],z:h.e[2],s:1+g*4,c:[255,240,170],a:1-g,k:2})}}return w.concat(c)}
function fire(b,off=0){const a=[camX[0]*.5*off,0,0],st=muzzle();shots.push({b,p:[st[0]+a[0],st[1],st[2]],t:0,d:b?clamp(Math.hypot(b.x-st[0],b.z-st[2])/44,.38,1.1):.95,a:st,off,c:power>0?1:0,end:b?null:at(s+34,lat+bias*6+off*3,W.alt+4)});if(b&&b.kind!='boss')b.aimed=1}
let camX=[1,0,0],camM=null;const muzzle=()=>{const m=camM;return[0,1,2].map(i=>m[i]*0+m[4+i]*-.42-m[8+i]*2.1+m[12+i])};
function shoot(b){if(cool>0||!camM)return;cool=.3;kick=1;Scene.play('pop',power>0?1.26:[1,1.12,.9][R()*3|0]);if(!b&&R()<.3)Fun.flourish(.1);fire(b);
  if(power>0){const l=objs.filter(q=>!q.done&&!q.aimed&&(q.kind=='pal'||q.kind=='pop')&&q.d>s+6&&q.d<s+44).sort((a,c)=>a.d-c.d).slice(0,1);if(l[0])fire(l[0],l[0].u<lat?-1:1)}}
function press(k,rep){if(!on||paused)return;if(k=='E'){if(auto){if(!rep)horn();return}shoot(lock);return}if(rep)return;const g=k=='R'?1:-1;if(talking)talking.end();lane=clamp(lane+g,-1,1);bias=g;lock=null;Fun.step(.16)}
// 手機：點哪裡就射哪裡，左右滑動換車道
function tap(x,y){if(!on||paused||auto)return;let best=null,bd=90;for(const b of objs.concat(boss?[boss]:[])){if(b.done||!/pal|pop|note|boss/.test(b.kind))continue;const a=proj(b.kind=='boss'?[b.x,b.y+5,b.z]:mid(b));if(!a||a[2]>NEAR)continue;const d=Math.hypot(a[0]-x,a[1]-y)-(b.kind=='boss'?80:0);if(d<bd){bd=d;best=b}}bias=clamp((x/lay.clientWidth-.5)*2,-1,1);shoot(best)}
const horn=()=>Scene.play(Art.VEH[vk].horn);
// ---- 每一格
function step(dt){
  t+=dt;cool-=dt;kick=Math.max(0,kick-dt*5);bias*=Math.exp(-dt*1.2);if(power>0)power-=dt;
  let want=on?V0:0;if(talking)want=5;if(boss&&!boss.done)want=8;if(auto&&stop_){const left=stop_.d-13-s;want=clamp(left*.75,0,16);if(left<.6&&stop_.cb){const f=stop_.cb;stop_.cb=null;v=0;f()}}
  v+=(want-v)*Math.min(1,dt*(auto?3:1.2));s+=v*dt;dist+=v*dt;
  const nl=lerp(lat,auto?0:lane*3.3,Math.min(1,dt*2.6)),turn_=(nl-lat)/(dt||1);lat=nl;roll=lerp(roll,clamp(-turn_*.022,-.14,.14)+(yawAt(s+8)-yawAt(s))*.35,Math.min(1,dt*4));
  const a=Math.floor((s-8)/CH),b=Math.floor((s+DIST)/CH);let made=0;for(let i=Math.max(0,a);i<=b&&made<2;i++)if(!chunks.has(i)){makeChunk(i);made++}for(const[i,c]of chunks)if(i<a){freeChunk(c);chunks.delete(i)}
  for(const q of objs){q.t+=dt;if(act(q)){const w=q.done||(q.d-s<NEAR&&!(boss&&!boss.done&&!q.aimed&&q.kind!='find'))?1:0;q.grow=clamp((q.grow||0)+(w?dt*2.4:-dt*3),0,1)}if(q.bump)q.bump=Math.max(0,q.bump-dt);if(q.done&&q.gray>0)q.gray=Math.max(0,q.gray-dt*2.2);
    if(q.kind=='find'||q.kind=='power'){if(!q.done&&Math.abs(q.d-s-2)<2.2&&(Math.abs(q.u-lat)<2.1)){q.done=q.gone=1;const p=mid(q);burst(at(s+8,q.u,W.alt+1.5),5,3,1,.25);if(q.kind=='power'){power=6;Scene.play('scale');word('彩虹連發！',at(s+14,0,W.alt+5))}else{Scene.play(Art.THEME[vk].find.s,Fun.rate());Fun.step(.25);if(power<=0&&R()<.12)power=5}}}
    else if((q.kind=='gate'||q.kind=='arch')&&!q.done&&q.d<s+2){q.done=1;if(q.kind=='gate'){Scene.play('bells');burst(at(s+12,0,W.alt+4),12,6,1,.36)}else Fun.step(.16)}
    if(q.kind=='note'&&!q.done){q.x+=q.vx*dt;q.z+=q.vz*dt}
    if(q.talk){const p=at(s+16,lat+2.5,W.alt+1.6);q.x=lerp(q.x,p[0],Math.min(1,dt*3));q.y=lerp(q.y,p[1],Math.min(1,dt*3));q.z=lerp(q.z,p[2],Math.min(1,dt*3));q.d=s+16}}
  objs=objs.filter(q=>!q.gone&&q.d>s-4);
  if(on&&!auto){
    // 烏雲大王：大家一起洗乾淨，洗不完也沒關係
    bossAt-=dt;if(!boss&&bossAt<0&&!talking){boss={kind:'boss',m:'boss',hp:8,t:0,sc:2.6,age:0,ph:0};bossAt=75;Scene.play('thunderstorm');say('dark')}
    // 爸媽的話：偶爾一顆愛心飄過，射到才會播放
    noteAt-=dt;if(noteAt<0&&!boss&&!talking){noteAt=50+R()*20;const l=o.msgs?o.msgs():[];if(l.length){const g=R()<.5?1:-1,d=s+48,p=at(d,g*13,W.alt+3),y=yawAt(d);objs.push({kind:'note',m:'note',msg:pick(l),d:d+20,u:0,h:3,sc:1.1,gray:0,x:p[0],y:p[1],z:p[2],yaw:y,ph:0,t:0,vx:-g*Math.cos(y)*3.4-Math.sin(y)*6,vz:g*Math.sin(y)*3.4-Math.cos(y)*6})}}}
  if(boss){boss.age+=dt;boss.t+=dt;const up=boss.done?boss.t*boss.t*3:boss.age>20?(boss.age-20)**2*4:Math.max(0,1-boss.age)*14,p=at(s+30,Math.sin(t*.7)*3.5,W.alt+1.8+up);boss.x=p[0];boss.y=p[1];boss.z=p[2];boss.yaw=yawAt(s+30);boss.d=s+30;boss.bump=Math.max(0,(boss.bump||0)-dt);if(boss.age>20&&!boss.bye&&!boss.done){boss.bye=1;say('off')}if(up>34)boss=null}
  for(const h of shots){h.t+=dt;{const m=muzzle();h.a=[m[0]+camX[0]*.5*h.off,m[1],m[2]]}if(h.hit)continue;const k=Math.min(1,h.t/h.d),e=h.e=h.b?(h.b.kind=='boss'?[h.b.x,h.b.y+5,h.b.z]:mid(h.b)):h.end,f=1;h.p=along(h,k);if(bits.length<90&&R()<dt*12)bits.push({x:h.p[0],y:h.p[1],z:h.p[2],vx:(R()-.5)*3,vy:(R()-.3)*3,vz:0,g:0,c:RGB[R()*6|0],s:.34,k:h.c?1:0,a:.8,t:0,d:.45});if(k>=1){h.hit=1;if(h.b&&!(h.b.kind=='boss'&&h.b!=boss))hit(h.b);else burst(e,5,4,0,.34)}}
  shots=shots.filter(h=>h.t<h.d+TAIL);
  for(const q of bits){q.t+=dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.vy-=q.g*dt;q.a=1-q.t/q.d}bits=bits.filter(q=>q.t<q.d)}
const wx=()=>o.wx?o.wx():'clear';let fallP=null;
function weather(eye){const w=vk=='rocket'?'dust':wx(),n=w=='rain'||w=='storm'?90:w=='snow'?80:w=='dust'?40:0;if(!n)return[];if(!fallP||fallP.length!=n)fallP=Array.from({length:n},()=>[R()*36-18,R()*20-6,R()*36-18]);const sp=w=='snow'?2.4:w=='dust'?0:16;
  return fallP.map((p,i)=>{const y=((p[1]-t*sp*(1+i%3*.15))%20+20)%20-7,f=(a,b)=>((a-b)%36+54)%36-18;return{x:eye[0]+f(p[0],eye[0]),y:eye[1]+y,z:eye[2]+f(p[2],eye[2]),s:w=='snow'?.16:w=='dust'?.1:.1,c:w=='snow'?[255,255,255]:w=='dust'?[255,236,180]:[190,225,250],a:.75,k:w=='dust'?1:0}})}
function draw(){
  const L=line?.03:0,p=track(s),as=cv.width/cv.height,fy=as>1.2?1.05:as>.8?1.22:1.36,bob=vk=='boat'?Math.sin(t*1.1)*.16:W.alt?Math.sin(t*.8)*.22:Math.sin(dist*1.9)*.025,eye=at(s,lat,W.alt+W.eye+bob),ahead=ground(s+14),pitch=Math.atan2(ahead-ground(s),14)*.55-(W.alt?.015:.01)+(vk=='boat'?Math.sin(t*.9)*.018:0);
  camM=mat(eye[0],eye[1],eye[2],yawAt(s+5)-lane*0-clamp((lane*3.3-lat)*.022,-.1,.1),pitch,roll);P=persp(fy,as,.3,260);VP=mul(P,inv(camM));camX=[camM[0],camM[1],camM[2]];
  env.hz=-Math.tan(pitch)/Math.tan(fy/2);G.begin(env);
  G.view(VP,eye,[900,1000]);const far=mat(eye[0],W.alt?eye[1]-10:eye[1]-4,eye[2]);G.draw(mesh._sun,mat(eye[0]+Math.sin(seed%6)*70,eye[1]+52,eye[2]-118));G.draw(mesh._bd,far);G.draw(mesh._cl,mat(eye[0],eye[1]-4,eye[2],t*.004));
  G.view(VP,eye);
  for(const c of chunks.values()){G.draw(c.gnd,I,W.wave?{wave:W.wave,t}:{});G.draw(c.way,I,W.way=='foam'?{wave:W.wave,t}:{})}
  for(const c of chunks.values())G.draw(c.sc,I,{line:c.i*CH<s+70?L:0,wave:W.wave?.001:0,t});
  const sh=[];for(const q of objs){const u=q.d-s;if(u>DIST||act(q)&&!(q.grow>.02))continue;let y=q.y,qx=q.x,qz=q.z,ry=q.yaw,rx=0,rz=0,sc=q.sc*(act(q)?q.grow*(1+Math.sin(q.grow*3.14)*.25):1),jump=0;
    if(q.kind=='pal'){if(q.done){const k=q.t;jump=k<1.1?Math.sin(k/1.1*3.14)*3:Math.abs(Math.sin(k*5))*.5;ry+=k<1.1?k/1.1*6.283:Math.sin(k*4)*.3}else{y+=Math.sin(t*1.6+q.ph)*.1;rz=Math.sin(t*1.3+q.ph)*.05;sc*=1+(q==lock?Math.sin(t*9)*.045:0)}if(q.u)ry+=clamp(-q.u*.06,-.4,.4);
      // 開到身邊時往旁邊讓開，不擋住前面
      if(u<22){const g=q.u-lat,e=Math.max(0,7.5-Math.abs(g))*Math.min(1,(22-u)/14);if(e>0){const n=at(q.d,q.u+(g<0?-e:e));qx=n[0];qz=n[2]}}}
    else if(q.kind=='pop'||q.kind=='note'){y+=Math.sin(t*2+q.ph)*.3;rz=Math.sin(t*1.7+q.ph)*.09;if(q.kind=='note')sc*=1+Math.sin(t*6)*.05}
    else if(q.kind=='find'||q.kind=='power'){ry=t*2.2+q.ph;y+=Math.sin(t*3+q.ph)*.16}
    if(q.bump)sc*=1+Math.sin(q.bump*18)*.18;if(W.wave&&!q.fixed&&q.kind!='arch'&&q.kind!='gate')y+=Math.sin(t*1.5+q.ph)*.22;
    if(q.kind!='arch'&&q.kind!='gate'&&!W.alt&&!W.wave&&u<60)sh.push([qx,ground(q.d)+rough(q.d,q.u)+.24,qz,1.1*sc]);if(!W.alt&&q.kind=='pal')y+=rough(q.d,q.u);
    G.draw(getMesh(q.m),mat(qx,y+jump,qz,ry,rx,rz,sc),{gray:q.gray*.92,line:u<75?L:0,glow:q.bump?.25:0})}
  if(boss){const k=boss.hp/8;G.draw(getMesh('boss'),mat(boss.x,boss.y+Math.sin(t*1.8)*.4,boss.z,boss.yaw+Math.sin(t*.9)*.12,0,0,boss.sc*(1+Math.sin((boss.bump||0)*20)*.1)),{line:L*1.5,ink:[.3,.33,.46,k*.78]});if(boss.done){const b=getMesh('bow');G.draw(b,mat(boss.x,boss.y-1,boss.z-3,boss.yaw,0,0,1.3))}}
  if(stop_){G.draw(getMesh('station'),mat(stop_.x,stop_.y,stop_.z,stop_.yaw-.28,0,0,1),{line:L});const f=face(1-driver,stop_.joy);if(f&&f.t)G.card(f.t,mat(stop_.kx,stop_.y+1.2+(stop_.joy?Math.abs(Math.sin(t*6))*.5:0),stop_.kz,stop_.yaw,0,0,1.9,2.6));G.view(VP,eye)}
  for(const a of sh)G.draw(disc(),mat(a[0],a[1],a[2],0,0,0,a[3],1,a[3]),{alpha:.22});
  for(const h of shots)if(!h.hit)G.draw(getMesh('_ball'),mat(h.p[0],h.p[1],h.p[2],t*4,0,0,.85+Math.sin(t*20)*.07),{bubble:1,glow:h.c?.3:0});
  G.points(bits.filter(q=>(q.x-eye[0])**2+(q.y-eye[1])**2+(q.z-eye[2])**2>49).concat(weather(eye),trails()));
  // 駕駛艙最後畫，永遠在最前面
  G.near();const cP=persp(fy,as,.05,20),sway=mat(-lat*.006+Math.sin(t*1.3)*.006,(as<1.2?-.1:0)+Math.sin(dist*2.1)*.006,0,0,0,-roll*.35);G.view(mul(cP,sway),[0,0,0],[90,100]);
  const la=lock&&proj(lock.kind=='boss'?[lock.x,lock.y+5,lock.z]:mid(lock)),ax=la?(la[0]/lay.clientWidth-.5)*-1.1:0;
  G.draw(mesh._cab,I,{line:.018});if(vk=='plane')G.draw(mesh._prop,mat(0,-1.35,-4.05,0,0,t*22),{alpha:.75});
  const wy=vk=='balloon'?0:-.86;G.draw(mesh._wh,mat(vk=='balloon'?0:-.02,wy,vk=='balloon'?0:-1.12,0,vk=='balloon'?0:-.45,vk=='balloon'?0:clamp((lat-lane*3.3)*.28+roll*-1.5,-.9,.9)),{});
  G.draw(mesh._gun,mat(0,-.52,-1.5+kick*.14,ax,.12,0,.5),{line:.012})}
const I=mat(0,0,0);
function marks(){if(!on||auto||!lock){ret.style.opacity=0;return}const a=proj(lock.kind=='boss'?[lock.x,lock.y+5,lock.z]:mid(lock));if(!a){ret.style.opacity=0;return}const z=clamp(26/a[2],.72,1.7)*(lock.kind=='boss'?1.7:1);ret.style.opacity=1;ret.style.transform=`translate3d(${a[0].toFixed(1)}px,${a[1].toFixed(1)}px,0) scale(${z.toFixed(3)})`;ret.classList.toggle('pk',lock.kind=='note');ret.classList.toggle('dn',a[1]<(o.tv?155:120)+92*z)}
// 跟不上就降低解析度，再不行就拿掉外框線
function size(){const w=host.clientWidth||960,h=host.clientHeight||540,m=sizeQ[q],k=Math.min(m[0]*m[1]/(w*h),4),r=Math.min(Math.sqrt(k),window.devicePixelRatio>1?2:o.tv?1.4:1.5);const a=Math.round(w*r),b=Math.round(h*r);if(cv.width!=a||cv.height!=b){cv.width=a;cv.height=b}}
function tune(raw){frames++;ft+=raw;if(ft<2.5)return;fps=frames/ft;frames=ft=0;if(document.hidden)return;if(fps<40)slowN++;else slowN=0;if(slowN>=2){slowN=0;if(q<3){q++;size()}else if(line)line=0;try{localStorage.setItem('tt-3dq',q+','+line)}catch(e){}}}
let lt=0;function frame(ts){if(!show||dead)return;requestAnimationFrame(frame);const raw=(ts-lt)/1000;lt=ts;if(document.hidden||raw<=0)return;if(raw<1)tune(raw);const dt=Math.min(.05,raw);if(!paused){envT-=dt;if(envT<0){envT=60;env=look()}step(dt)}draw();if(!paused){lock=aim();marks()}}
function fail(){if(dead)return;dead=true;why=why||'3D 畫面中斷，請重新打開遊戲';ok=false;const was=show;hide();if(was&&o.fail)o.fail()}
function setup(){if(G||dead)return!dead;try{G=GL3.open(cv);if(!G)throw new Error('沒有 WebGL');const b=new GL3.Build(12);b.S('#8fe3ff',0,0,0,1);mesh._ball=G.mesh(b);cv.addEventListener('webglcontextlost',e=>{e.preventDefault();fail()});ok=true}catch(e){dead=true;ok=false;why='這台裝置開不了 3D：'+String(e&&e.message||e).replace(/\s+/g,' ').slice(0,60)}return ok}
function init(h,opt){host=h;o=opt;const root=document.createElement('div');root.id='r3';root.hidden=true;root.innerHTML=`<canvas></canvas><div class="lay3"><div class="ret"><i></i><b>${o.tv?'Enter':'點這裡'}</b></div></div><div class="mir"><svg viewBox="9 22 130 130"><use width="148" height="202"/></svg></div>`;opt.before?h.insertBefore(root,opt.before):h.appendChild(root);init.root=root;cv=root.querySelector('canvas');lay=root.querySelector('.lay3');ret=root.querySelector('.ret');mir=root.querySelector('use');
  try{const[a,b]=(localStorage.getItem('tt-3dq')||'').split(',');if(a){q=clamp(+a||0,0,3);line=+b}}catch(e){}
  if(!o.tv){let x0=null;lay.addEventListener('pointerdown',e=>{x0=[e.clientX,e.clientY]});lay.addEventListener('pointerup',e=>{if(!x0)return;const dx=e.clientX-x0[0];if(Math.abs(dx)>45)press(dx>0?'R':'L');else{const b=lay.getBoundingClientRect();tap(e.clientX-b.left,e.clientY-b.top)}x0=null})}new ResizeObserver(()=>show&&size()).observe(h)}
let key='';
// 準備一趟：看得到風景，還沒開始走
function scene(x){if(!setup())return false;const k=[x.v,x.seed,x.driver].join();if(k!=key||!show){key=k;vk=WORLD[x.v]?x.v:'train';W=WORLD[vk];seed=x.seed;driver=x.driver;const ball=mesh._ball;delete mesh._ball;reset();mesh._ball=ball;rng=Scene.rng(seed);ph=[rng()*6,rng()*6,rng()*6,rng()*6];env=look();envT=60;s=10;v=0;lane=lat=roll=t=dist=saved=total=power=bias=0;bossAt=38;noteAt=26;lastTalk=-99;on=auto=paused=false;if(k)for(const q in tex){if(tex[q].t)G.g.deleteTexture(tex[q].t);delete tex[q]}face(1-driver);face(1-driver,1);backdrop();cab();mir.setAttribute('href','#k'+driver);hud.t=0}
  if(!show){show=true;init.root.hidden=false;host.classList.add('td');size();lt=performance.now();requestAnimationFrame(frame)}hud();return true}
function hide(){show=on=false;if(talking)talking.end();init.root.hidden=true;host.classList.remove('td');if(G&&!dead){const b=mesh._ball;delete mesh._ball;reset();mesh._ball=b}key=''}
function start(){on=true;auto=paused=false;Fun.newSong()}
function arrive(cb){if(!show){cb&&cb();return}on=true;auto=true;lock=null;marks();boss=null;if(talking)talking.end();objs=objs.filter(b=>b.d<s+40&&b.kind!='note');const d=s+Math.max(46,v*3.6),p=at(d,7.2),y=yawAt(d),k=at(d-1.2,4.9);stop_={d,cb,x:p[0],y:(W.alt?W.alt-1.6:0)+p[1],z:p[2],yaw:y,kx:k[0],kz:k[2]}}
function cheer(){if(stop_)stop_.joy=1;mir.setAttribute('href','#k'+driver+'h');for(let i=0;i<6;i++)setTimeout(()=>{if(show)burst(at(s+12,(i%3-1)*5,W.alt+4),34,8,3,.45)},i*600)}
return{init,scene,start,press,tap,horn,arrive,cheer,hide,pause(p){paused=p},get ok(){return ok||setup()},get why(){return why},get on(){return show},
  get dbg(){return{s,v,lane,lat,saved,total,objs,shots,boss,lock,fps,q,line,power,on,auto,talking,stat:G&&G.stat,chunks:chunks.size,res:[cv.width,cv.height],t}},force(k){if(k=='boss')bossAt=-1;if(k=='note')noteAt=-1;if(k=='lost')fail()}}
})();
