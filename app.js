{
const HOME=!!window.FAMILY,$=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const ACT=['一起選週末電影','一起去公園','一起做點心','一起搭棉被帳篷'],KEY='turn-train-1';
const DEF={stars:0,goal:5,secs:120,names:['藍寶','紅寶'],sound:true,plan:-1,city:'',wx:'auto',turn:{phase:'home'}};
const WX={auto:'自動',clear:'晴',partly:'晴時多雲',cloudy:'陰',rain:'雨',storm:'雷雨',fog:'霧',snow:'雪'},VEH=Object.keys(Art.VEH);
const newRide=()=>{const old=S?.turn?.v,l=VEH.filter(v=>v!=old);return{v:l[Math.random()*l.length|0],seed:Math.random()*1e9|0}};
const okTurn=t=>t&&typeof t.phase=='string'&&(t.phase=='home'||t.phase=='reward'||[0,1].includes(t.who))?t:{phase:'home'};
const num=(v,d,a,b)=>Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):d;
const clean=o=>({stars:num(o.stars,0,0,999),goal:num(o.goal,5,3,30),secs:num(o.secs,120,20,3600),names:[0,1].map(i=>String(o.names?.[i]||DEF.names[i]).slice(0,8)),sound:o.sound!==false,plan:num(o.plan,-1,-1,3),city:String(o.city||'').slice(0,20),wx:WX[o.wx]?o.wx:'auto',turn:okTurn(o.turn)});
let S=clean(DEF),pend={add:0,keys:{}},shown='',ref=null,ready=false,busy=false,again=false,picks=[-1,-1],warned=false,lock=null;
try{const j=JSON.parse(localStorage.getItem(KEY));if(j){S=clean(j.S);pend=j.pend||pend}}catch{}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({S,pend}))}catch{}};
// 星星以「增減」合併，其他欄位以最後修改為準
function put(o){
  for(const k in o){if(k=='stars'){const v=Math.max(0,o.stars);pend.add+=v-S.stars;S.stars=v}else{S[k]=o[k];pend.keys[k]=1}}
  keep();draw();push();
}
function take(r){const m=clean(r);m.stars=Math.max(0,m.stars+pend.add);for(const k in pend.keys)m[k]=S[k];S=m;Sound.on=S.sound;keep();draw();applyWx()}
async function push(){
  if(!ref||!ready)return;if(busy){again=true;return}
  busy=true;const sent=pend;pend={add:0,keys:{}};
  try{if(HOME){const set={};for(const k in sent.keys)if(k!='turn'&&k!='sound')set[k]=S[k];if(sent.add||Object.keys(set).length)Cloud.send({add:sent.add,set})}else await ref.set(JSON.parse(JSON.stringify(S)));if(!HOME)$('sync').textContent='星星和設定已存到雲端。'}
  catch{pend={add:sent.add+pend.add,keys:{...sent.keys,...pend.keys}};$('sync').textContent='目前只存在這支手機。';again=false}
  keep();busy=false;if(again){again=false;push()}
}
$('sync').textContent='目前只存在這支手機。';
if(HOME)setTimeout(()=>{const L=(Cloud.link(location.hash)&&location.hash)||localStorage.getItem('tt-link'),C=Cloud.link(L);if(!C)return;try{localStorage.setItem('tt-link',L)}catch{}
  const face=P=>{const d=Kids.make(P);if(d)$('kids').innerHTML=d};try{const P=JSON.parse(localStorage.getItem('tt-kids'));if(P)face(P)}catch{}let got=false;
  $('sync').textContent='連線中…';Cloud.init(C,{none(k){$('sync').textContent=k?'連線密碼不對，請用電視上的 QR code 重新打開。':'目前沒有連上 Google Drive，連上後會自動補送。'},state(s,on){ref=ref||{};const first=!ready;ready=true;$('sync').textContent=on?'星星、設定和錄音存在你的 Google Drive，和電視共用。':'目前沒有連上 Google Drive，連上後會自動補送。';if(on&&!got){got=true;Cloud.kids().then(P=>{face(P);try{localStorage.setItem('tt-kids',JSON.stringify(P))}catch{}}).catch(()=>{got=false})}take({...S,...s});if(first&&(pend.add||Object.keys(pend.keys).length))push()},voices(l){voices=l.map(v=>({...v,secs:Number(v.secs)||0}));drawV()}})},0);
