// 聲音：慶祝音樂（即時合成）、實錄音效、朗讀
const Sound=(()=>{
let ac,out,on=true,cur=null,bag=[];
// 電視版由盒子播放（NB），網頁只負責準備聲音，不做即時混音
const NB=window.Box&&window.Box.aPut?window.Box:null,OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext,HZ=48000;const bufs={},raw={};
// 旋律記法：音名八度，x 為拍數倍數，/ 為分割；r 休止。chords 每小節一個，用 - 平分
const TUNES=[
['快樂頌',150,4,'brass','C G C G-C','e5 e5 f5 g5 g5 f5 e5 d5 c5 c5 d5 e5 d5x1.5 c5/2 c5x2',2],
['鈴兒響叮噹',210,4,'bell','C C C C F C G C','e5 e5 e5x2 e5 e5 e5x2 e5 g5 c5x1.5 d5/2 e5x4 f5 f5 f5x1.5 f5/2 f5 e5 e5 e5/2 e5/2 g5 g5 f5 d5 c5x4',1],
['威廉泰爾',152,2,'brass','C C C C C C C G-C','p.5 g4/4 g4/4 g4/2 g4/4 g4/4 g4/2 g4/4 g4/4 c5/2 d5/2 e5/2 g4/4 g4/4 g4/2 g4/4 g4/4 g4/2 c5/4 e5/4 d5/2 b4/2 g4/2 g4/4 g4/4 g4/2 g4/4 g4/4 g4/2 g4/4 g4/4 c5/2 d5/2 e5/2 c5/4 e5/4 g5x1.25 f5/4 e5/4 d5/4 c5/2 e5/2 c5',1],
['康康舞',165,2,'brass','C G C C G G C G C C','c5x2 d5/2 f5/2 e5/2 d5/2 g5 g5 g5/2 a5/2 e5/2 f5/2 d5 d5 d5/2 f5/2 e5/2 d5/2 c5/2 c6/2 b5/2 a5/2 g5/2 f5/2 e5/2 d5/2 c5x2 c6x2',1],
['土耳其進行曲',132,2,'chip','Am Am Am Am Am E Am','p1 b4/4 a4/4 g#4/4 a4/4 c5 d5/4 c5/4 b4/4 c5/4 e5 f5/4 e5/4 d#5/4 e5/4 b5/4 a5/4 g#5/4 a5/4 b5/4 a5/4 g#5/4 a5/4 c6x2 a5/2 c6/2 b5/2 a5/2 g#5/2 a5/2 b5/2 g#5/2 a5x2',1],
['聖者進行曲',225,4,'brass','C C C C C G C','p3 c5 e5 f5 g5x4 r c5 e5 f5 g5x4 r c5 e5 f5 g5x2 e5x2 c5x2 d5x2 c5x4',1],
['噢蘇珊娜',210,4,'accordion','C C C G C C C-G C','p1 c5/2 d5/2 e5 g5 g5x1.5 a5/2 g5 e5 c5x1.5 d5/2 e5 e5 d5 c5 d5x3 c5/2 d5/2 e5 g5 g5x1.5 a5/2 g5 e5 c5x1.5 d5/2 e5 e5 d5 d5 c5x4',1],
['洋基歌',230,4,'flute','C C-G C G C F G C','c5 c5 d5 e5 c5 e5 d5x2 c5 c5 d5 e5 c5x2 b4x2 c5 c5 d5 e5 f5 e5 d5 c5 b4 g4 a4 b4 c5x2 c5x2',1],
['兩隻老虎',200,4,'chip','C C C C C C C-G C-G','c5 d5 e5 c5 c5 d5 e5 c5 e5 f5 g5x2 e5 f5 g5x2 g5/2 a5/2 g5/2 f5/2 e5 c5 g5/2 a5/2 g5/2 f5/2 e5 c5 c5 g4 c5x2 c5 g4 c5x2',1],
['倫敦鐵橋',205,4,'marimba','C C G C C C G C','g5x1.5 a5/2 g5 f5 e5 f5 g5x2 d5 e5 f5x2 e5 f5 g5x2 g5x1.5 a5/2 g5 f5 e5 f5 g5x2 d5x2 g5x2 e5 c5x3',1],
['小星星',165,4,'bell','C F-C F-C G-C','c5 c5 g5 g5 a5 a5 g5x2 f5 f5 e5 e5 d5 d5 c5x2',2],
['老麥當勞',215,4,'accordion','C F-C C-G C','c5 c5 c5 g4 a4 a4 g4x2 e5 e5 d5 d5 c5x4',2],
['鬥牛士之歌',126,4,'brass','C C G-C F-G','g5 a5x.75 g5/4 e5 e5 e5x.75 d5/4 e5x.75 f5/4 e5x2 f5 d5x.75 g5/4 e5x2 c5 a4x.75 d5/4 g4x2',2],
['小夜曲',138,4,'strings','G G D D G','g5 r/2 d5/2 g5 r/2 d5/2 g5/2 d5/2 g5/2 b5/2 d6x2 c6 r/2 a5/2 c6 r/2 a5/2 c6/2 a5/2 f#5/2 a5/2 d5x2 g5 g5 g5x2',1],
['祝你佳節愉快',190,3,'bell','C F D G E Am G C','p1 g4 c5 c5/2 d5/2 c5/2 b4/2 a4 a4 a4 d5 d5/2 e5/2 d5/2 c5/2 b4 g4 g4 e5 e5/2 f5/2 e5/2 d5/2 c5 a4 g4/2 g4/2 a4 d5 b4 c5x3',1],
['茉莉花',140,4,'flute','C C C C C F-C C-G C','e5 e5/2 g5/2 a5/2 c6/2 c6/2 a5/2 g5 g5/2 a5/2 g5x2 e5 e5/2 g5/2 a5/2 c6/2 c6/2 a5/2 g5 g5/2 a5/2 g5x2 g5 g5 g5 e5/2 g5/2 a5 a5 g5x2 e5 d5/2 e5/2 g5 e5/2 d5/2 c5 c5/2 d5/2 c5x2',1],
['彈出黃鼠狼',330,3,'marimba','C G C C C G C C C G C C F G C C','c5x2 c5 d5x2 d5 e5 g5 e5 c5x2 g4 c5x2 c5 d5x2 d5 e5x3 c5x2 g4 c5x2 c5 d5x2 d5 e5 g5 e5 c5x3 a5x3 d5x2 f5 e5x3 c5x3',1],
['散拍舞曲',92,2,'piano','C F C C','p.5 d5/4 d#5/4 e5/4 c6/2 e5/4 c6/2 e5/4 c6x1.5 c6/4 d6/4 d#6/4 e6/4 c6/4 d6/4 e6/2 b5/4 d6/2 c6x2',2],
['裝飾大廳',200,4,'bell','C C G-C G-C','g5x1.5 f5/2 e5 d5 c5 d5 e5 c5 d5/2 e5/2 f5/2 d5/2 e5x1.5 d5/2 c5 b4 c5x2',2],
['墨西哥小調',205,4,'accordion','C C C G G G G C','p1.5 g4/2 g4/2 g4/2 c5x1.5 e5 g4/2 g4/2 g4/2 c5x1.5 e5x2.5 c5 c5/2 b4/2 b4/2 a4/2 a4 g4x2.5 g4/2 g4/2 g4/2 b4x1.5 d5 g4/2 g4/2 g4/2 b4x1.5 d5x2.5 g5 a5/2 g5/2 f5/2 e5/2 d5 c5x4',1],
['划小船',330,3,'marimba','C C C C C C C C C C C C G G C C','c5x3 c5x3 c5x2 d5 e5x3 e5x2 d5 e5x2 f5 g5x6 c6 c6 c6 g5 g5 g5 e5 e5 e5 c5 c5 c5 g5x2 f5 e5x2 d5 c5x6',1],
['跳跳舞',220,4,'accordion','C G C G-C','e5 c5 e5/2 e5/2 g5 d5 b4 d5/2 d5/2 f5 e5 c5 e5/2 e5/2 g5 d5 e5/2 f5/2 e5/2 d5/2 c5',2],
['新年好',170,3,'brass','C C C G G C G C','c5/2 c5/2 c5 g4 e5/2 e5/2 e5 c5 c5/2 e5/2 g5 g5 f5/2 e5/2 d5x2 d5/2 e5/2 f5 f5 e5/2 d5/2 e5 c5 c5/2 e5/2 d5 g4 b4/2 d5/2 c5x2',1],
['冠軍號角',150,4,'brass','C C F-G C','p1 g4/3 g4/3 g4/3 c5 c5 e5 e5 g5x3 g5/2 g5/2 a5 a5/2 b5/2 c6 b5 c6x4',2],
['搖滾派對',172,4,'chip','C F G C','c5/2 e5/2 g5/2 a5/2 a#5 a5/2 g5/2 f5/2 a5/2 c6/2 d6/2 d#6 d6/2 c6/2 g5/2 b5/2 d6/2 e6/2 f6 e6/2 d6/2 c6 c6/2 c6/2 c6x2',2],
['森巴嘉年華',208,4,'marimba','C Am F G C Am F-G C','g5x1.5 e5/2 r/2 g5/2 r/2 e5/2 a5x1.5 e5/2 r/2 c5/2 e5 f5x1.5 a5/2 r/2 c6/2 r/2 a5/2 g5/2 g5/2 r/2 g5/2 b5 d6 g5x1.5 e5/2 r/2 g5/2 r/2 e5/2 a5x1.5 e5/2 r/2 c5/2 e5 f5/2 a5/2 c6 b5/2 g5/2 b5 c6 c6 c6x2',1]];
const N={c:0,d:2,e:4,f:5,g:7,a:9,b:11},hz=m=>440*2**((m-69)/12);
function parse(t){
  const [name,bpm,m,ins,ch,mel,rep]=t;let pick=0,p=0;const notes=[];
  for(const w of mel.split(' ')){if(w[0]=='p'){pick=+w.slice(1);continue}
    const q=/^([a-gr])(#?)(\d?)(?:([x/])([\d.]+))?$/.exec(w);const d=!q[4]?1:q[4]=='x'?+q[5]:1/q[5];
    if(q[1]!='r')notes.push([p,d,N[q[1]]+(q[2]?1:0)+12*(+q[3]+1)]);p+=d}
  const bars=ch.split(' ');return{name,bpm,m,ins,bars,notes,rep,pick,beats:p,len:bars.length*m}}
const chord=c=>{const r=N[c[0].toLowerCase()];return[r,r+(c[1]=='m'?3:4),r+7]};
let noise;const nz=c=>{if(noise&&noise.sampleRate==c.sampleRate)return noise;noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return noise};
function osc(c,to,type,f,t,d,v,o={}){const x=c.createOscillator(),g=c.createGain();x.type=type;x.frequency.setValueAtTime(f,t);if(o.to)x.frequency.exponentialRampToValueAtTime(o.to,t+d);if(o.det)x.detune.value=o.det;
  const a=o.a??.008;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);if(o.sus){g.gain.setValueAtTime(v,t+Math.max(a,d-.05));g.gain.linearRampToValueAtTime(0,t+d+.02)}else g.gain.exponentialRampToValueAtTime(.001,t+d);
  let e=x;if(o.lp){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.setValueAtTime(o.lp*.5,t);q.frequency.linearRampToValueAtTime(o.lp,t+.05);x.connect(q);e=q}e.connect(g).connect(to);x.start(t);x.stop(t+d+.05)}
function hit(c,to,t,d,v,type,f){const s=c.createBufferSource(),q=c.createBiquadFilter(),g=c.createGain();s.buffer=nz(c);q.type=type;q.frequency.value=f;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(q).connect(g).connect(to);s.start(t,Math.random());s.stop(t+d+.02)}
const INS={
brass:(c,o,f,t,d,v)=>{osc(c,o,'sawtooth',f,t,d*.92,v*.55,{sus:1,lp:3200,a:.02});osc(c,o,'sawtooth',f*2,t,d*.92,v*.2,{sus:1,lp:4200,a:.02,det:6});osc(c,o,'sawtooth',f/2,t,d*.92,v*.35,{sus:1,lp:2000,a:.02,det:-5})},
strings:(c,o,f,t,d,v)=>{for(const k of[-8,7])osc(c,o,'sawtooth',f,t,d*.9,v*.4,{sus:1,lp:4000,a:.03,det:k});osc(c,o,'sawtooth',f/2,t,d*.9,v*.3,{sus:1,lp:2400,a:.03})},
accordion:(c,o,f,t,d,v)=>{for(const k of[-10,10])osc(c,o,'square',f,t,d*.88,v*.26,{sus:1,lp:3600,a:.02,det:k});osc(c,o,'sawtooth',f*2,t,d*.88,v*.13,{sus:1,a:.02})},
flute:(c,o,f,t,d,v)=>{osc(c,o,'triangle',f*2,t,d*.93,v*.75,{sus:1,a:.03});osc(c,o,'square',f,t,d*.93,v*.17,{sus:1,a:.03,lp:3000})},
chip:(c,o,f,t,d,v)=>{osc(c,o,'square',f,t,d*.85,v*.4,{sus:1});osc(c,o,'square',f*2,t,d*.5,v*.15)},
bell:(c,o,f,t,d,v)=>{osc(c,o,'sine',f*2,t,1.1,v*.8);osc(c,o,'sine',f*5.4,t,.35,v*.25);osc(c,o,'triangle',f,t,.7,v*.55)},
marimba:(c,o,f,t,d,v)=>{osc(c,o,'triangle',f,t,.45,v*1.1);osc(c,o,'sine',f*4,t,.12,v*.45);osc(c,o,'triangle',f*2,t,.3,v*.35)},
piano:(c,o,f,t,d,v)=>{osc(c,o,'triangle',f,t,Math.max(.3,d*1.3),v);osc(c,o,'sawtooth',f*2,t,.25,v*.2,{lp:3500});osc(c,o,'square',f/2,t,.3,v*.15,{lp:1500})}};
// 把一首慶祝曲排進任何 AudioContext，回傳秒數
function score(c,to,i,t0){
  const s=parse(TUNES[i]),b=60/s.bpm,play=INS[s.ins];let t=t0+s.pick*b;const all=s.len*b;let reps=s.rep;while(reps*all<7)reps++;
  // 開場滾奏
  for(let k=0;k<6;k++)hit(c,to,t0+k*.05,.09,.25+k*.05,'highpass',1800);
  for(let r=0;r<reps;r++){const T=t+r*all,last=r==reps-1;
    for(const[p,d,m]of s.notes){if(r&&p<s.pick)continue;play(c,to,hz(m),T+(p-s.pick)*b,d*b,.3);if(last)osc(c,to,'triangle',hz(m+12),T+(p-s.pick)*b,Math.min(.5,d*b),.1)}
    if(!last&&s.pick)for(const[p,d,m]of s.notes)if(p<s.pick)play(c,to,hz(m),T+all+(p-s.pick)*b,d*b,.3);
    s.bars.forEach((bar,j)=>{const cs=bar.split('-');for(let q=0;q<s.m;q++){
      const x=T+(j*s.m+q)*b,ch=chord(cs[Math.floor(q*cs.length/s.m)]),dn=s.m==4?q%2==0:q==0;
      if(dn){osc(c,to,'triangle',hz(36+ch[q?2:0]%12),x,b*.95,.5);osc(c,to,'sine',130,x,.16,.7,{to:45,a:.003})}
      else{for(const n of ch)osc(c,to,'sawtooth',hz(60+n%12),x,b*.55,.07,{lp:2200});hit(c,to,x,.13,.3,'bandpass',1900)}
      if(b>.24){hit(c,to,x+b/2,.05,.16,'highpass',7000)}hit(c,to,x,.05,.13,'highpass',7000)}});
  }
  const e=t+reps*all;for(const n of[48,60,64,67,72,76])osc(c,to,'sawtooth',hz(n),e,1.3,.13,{lp:3800});osc(c,to,'sine',120,e,.4,.8,{to:40});hit(c,to,e,1.5,.4,'highpass',4500);
  return e+1.4-t0}
// 總輸出：平常完全不變形，只有很多聲音疊在一起時才把音量壓低
function master(c,dest,tap){const i=c.createGain(),k=c.createDynamicsCompressor(),o=c.createGain(),lim=c.createWaveShaper(),n=2049,cv=new Float32Array(n);i.gain.value=.8;
  k.threshold.value=-14;k.knee.value=8;k.ratio.value=12;k.attack.value=.003;k.release.value=.25;o.gain.value=1;
  for(let j=0;j<n;j++){const x=j/(n-1)*2-1,a=Math.abs(x);cv[j]=a<.75?x:Math.sign(x)*(.75+.17*Math.tanh((a-.75)/.17))}lim.curve=cv;
  i.connect(k);k.connect(o);o.connect(lim);lim.connect(dest);if(tap)o.connect(tap);return i}
// 慶祝曲先在背景算好再播，機器較慢時才不會斷斷續續
let next=null;const pick=()=>{if(!bag.length){bag=TUNES.map((_,i)=>i);for(let i=bag.length-1;i;i--){const j=Math.random()*(i+1)|0;[bag[i],bag[j]]=[bag[j],bag[i]]}}return bag.pop()};
function render(i,sr=NB?HZ:44100){return new Promise((res,rej)=>{const s=parse(TUNES[i]),all=s.len*60/s.bpm;let r=s.rep;while(r*all<7)r++;const sec=r*all+s.pick*60/s.bpm+1.7,O=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new O(1,Math.ceil(sec*sr),sr),k=c.createDynamicsCompressor();k.threshold.value=-20;k.ratio.value=4;k.attack.value=.005;k.release.value=.2;k.connect(c.destination);const dur=score(c,k,i,.02);
  c.oncomplete=e=>{const b=e.renderedBuffer,d=b.getChannelData(0);let p=0;for(let j=0;j<d.length;j++){const a=Math.abs(d[j]);if(a>p)p=a}const g=.85/(p||1);for(let j=0;j<d.length;j++)d[j]*=g;res({i,b,dur})};const q=c.startRendering();q?.catch?.(rej)})}
function prep(){if(next||!ac)return;const w=next={};render(pick()).then(t=>{Object.assign(w,t)},()=>{if(next==w)next=null})}
function start(){try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  if(NB){if(!ac){ac=new OAC(1,1,HZ);for(const n in raw)dec(n)}return}
  try{if(!ac){const AC=window.AudioContext||window.webkitAudioContext;try{ac=window.Box?new AC({latencyHint:.15}):new AC()}catch(e){ac=new AC()}out=master(ac,ac.destination);for(const n in raw)dec(n)}
  if(ac.state!='running')ac.resume()}catch{}}
const dec=n=>{const a=raw[n];if(!a||!ac||bufs[n])return;ac.decodeAudioData(a.slice(0),b=>{bufs[n]=b},()=>{})};
async function load(list){for(const n of list)fetch('snd/'+n+'.mp3').then(r=>r.ok?r.arrayBuffer():null).then(a=>{if(a){raw[n]=a;dec(n)}}).catch(()=>{})}
const ok=()=>on&&ac&&(NB||ac.state=='running');
const ids=new WeakMap();let seqN=Date.now()%1e6,hN=1;
function b64(b){const n=b.length,c=b.numberOfChannels,ch=Array.from({length:c},(_,i)=>b.getChannelData(i)),s=new Int16Array(n),m=new Float32Array(n);let top=.98;for(let i=0;i<n;i++){let v=0;for(let k=0;k<c;k++)v+=ch[k][i];m[i]=v/=c;v=Math.abs(v);if(v>top)top=v}for(let i=0;i<n;i++)s[i]=Math.round(m[i]*32100/top)
  const u=new Uint8Array(s.buffer),o=[];for(let i=0;i<u.length;i+=24576)o.push(String.fromCharCode.apply(null,u.subarray(i,i+24576)));return btoa(o.join(''))}
const offline=(sec,f)=>new Promise((r,j)=>{const c=new OAC(1,Math.max(1,Math.ceil(sec*HZ)),HZ);f(c);c.oncomplete=e=>r(e.renderedBuffer);const q=c.startRendering();if(q&&q.catch)q.catch(j)});
// b 可以是聲音，或還在準備的聲音
function nplay(b,v,o={},dur){const h=hN++;let dead=false;const go=x=>{if(dead||!on)return;let id=ids.get(x);if(!id){id='s'+seqN++;ids.set(x,id);NB.aPut(id,b64(x))}NB.aPlay(h,id,v,Math.round((o.at||0)*1000))};
  if(b.then)b.then(go,()=>{});else go(b);const r={stop(ms){dead=true;NB.aStop(h,ms||150)},dur:dur||b.duration};if(o.to&&o.to.push)o.to.push(r);return r}
const NC=new Map();
function buf(b,v=1,o={}){if(!ok()||!b)return null;if(NB)return nplay(b,v,o);const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;g.gain.value=v;s.connect(g).connect(o.to||out);s.start(ac.currentTime+(o.at||0));return{stop(){try{g.gain.setTargetAtTime(0,ac.currentTime,.1);s.stop(ac.currentTime+.5)}catch{}},node:s,dur:b.duration}}
const RC=new Map();
// 換音高：先算好再播，盒子不用即時處理
function rated(k,r){const id=k+'@'+r;let b=RC.get(id);if(b){RC.delete(id);RC.set(id,b);return b}const a=bufs[k],n=Math.floor(a.length/r);b=ac.createBuffer(1,n,a.sampleRate);const d=b.getChannelData(0),c=a.numberOfChannels;for(let q=0;q<c;q++){const s=a.getChannelData(q);for(let i=0;i<n;i++){const p=i*r,j=p|0,f=p-j;d[i]+=(s[j]*(1-f)+(s[j+1]||0)*f)/c}}
  if(RC.size>=16){const f=RC.keys().next().value,x=ids.get(RC.get(f));RC.delete(f);if(x)setTimeout(()=>NB.aFree(x),6000)}RC.set(id,b);return b}
const clip=(n,v=1,o)=>{const k=[1,2].map(i=>n+i).filter(x=>bufs[x]),q=k[Math.random()*k.length|0],r=o&&o.rate||1;return buf(q&&NB&&r!=1?rated(q,r):bufs[q],v,o)};
let tune=1;
function notes(l,type='triangle'){if(tune!=1)l=l.map(([f,t,d,v,o])=>[Math.round(f*tune),t,d,v,o&&o.to?{...o,to:Math.round(o.to*tune)}:o]);if(NB){if(!ok())return;const k=type+JSON.stringify(l);let b=NC.get(k);if(!b){if(NC.size>80){const f=NC.keys().next().value;NC.get(f).then(x=>{const i=ids.get(x);if(i)setTimeout(()=>NB.aFree(i),3000)},()=>{});NC.delete(f)}
    b=offline(Math.max(...l.map(n=>n[1]+n[2]))+.1,c=>{for(const[f,t,d,v,o]of l)osc(c,c.destination,type,f,t,d,v||.3,o||{})});NC.set(k,b)}nplay(b,1);return}
  if(ok())for(const[f,t,d,v,o]of l)osc(ac,out,type,f,ac.currentTime+t,d,v||.3,o||{})}
function party(){hush();if(!ok())return{name:'',dur:3};
  if(NB){const t=next&&next.b?next:null,i=t?t.i:pick(),g=[];if(t)next=null;let dur;if(t)dur=t.dur;else{const s=parse(TUNES[i]),b=60/s.bpm;let r=s.rep;while(r*s.len*b<7)r++;dur=r*s.len*b+s.pick*b+1.4}
    nplay(t?t.b:render(i).then(x=>x.b),.95,{to:g,at:.05},dur);clip('clapping',.35,{to:g});clip('clapping',.4,{to:g,at:Math.max(3,dur-2.5)});clip('fireworks',.3,{to:g,at:.3});clip('laughing',.35,{to:g,at:1.2});cur=g;return{name:TUNES[i][0],dur}}
  const t=next?.b?next:null,i=t?t.i:pick(),g=ac.createGain();g.gain.value=1;g.connect(out);let dur;if(t){dur=t.dur;next=null;buf(t.b,1.5,{to:g,at:.05})}else{const h=ac.createGain();h.gain.value=.7;h.connect(g);dur=score(ac,h,i,ac.currentTime+.05)}
  clip('clapping',.5,{to:g});clip('clapping',.6,{to:g,at:Math.max(3,dur-2.5)});clip('fireworks',.45,{to:g,at:.3});clip('laughing',.5,{to:g,at:1.2});
  cur=g;return{name:TUNES[i][0],dur}}
function hush(){if(NB){if(cur)for(const r of cur)r.stop(300);cur=null;return}if(cur){const g=cur;cur=null;g.gain.setTargetAtTime(0,ac.currentTime,.12);setTimeout(()=>g.disconnect(),900)}}
let voices=[];const S=window.speechSynthesis,vs=()=>{voices=S?.getVoices()||[]};vs();S?.addEventListener?.('voiceschanged',vs);
function say(t,done){let end=()=>{end=()=>{};done?.()};if(!on||!S){setTimeout(()=>end(),1500);return}
  try{S.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='zh-TW';const v=voices.find(v=>/zh[-_]TW/i.test(v.lang));if(v)u.voice=v;u.rate=.85;u.onend=u.onerror=()=>end();S.speak(u);setTimeout(()=>end(),1500+t.length*450)}catch{end()}}
// 爸媽錄音：統一轉成 12 kHz 單聲道 µ-law，任何裝置都能播
const SR=12000,MAX=8;
function pack(ab){return new Promise((res,rej)=>ac.decodeAudioData(ab,b=>{const n=Math.min(b.length,Math.ceil(b.sampleRate*60)),x=new Float32Array(n);for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)x[i]+=d[i]/b.numberOfChannels}
  let pk=0;for(const v of x)pk=Math.max(pk,Math.abs(v));if(pk<.003)return rej(new Error('silent'));let a=0;while(a<n&&Math.abs(x[a])<pk*.08)a++;a=Math.max(0,a-b.sampleRate*.1|0);
  const k=b.sampleRate/SR,m=Math.min(SR*MAX,Math.floor((n-a)/k)-1);let s='';for(let i=0;i<m;i++){const p=a+i*k,q=Math.floor(p),w=Math.max(1,Math.floor(k));let v=0;for(let j=0;j<w;j++)v+=x[q+j]||0;v=Math.max(-1,Math.min(1,v/w*.9/pk));s+=String.fromCharCode(Math.round(Math.sign(v)*Math.log1p(255*Math.abs(v))/Math.log(256)*127)+128)}
  res({pcm:btoa(s),secs:+(m/SR).toFixed(1)})},rej))}
