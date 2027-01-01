// 場景：依種子產生路線與景物；天空依時間和天氣變化；路過的東西可以點
const Scene=(()=>{
const NS='http://www.w3.org/2000/svg',$=i=>document.getElementById(i),R=Math.random,pick=a=>a[R()*a.length|0],clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const rng=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
let svg,W=390,H=390,k=1,key='',cur={},track,len=0,movers=[],next={sky:0,lane:2,ban:4},last=0,red=0,wx={cond:'clear'},msgs=()=>[],lastMsg=-1,busy=false,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const g=(html,at,parent)=>{const e=document.createElementNS(NS,'g');e.innerHTML=html;if(at)e.setAttribute('transform',at);parent.append(e);return e};
function spline(p){let d=`M${p[0]}`;for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],c=p[i+1],e=p[i+2]||c;d+=`C${(b[0]+(c[0]-a[0])/6).toFixed(1)} ${(b[1]+(c[1]-a[1])/6).toFixed(1)} ${(c[0]-(e[0]-b[0])/6).toFixed(1)} ${(c[1]-(e[1]-b[1])/6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`}return d}
function route(r,sky){
  const top=H<330?146:134,bot=H-74,rows=clamp(Math.round((bot-top)/88)+1,2,4),style=r()*4|0,right=r()<.5,m=54,pts=[];
  const sx=right?W-58:58;
  for(let i=0;i<rows;i++){const y=rows<2?bot:top+(bot-top)*i/(rows-1),toR=((rows-1-i)%2==0)==right,c=style==1?6:4,a=m-14*r(),b=W-m+14*r();
    for(let j=0;j<=c;j++){let q=j/c,x=a+(b-a)*(toR?q:1-q),yy=y;const lastRow=i==rows-1;
      if(style==0)yy+=(r()-.5)*16;else if(style==1)yy+=(j%2?1:-1)*(lastRow?5:15);else if(style==2)yy+=(q-.5)*(lastRow?0:34);else{yy+=(r()-.5)*(lastRow?8:36);x+=(r()-.5)*24}
      if(lastRow){if(j>=c-1)yy=bot;const end=sx+(right?-56:56);x=a+(end-a)*q;if(!right)x=b+(end-b)*q}
      pts.push([x,Math.min(bot,Math.max(top-6,yy))]);
      if(sky&&style!=1&&!lastRow&&j==2&&H>330){const d=toR?1:-1,R0=24;for(const t of[.25,.5,.75])pts.push([x+d*(Math.sin(t*6.283)*R0+t*30),yy-R0+Math.cos(t*6.283)*R0]);pts.push([x+d*32,yy])}}}
  // 去掉過近的點，避免打結
  return{d:spline(pts.filter((p,i)=>!i||Math.hypot(p[0]-pts[i-1][0],p[1]-pts[i-1][1])>9)),sx,bot,right}}