else(async()=>{try{const db=await window.claude?.use?.('db');if(!db)return;ref=db.doc('family/main');
  ref.onSnapshot(s=>{if(s.metadata?.fromCache||busy)return;const first=!ready;ready=true;$('sync').textContent='星星和設定已存到雲端。';if(s.exists)take(s.data());if(first&&(pend.add||Object.keys(pend.keys).length))push()},()=>{$('sync').textContent='目前只存在這支手機。'})}catch{}})();

const wake=()=>Sound.start();addEventListener('pointerup',wake);addEventListener('keydown',wake);
const say=t=>Sound.say(t),ding=()=>Sound.notes([[880,0,.3],[1175,.12,.3],[1568,.24,.7]]);
async function awake(on){try{if(on&&!lock){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>lock=null)}else if(!on&&lock)await lock.release()}catch{}}

const T=()=>S.turn,go=(turn,more={})=>{const t=T();if(!turn.v&&t.v&&turn.phase!='home')turn={v:t.v,seed:t.seed,...turn};put({...more,turn})},left=()=>T().endsAt?Math.max(0,T().endsAt-Date.now()):T().left??0;
const pic=i=>`<svg aria-hidden="true"><use href="#k${i}"/></svg>`,nm=i=>esc(S.names[i]);
const bubble=(i,t,a)=>`<div class="say ${i?'r':''}">${pic(i)}<button class="bub k${i}" data-a="${a||'hear'}" data-t="${t}">${t}<small>${a?'說完點這裡':'點一下聽聽看'}</small></button></div>`;
const span=s=>s<60?s+' 秒':s/60+' 分鐘',hold=(a,t,c='')=>`<button class="hold ${c}" data-h="${a}">${t}</button>`;
const V={
home:()=>(S.plan>=0?`<div class="plan"><b>約好了：${ACT[S.plan]}</b><button data-a="planned">做完了</button></div>`:'')+(S.stars>=S.goal?`<button class="go" data-a="reward">星星集滿了！一起選活動</button>`:'')+
 `<h2>${want3?'3D 冒險，誰想玩？':'誰想玩玩具？'}</h2><div class="two">${[0,1].map(i=>`<button class="kid k${i}" data-a="want" data-i="${i}">${pic(i)}${nm(i)}</button>`).join('')}</div><button class="m3 ${want3?'on':''}" data-a="m3">${want3?'換回原本玩法':'玩 3D 冒險'}</button>${Ride3D.why?`<p>${Ride3D.why.replace(/</g,'')}</p>`:''}<button class="link" data-a="set">每趟 ${span(S.secs)}，點這裡調整</button>${S.city||S.wx!='auto'?'':'<button class="link" data-a="set">填上城市，天空就會跟著當地天氣變</button>'}`,
ask:t=>`<h2>${nm(t.who)}先問一聲</h2>${bubble(t.who,'我可以玩嗎？')}<p>${nm(1-t.who)}，你想怎麼回答？</p><div class="two"><button class="ans k${1-t.who}" data-a="yes"><svg aria-hidden="true"><use href="#i-give"/></svg>好，換你玩</button><button class="ans k${1-t.who}" data-a="later"><svg aria-hidden="true"><use href="#i-train"/></svg>我再玩一趟，<br>到站就換你</button></div><button class="link" data-a="home">回上一步</button>`,
ready:t=>`<h2>${nm(t.who)}先玩，到站換${nm(1-t.who)}</h2>${bubble(1-t.who,'好，我等你')}${hold('start',want3?'爸媽按住：3D 發車':'爸媽按住發車','go')}${hold('start3',want3?'爸媽按住：用原本玩法發車':'爸媽按住：玩 3D 冒險')}<button class="link" data-a="home">回上一步</button>`,
ride:t=>`<h2 id="msg"></h2><p>${t.d3?'點灰灰的朋友，發射泡泡。左右滑可以換邊。':'點點看畫面裡的東西。'}下面三顆由爸媽按住。</p><div class="three">${hold('pause',t.endsAt?'暫停':'繼續開')}${hold('arrive','提早到站')}${hold('home','結束')}</div>`,
arrive:t=>`<h2>到站囉！</h2>${bubble(t.who,'換你玩','said')}<p>${nm(t.who)}把玩具交給${nm(1-t.who)}</p>`,
thanks:t=>`<h2>${nm(t.who)}拿到玩具了</h2>${bubble(t.who,'謝謝你')}${hold('star',want3?'爸媽按住：得一顆星，3D 發車':'爸媽按住：得一顆星，再發車','go')}${hold('star3',want3?'爸媽按住：得一顆星，換回原本玩法':'爸媽按住：得一顆星，玩 3D 冒險')}${hold('starend','爸媽按住：得一顆星，玩到這裡')}`,
reward:()=>{const same=picks[0]>=0&&picks[0]==picks[1],n=picks[0]<0?0:picks[1]<0?1:-1,full=S.stars>=S.goal;
 return `<h2>${!full?`再 ${S.goal-S.stars} 顆星，就能一起選活動`:same?'選好了，一起去！':n>=0?nm(n)+'想選哪個？':'不一樣耶，商量一下再選'}</h2>${full&&n>=0?`<div class="face">${pic(n)}</div>`:''}<div class="two">${ACT.map((a,i)=>`<button class="act ${same&&picks[0]==i?'same':''}" data-a="pick" data-i="${i}" ${full?'':'disabled'}><svg><use href="#a${i}"/></svg>${a}<span>${picks.map((p,k)=>p==i?pic(k):'').join('')}</span></button>`).join('')}</div>${full&&same?hold('choose','爸媽按住：就選這個','go'):full&&n<0?'<button class="go" data-a="repick">商量好了，重新選</button>':''}<button class="link" data-a="home">回首頁</button>`}
};
function draw(){
  const t=T(),k=JSON.stringify([t,picks,S.names,S.plan,S.stars,S.goal,S.secs,S.city,S.wx,want3,Ride3D.why]);
  $('sn').textContent=S.stars+' / '+S.goal;$('vg').textContent=S.goal;$('vs').textContent=S.stars;
  $('secs').innerHTML=[20,60,120,180,300,600,900].map(s=>`<button data-sec="${s}" aria-pressed="${s==S.secs}">${s==20?'試玩 20 秒':span(s)}</button>`).join('');
  $('snd').textContent=S.sound?'開':'關';$('snd').setAttribute('aria-pressed',S.sound);
  if(k!=shown){shown=k;const f=document.activeElement?.dataset?.a;$('panel').innerHTML='<div>'+(V[t.phase]||V.home)(t)+'</div>';if(f)$('panel').querySelector(`[data-a="${f}"]`)?.focus({preventScroll:true})}
  tick();
}
let base={v:VEH[Math.random()*VEH.length|0],seed:Math.random()*1e9|0};
function tick(){
  const t=T(),ms=left(),on=t.phase=='ride',end=t.phase=='arrive'||t.phase=='thanks',v=Art.VEH[t.v]?t.v:base.v,seed=Number.isFinite(t.seed)?t.seed:base.seed;
  let r=t.phase=='thanks'||t.phase=='ask'?1-t.who:t.who;if(r!==0&&r!==1)r=0;
  Scene.show({v,seed,f:on?1-ms/t.dur:end?1:0,go:on&&!!t.endsAt,rider:r,waiter:1-r,happy:end,play:on||t.phase=='home'});$('scene').classList.toggle('party',t.phase=='arrive');ride3(t,v,seed,r,on,end);
  document.body.classList.toggle('riding',on);$('tmr').hidden=!on;if(on)Timer.set($('tmr'),ms,t.dur);
  if(on&&$('msg')){
    const near=ms<Math.min(60000,t.dur*.25),m=!t.endsAt?Art.VEH[v].name+'休息中':near?`快到站囉，${S.names[t.who]}準備換人`:`${S.names[t.who]}玩，${S.names[1-t.who]}在車站等`;
    if($('msg').textContent!=m)$('msg').textContent=m;
    
    if(near&&t.endsAt&&!warned&&ms>0){warned=true;Scene.horn();setTimeout(()=>{if(T().phase=='ride')say('快到站了')},2200)}
    if(t.endsAt&&ms<=0)arrive();
  }
}
// 3D 冒險：同一趟路，換成第一人稱畫面
let want3=localStorage.getItem('tt-3d')=='1';const set3=v=>{if(v&&!Ride3D.ok)v=false;want3=v;localStorage.setItem('tt-3d',v?'1':'0')};let k3='';function ride3(t,v,seed,r,on,end){if(!t.d3||!(on||end)||!Ride3D.ok){if(Ride3D.on){Ride3D.hide();Scene.asleep=false}k3='';return}
  const k=[v,seed,r,t.phase=='thanks'?'':0].join();if(!Ride3D.on){if(!Ride3D.scene({v,seed,driver:r}))return;Scene.asleep=true;Ride3D.start();k3=''}
  else if(on&&k3!=''&&k3!=k){Ride3D.scene({v,seed,driver:r});Ride3D.start()}
  if(on){k3=k;Ride3D.pause(!t.endsAt)}else if(k3!='end'){k3='end';Ride3D.pause(false);if(t.phase=='arrive')Ride3D.arrive(()=>Ride3D.cheer())}}