// 影片：只取出聲音軌（AAC），包成 ADTS 再解碼。不必把整支影片讀進記憶體
async function track(file){
  const rd=async(a,n)=>new DataView(await file.slice(a,a+n).arrayBuffer()),nm=(d,p)=>String.fromCharCode(d.getUint8(p),d.getUint8(p+1),d.getUint8(p+2),d.getUint8(p+3));
  let at=0,moov=null;for(let i=0;i<60&&at+8<=file.size;i++){const h=await rd(at,16);let n=h.getUint32(0),t=nm(h,4),hd=8;if(n==1){n=h.getUint32(8)*2**32+h.getUint32(12);hd=16}if(!n)n=file.size-at;if(n<8)break;if(t=='moov'){if(n>4e7)break;moov=await rd(at+hd,n-hd);break}at+=n}
  if(!moov)return null;const d=moov,kids=(a,b)=>{const o=[];while(a+8<=b){const n=d.getUint32(a);if(n<8||a+n>b)break;o.push([nm(d,a+4),a+8,a+n]);a+=n}return o},get=(l,...p)=>{let x=l;for(const k of p){const f=x&&kids(x[1],x[2]).find(z=>z[0]==k);if(!f)return null;x=f}return x};
  for(const tk of kids(0,d.byteLength).filter(x=>x[0]=='trak')){const st=get(tk,'mdia','minf','stbl');if(!st)continue;const sd=get(st,'stsd');if(!sd||nm(d,sd[1]+12)!='mp4a')continue;
    let cfg=null;for(let p=sd[1]+16;p<sd[2]-8;p++)if(nm(d,p)=='esds'){let q=p+8;const len=()=>{let v=0,b;do{b=d.getUint8(q++);v=v<<7|b&127}while(b&128);return v};while(q<sd[2]-2){const g=d.getUint8(q++),n=len();if(g==3)q+=3;else if(g==4)q+=13;else if(g==5){cfg=[d.getUint8(q),d.getUint8(q+1)];break}else q+=n}break}
    if(!cfg)continue;let ot=cfg[0]>>3,fi=(cfg[0]&7)<<1|cfg[1]>>7,ch=cfg[1]>>3&15;if(ot>4||ot<1||fi>12)ot=2;if(fi>12)continue;const rate=[96000,88200,64000,48000,44100,32000,24000,22050,16000,12000,11025,8000,7350][fi];
    const sz=get(st,'stsz'),sc=get(st,'stsc'),co=get(st,'stco'),c6=get(st,'co64');if(!sz||!sc||!co&&!c6)continue;
    const fix=d.getUint32(sz[1]+4),cnt=Math.min(d.getUint32(sz[1]+8),Math.ceil(rate*25/1024)),size=i=>fix||d.getUint32(sz[1]+12+i*4),ns=d.getUint32(sc[1]+4),cn=d.getUint32((co||c6)[1]+4),off=i=>co?d.getUint32(co[1]+8+i*4):d.getUint32(c6[1]+8+i*8)*2**32+d.getUint32(c6[1]+12+i*8);
    const out=[];let i=0;for(let c=0,e=0;c<cn&&i<cnt;c++){while(e+1<ns&&d.getUint32(sc[1]+8+(e+1)*12)<=c+1)e++;const per=d.getUint32(sc[1]+12+e*12);let p=off(c);
      for(let k=0;k<per&&i<cnt;k++,i++){const n=size(i),L=n+7;out.push(new Uint8Array([255,241,(ot-1)<<6|fi<<2|ch>>2,(ch&3)<<6|L>>11,L>>3&255,(L&7)<<5|31,252]),file.slice(p,p+n));p+=n}}
    if(out.length)return new Blob(out).arrayBuffer()}
  return null}
