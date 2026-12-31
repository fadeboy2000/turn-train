// 手機和電視共用的資料（存在自己的 Google Drive）：斷線時先記在裝置裡，連上再補送
const Cloud=(()=>{
let base=null,cb={},srv=null,vs=[],q=[],K='',busy=false,online=false,timer=0;
const id=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12),put=(k,v)=>{try{localStorage.setItem(K+k,JSON.stringify(v))}catch(e){}},get=(k,d)=>{try{return JSON.parse(localStorage.getItem(K+k))??d}catch(e){return d}};
async function call(p,o={}){const c=typeof AbortController!='undefined'?new AbortController():null,t=setTimeout(()=>c?.abort(),o.wait||30000);try{const r=await fetch(base.url,{method:'POST',cache:'no-store',credentials:'omit',body:JSON.stringify({k:base.key,m:o.method||'GET',p,b:o.body}),signal:c?.signal});const a=await r.json();if(a.s!=200){const e=new Error(a.j?.error||a.s);e.status=a.s;throw e}return a.j}finally{clearTimeout(t)}}
// 伺服器的狀態，加上還沒送出的變更
function view(){if(!srv)return null;const s={...srv.state};for(const o of q){s.stars=Math.max(0,s.stars+(o.add||0));Object.assign(s,o.set)}return s}
const tell=()=>{const s=view();if(s)cb.state?.(s,online)};
async function take(r){srv={ver:r.ver,state:r.state};put('srv',srv);const old=new Map(vs.map(v=>[v.id,v])),l=[];let ch=r.voices.length!=vs.length;
  for(const v of r.voices){let o=old.get(v.id);if(!o){ch=true;o={id:v.id,text:v.text,secs:v.secs};if(v.has)try{o.pcm=(await call('voice/'+v.id)).pcm}catch(e){srv.ver=0;continue}}l.push(o)}
  if(ch){vs=l;put('voices',vs);cb.voices?.(vs)}}
async function sync(){if(busy||!base)return;busy=true;try{while(q.length){const o=q[0];let r;try{r=await call('sync',{method:'POST',body:o})}catch(e){if(!([400,409].includes(e.status)))throw e}q.shift();put('q',q);if(r){online=true;await take(r)}}
    let r=await call('sync');if(!r.seeded&&cb.seed)r=await cb.seed(b=>call('seed',{method:'POST',body:{op:id(),...b}}));online=true;if(!srv||r.ver!=srv.ver||r.voices.length!=vs.length)await take(r)}catch(e){online=false;if(!srv)cb.none?.(e.status==404)}busy=false;tell()}
return{
// 連線資料：<部署編號>.<密碼>
link(s){const m=/^#?([\w-]{20,})\.(\w{16,})$/.exec(s||'');return m&&{url:`https://script.google.com/macros/s/${m[1]}/exec`,key:m[2]}},
init(b,c,k='cloud-'){base=b;cb=c;K=k;q=get('q',[]);srv=get('srv',null);vs=get('voices',[]);if(vs.length)cb.voices?.(vs);tell();sync();clearInterval(timer);timer=setInterval(()=>{if(!document.hidden)sync()},20000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()})},
send(o){q.push({op:id(),add:o.add||0,set:o.set||{}});put('q',q);sync()},sync,
async addVoice(d){const op=id();let e;for(let i=0;i<3;i++)try{await take(await call('voice',{method:'POST',body:{op,text:d.text,secs:d.secs||0,pcm:d.pcm||null}}));return}catch(x){e=x;if(x.status)break}e.code=e.message;throw e},
kids:()=>call('kids'),
async addClip(f,text){const data=await new Promise((r,j)=>{const x=new FileReader();x.onload=()=>r(x.result.split(',')[1]);x.onerror=j;x.readAsDataURL(f)});await call('clip',{method:'POST',wait:180000,body:{op:id(),text,type:(f.type||'video/mp4').split(';')[0],data}})},
async delVoice(i){await take(await call('voice/'+i,{method:'DELETE'}))},
get voices(){return vs},get seeded(){return!!srv},get online(){return online},get pending(){return q.length}}
})();
// 天氣：直接查氣象資料，手機和電視相同
const Weather=(()=>{
const CITY={台北:[25.04,121.56],板橋:[25.01,121.46],三重:[25.06,121.49],基隆:[25.13,121.74],桃園:[24.99,121.3],新竹:[24.81,120.97],苗栗:[24.56,120.82],台中:[24.15,120.67],彰化:[24.08,120.54],南投:[23.91,120.69],雲林:[23.71,120.43],嘉義:[23.48,120.45],台南:[22.99,120.21],高雄:[22.63,120.3],屏東:[22.67,120.49],宜蘭:[24.75,121.75],花蓮:[23.98,121.6],台東:[22.76,121.14],澎湖:[23.57,119.58],金門:[24.43,118.32],馬祖:[26.16,119.95]};
const wmo=c=>c<1?'clear':c<3?'partly':c==3?'cloudy':c<50?'fog':c<70||c>=80&&c<=82?'rain':c<80||c==85||c==86?'snow':'storm',J=async u=>{const r=await fetch(u);if(!r.ok)throw 0;return r.json()};
async function where(n){n=n.replace(/臺/g,'台');const k=Object.keys(CITY).find(c=>n.includes(c));if(k)return CITY[k];const j=await J('https://geocoding-api.open-meteo.com/v1/search?count=10&language=zh&name='+encodeURIComponent(n)),l=j.results||[],g=l.find(x=>x.country_code=='TW')||l[0];if(!g)throw 0;return[g.latitude,g.longitude]}
return{CITY,async get(n){const c=await where(n),j=await J(`https://api.open-meteo.com/v1/forecast?latitude=${c[0]}&longitude=${c[1]}&current=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`),hm=s=>String(s||'').slice(11,16);return{cond:wmo(j.current.weather_code),temp:Math.round(j.current.temperature_2m),sunrise:hm(j.daily.sunrise[0]),sunset:hm(j.daily.sunset[0])}}}
})();