let voiceT=0;
function depart(who,more){setTimeout(()=>Sound.prep(),1500);warned=false;Sound.hush();Scene.calm();clearTimeout(voiceT);const dur=S.secs*1000,ride=more?newRide():{v:T().v,seed:T().seed};if(!ride.v)Object.assign(ride,newRide());awake(true);go({phase:'ride',who,dur,endsAt:Date.now()+dur,...ride,d3:want3},more);Scene.horn();voiceT=setTimeout(()=>{if(T().phase=='ride'){if(T().d3){say('3D 冒險，出發囉。點灰灰的朋友，發射泡泡');return}const F=Art.THEME[T().v].find;say(`${Art.VEH[T().v].name}出發囉。找找看，${F.t}在哪裡？`)}},1500)}
function arrive(){awake(false);clearTimeout(voiceT);window.speechSynthesis?.cancel();const p=Sound.party(),n=S.names[T().who];go({phase:'arrive',who:T().who,d3:T().d3});Scene.party(p.name);voiceT=setTimeout(()=>{if(T().phase=='arrive')say(`到站囉。${n}，請說，換你玩`)},p.dur*1000)}
const A={
want:e=>{const i=+e.dataset.i;go({phase:'ask',who:i,...newRide()});say(`${S.names[i]}，請說，我可以玩嗎？`)},
hear:e=>say(e.dataset.t),yes:()=>{const w=T().who;go({phase:'thanks',who:w});say(`好，換你玩。${S.names[w]}，請說，謝謝你`)},later:()=>{const w=T().who;go({phase:'ready',who:1-w});say(`我再玩一趟，到站就換你。${S.names[w]}，請說，好，我等你`)},
said:()=>{Sound.hush();Scene.calm();clearTimeout(voiceT);ding();go({phase:'thanks',who:1-T().who,d3:T().d3});setTimeout(()=>say(`${S.names[T().who]}，請說，謝謝你`),700)},
home:()=>{awake(false);Sound.hush();Scene.calm();clearTimeout(voiceT);base=newRide();picks=[-1,-1];go({phase:'home'})},set:()=>openSet(),planned:()=>put({plan:-1}),
reward:()=>{picks=[-1,-1];go({phase:'reward'});if(S.stars>=S.goal)say(`星星集滿了！${S.names[0]}想選哪個？`)},repick:()=>{picks=[-1,-1];draw()},
pick:e=>{const n=picks[0]<0?0:picks[1]<0?1:-1;if(n<0)return;picks[n]=+e.dataset.i;const d=n&&picks[0]!=picks[1];if(n&&!d)ding();say(ACT[picks[n]]+(d?'。不一樣耶，商量一下再選':n?'':`。${S.names[1]}想選哪個？`));draw()},
m3:()=>{set3(!want3);draw()},start:()=>depart(T().who),start3:()=>{set3(!want3);depart(T().who)},arrive,
pause:()=>{const t=T();if(t.endsAt)go({phase:'ride',who:t.who,dur:t.dur,left:left(),d3:t.d3});else{awake(true);go({phase:'ride',who:t.who,dur:t.dur,endsAt:Date.now()+t.left,d3:t.d3})}},
star:()=>{pop();depart(T().who,{stars:S.stars+1})},star3:()=>{pop();set3(!want3);depart(T().who,{stars:S.stars+1})},starend:()=>{pop();ding();go({phase:'home'},{stars:S.stars+1})},
choose:()=>{const p=picks[0];picks=[-1,-1];ding();go({phase:'home'},{plan:p,stars:S.stars-S.goal})}
};
function pop(){const b=$('stars');b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop')}
$('panel').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)A[b.dataset.a](b)});
let ht=0,hb=null;
const down=b=>{if(hb)return;hb=b;b.classList.add('on');ht=setTimeout(()=>{const a=b.dataset.h;up();if(b.isConnected)A[a]()},800)},up=()=>{clearTimeout(ht);hb?.classList.remove('on');hb=null};
$('panel').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-h]');if(b){wake();down(b)}});
for(const x of['pointerup','pointercancel','keyup','blur'])addEventListener(x,up);
$('panel').addEventListener('keydown',e=>{const b=e.target.closest('[data-h]');if(b&&(e.key=='Enter'||e.key==' ')){e.preventDefault();if(!e.repeat)down(b)}});
addEventListener('contextmenu',e=>{if(e.target.tagName!='INPUT')e.preventDefault()});
const dlg=$('set');function openSet(){$('city').value=S.city;wxNote();$('n0').value=S.names[0];$('n1').value=S.names[1];dlg.showModal()}
$('gear').onclick=openSet;$('done').onclick=()=>dlg.close();dlg.addEventListener('close',()=>stopRec?.());
$('stars').onclick=()=>{if(['home','reward'].includes(T().phase))A.reward()};
$('secs').onclick=e=>{const b=e.target.closest('[data-sec]');if(b)put({secs:+b.dataset.sec})};
$('snd').onclick=()=>{put({sound:!S.sound});Sound.on=S.sound};
for(const i of[0,1])$('n'+i).onchange=e=>{const n=[...S.names];n[i]=e.target.value.trim()||DEF.names[i];put({names:n})};
dlg.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const[k,d]=b.dataset.s.split(',');put({[k]:num(S[k]+ +d,0,k=='goal'?3:0,k=='goal'?30:999)})});
async function fresher(){if(!HOME||T().phase!='home'||dlg.open)return;try{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'}),v=(await r.json()).v,me=document.documentElement.dataset.v;if(v&&me&&v!=me&&sessionStorage.getItem('up')!=v&&T().phase=='home'&&!dlg.open){sessionStorage.setItem('up',v);const u=new URL(location.href);u.searchParams.set('v',v);location.replace(u.href)}}catch{}}
setTimeout(fresher,3000);setInterval(()=>{if(!document.hidden)fresher()},9e5);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){fresher();tick();autoWx();if(T().phase=='ride'&&T().endsAt)awake(true)}});