const stnSvg=M=>{const o=Art.o,Ld=M.land;return({sea:`<ellipse cy="8" rx="66" ry="13" fill="#f3dc9c" ${o}/>`,cloud:`<path d="M-56 16q-16-3-11-16 8-9 20-3 6-10 20-5 27-8 54 0 14-5 20 5 12-6 20 3 5 13-11 16z" fill="#fff" ${o}/>`,space:`<path d="M-58 4H58l-12 14h-92z" fill="#8d93a5" ${o}/>`}[Ld]||'')+`<path d="M-42 0v-70h84V0z" fill="#fff3d6" ${o}/><path d="M20 0v-70h22V0z" fill="#ead5a8"/><path d="M-54-68l16-26h76l16 26z" fill="${M.stn}" ${o}/><path d="M-46-78h92M-41-86h82" stroke="#000" opacity=".25" stroke-width="2"/><rect x="-34" y="-66" width="68" height="18" rx="4" fill="#31507f" ${o}/><text y="-52.500" font-size="14" fill="#fff" text-anchor="middle">換人站</text><path class="lit" d="M-34-40h16v18h-16z" ${o}/><path d="M-52 0H52v9H-52z" fill="#cdb488" ${o}/><path d="M-51 2H51" stroke="#ffc02e" stroke-width="3"/><g id="wait"><use id="waiter" x="-13" y="-62" width="46" height="62"/></g>`};
function build(v,seed){
  const r=rng(seed),V=Art.VEH[v],P=V.path,M=Art.THEME[v],Ld=M.land,hz=Math.max(104,H*(Ld=='space'?.36:.3));cur={V,M,right:true};svg.setAttribute('data-land',Ld);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  const hill=(y,a,c,q)=>{let d=`M-20 ${H+40}V${y}`;const n=3+(W/300|0);let x=-20;for(let i=0;i<n;i++){const w=(W+40)/n,u=y-a*(.4+r()*.8);d+=`Q${x+w/2} ${u-a*.5} ${x+w} ${y+(r()-.5)*a*.5}`;x+=w}return`<path d="${d}V${H+40}z" fill="var(${c})"/>`+(q||'')};
  const tuft=(y0,y1,n)=>Array.from({length:n},()=>{const x=r()*W,y=y0+r()*(y1-y0);return r()<.7?`<path d="M${x|0} ${y|0}l-3-7M${x|0} ${y|0}v-9M${x|0} ${y|0}l3-7" stroke="var(--tuft)" stroke-width="1.800" stroke-linecap="round"/>`:`<circle cx="${x|0}" cy="${y|0}" r="2.400" fill="${['#fff','#ffe27a','#ffb3c1'][r()*3|0]}"/>`}).join('');
  const N=q=>q.toFixed(1),band=(y,c,wd,h,extra='')=>{let d=`M-30 ${H+40}V${N(y)}`,x=-30-r()*wd;while(x<W+40){const u=wd*(.7+r()*.6);d+=`Q${N(x+u/2)} ${N(y-h*(.7+r()*.6))} ${N(x+u)} ${N(y)}`;x+=u}return`<path d="${d}V${H+40}z" fill="${c}" ${extra}/>`};
  let mt='';
  if(Ld=='city'){for(let x=-20;x<W+20;){const w=26+r()*30,h=26+r()*62,y=hz+12-h;mt+=`<path d="M${N(x)} ${H}V${N(y)}h${N(w)}V${H}z" fill="var(--mt)"/>`;for(let a=x+6;a<x+w-9;a+=10)for(let b=y+8;b<hz-4;b+=12)if(r()<.7)mt+=`<path d="M${N(a)} ${N(b)}h5v6h-5z" fill="var(--lit)" opacity=".75"/>`;x+=w+(r()<.3?8:0)}}
  else if(Ld=='wood')for(const[y,n,h0]of[[hz+4,W/17,34],[hz+14,W/24,26]]){for(let i=0;i<n;i++){const x=(i+r()*.7)*W/n,h=h0+r()*26;mt+=`<path d="M${N(x)} ${N(y-h)}l${N(h*.3)} ${N(h*.5)}h-5l${N(h*.22)} ${N(h*.6)}h${N(-h*.92)}l${N(h*.22)} ${N(-h*.6)}h-5z" fill="var(--mt)" opacity="${y>hz+8?1:.65}"/>`}}
  else if(Ld=='sea'){for(let i=0,x=r()*60;x<W;i++){const w=70+r()*60;if(r()<.7)mt+=`<path d="M${N(x)} ${hz+12}q${N(w*.2)} ${N(-16-r()*18)} ${N(w*.5)} ${N(-14-r()*12)} ${N(w*.3)} 2 ${N(w*.5)} 30z" fill="var(--mt)"/>`;x+=w+50+r()*70}}
  else if(Ld=='space'){for(let i=0;i<46;i++)mt+=`<circle class="tw" style="animation-delay:-${N(r()*4)}s" cx="${N(r()*W)}" cy="${N(r()*H*.8)}" r="${N(.8+r()*1.8)}" fill="${['#fff','#ffe9a8','#bfe0ff'][r()*3|0]}"/>`;mt+=`<path d="M-20 ${N(hz+60*r())}Q${W*.3} ${N(hz-40)} ${W*.6} ${N(hz+30)}T${W+20} ${N(hz-10)}v60Q${W*.7} ${N(hz+40)} ${W*.4} ${N(hz+80)}T-20 ${N(hz+110)}z" fill="#8a6bd1" opacity=".28"/>`}
  else if(Ld=='cloud')mt=band(hz+4,'var(--mt)',96,34);
  else for(let x=-60;x<W+60;){const w=110+r()*70,h=38+r()*34;mt+=`<path d="M${x} ${hz+14}Q${x+w*.3} ${hz-h*.5} ${x+w*.5} ${hz-h}Q${x+w*.7} ${hz-h*.5} ${x+w} ${hz+14}z" fill="var(--mt)"/>`;x+=w*.62}
  const rip=(y0,y1,n,c)=>Array.from({length:n},()=>`<path d="M${N(r()*W)} ${N(y0+r()*(y1-y0))}q6-6 12 0t12 0" stroke="${c}" stroke-width="2.500" stroke-linecap="round" fill="none" opacity=".6"/>`).join('');
  const y2=hz+(H-hz)*.32,y3=hz+(H-hz)*.66;
  $('land').innerHTML=mt+(Ld=='sea'?`<g class="swell">${band(hz+8,'var(--h1)',60,7)}</g>`+rip(hz+16,y2,7,'#fff')+`<g class="swell s2">${band(y2,'var(--h2)',72,10)}</g>`+rip(y2+8,y3,9,'#fff')+`<g class="swell">${band(y3,'var(--h3)',84,12)}</g>`+rip(y3+8,H-50,8,'#fff')
   :Ld=='cloud'?band(hz+34,'var(--h1)',70,34,'opacity=".75"')+band(y2+34,'var(--h2)',84,40,'opacity=".8"')+band(y3+22,'var(--h3)',76,40)
   :Ld=='space'?band(H-96,'var(--h1)',130,34)+band(H-66,'var(--h2)',110,24)+Array.from({length:9},()=>{const x=r()*W,y=H-84+r()*34,a=6+r()*10;return`<ellipse cx="${N(x)}" cy="${N(y)}" rx="${N(a)}" ry="${N(a*.36)}" fill="var(--tuft)" opacity=".6"/>`}).join('')
   :hill(hz+6,Ld=='city'?6:16,'--h1')+tuft(hz+20,H*.52,8)+hill(y2,Ld=='city'?8:20,'--h2')+tuft(hz+(H-hz)*.42,H*.72,12)+hill(y3,Ld=='city'?8:18,'--h3')+tuft(hz+(H-hz)*.72,H-60,12));
  const rt=route(r,P=='sky'||P=='star');cur.sx=rt.sx;cur.bot=rt.bot;
  const pth=(a)=>`<path d="${rt.d}" fill="none" stroke-linecap="round" stroke-linejoin="round" ${a}/>`;
  $('way').innerHTML={rail:pth('stroke="#6b4a35" stroke-width="13" stroke-dasharray="4 7" style="stroke-linecap:butt"')+pth('stroke="#e9e3da" stroke-width="7"')+pth('stroke="#8d7a6b" stroke-width="3"'),
    road:pth('stroke="#5d5a66" stroke-width="24"')+pth('stroke="#827e8c" stroke-width="20"')+pth('stroke="#fff3c4" stroke-width="2.500" stroke-dasharray="9 10"'),
    river:pth('stroke="#fff" stroke-width="30" opacity=".22"')+pth('stroke="#fff" stroke-width="17" opacity=".22"')+pth('stroke="#a9dcf2" stroke-width="2.500" stroke-dasharray="14 22" transform="translate(0 -5)"')+pth('stroke="#a9dcf2" stroke-width="2.500" stroke-dasharray="10 26" transform="translate(6 6)"'),
    sky:Ld=='cloud'?pth('stroke="#fff" stroke-width="9" stroke-dasharray=".1 15"')+pth('stroke="#5b95dc" stroke-width="5.500" stroke-dasharray=".1 15"'):pth('stroke="#fff" stroke-width="5" stroke-dasharray=".1 13" opacity=".95"'),
    star:pth('stroke="#ffe27a" stroke-width="6" stroke-dasharray=".1 15"')}[P];
  track=$('way').querySelector('path');len=track.getTotalLength();
  // 底部車道與車站
  const ln=(c1,c2,c3,da)=>`<path d="M-20 ${H-34}H${W+20}" stroke="${c1}" stroke-width="22"/><path d="M-20 ${H-34}H${W+20}" stroke="${c2}" stroke-width="18"/><path d="M-20 ${H-34}H${W+20}" stroke="${c3}" stroke-width="2.500" stroke-dasharray="${da}" stroke-linecap="round"/>`,flow=(c,a)=>`<path class="${c}" d="M-40 ${H-36}${'q8-9 16 0t16 0'.repeat(Math.ceil(W/32)+3)}V${H+20}H-40z" ${a}/>`;
  $('lane').innerHTML={dirt:()=>ln('#a9824f','#caa36c','#a9824f','3 13'),road:()=>ln('#5d5a66','#827e8c','#fff3c4','12 12'),stream:()=>ln('#e2d3a4','#5fb4dc','#d8f3fc','14 20'),moon:()=>ln('#7d7aa0','#d7d4e8','#8f8cb4','2 14'),sea:()=>flow('swell s2','fill="#2c7fb6" stroke="#d8f3fc" stroke-width="3" opacity=".92"'),cloud:()=>flow('swell','fill="#fff" stroke="#a9c8ea" stroke-width="3" opacity=".95"')}[M.lane]();
  $('stn').setAttribute('transform',`translate(${rt.sx} ${rt.bot+4})`);
  $('stn').innerHTML=stnSvg(M);
  // 路線取樣，景物避開路線
  const S=[];for(let d=0;d<len;d+=12){const p=track.getPointAtLength(d);S.push([p.x,p.y])}
  const land=P=='sky'||P=='star',mixup=a=>{a=[...a];for(let i=a.length-1;i;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a},hides=['hay','bin','shell','cloudhide','tent','astro'],own=mixup(M.things).sort((a,b)=>hides.includes(b)-hides.includes(a)),names=[...own,...mixup(M.fill)],items=[];
  for(const n of names){let best=null,bs=-1;for(let q=0;q<70;q++){const x=30+r()*(W-60),y=hz+26+r()*(H-52-hz-30);
      if(Math.abs(x-rt.sx)<76&&y>rt.bot-100||y>H-50)continue;
      let near=99;for(const[a,b]of S){const dy=y-14-b,dx=x-a;near=Math.min(near,Math.hypot(dx*.95,dy)-(land?8:0))}
      for(const t of items)near=Math.min(near,Math.hypot(t.x-x,(t.y-y)*1.2)-(Art.THING[n].big||Art.THING[t.n].big?34:26));if(near>bs){bs=near;best={n,x,y}}}
    if(best&&bs>24)items.push(best)}
  items.sort((a,b)=>a.y-b.y);$('things').innerHTML='';
  for(const t of items){const T=Art.THING[t.n],s=(.72+.34*(t.y-hz)/(H-hz))*(T.big?1.08:.98),_=0,e=g(`<g class="tap${T.float&&!still?' bob':''}" style="--b:-${(r()*4).toFixed(1)}s">${T.float?'':'<ellipse cy="1" rx="22" ry="5" fill="#1d3a2a" opacity=".2"/>'}<circle cy="-22" r="32" fill="transparent"/><g class="bod"${r()<.5&&!T.big&&!['icecream','light','robot','house'].includes(t.n)?' transform="scale(-1 1)"':''}>${T.b}</g></g>`,`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)})scale(${s.toFixed(2)})`,$('things'));e.tapInfo={T,x:t.x,y:t.y-50*s,n:t.n}}
  $('veh').innerHTML='';cur.cars=V.parts.map(p=>g(`<ellipse class="sh" rx="34" ry="4" cy="3" fill="#1d3a2a" opacity=".18"/>`+p,'',$('veh')));
  cur.S=S;cur.items=items;cur.hz=hz;found=0;clearTimeout(ft);hideFinds(r);
  movers.forEach(m=>m.el.remove());movers=[];next={sky:1.5,lane:.8,ban:4.5};paintSky()}
// 找一找：每個場景藏五個小東西，找齊就慶祝，過一會兒再藏一次
let found=0,ft=0;const NF=5;
function hideFinds(r=R){const F=cur.M.find,b=$('finds'),put=[];b.innerHTML='';found=0;
  for(let i=0;i<NF;i++){let best=null,bs=-99;for(let q=0;q<50;q++){const x=24+r()*(W-48),y=cur.hz+20+r()*(H-cur.hz-78);if(Math.abs(x-cur.sx)<72&&y>cur.bot-104)continue;
      let near=70;for(const[a,c]of cur.S)near=Math.min(near,Math.hypot(x-a,y-10-c));for(const t of cur.items)near=Math.min(near,Math.hypot(t.x-x,t.y-22-(y-10)));for(const t of put)near=Math.min(near,Math.hypot(t[0]-x,t[1]-y)*.5);
      near+=r()*8;if(near>bs){bs=near;best=[x,y]}}
    if(!best)continue;put.push(best);const e=g(`<g class="tap"><circle cy="-12" r="22" fill="transparent"/><g class="bod peekb" style="--b:-${(r()*3).toFixed(1)}s">${F.b}</g></g>`,`translate(${best[0].toFixed(0)} ${best[1].toFixed(0)})`,b);e.tapInfo={find:1,x:best[0],y:best[1]}}
  hud()}
function hud(){const F=cur.M.find,n=$('finds').children.length,h=$('hud');h.setAttribute('aria-label',`找${F.t}，找到 ${found} ${F.u}`);h.innerHTML=Array.from({length:n+found},(_,i)=>`<svg viewBox="-19 -36 38 40" class="${i<found?'got':''}"><g>${F.b}</g></svg>`).join('')}
function find(e,i){const F=cur.M.find;e.remove();found++;hud();play(F.s);burst(i.x,i.y-10,9);word(found+'',i.x,i.y-16);
  if(!$('finds').children.length){setTimeout(()=>{Sound.notes([[523,0,.16,.35],[659,.14,.16,.35],[784,.28,.16,.35],[1047,.42,.7,.4],[1319,.42,.7,.25]],'triangle');word('全部找到了！',W/2,H*.5);for(let j=0;j<4;j++)setTimeout(()=>burst(50+R()*(W-100),130+R()*(H-240),12),j*220);$('hud').classList.add('all');cur.play&&o_.praise?.(F)},350);clearTimeout(ft);ft=setTimeout(()=>{$('hud').classList.remove('all');hideFinds()},9000)}}
function pose(el,d,flat){const a=track.getPointAtLength(clamp(d-4,0,len)),b=track.getPointAtLength(clamp(d+4,0,len)),p=track.getPointAtLength(clamp(d,0,len));const dx=b.x-a.x,dy=b.y-a.y,h=Math.hypot(dx,dy)||1;let s=clamp(dx/h/.4,-1,1);if(Math.abs(s)<.25)s=s<0?-.25:.25;
  const t=flat?0:clamp(Math.atan2(dy,Math.abs(dx)||.01)*57.3,-24,24);el.setAttribute('transform',`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})scale(${s.toFixed(2)} 1)rotate(${t.toFixed(1)})`)}
function size(){const b=svg.getBoundingClientRect();if(b.width<10||b.height<10)return;k=Math.min(b.width/390,b.height/290);W=Math.round(b.width/k);H=Math.round(b.height/k)}
function show(s){ // {v,seed,f,go,rider,waiter,happy}
  if(!svg)return;const kk=[s.v,s.seed,W,H].join();if(kk!=key){key=kk;build(s.v,s.seed)}
  const V=cur.V,c=cur.cars.length>1?V.cars:[0],front=clamp(s.f,0,1)*(len-(c[0]?96:44))+(c[0]?96:36);
  cur.cars.forEach((el,i)=>pose(el,front-(c[0]?32:0)-c[i],V.flat));
  const r='#k'+s.rider+(s.happy?'h':''),w='#k'+s.waiter+(s.happy?'h':'');
  for(const u of svg.querySelectorAll('.rider'))if(u.getAttribute('href')!=r)u.setAttribute('href',r);
  const q=$('waiter');if(q.getAttribute('href')!=w){q.setAttribute('href',w);for(const u of svg.querySelectorAll('.hide'))u.setAttribute('href','#k'+s.waiter+'h')}
  svg.classList.toggle('go',!!s.go);cur.play=s.play;cur.go=s.go}
// 天空
const PAL={day:['#3b95dc','#8acbf0','#e6f5f2','#9ed08a','#7abf63','#57a648','#ffffff','#cbdff0','#8db7d2','#3f8a45'],dawn:['#6f90cf','#f7bfae','#ffe9bd','#a9c08c','#86ab6a','#609252','#fff1e6','#eebfb4','#a593b8','#4b7a45'],dusk:['#4b4f9b','#f08b6c','#ffd38e','#97995f','#738351','#506c46','#ffdfc4','#cb8a99','#775b8f','#41573a'],night:['#0c1740','#20376d','#46629b','#31606a','#244d54','#193d44','#52699c','#374d80','#26396b','#2f6a63']};
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
function sunTimes(d){const n=Math.floor((d-new Date(d.getFullYear(),0,0))/864e5),dec=-23.44*Math.cos(6.283*(n+10)/365)*Math.PI/180,la=24*Math.PI/180,h=Math.acos(clamp((Math.sin(-.0145)-Math.sin(la)*Math.sin(dec))/(Math.cos(la)*Math.cos(dec)),-1,1))*229.18,B=6.283*(n-81)/364,eq=9.87*Math.sin(2*B)-7.53*Math.cos(B)-1.5*Math.sin(B);return[716-eq-h,716-eq+h]}
let asleep=false,clock=()=>new Date();const setv=(k,v)=>(svg.closest('[data-sky]')||svg).style.setProperty(k,v);
function paintSky(){
  const d=clock(),t=d.getHours()*60+d.getMinutes(),hm=s=>{const m=/^(\d{1,2}):(\d\d)$/.exec(s||'');return m?m[1]*60+ +m[2]:0},st=sunTimes(d);let rise=hm(wx.sunrise)||st[0],set=hm(wx.sunset)||st[1];if(set-rise<300)[rise,set]=st;
  const ks=[[0,'night'],[rise-45,'night'],[rise,'dawn'],[rise+60,'day'],[set-75,'day'],[set-5,'dusk'],[set+45,'night'],[1441,'night']];let i=0;while(i<ks.length-2&&t>=ks[i+1][0])i++;
  const q=clamp((t-ks[i][0])/((ks[i+1][0]-ks[i][0])||1),0,1);let c=PAL[ks[i][1]].map((a,j)=>mix(a,PAL[ks[i+1][1]][j],q));
  const isDay=t>rise-10&&t<set+10,dark=ks[i][1]=='night'&&ks[i+1][1]=='night'?1:ks[i+1][1]=='night'?q:ks[i][1]=='night'?1-q:0,W0=wx.cond;
  const gr={cloudy:['#a9b9c6',.4],rain:['#7f92a3',.58],storm:['#4f5a6c',.72],fog:['#d3dadd',.5],snow:['#c3d0dc',.5]}[W0];
  if(gr){const gg=mix(gr[0],'#1a2444',dark*.75);c=c.map((x,j)=>mix(x,gg,gr[1]*(j<3?1:j<6||j>8?.35:.6)))}
  if(W0=='snow')c=c.map((x,j)=>j>2&&j<6?mix(x,dark>.5?'#8fa3c4':'#f6fafc',.72):x);
  ['s0','s1','s2','h1','h2','h3','cl','cs','mt','tuft'].forEach((n,j)=>setv('--'+n,c[j]));setv('--lit',dark>.5?'#ffd76a':'#cdeefb');
  const M=cur.M;if(M){const dusk=ks[i][1]=='dusk'?1-q:ks[i+1][1]=='dusk'?q:ks[i][1]=='dawn'?1-q:ks[i+1][1]=='dawn'?q:0,sp=M.land=='space';
    if(M.land!='farm')M.pal.forEach((a,j)=>{let x=mix(a,j==4?'#e0b090':'#c9785f',dusk*.3);if(!sp)x=mix(x,'#122350',dark*(M.land=='cloud'?.5:.62));if(gr&&!sp)x=mix(x,mix(gr[0],'#1a2444',dark*.75),gr[1]*.4);if(W0=='snow'&&j<3&&!sp&&M.land!='sea')x=mix(x,dark>.5?'#8fa3c4':'#f6fafc',.7);c[[3,4,5,8,9][j]]=x});
    if(sp){c[0]='#0b1036';c[1]='#1d2160';c[2]='#43358a'}
    ['s0','s1','s2','h1','h2','h3','cl','cs','mt','tuft'].forEach((n,j)=>setv('--'+n,c[j]))}
  const space=M?.land=='space';
  const p=isDay?(t-rise)/(set-rise):((t<rise?t+1440:t)-set)/(1440-set+rise),x=W*(.44+.48*clamp(p,0,1)),y=112-Math.sin(clamp(p,0,1)*3.1416)*26,veil=['cloudy','rain','storm','fog','snow'].includes(W0);
  $('orb').innerHTML=`<g class="tap" opacity="${veil?.45:1}"><circle r="34" fill="${isDay?'#fff3b0':'#dfe8ff'}" opacity=".28"/>`+(isDay?`<g class="bod"><circle r="21" fill="${t>set-70?'#ff9d5c':'#ffe27a'}"/><path d="M-8-2q2-4 5 0M3-2q3-4 5 0M-6 5q6 6 12 0" stroke="#b9742a" stroke-width="2" fill="none" stroke-linecap="round"/></g>`:`<g class="bod"><path d="M6-20A20 20 0 1 0 18 10 17 17 0 0 1 6-20z" fill="#fff4c9"/><path d="M-9 1q2 3 5 0M-6 9q4 3 7 0" stroke="#a58d4e" stroke-width="2" fill="none" stroke-linecap="round"/></g>`)+'</g>';
  $('orb').setAttribute('transform',`translate(${x.toFixed(0)} ${y.toFixed(0)})`);$('orb').tapInfo={orb:isDay?'sun':'moon',x,y:y+44};
  if(space){const X=W*.2,Y=122,wd={rain:'下雨',storm:'打雷',snow:'下雪',cloudy:'多雲',fog:'起霧',partly:'有雲',clear:'晴朗'}[W0]||'晴朗';
    $('orb').innerHTML=`<g class="tap"><circle r="36" fill="#8fd6f5" opacity=".2"/><g class="bod"><circle r="24" fill="#4ea6dc" ${Art.o}/><path d="M-17-14q8-9 17-6 5 7-3 11-6 1-6 8-9 0-8-13zM4 2q9-6 17 0-1 13-11 17-9-6-6-17z" fill="#7cc77a"/>${veil||W0=='partly'?'<path d="M-20 3q-3-7 5-8 5-8 13-2 8-1 7 7-2 4-6 4h-13q-5 0-6-1z" fill="#fff" opacity=".95"/>':''}${['rain','storm'].includes(W0)?'<path d="M-13 7l-3 7M-5 7l-3 7M3 7l-3 7" stroke="#d7ebf7" stroke-width="2.500" stroke-linecap="round"/>':W0=='snow'?'<circle cx="-13" cy="10" r="2" fill="#fff"/><circle cx="-4" cy="12" r="2" fill="#fff"/>':''}<path d="M0-24a24 24 0 0 1 0 48q14-24 0-48z" fill="#0b1036" opacity="${isDay?.18:.62}"/></g></g>`;
    $('orb').setAttribute('transform',`translate(${X.toFixed(0)} ${Y})`);$('orb').tapInfo={earth:`家裡是${isDay?'白天':'晚上'}，${wd}`,x:X+46,y:Y+48}}
  const r=rng(7);$('nightsky').innerHTML=dark>.2&&!veil&&!space?Array.from({length:34},()=>`<circle class="tw" style="animation-delay:-${(r()*4).toFixed(1)}s" cx="${r()*W|0}" cy="${r()*150|0}" r="${(.8+r()*1.6).toFixed(1)}" fill="#fff6d8" opacity="${dark}"/>`).join(''):'';
  const n=veil&&W0!='fog'?5:W0=='partly'?4:3;$('clouds').innerHTML='';if(space){$('fall').innerHTML='';return}for(let j=0;j<n;j++){const s=.75+r()*.6,x=(j+.5)*W/n+(r()-.5)*40,y=100+r()*26;const e=g(`<g class="tap drift" style="animation-delay:-${j*7}s"><g class="bod"><path d="M-52 0q-14-2-10-14 3-10 15-8 1-20 21-20 9-18 28-9 17-6 24 11 17-1 18 14 14 2 11 15-2 11-16 11z" fill="var(--cs)"/><path d="M-46-6q-12-3-7-13 5-7 14-4 3-18 20-16 9-16 25-7 16-5 21 11 14-2 16 11-10-3-14 5-11-7-19 2-13-6-20 4-9-5-15 2-9-2-21 5z" fill="var(--cl)"/></g></g>`,`translate(${x|0} ${y|0})scale(${s.toFixed(2)})`,$('clouds'));e.tapInfo={cloud:1,x,y:y+20}}
  const N=W0=='storm'?60:W0=='rain'?44:W0=='snow'?40:0;$('fall').innerHTML=(W0=='fog'?`<path d="M0 0h${W}v${H}H0z" fill="#e8edef" opacity=".32"/>`:'')+Array.from({length:N},()=>{const x=r()*(W+60)|0,y=(r()*H)|0,z=(W0=='snow'?5+r()*4:.6+r()*.4).toFixed(2);return W0=='snow'?`<circle class="snow" style="animation-duration:${z}s;animation-delay:-${(r()*9).toFixed(1)}s" cx="${x}" cy="${still?y:-10}" r="${(1.6+r()*2).toFixed(1)}" fill="#fff"/>`:`<path class="rain" style="animation-duration:${z}s;animation-delay:-${r().toFixed(2)}s" d="M${x} ${still?y:-30}l-5 18" stroke="#d7ebf7" stroke-width="2" stroke-linecap="round" opacity=".7"/>`}).join('');
  setv('--fallH',H+60+'px')}
// 路過的東西
function banSvg(text,dir){const kite=R()<.5,txt=esc(text),bw=[...text].length*18+30,o=Art.o,flag=`<path d="M0-17q${bw/4}-7 ${bw/2} 0t${bw/2} 0v32q${-bw/4} 7 ${-bw/2} 0t${-bw/2} 0z" fill="#fffdf4" ${o}/><text x="${bw/2}" y="5" font-size="17" text-anchor="middle" fill="#31507f">${txt}</text>`,off=dir>0?-44-bw:44;
  return{w:bw+70,html:`<g class="tap"><rect x="${Math.min(off,-34)}" y="-66" width="${bw+80}" height="78" fill="transparent"/><path d="M${dir>0?-20:20}-20H${dir>0?-46:46}" stroke="${Art.L}" stroke-width="2"/><g transform="translate(${off} -20)" class="flag">${flag}</g><g class="bod"><g transform="scale(${dir} 1)">${Art.tow[kite?'kite':'plane']}</g></g></g>`}}
function spawn(kind){const dir=R()<.5?1:-1;let T,html,w=60,y,m={dir,kind};
  if(kind=='ban'){const all=msgs();if(!all.length)return;let i=R()*all.length|0;if(all.length>1&&i==lastMsg)i=(i+1)%all.length;lastMsg=i;m.msg=all[i];const b=banSvg(m.msg.text,dir);html=b.html;w=b.w;y=106+R()*Math.min(90,H*.2);m.v=62}
  else{const set=kind=='lane'?Art.LANE:Art.SKY;const names=(kind=='lane'?cur.M.cars:cur.M.sky).filter(n=>n!=cur['l'+kind]);const n=pick(names);cur['l'+kind]=n;T=set[n];m.T=T;html=`<g class="tap"><circle cy="-22" r="38" fill="transparent"/><g class="bod"><g transform="scale(${dir*.95} .95)">${T.b}</g></g></g>`;m.v=T.v;y=kind=='lane'?H-(['sea','cloud'].includes(cur.M.lane)?24:28):96+R()*70}
  m.x=dir>0?-50:W+50;m.w=w;m.y=y;m.el=g(html,`translate(${m.x} ${y})`,kind=='lane'?$('cars'):$('fly'));m.el.tapInfo=m;movers.push(m)}
function frame(ts){requestAnimationFrame(frame);const dt=Math.min(.1,(ts-last)/1000||0);last=ts;if(document.hidden||!cur.V||asleep)return;
  if(cur.go&&!still||cur.go){for(const q of['sky','lane','ban']){next[q]-=dt;if(next[q]<=0){const c=movers.filter(m=>m.kind==q).length;if(c<(q=='ban'?1:2))spawn(q);next[q]={sky:5+R()*5,lane:3+R()*4,ban:20+R()*10}[q]}}}
  for(const m of movers){if(m.kind=='lane'&&ts<red)continue;if(m.hold){if(m.until&&ts>m.until)m.hold=m.until=0;continue}m.x+=m.dir*m.v*dt;const y=m.y+(m.kind=='lane'?0:Math.sin(ts/600+m.v)*4);m.el.setAttribute('transform',`translate(${m.x.toFixed(1)} ${y.toFixed(1)})`)}
  movers=movers.filter(m=>{const gone=m.dir>0?m.x-m.w>W+60:m.x+m.w<-60;if(gone)m.el.remove();return!gone})}
// 互動
const PENTA=[523,587,659,784,880,1047,1175,1319];
function word(t,x,y){const e=g(`<text class="word" text-anchor="middle">${esc(t)}</text>`,`translate(${clamp(x,50,W-50).toFixed(0)} ${clamp(y,96,H-30).toFixed(0)})`,$('fx'));setTimeout(()=>e.remove(),1500)}
function burst(x,y,n=8,cs=['#ffd24a','#ff8fa8','#fff','#7fd0f0']){for(let i=0;i<n;i++){const a=6.283*i/n+R(),e=g(`<path class="bit" style="--x:${(Math.cos(a)*(26+R()*20)).toFixed(0)}px;--y:${(Math.sin(a)*(26+R()*20)).toFixed(0)}px" d="M0-6l1.800 4 4.200.500-3 3 .8 4.200L0 3.700l-3.800 2 .8-4.200-3-3L-1.800-2z" fill="${cs[i%cs.length]}"/>`,`translate(${x.toFixed(0)} ${y.toFixed(0)})`,$('fx'));setTimeout(()=>e.remove(),900)}}
function hop(el){const b=el.querySelector('.tap');if(!b)return;b.classList.remove('hop');void b.getBoundingClientRect();b.classList.add('hop')}
const nt=(l,t='triangle')=>Sound.notes(l,t),synth={
duck:()=>nt([0,.22,.42].map(t=>[430,t,.15,.3,{to:250,sus:1,lp:1500}]),'sawtooth'),piano:()=>nt([0,2,4,7,9,12].map((d,i)=>[392*2**(d/12),i*.1,.6,.3])),jingle:()=>nt([[784,0,.25,.3],[988,.14,.25,.3],[1175,.28,.25,.3],[988,.42,.25,.3],[1568,.56,.6,.3]],'sine'),ding:()=>nt([[988,0,.4,.35],[784,.3,.7,.35]],'sine'),
whale:()=>nt([[190,0,1.1,.5,{to:420,sus:1}],[420,1,1.1,.45,{to:150,sus:1}],[380,.05,1,.12,{to:840,sus:1}]],'sine'),dolphin:()=>nt([0,.16,.32,.56].map(t=>[1500,t,.14,.25,{to:2700}]),'sine'),bubbles:()=>nt([0,.11,.2,.34,.43,.58].map(t=>[300+R()*380,t,.11,.4,{to:950+R()*600}]),'sine'),
clack:()=>nt([0,.12,.24,.42,.54].map(t=>[950,t,.05,.5,{to:300}]),'square'),theremin:()=>nt([[392,0,.6,.35,{to:784,sus:1}],[784,.55,.6,.35,{to:523,sus:1}],[523,1.1,.7,.3,{to:660,sus:1}]],'sine'),sonar:()=>nt([[1320,0,.7,.35],[1320,.75,.8,.2]],'sine'),gull:()=>nt([0,.3,.55].map(t=>[1500,t,.24,.16,{to:850,sus:1,lp:3000}]),'sawtooth'),
scale:()=>nt([0,2,4,5,7,9,11,12].map((d,i)=>[523*2**(d/12),i*.13,.4,.35])),roar:()=>nt([[130,0,.9,.6,{to:70,sus:1,lp:700}],[196,0,.8,.4,{to:95,sus:1,lp:900}]],'sawtooth'),flap:()=>nt([0,.16,.32,.48].map(t=>[240,t,.1,.45,{to:110}])),owl:()=>nt([[392,0,.28,.5],[349,.45,.2,.5],[370,.7,.6,.5,{to:330,sus:1}]],'sine'),squeak:()=>nt([0,.13,.3].map(t=>[1700,t,.09,.25,{to:2500}])),
mush:()=>nt([[262,0,.35,.5],[392,.18,.35,.5],[330,.36,.35,.5],[523,.54,.6,.5]],'sine'),alien:()=>nt([[600,0,.16,.2,{to:1100}],[900,.18,.16,.2,{to:500}],[700,.36,.16,.2,{to:1400}],[1200,.54,.26,.2,{to:600}]],'square'),ufo:()=>nt([0,.18,.36,.54,.72].map(t=>[500,t,.17,.3,{to:1300,sus:1}]),'sine'),robot:()=>nt([[440,0,.09,.2],[660,.12,.09,.2],[330,.24,.09,.2],[880,.36,.09,.2],[550,.5,.2,.2]],'square'),
mochi:()=>nt([0,.4,.8].flatMap(t=>[[170,t,.14,.8,{to:70}],[640,t+.2,.08,.25,{to:900}]]),'sine'),pop:()=>nt([[900,0,.07,.7,{to:120}],[1400,.02,.05,.3,{to:300}]],'square'),boing:()=>Sound.notes([[260,0,.35,.4,{to:720}],[300,.3,.3,.3,{to:820}]],'sine'),bells:()=>{const s=R()*4|0;Sound.notes([0,2,4].map((d,i)=>[PENTA[(s+d)%8]*2,i*.13,.7,.25]),'sine')},buzz:()=>Sound.notes([[190,0,.5,.25,{sus:1}],[215,.45,.5,.25,{sus:1}],[180,.9,.5,.25,{sus:1}]],'sawtooth'),boat:()=>Sound.notes([[147,0,1.1,.5,{sus:1,lp:900}],[220,0,1.1,.3,{sus:1,lp:900}]],'sawtooth'),balloon:()=>Sound.notes([[392,0,.4,.3],[523,.18,.4,.3],[659,.36,.6,.3]],'sine'),rocket:()=>Sound.notes([[120,0,1.4,.4,{to:1500,lp:2400}],[180,0,1.4,.25,{to:2200}]],'sawtooth')};
const play=(n,r=1)=>{if(synth[n]){Sound.tune=r;synth[n]();Sound.tune=1}else Sound.clip(n,1.1,r==1?undefined:{rate:r})};
const horn=()=>{if(cur.V)play(cur.V.horn)};
function tap(ev){if(!cur.play)return;const b=svg.getBoundingClientRect(),x=(ev.clientX-b.left)/k,y=(ev.clientY-b.top)/k;let e=ev.target;while(e&&e!=svg&&!e.tapInfo&&e.id!='veh')e=e.parentNode;
  if(!e||e==svg||!e.tapInfo&&e.id!='veh'){const to=cur.M.tone;Sound.notes([[PENTA[clamp(Math.floor(x/W*8),0,7)]*(to=='sawtooth'?.5:1),0,.5,{square:.14,sawtooth:.18}[to]||.3,to=='sine'?{to:PENTA[clamp(Math.floor(x/W*8),0,7)]*1.12}:{}]],to);burst(x,y,6,{farm:['#ff8fa8','#ffe27a','#fff'],city:['#ffc02e','#7fd0f0','#ff8fa8'],sea:['#d8f3fc','#fff','#8fd6f5'],cloud:['#fff','#ffd1e0','#d9ecff'],wood:['#8fce6a','#e8883a','#ffc02e'],space:['#ffe27a','#bfe0ff','#dcb8fa']}[cur.M.land]);return}
  if(e.id=='veh'){horn();burst(x,y,8);$('veh').classList.remove('hop2');void $('veh').getBoundingClientRect();$('veh').classList.add('hop2');return}
  const i=e.tapInfo;if(i.find){find(e,i);return}Fun.act(e);if(i.earth){play('sonar');word(i.earth,i.x+40,i.y);return}
  if(i.msg){if(i.hold)return;i.hold=1;e.classList.add('talk');const t0=performance.now(),end=()=>setTimeout(()=>{i.hold=0;e.classList.remove('talk')},Math.max(0,2000-(performance.now()-t0)));burst(x,y,8);let p=i.msg.pcm&&Sound.playPcm(i.msg.pcm);if(p)setTimeout(end,p.dur*1000+300);else if(i.msg.pcm&&!Sound.on)setTimeout(end,1500);else Sound.say(i.msg.text,end);return}
  if(i.orb){Sound.notes(i.orb=='sun'?[[659,0,.2,.3],[784,.12,.2,.3],[1047,.24,.5,.3]]:[[523,0,.5,.3],[440,.3,.5,.3],[392,.6,.9,.3]],'sine');word(i.orb=='sun'?'太陽公公':'月亮晚安',i.x,i.y+10);burst(i.x,i.y-40,10,['#ffe27a','#fff']);return}
  if(i.cloud){const s=wx.cond=='storm';Sound.clip(s?'thunderstorm':'water_drops',1.1);word(s?'轟隆隆～':'滴滴答～',i.x,i.y+26);for(let j=0;j<9;j++){const d=g(`<path class="drop" style="animation-delay:${(R()*.5).toFixed(2)}s" d="M0 0q-4 6 0 8 4-2 0-8z" fill="#5fb6ea"/>`,`translate(${(i.x-34+R()*68).toFixed(0)} ${i.y.toFixed(0)})`,$('fx'));setTimeout(()=>d.remove(),1700)}return}
  if(i.kind){i.hold=1;i.until=performance.now()+1300;play(i.T.s,Fun.rate());Fun.flourish(.35);word(i.T.t,i.x,i.y-52);burst(i.x,i.y-24,6);return}
  if(i.n=='light'){red=performance.now()+3500;e.classList.add('stop');setTimeout(()=>e.classList.remove('stop'),3500)}
  i.c=(i.c||0)+1;play(i.T.s,i.c>1?Fun.rate():1);if(i.c%3==0){setTimeout(()=>play(i.T.s,1.26),450);burst(i.x,i.y,14)}else Fun.flourish(.4);word(i.T.t,i.x,i.y);clearTimeout(i.ot);e.classList.remove('open');void e.getBoundingClientRect();e.classList.add('open');i.ot=setTimeout(()=>e.classList.remove('open'),2400)}
function party(name){$('fx').innerHTML='';const cs=['#e8503a','#ffc02e','#5bb5d6','#7ccb4f','#ff8fa8','#fff'];const box=$('conf');box.innerHTML=Array.from({length:70},(_,i)=>`<i style="left:${(R()*100).toFixed(1)}%;background:${cs[i%6]};animation-delay:${(R()*3.5).toFixed(2)}s;animation-duration:${(2.4+R()*2).toFixed(2)}s;--r:${R()*900-450|0}deg;--d:${R()*90-45|0}px;${i%3?'':'border-radius:50%'}"></i>`).join('')+(name?`<b>♪ ${esc(name)}</b>`:'');
  for(let j=0;j<6;j++)setTimeout(()=>{if(box.innerHTML)burst(60+R()*(W-120),110+R()*70,14)},j*700)}
const calm=()=>{$('conf').innerHTML=''};
let o_={};function init(el,o){svg=el;o_=o;msgs=o.msgs;clock=o.clock||clock;svg.innerHTML=`<defs><linearGradient id="skyg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--s0)"/><stop offset=".28" stop-color="var(--s1)"/><stop offset=".46" stop-color="var(--s2)"/></linearGradient></defs><rect x="-20" y="-20" width="2400" height="1600" fill="var(--s2)"/><rect id="skyr" width="100%" height="100%" fill="url(#skyg)"/><g id="nightsky"></g><g id="orb"></g><g id="clouds"></g><g id="land"></g><g id="way"></g><g id="lane"></g><g id="things"></g><g id="finds"></g><g id="stn"></g><g id="veh"></g><g id="cars"></g><g id="fly"></g><g id="fall" pointer-events="none"></g><g id="fx" pointer-events="none"></g>`;
  size();svg.addEventListener('click',tap);const ro=new ResizeObserver(()=>{const a=W,b=H;size();if(a!=W||b!=H)o.redraw()});ro.observe(svg);requestAnimationFrame(frame);setInterval(paintSky,60000)}
// 電視版共用：畫天空、車站、橫幅，播放同一套音效
const sky=(el,M,w,h,weather)=>{svg=el;W=w;H=h;cur={M};wx=weather||wx;paintSky()};
return{set asleep(v){asleep=v},sky,stnSvg,banSvg,play,rng,mix,init,show,horn,party,calm,setWeather(w){wx=w||{cond:'clear'};if(cur.V)paintSky()},get theme(){return cur.M},get movers(){return movers},spawn}
})();

// 倒數計時：數字給大人，會變小的圓餅給還不識字的孩子
const Timer={make(el){el.classList.add('tmr');el.innerHTML='<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#fff" stroke="#17335c" stroke-width="4"/><circle class="pie" cx="50" cy="50" r="21" fill="none" stroke-width="42" transform="rotate(-90 50 50)"/></svg><b role="timer"></b>'},
  set(el,ms,dur){if(!el.firstChild)this.make(el);const s=Math.max(0,Math.ceil(ms/1000)),f=Math.max(0,Math.min(1,ms/dur)),L=2*Math.PI*21,a=(f*L).toFixed(1),p=el.querySelector('.pie'),b=el.querySelector('b'),c=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
    if(p.dataset.a!=a){p.dataset.a=a;p.style.strokeDasharray=a+' '+(L+1)}if(b.textContent!=c)b.textContent=c;
    el.classList.toggle('mid',f<=.5&&f>.25&&s>10);el.classList.toggle('low',f<=.25||s<=10);el.classList.toggle('ten',s<=10&&s>0)}};