const limit=(p,ms)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error('slow')),ms))]);
async function packFile(f){start();if(!ac)throw new Error('noaudio');let err;
  try{const a=await track(f);if(a)return await limit(pack(a),15000)}catch(e){if(e?.message=='silent')throw e;err=e}
  if(f.size>8e7)throw new Error('big');return limit(pack(await f.arrayBuffer()),20000)}
function unpack(p){const s=atob(p),b=ac.createBuffer(1,Math.max(1,s.length),SR),d=b.getChannelData(0);for(let i=0;i<s.length;i++){const v=(s.charCodeAt(i)-128)/127;d[i]=Math.sign(v)*(256**Math.abs(v)-1)/255}return b}
return{playBuf:(b,v)=>buf(b,v||1),prep,render,master,TUNES,parse,score,start,load,clip,notes,party,hush,say,pack,packFile,track,MAX,sleep(){if(ac&&!NB)ac.suspend()},native:!!NB,offline,playPcm:p=>{try{if(NB){if(!ok())return null;const b=unpack(p);return nplay(offline(b.duration,c=>{const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start()}),1.05,{},b.duration)}return buf(unpack(p),1.3)}catch{return null}},set tune(v){tune=v},set on(v){on=v;if(!v){hush();S?.cancel()}},get on(){return on},get ac(){return ac},bufs}
})();