// 爸媽的話
const SAMPLE=['你等得好棒','快輪到你囉','輪流玩真好玩','愛你喔','一起玩最開心'].map(text=>({text}));
const LINK=HOME?location.href.split('#')[0]+(Cloud.link(location.hash)?location.hash:localStorage.getItem('tt-link')||''):'',inApp=/iPhone|iPad|iPod/.test(navigator.userAgent)&&!/Safari\//.test(navigator.userAgent);
let msg3=null,vdb=null,voices=[],stopRec=null,playing=null,vbusy=false;
const vm=t=>{$('vm').textContent=t;if(t)$('vm').scrollIntoView({block:'nearest'})},help=(on,go)=>{$('vh').hidden=!on;if(go)$('vh').scrollIntoView({block:'end'})};
if(HOME){$('vh').querySelector('b').textContent='這裡沒有開放麥克風';$('vh').querySelector('ol').innerHTML='<li>用 Safari 打開這一頁，再按一次「開始錄音」。</li><li>跳出詢問時，選「允許」。</li><li>如果之前選了不允許，請到 iPhone 的設定，在 Safari 的「麥克風」改成「詢問」。</li>'}$('vu').value=LINK;$('vu').onfocus=()=>$('vu').select();if(inApp)help(true);
$('vk').onclick=async()=>{let ok=false;try{await navigator.clipboard.writeText(LINK);ok=true}catch{try{$('vu').focus();$('vu').setSelectionRange(0,999);ok=document.execCommand('copy')}catch{}}$('vk').textContent=ok?'複製好了，請到 Safari 貼上':'請長按下面的連結來複製';setTimeout(()=>{$('vk').textContent='複製連結'},5000)};
function drawV(){const b=$('vl');b.innerHTML=voices.map((v,i)=>`<div class="vi"><span>${esc(v.text)}（${v.pcm?v.secs+' 秒':'只有文字'}）</span><button data-vp="${i}">播放</button><button data-vd="${i}">刪除</button></div>`).join('')||'<p>還沒有錄音。現在先飄過內建句子，由手機的聲音念出來。</p>'}
async function save(doc){
  if(voices.length>=20){vm('最多存 20 段，請先刪掉一段。');return}
  if(vdb&&(!HOME||Cloud.link(localStorage.getItem('tt-link')))){await vdb.add({...doc,at:Date.now()});vm('存好了。孩子玩的時候就會飄過。')}else{voices.push(doc);drawV();vm('目前連不到雲端，這一段關掉頁面就會消失。')}
  $('vt').value=''}
async function addVoice(f){
  if(vbusy)return;vbusy=true;const text=$('vt').value.trim();vm('處理中，請稍等…');
  try{await save({text:text||'爸媽的話',...await Sound.packFile(f)});if(HOME&&Cloud.link(localStorage.getItem('tt-link'))&&/^video/.test(f.type)&&f.name){if(f.size>2e7)vm('聲音存好了。影片太大，沒有放進 Google Drive。');else{vm('聲音存好了，正在把影片放進 Google Drive，請先不要關掉頁面。');Cloud.addClip(f,text).then(()=>vm('聲音和影片都存進 Google Drive 了。'),()=>vm('聲音存好了，影片沒有放成功，可以再拍一次。'))}}}
  catch(e){vm(e?.message=='silent'?'沒有錄到聲音，請靠近一點再試。':e?.message=='big'?'影片太大了，請拍短一點，大約十秒就好。':e?.code=='full'?'最多存 20 段，請先刪掉一段。':e?.code?'存不起來，請稍後再試。':'這個檔案讀不出聲音，請換一個，或改用語音備忘錄的錄音檔。')}
  vbusy=false}
$('vo').onclick=async()=>{const text=$('vt').value.trim();if(!text){vm('請先在上面填要飄過的字。');$('vt').focus();return}try{await save({text})}catch{vm('存不起來，請稍後再試。')}};
const session=t=>{try{if(navigator.audioSession)navigator.audioSession.type=t}catch{}},flag=v=>{try{v?sessionStorage.setItem('mic',Date.now()+'|'+$('vt').value):sessionStorage.removeItem('mic')}catch{}};
let asking_=0;
$('vr').onclick=async()=>{
  if(stopRec){stopRec();return}
  if(asking_)return;const id=asking_=Date.now(),btn=$('vr');let st;btn.textContent='準備麥克風中…';vm('');wake();
  const idle=()=>{asking_=0;stopRec=null;btn.textContent='開始錄音';btn.classList.remove('rec');session('playback')};
  const t=setTimeout(()=>{if(asking_!=id||stopRec)return;if(inApp){idle();vm('這裡沒有辦法錄音。');help(true,1)}else vm('如果有跳出詢問，請選「允許」。沒有的話，請重新整理再試一次。')},inApp?3000:6000);
  try{if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder)throw 0;session('play-and-record');flag(1);
    st=await navigator.mediaDevices.getUserMedia({audio:true});flag(0);clearTimeout(t);if(asking_!=id){st.getTracks().forEach(t=>t.stop());return}
    help(false);const m=new MediaRecorder(st),ch=[];let n=Sound.MAX;const iv=setInterval(()=>{n--;if(stopRec)btn.textContent=`錄音中，按一下停止（${n}）`;if(n<=0)stopRec?.()},1000);
    m.ondataavailable=e=>{if(e.data.size)ch.push(e.data)};
    m.onerror=m.onstop=()=>{clearInterval(iv);if(!st)return;st.getTracks().forEach(t=>t.stop());st=null;idle();addVoice(new Blob(ch,{type:m.mimeType}))};
    stopRec=()=>{if(m.state!='inactive')m.stop()};m.start();btn.classList.add('rec');btn.textContent=`錄音中，按一下停止（${n}）`;vm('請說話，最長 8 秒。')}
  catch(e){clearTimeout(t);st?.getTracks().forEach(t=>t.stop());if(asking_!=id)return;idle();
    vm(e?.name=='NotFoundError'?'這台裝置找不到麥克風。':inApp?'這裡沒有辦法錄音。':'麥克風沒有開啟。如果頁面重新整理了，請再按一次「開始錄音」。');help(true,1)}};