// 互動的變化：點綴音、動作、路上的旋律。每次都避開最近用過的
const Fun=(()=>{
const R=Math.random,last={},pick=(k,n)=>{const l=last[k]=last[k]||[];let i;do i=R()*n|0;while(l.includes(i));l.push(i);if(l.length>Math.min(4,n-1))l.shift();return i};
const h=(b,s)=>Math.round(b*2**(s/12)),up=[0,4,7,12],KEYS=[523,587,659,698,784];
const F=[
b=>[up.map((s,i)=>[h(b,s),i*.08,.3,.24]),'triangle'],
b=>[[12,7,4,0].map((s,i)=>[h(b,s),i*.08,.3,.24]),'triangle'],
b=>[[0,2,4,5,7,9,11,12].map((s,i)=>[h(b,s),i*.045,.14,.22]),'sine'],
b=>[[0,7,0,7,12].map((s,i)=>[h(b,s),i*.09,.1,.13]),'square'],
b=>[[0,.13,.3].map((t,i)=>[180+i*70,t,.22,.45,{to:620+i*160}]),'sine'],
b=>[[0,4,7,11,14].map((s,i)=>[h(b*2,s),i*.05,.8,.13]),'sine'],
b=>[[0,0,0,12].map((s,i)=>[h(b/2,s),[0,.12,.24,.42][i],.16,.4,{to:h(b/2,s-7)}]),'triangle'],
b=>[[0,.07,.14,.21,.28,.35].map((t,i)=>[500+((i*37)%5)*190,t,.07,.35,{to:1500}]),'sine'],
b=>[[[b,0,.5,.3,{to:b*2,sus:1}],[b*1.5,.42,.5,.22,{to:b*3,sus:1}]],'sine'],
b=>[[4,3,4,3,4,-1,2,0].map((s,i)=>[h(b,s),i*.075,.12,.2]),'triangle'],
b=>[[[b/2,0,.2,.35],[b,.1,.2,.2],[h(b,4),.1,.2,.2],[b/2,.3,.2,.35],[b,.4,.4,.2],[h(b,7),.4,.4,.2]],'triangle'],
b=>[[0,4,7,12,16].map(s=>[h(b,s),0,.9,.11]).concat([[b*4,.14,.5,.08]]),'sine'],
b=>[[[1800,0,.3,.16,{to:300}],[300,.26,.1,.5,{to:90}]],'sine'],
b=>[[0,.16,.32].map((t,i)=>[h(b,[0,5,9][i]),t,.34,.12,{sus:1,lp:2200}]),'sawtooth']];
function flourish(d=.28){const[l,t]=F[pick('f',F.length)](KEYS[pick('k',KEYS.length)]);setTimeout(()=>Sound.notes(l,t),d*1000)}
const ACT=['flip','turn3','grow2','jelly','bounce3','tumble','shy','float2'];
function act(e,k){const b=e.querySelector('.tap')||e;b.classList.remove('hop',...ACT.map(a=>'a-'+a));void b.getBoundingClientRect();b.classList.add('a-'+(k||ACT[pick('a',ACT.length)]))}
// 路過景物時，依序彈出一首歌
let song=null,at=0,ty='triangle';const SONGS=[0,8,9,10,11,16,18];
function newSong(){const s=Sound.parse(Sound.TUNES[SONGS[pick('s',SONGS.length)]]);song=s.notes.map(n=>n[2]);at=0;ty=['triangle','sine'][R()*2|0]}
function step(v=.2){if(!song||at>=song.length)newSong();const f=440*2**((song[at++]-69)/12);Sound.notes([[Math.round(f),0,.38,v],[Math.round(f*2),0,.2,v*.35]],ty)}
const rate=()=>[.8,.9,1,1.12,1.26][pick('r',5)];
return{flourish,act,step,newSong,rate,pick,F}
})();