for(const i of['vf','vc'])$(i).onchange=e=>{const f=e.target.files[0];if(f)addVoice(f).finally(()=>{e.target.value=''});else vm('沒有收到檔案，請再試一次。')};
// 允許麥克風後頁面會重新整理一次：回到設定並提醒再按一次
try{const[a,b]=(sessionStorage.getItem('mic')||'').split('|');sessionStorage.removeItem('mic');if(Date.now()-a<12e4)setTimeout(()=>{openSet();$('vt').value=b||'';vm('允許麥克風之後，請再按一次「開始錄音」。')},400)}catch{}
$('vl').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.vp){wake();playing?.stop();const v=voices[b.dataset.vp];if(v.pcm)playing=Sound.playPcm(v.pcm);else say(v.text)}
  else{if(b.textContent!='確定刪除'){b.textContent='確定刪除';setTimeout(()=>{if(b.isConnected)b.textContent='刪除'},3000);return}const v=voices[b.dataset.vd];try{if(v.id&&vdb)await vdb.doc(v.id).delete();else{voices=voices.filter(x=>x!=v);drawV()}}catch{vm('刪不掉，請稍後再試。')}}};
// 天氣：用城市名稱上網查，結果存起來，一小時內不重查
let wdoc=null,W=null,ask=null,asking=false,tried=0;
const fresh=()=>W&&W.city==S.city&&Date.now()-W.at<36e5;
function applyWx(){const m=S.wx!='auto'?{cond:S.wx}:W&&W.city==S.city&&Date.now()-W.at<108e5?W:{cond:'clear'};Scene.setWeather(m);
  $('wopt').innerHTML=Object.entries(WX).map(([k,v])=>`<button data-w="${k}" aria-pressed="${k==S.wx}">${v}</button>`).join('')}
function wxNote(t){$('wm').textContent=t||(W&&W.city==S.city&&S.city?`${S.city}：${WX[W.cond]}${Number.isFinite(W.temp)?`，${W.temp}°C`:''}（${new Date(W.at).toLocaleTimeString('zh-TW',{hour:'2-digit',minute:'2-digit'})} 查到）`:ask?'':'自動讀取天氣目前無法使用，請先手動選。')}
async function getWx(force){
  if(asking||!ask||!S.city||!force&&(fresh()||Date.now()-tried<9e5))return;asking=true;tried=Date.now();const city=S.city;wxNote('查詢中，大約要半分鐘…');
  try{const r=HOME?await Weather.get(city):await ask.json(`Search the web for the CURRENT weather right now in this city: ${JSON.stringify(city)} (if ambiguous, the one in Taiwan). Local time there is about ${new Date().toLocaleString('sv')}. Reply with only one JSON object: {"cond":"clear|partly|cloudy|rain|storm|fog|snow","temp":<integer Celsius or null>,"sunrise":"HH:MM","sunset":"HH:MM"} using today's local sunrise and sunset in 24-hour time. If you cannot find current conditions, reply {"cond":null}.`,{webSearch:true,cache:false});
    if(!r||!WX[r.cond]||r.cond=='auto')throw 0;const ok=x=>/^\d{1,2}:\d\d$/.test(x)?x:'';W={cond:r.cond,temp:typeof r.temp=='number'?Math.round(r.temp):null,sunrise:ok(r.sunrise),sunset:ok(r.sunset),city,at:Date.now()};HOME||wdoc?.set(W).catch(()=>{});applyWx();wxNote()}
  catch(e){wxNote(e?.code=='not_granted'?'沒有允許查詢，請先手動選天氣。':e?.code=='rate_limited'?'查詢次數已達上限，請晚點再試。':'這次查不到，請稍後再試，或手動選天氣。')}
  asking=false}
function autoWx(){if(S.wx=='auto'&&(HOME?S.city:T().phase=='home'&&W&&W.city==S.city))getWx()}
$('wget').onclick=()=>{const c=$('city').value.trim();if(!c){wxNote('先填城市名稱。');$('city').focus();return}put({city:c,wx:'auto'});applyWx();if(!ask){wxNote();return}getWx(true)};
$('city').onchange=e=>{put({city:e.target.value.trim()});applyWx()};
$('wopt').onclick=e=>{const b=e.target.closest('[data-w]');if(b){put({wx:b.dataset.w});applyWx()}};
if(HOME){vdb={add:d=>Cloud.addVoice(d),doc:id=>({delete:()=>Cloud.delVoice(id)})};ask={};setTimeout(autoWx,500);setInterval(autoWx,6e5)}else(async()=>{try{const db=await window.claude?.use?.('db');if(!db)return;vdb=db.collection('voice');wdoc=db.doc('family/env');
  vdb.orderBy('at').limit(20).onSnapshot(q=>{voices=q.docs.map(d=>({id:d.id,...d.data()})).filter(v=>typeof v.pcm=='string'||typeof v.text=='string').map(v=>({...v,text:String(v.text||'爸媽的話').slice(0,12),secs:Number(v.secs)||0}));drawV()},()=>{});
  wdoc.onSnapshot(s=>{const w=s.exists&&s.data();if(w&&WX[w.cond]&&Number.isFinite(w.at)){W={...w,city:String(w.city)};applyWx();if(!s.metadata.fromCache)autoWx()}},()=>{})}catch{}})();
if(!HOME)(async()=>{try{const s=await window.claude?.use?.('sample');if(!s)return;const l=await s.limits();if(l.webSearch){ask=s;wxNote();autoWx()}}catch{}})();
$('kids').innerHTML=Kids.defs;Sound.on=S.sound;
Sound.load('dog rooster pig cow frog cat hen sheep crow chirping_birds water_drops thunderstorm clapping laughing siren car_horn engine train church_bells airplane fireworks helicopter wind door_wood_knock clock_alarm pouring_water hand_saw snoring sneezing crackling_fire'.split(' ').flatMap(n=>n=='chirping_birds'||n=='wind'?[n+1]:[n+1,n+2]));
Scene.init($('world'),{msgs:()=>voices.length?voices:SAMPLE,redraw:tick,praise:F=>say(`${F.t}全部找到了，好厲害`),clock:()=>window.__now?new Date(window.__now):new Date()});
Ride3D.init($('scene'),{hud:$('hud'),before:$('hud'),msgs:()=>voices.length?voices:SAMPLE,hushMsg(){msg3?.stop?.();msg3=null;window.speechSynthesis?.cancel()},speakMsg(m,done){msg3=m.pcm&&Sound.playPcm(m.pcm);if(msg3)setTimeout(done,msg3.dur*1000+300);else if(m.pcm)setTimeout(done,1200);else Sound.say(m.text,done)},wx:()=>S.wx!='auto'?S.wx:W?W.cond:'clear',fail(){Scene.asleep=false}});
drawV();applyWx();draw();setInterval(tick,50);
}
