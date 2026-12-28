'use strict';
{
const PAGE_URL=location.protocol==='https:'?location.origin+location.pathname:'';
const $=i=>document.getElementById(i),T=window.THREE;
if(!T){$('play').textContent='3D 元件載入失敗，請重新整理';throw new Error('three missing')}
const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,k)=>a+(b-a)*k,R=Math.random;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem('shuai-'+k))??d}catch(e){return d}};
const save=(k,v)=>{try{localStorage.setItem('shuai-'+k,JSON.stringify(v))}catch(e){}};

/* ---------- 資料 ---------- */
const ANIMALS=[
 {n:'水豚',c:'#b07a48',b:'#d9ad7c',ear:'tiny',snout:'block',tail:0},
 {n:'柴犬',c:'#e8984a',b:'#fff1dc',ear:'point',snout:'dog',tail:'curl'},
 {n:'黑貓',c:'#3a3d52',b:'#8d92b0',ear:'point',snout:'cat',tail:'long'},
 {n:'企鵝',c:'#2f4f86',b:'#ffffff',ear:0,snout:'beak',tail:'stub'},
 {n:'青蛙',c:'#5cbf3c',b:'#d8f5a8',ear:'frog',snout:'wide',tail:0},
 {n:'兔子',c:'#f6eef2',b:'#ffffff',ear:'long',snout:'cat',tail:'puff'},
 {n:'貓熊',c:'#ffffff',b:'#ffffff',ear:'round',ec:'#2b2b33',limb:'#2b2b33',snout:'dog',patch:1,tail:'puff'},
 {n:'狐狸',c:'#f0642c',b:'#fff4ea',ear:'point',snout:'dog',tail:'fox'},
 {n:'小豬',c:'#ff9fb4',b:'#ffc6d2',ear:'flop',snout:'pig',tail:'curl'},
 {n:'鴨子',c:'#ffd93b',b:'#fff0a0',ear:'tuft',snout:'bill',tail:'stub'}];
const TUBES=[{n:'甜甜圈'},{n:'西瓜'},{n:'大輪胎'},{n:'彩虹'},{n:'糖果紋'},{n:'鯊魚'}];
const MAPS=[
 {n:'晴天湖',sky:['#2b8fe6','#c9f1ff'],deep:'#0f9fc4',lite:'#5fdcea',land:'#7cc74a',tree:'round',leaf:['#3d9b45','#5cb84a','#ffb03b'],rocks:10,domes:7,amp:.18,rock:'#8c98a6'},
 {n:'岩石灣',sky:['#3a7fd0','#ffe4c2'],deep:'#0d8b9c',lite:'#59cfc4',land:'#e9a45a',tree:'mesa',leaf:['#d8663f','#e8835a','#c4532f'],rocks:26,domes:5,amp:.2,rock:'#c96a45'},
 {n:'造浪樂園',sky:['#3d6fe8','#ffd3ea'],deep:'#1c78dc',lite:'#7cc8ff',land:'#ffe08a',tree:'park',leaf:['#ff5d8f','#ffce2e','#3fc7b0'],rocks:7,domes:8,amp:1.5,rock:'#7d8ad8'},
 {n:'螢火夜湖',sky:['#141a4a','#6a5bb0'],deep:'#14407a',lite:'#4f8fc8',land:'#2c5a55',tree:'pine',leaf:['#1f4a48','#2b6158','#24526b'],rocks:15,domes:7,amp:.25,rock:'#5c6188',night:1},
 {n:'雪山冰湖',sky:['#5aa7e0','#f3fbff'],deep:'#2f8fc0',lite:'#b5ecf7',land:'#f2f8ff',tree:'pine',leaf:['#4b8f86','#dff2fa','#3a7a78'],rocks:18,domes:6,amp:.3,rock:'#cfeaf8'}];
const DURS=[[90,'1 分半'],[180,'3 分'],[360,'6 分']],DIFFS=[['溫和',.82,.6],['普通',1,1],['瘋狂',1.17,1.3]];
const DEVS=[['cpu','電腦'],['key1','觸控、方向鍵'],['key2','WASD'],['phone','手機'],['pad0','手把 1'],['pad1','手把 2'],['pad2','手把 3'],['pad3','手把 4']];
const devName=d=>d==='key1'?'我':(DEVS.find(q=>q[0]===d)||DEVS[0])[1];
const fresh=()=>[{pid:0,a:0,u:0,dev:'cpu'},{pid:1,a:1,u:0,dev:'key1'},{pid:2,a:4,u:5,dev:'cpu'},{pid:3,a:5,u:1,dev:'cpu'},{pid:4,a:3,u:3,dev:'cpu'}];
const okSeats=s=>Array.isArray(s)&&s.length===5&&s.every(q=>q&&ANIMALS[q.a]&&TUBES[q.u]&&DEVS.some(d=>d[0]===q.dev))&&new Set(s.map(q=>q.pid)).size===5;
let seats=load('seats',null);if(!okSeats(seats))seats=fresh();
const O=Object.assign({map:0,dur:0,diff:1,sticky:false,mute:false},load('opt',{}));
if(!MAPS[O.map])O.map=0;if(!DURS[O.dur])O.dur=0;if(!DIFFS[O.diff])O.diff=1;

/* ---------- 聲音（即時合成） ---------- */
let ac=null,out,eng,engG;
const audio=()=>{try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();out=ac.createGain();out.gain.value=O.mute?0:.5;out.connect(ac.destination);
  eng=ac.createOscillator();eng.type='sawtooth';const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=320;engG=ac.createGain();engG.gain.value=0;eng.connect(f).connect(engG).connect(out);eng.start()}
  if(ac.state==='suspended')ac.resume().catch(()=>{})}catch(e){ac=null}};
const tone=(ty,a,b,d,v,w=0)=>{if(!ac||O.mute)return;const t=ac.currentTime+w,o=ac.createOscillator(),g=ac.createGain();o.type=ty;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(out);o.start(t);o.stop(t+d+.02)};
let nb;const noise=(f0,f1,d,v)=>{if(!ac||O.mute)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const q=nb.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=R()*2-1}const t=ac.currentTime,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=nb;f.type='bandpass';f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(out);s.start(t);s.stop(t+d)};
const sfx={splash(){noise(1800,300,.6,.7);tone('sine',300,90,.25,.3)},boing(){tone('sine',200,560,.22,.3)},bump(){tone('triangle',190,70,.16,.5)},rock(){noise(500,150,.2,.6);tone('square',150,60,.18,.2)},
 fly(){tone('sine',520,1300,.18,.2);tone('sine',1300,240,.6,.22,.18)},star(){[660,880,1320].forEach((f,i)=>tone('sine',f,f,.16,.2,i*.06))},glue(){tone('sine',180,420,.3,.35)},lava(){noise(200,1400,.8,.6);tone('sawtooth',90,60,.6,.25)},ice(){[1600,2100,2600,1900].forEach((f,i)=>tone('sine',f,f*1.02,.3,.12,i*.05))},
 tick(){tone('square',520,520,.1,.15)},go(){tone('square',1040,1040,.35,.18)},end(){[523,659,784,1047].forEach((f,i)=>tone('triangle',f,f,.35,.3,i*.13))}};
let mT=0,mI=0;const TUNE=[0,-9,4,7,-9,7,9,-9,7,-9,4,2,-9,2,4,-9],CH=[0,-3,5,7];
const music=dt=>{mT-=dt;if(mT>0)return;mT=.17;const i=mI++%16,k=CH[(mI>>4)%4];if(TUNE[i]>-9)tone('triangle',330*2**((TUNE[i]+k)/12),330*2**((TUNE[i]+k)/12),.15,.055);if(i%4===0)tone('sine',110*2**(k/12),105*2**(k/12),.2,.14)};

/* ---------- 3D 基礎 ---------- */
const ren=new T.WebGLRenderer({canvas:$('c'),antialias:true,alpha:true});
ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));ren.outputEncoding=T.sRGBEncoding;
const scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.1,900);
const hemi=new T.HemisphereLight('#ffffff','#7fb7c4',.72),sun=new T.DirectionalLight('#fff3d6',.75);sun.position.set(40,80,-30);scene.add(hemi,sun);
const grad=new T.DataTexture(new Uint8Array([120,185,255]),3,1,T.LuminanceFormat);grad.minFilter=grad.magFilter=T.NearestFilter;grad.needsUpdate=true;
const mats={},lin=c=>new T.Color(c).convertSRGBToLinear();
const mat=(c,o)=>o?new T.MeshToonMaterial({color:lin(c),gradientMap:grad,...o}):(mats[c]||(mats[c]=new T.MeshToonMaterial({color:lin(c),gradientMap:grad})));
const SPH=new T.SphereGeometry(1,20,14),CYL=new T.CylinderGeometry(1,1,1,16),CONE=new T.ConeGeometry(1,1,14),BOX=new T.BoxGeometry(1,1,1),CAPS=new T.SphereGeometry(1,12,8);
const put=(p,g,c,x,y,z,sx,sy=sx,sz=sx,rx=0,ry=0,rz=0)=>{const m=new T.Mesh(g,c.isMaterial?c:mat(c));m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.set(rx,ry,rz);p.add(m);return m};
const pivot=(p,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};

const makeAnimal=k=>{const A=ANIMALS[k],g=new T.Group(),limb=A.limb||A.c,dk='#20232e';
  put(g,SPH,A.c,0,.62,0,.5,.6,.46);put(g,CYL,'#ff6a1f',0,.68,0,.55,.56,.5);
  put(g,CYL,'#fff3c4',0,.6,0,.565,.09,.515);put(g,BOX,'#ffd52e',0,.7,.5,.08,.5,.06);put(g,SPH,'#ff6a1f',0,1.02,-.3,.42,.2,.2);
  const h=pivot(g,0,1.45,.08);
  put(h,SPH,A.c,0,0,0,.62,.56,.56);
  if(A.b!==A.c&&A.snout!=='cat')put(h,SPH,A.b,0,-.14,.16,.46,.38,.44);
  const E=A.ec||A.c,ear=s=>{switch(A.ear){
   case'tiny':put(h,SPH,'#8a5a32',s*.42,.44,-.05,.13);break;
   case'point':put(h,CONE,E,s*.36,.58,-.02,.22,.46,.16,0,0,-s*.25);put(h,CONE,A.b,s*.36,.55,.07,.12,.28,.08,0,0,-s*.25);break;
   case'round':put(h,SPH,E,s*.45,.45,-.03,.21,.21,.12);break;
   case'long':put(h,SPH,E,s*.24,.88,-.05,.14,.5,.1,0,0,-s*.16);put(h,SPH,'#ffb3c6',s*.24,.88,.03,.075,.38,.05,0,0,-s*.16);break;
   case'flop':put(h,CONE,'#f5839c',s*.42,.45,.1,.2,.34,.1,.5,0,-s*.9);break;
   case'frog':put(h,SPH,E,s*.32,.46,.14,.23);break;
   case'tuft':if(s>0){put(h,CONE,E,0,.62,-.05,.1,.36,.1,-.4);put(h,CONE,E,.1,.6,-.02,.08,.28,.08,-.2,0,-.5)}break}};
  ear(-1);ear(1);const n0=h.children.length,muz=A.b!==A.c&&A.snout!=='cat';
  const ey=A.ear==='frog'?.48:.1,ez=A.ear==='frog'?.33:.47;
  for(const s of[-1,1]){if(A.patch)put(h,SPH,'#2b2b33',s*.24,.08,.43,.17,.2,.1,0,0,s*.4);
   if(A.ear==='frog'||A.patch||k===2)put(h,SPH,'#ffffff',s*(A.ear==='frog'?.32:.23),ey,ez-.01,.13,.14,.07);
   put(h,SPH,dk,s*(A.ear==='frog'?.32:.23),ey,ez+.05,.075,.095,.04);put(h,SPH,'#ffffff',s*(A.ear==='frog'?.32:.23)+.03,ey+.04,ez+.09,.025);
   if(!A.patch)put(h,SPH,'#ff9d8f',s*.4,-.1,.36,.09,.055,.04)}
  switch(A.snout){
   case'block':put(h,SPH,'#8a5a32',0,-.1,.5,.27,.22,.2);put(h,SPH,dk,-.09,-.03,.69,.035);put(h,SPH,dk,.09,-.03,.69,.035);break;
   case'dog':put(h,SPH,A.b,0,-.13,.52,.2,.15,.16);put(h,SPH,dk,0,-.05,.67,.075,.055,.05);break;
   case'cat':put(h,SPH,A.b,0,-.14,.48,.17,.11,.12);put(h,SPH,'#ff8fa6',0,-.07,.59,.05,.035,.04);break;
   case'beak':put(h,CONE,'#ffa726',0,-.08,.62,.14,.3,.1,Math.PI/2);break;
   case'bill':put(h,SPH,'#ff9424',0,-.1,.6,.26,.075,.22);break;
   case'pig':put(h,CYL,'#f5839c',0,-.08,.56,.19,.14,.15,Math.PI/2);put(h,SPH,'#b84a66',-.07,-.08,.64,.035);put(h,SPH,'#b84a66',.07,-.08,.64,.035);break;
   case'wide':put(h,SPH,'#2f7a22',0,-.16,.51,.24,.025,.06);break}
  const feat=h.children.slice(n0).filter(m=>m.position.y<.35);if(muz)feat.push(h.children[1]);
  if(A.tail==='puff')put(g,SPH,A.c,0,.3,-.5,.2);if(A.tail==='stub')put(g,CONE,A.c,0,.35,-.5,.18,.36,.12,-1.9);
  if(A.tail==='fox'){put(g,SPH,A.c,0,.55,-.75,.2,.24,.48,.5);put(g,SPH,A.b,0,.78,-1.12,.13,.14,.2,.5)}
  if(A.tail==='long'){put(g,CYL,A.c,0,.5,-.68,.07,.7,.07,-.9);put(g,SPH,A.c,0,.74,-.96,.09)}
  if(A.tail==='curl'){const m=new T.Mesh(new T.TorusGeometry(.15,.07,8,14,5),mat(A.c));m.position.set(0,.6,-.55);m.rotation.y=Math.PI/2;g.add(m)}
  const arms=[-1,1].map(s=>{const p=pivot(g,s*.46,.88,.05);put(p,CAPS,limb,0,-.34,0,.15,.42,.15);put(p,SPH,limb,0,-.72,0,.17);return p});
  const legs=[-1,1].map(s=>{const p=pivot(g,s*.27,.22,-.05);put(p,CAPS,limb,0,-.3,0,.18,.38,.18);put(p,SPH,A.snout==='beak'||A.snout==='bill'?'#ff9424':limb,0,-.62,.08,.19,.13,.26);return p});
  g.userData={h,arms,legs,feat};g.scale.setScalar(1.25);return g};
/* 照片臉：只放在記憶體，關掉網頁就消失 */
const FACES={}; // pid → {v 版本, img, mat, from 手機 id}
const FACEG=(()=>{const g=new T.BufferGeometry(),V=[],W=[],I=[],Q=10,N=32;for(let i=0;i<=Q;i++)for(let j=0;j<=N;j++){const q=i/Q,a=j/N*TAU,x=Math.cos(a)*q*.5,y=Math.sin(a)*q*.47;V.push(x,y-.02,Math.sqrt(1-(x/.62)**2-(y/.56)**2)*.56+.035);W.push(.5+Math.cos(a)*q*.5,.5+Math.sin(a)*q*.5)}
  for(let i=0;i<Q;i++)for(let j=0;j<N;j++){const a=i*(N+1)+j,b=a+N+1;I.push(a,b,a+1,a+1,b,b+1)}g.setAttribute('position',new T.Float32BufferAttribute(V,3));g.setAttribute('uv',new T.Float32BufferAttribute(W,2));g.setIndex(I);g.computeVertexNormals();return g})();
const wearFace=(g,pid)=>{const u=g.userData,F=FACES[pid];if(u.fm){u.h.remove(u.fm);u.fm=null}const on=!!(F&&F.mat);u.feat.forEach(m=>m.visible=!on);if(on){u.fm=new T.Mesh(FACEG,F.mat);u.h.add(u.fm)}return g};
const pose=(g,mode,t,k=0)=>{const{h,arms,legs}=g.userData,w=Math.sin(t*13);
  if(mode==='hold'){arms.forEach((p,i)=>p.rotation.set(-1.15-k*.3,0,(i?1:-1)*.12));legs.forEach((p,i)=>p.rotation.set(1.15+Math.sin(t*9+i*2)*.14*(1+k),0,(i?1:-1)*.2));h.rotation.set(-.12+k*.25,0,Math.sin(t*3)*.06*(1+k*3))}
  else if(mode==='fly'){arms.forEach((p,i)=>p.rotation.set(Math.sin(t*17+i*2)*1.4,0,(i?1:-1)*(1.7+w*.5)));legs.forEach((p,i)=>p.rotation.set(Math.sin(t*15+i*3)*1.2,0,(i?1:-1)*.6));h.rotation.set(w*.3,0,Math.cos(t*11)*.35)}
  else if(mode==='float'){arms.forEach((p,i)=>p.rotation.set(0,0,(i?1:-1)*(2.3+Math.sin(t*8+i)*.45)));legs.forEach((p,i)=>p.rotation.set(Math.sin(t*7+i*3)*.6,0,0));h.rotation.set(-.2,0,0)}
  else if(mode==='drive'){arms.forEach((p,i)=>p.rotation.set(-1.35+(i?1:-1)*k*.35,0,(i?-1:1)*.2));legs.forEach(p=>p.rotation.set(-1.4,0,0));h.rotation.set(0,-k*.4,0)}
  else{arms.forEach((p,i)=>p.rotation.set(i?-.4:0,0,i?2.4+w*.25:-.4));legs.forEach(p=>p.rotation.set(1.1,0,0));h.rotation.set(0,0,Math.sin(t*2+k)*.1)}};

const canvasTex=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;return t};
const TG=new T.TorusGeometry(1.25,.52,14,36);TG.rotateX(Math.PI/2);
const tubeMats={},tubeMat=k=>tubeMats[k]||(tubeMats[k]=new T.MeshToonMaterial({gradientMap:grad,map:canvasTex(512,128,(x,w,h)=>{
  const F=(c,a,b,d,e)=>{x.fillStyle=c;x.fillRect(a,b,d,e)};
  if(k===0){F('#e2a55c',0,0,w,h);F('#ff7fb0',0,h*.0,w,h*.52);x.fillStyle='#ff7fb0';for(let i=0;i<12;i++){x.beginPath();x.arc(i*w/12+20,h*.5,17,0,7);x.fill()}const C=['#fff','#ffe14d','#6fe0ff','#b8ff7a'];for(let i=0;i<70;i++){x.save();x.translate((i*73)%w,(i*29)%(h*.46)+4);x.rotate(i);F(C[i%4],-7,-2.5,14,5);x.restore()}}
  if(k===1){F('#2f9e44',0,0,w,h);for(let i=0;i<12;i++)F('#8fdc6a',i*w/12,0,13,h);F('#ff4d5e',0,h*.38,w,h*.24);F('#fff',0,h*.35,w,5);F('#fff',0,h*.62,w,5);for(let i=0;i<24;i++)F('#30222a',i*w/24+6,h*.47,6,10)}
  if(k===2){F('#34363f',0,0,w,h);for(let i=0;i<32;i++)F('#4d505c',i*16,0,7,h);F('#ffd52e',0,h*.2,w,8)}
  if(k===3)['#ff4d5e','#ff9a2e','#ffe14d','#4fcf5b','#3fa8ff','#9a62e8'].forEach((c,i)=>F(c,i*w/6,0,w/6+1,h));
  if(k===4){F('#fff',0,0,w,h);for(let i=0;i<8;i++){x.fillStyle=i%2?'#ff3f5f':'#25b8a8';x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64+32,0);x.lineTo(i*64+64,h);x.lineTo(i*64+32,h);x.fill()}}
  if(k===5){F('#5f86a6',0,0,w,h);F('#eef6fa',0,h*.52,w,h*.36)}})}));
const makeTube=k=>{const g=new T.Group(),m=new T.Mesh(TG,tubeMat(k));m.position.y=.35;g.add(m);put(g,CYL,'#174b63',0,.22,0,1.05,.12,1.05);
  for(const s of[-1,1])put(g,CYL,'#ffffff',s*.5,.92,.98,.07,.34,.07,0,0,Math.PI/2);
  if(k===5){put(g,CONE,'#4f7594',0,1.15,-1.3,.18,.95,.5,-.45);for(const s of[-1,1]){put(g,SPH,'#ffffff',s*.5,.75,1.55,.16);put(g,SPH,'#20232e',s*.52,.77,1.69,.08)}for(let i=-2;i<3;i++)put(g,CONE,'#ffffff',i*.2,.22,1.74,.09,.2,.06,Math.PI)}
  return g};

/* 頭像 */
const shot=(()=>{const s=new T.Scene(),c=new T.PerspectiveCamera(30,1,.1,50);s.add(new T.HemisphereLight('#fff','#9cc',.8));const d=new T.DirectionalLight('#fff',.7);d.position.set(2,4,5);s.add(d);
  return(o,y,z,up)=>{s.add(o);c.position.set(z*.22,y+up,z);c.lookAt(0,y,0);ren.setClearColor(0,0);ren.clear();ren.render(s,c);const q=document.createElement('canvas');q.width=q.height=128;q.getContext('2d').drawImage(ren.domElement,0,0,128,128);s.remove(o);return q.toDataURL()}})();
ren.setPixelRatio(1);ren.setSize(128,128,false);
const FACE=ANIMALS.map((_,i)=>{const g=makeAnimal(i);pose(g,'wave',0);return shot(g,1.85,5.2,.2)}),TPIC=TUBES.map((_,i)=>shot(makeTube(i),.4,6,4));
ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));

/* ---------- 湖水 ---------- */
const RAD=175;
const U={t:{value:0},amp:{value:.2},deep:{value:lin('#0f9fc4')},lite:{value:lin('#5fdcea')},fog:{value:lin('#c9f1ff')},lava:{value:0},ice:{value:0},night:{value:0}};
const water=new T.Mesh(new T.PlaneGeometry(520,520,150,150).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:U,vertexShader:`
uniform float t,amp,ice;varying vec3 w;varying float hh;
void main(){vec4 p=modelMatrix*vec4(position,1.);float a=amp*(1.-ice*.85);hh=a*(sin(p.x*.11+p.z*.07-t*1.3)*.75+sin(p.z*.13-p.x*.05+t*.9)*.35);p.y+=hh;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
fragmentShader:`
uniform float t,lava,ice,night,amp;uniform vec3 deep,lite,fog;varying vec3 w;varying float hh;
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
void main(){vec2 p=w.xz*.25,i=floor(p),f=fract(p);float a=8.,b=8.;
for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y)),o=h2(i+g);o=.5+.42*sin(t*.9*(1.-ice)+6.28*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
float dist=length(w-cameraPosition),e=b-a,wd=.025+dist*.0008,edge=1.-smoothstep(wd,wd+.06,e),fade=1.-smoothstep(60.,170.,dist);
vec3 c=mix(deep,lite,.28+.4*smoothstep(0.,1.,a)+hh/(amp+.4)*.22);c=mix(c,vec3(1.),edge*.36*fade*(1.-night*.6));
vec3 L=mix(vec3(.55,.03,.01),vec3(1.,.55,.05),edge*fade+.25*smoothstep(.2,.9,1.-a));
vec3 I=mix(vec3(.55,.83,.95),vec3(.95,.99,1.),edge*.8*fade+.35*smoothstep(.3,.8,a));
c=mix(c,L,lava);c=mix(c,I,ice);c=mix(c,fog,smoothstep(120.,330.,dist)*.8);
gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`}));
water.frustumCulled=false;scene.add(water);
const hAt=(x,z)=>U.amp.value*(1-U.ice.value*.85)*(Math.sin(x*.11+z*.07-U.t.value*1.3)*.75+Math.sin(z*.13-x*.05+U.t.value*.9)*.35);

/* ---------- 地圖 ---------- */
let world=null,obs=[],sky=null;
const inst=(p,g,c,list,colors)=>{if(!list.length)return;const m=new T.InstancedMesh(g,mat(c,{}),list.length),d=new T.Object3D();list.forEach((q,i)=>{d.position.set(q[0],q[1],q[2]);d.scale.set(q[3],q[4],q[5]??q[3]);d.rotation.set(0,q[6]||0,0);d.updateMatrix();m.setMatrixAt(i,d.matrix);if(colors)m.setColorAt(i,lin(colors[q[7]%colors.length]))});m.frustumCulled=false;p.add(m)};
const ROCK=new T.DodecahedronGeometry(1,0),MESA=new T.CylinderGeometry(.72,1,1,9),DOME=new T.SphereGeometry(1,24,10,0,TAU,0,Math.PI/2);
const domeMat=new T.MeshToonMaterial({gradientMap:grad,map:canvasTex(256,16,(x,w,h)=>{for(let i=0;i<8;i++){x.fillStyle=i%2?'#ffffff':'#ff4f7b';x.fillRect(i*w/8,0,w/8,h)}})});
const buildMap=k=>{const M=MAPS[k];if(world){scene.remove(world);world.traverse(o=>{if(o.userData.own&&o.geometry)o.geometry.dispose()})}
  let s=k*977+13;const rnd=()=>{s=s*16807%2147483647;return s/2147483647};
  world=new T.Group();scene.add(world);obs=[];
  U.deep.value=lin(M.deep);U.lite.value=lin(M.lite);U.fog.value=lin(M.sky[1]);U.amp.value=M.amp;U.night.value=M.night?1:0;
  hemi.intensity=M.night?.5:.72;sun.intensity=M.night?.4:.75;sun.color.set(M.night?'#a9b8ff':'#fff3d6');
  scene.fog=new T.Fog(lin(M.sky[1]),150,560);
  const bg=new T.Mesh(new T.SphereGeometry(700,24,16),new T.MeshBasicMaterial({side:T.BackSide,fog:false,depthWrite:false,map:canvasTex(512,512,(x,w,h)=>{const g=x.createLinearGradient(0,0,0,h*.52);g.addColorStop(0,M.sky[0]);g.addColorStop(1,M.sky[1]);x.fillStyle=g;x.fillRect(0,0,w,h);
    if(M.night){x.fillStyle='#fff';for(let i=0;i<150;i++)x.fillRect(rnd()*w,rnd()*h*.42,1.5,1.5);x.fillStyle='#fff6cf';x.beginPath();x.ellipse(120,150,11,15,0,0,7);x.fill()}
    else{x.fillStyle='#ffffffd8';for(let i=0;i<9;i++){const a=rnd()*w,b=h*(.27+rnd()*.14);for(let j=0;j<5;j++){x.beginPath();x.ellipse(a+j*9-18,b,9,j%2?6:4,0,0,7);x.fill()}}}})}));
  bg.userData.own=1;sky=bg;world.add(bg);
  // 岸
  const sh=new T.BufferGeometry(),V=[],I=[],N=120,RS=[[0,-1],[7,1.2],[30,3.5],[90,14],[230,24]];
  for(let i=0;i<=N;i++){const a=i/N*TAU;RS.forEach(([r,y],j)=>{const q=RAD+9+r+Math.sin(a*7)*3+Math.sin(a*13+k)*2;V.push(Math.sin(a)*q,y+(j>2?Math.sin(a*5+k)*7+Math.sin(a*11)*5:0),Math.cos(a)*q)})}
  for(let i=0;i<N;i++)for(let j=0;j<4;j++){const a=i*5+j,b=a+5;I.push(a,a+1,b,b,a+1,b+1)}
  sh.setAttribute('position',new T.Float32BufferAttribute(V,3));sh.setIndex(I);sh.computeVertexNormals();const land=new T.Mesh(sh,mat(M.land,{side:T.DoubleSide}));land.userData.own=1;land.frustumCulled=false;world.add(land);
  // 岸邊景物
  const A=[],B=[],C=[],D=[];for(let i=0;i<150;i++){const a=rnd()*TAU,r=RAD+24+rnd()*60,x=Math.sin(a)*r,z=Math.cos(a)*r,y=2+(r-RAD-9)*.1,q=3+rnd()*4,c=i;
    if(M.tree==='round'){A.push([x,y+q*.6,z,.7,q*1.3]);B.push([x,y+q*1.6,z,q*.85,q*.95,q*.85,0,c]);}
    else if(M.tree==='pine'){A.push([x,y+q*.3,z,.7,q]);[0,1,2].forEach(j=>C.push([x,y+q*(1+j*.6),z,q*(.8-j*.2),q*1.05,undefined,0,c]))}
    else if(M.tree==='mesa'){if(i%2)D.push([x,y+q*1.4,z,q*1.6,q*(3+rnd()*2),undefined,rnd()*3,c]);else B.push([x,y+1,z,2,1.6,2,0,2+c])}
    else{if(i%3)D.push([x,y+q*1.2,z,q*.7,q*3,undefined,0,c]);if(i%3)C.push([x,y+q*3.3,z,q*.95,q*1.4,undefined,0,c+1]);else B.push([x,y+q*2.2,z,q*.8,q,q*.8,0,c])}}
  inst(world,CYL,'#8a5a3a',A);inst(world,CAPS,'#ffffff',B,M.leaf);inst(world,CONE,'#ffffff',C,M.leaf);inst(world,MESA,'#ffffff',D,M.leaf);
  // 浮球邊界
  const F=[];for(let i=0;i<72;i++){const a=i/72*TAU;F.push([Math.sin(a)*(RAD+3),.3,Math.cos(a)*(RAD+3),.9,.9,.9,0,i])}inst(world,CAPS,'#ffffff',F,['#ff5a2e','#ffffff']);
  // 障礙
  const place=(r,gap)=>{for(let n=0;n<80;n++){const a=rnd()*TAU,q=28+Math.sqrt(rnd())*(RAD-55),x=Math.sin(a)*q,z=Math.cos(a)*q;if(Math.abs(x)<18&&z>-60&&z<70)continue;if(obs.every(o=>Math.hypot(o.x-x,o.z-z)>o.r+r+gap))return[x,z]}return null};
  const rk=[],rf=[];for(let i=0;i<M.rocks;i++){const r=2+rnd()*2.4,p=place(r,15);if(!p)continue;obs.push({x:p[0],z:p[1],r:r*1.05,k:'rock'});rk.push([p[0],r*.35,p[1],r,r*(.9+rnd()*.6),r,rnd()*6],[p[0]+r*.7,.2,p[1]+r*.4,r*.55,r*.6,r*.55,rnd()*6]);rf.push([p[0],.12,p[1],r*1.45,.12,r*1.45])}
  const rm=new T.InstancedMesh(ROCK,mat(M.rock,{}),Math.max(1,rk.length)),d3=new T.Object3D();rk.forEach((q,i)=>{d3.position.set(q[0],q[1],q[2]);d3.scale.set(q[3],q[4],q[5]);d3.rotation.set(.2,q[6],.1);d3.updateMatrix();rm.setMatrixAt(i,d3.matrix)});rm.frustumCulled=false;world.add(rm);inst(world,CYL,'#eafcff',rf);
  for(let i=0;i<M.domes;i++){const r=4.6,p=place(r,16);if(!p)continue;const m=new T.Mesh(DOME,domeMat);m.scale.set(r,2.1,r);m.position.set(p[0],-.1,p[1]);world.add(m);obs.push({x:p[0],z:p[1],r,k:'dome',m})}
  if(M.night)for(let i=0;i<40;i++){const m=new T.Mesh(CAPS,new T.MeshBasicMaterial({color:'#fff08a'}));m.scale.setScalar(.22);const a=rnd()*TAU,q=rnd()*RAD;m.position.set(Math.sin(a)*q,2+rnd()*5,Math.cos(a)*q);world.add(m)}
  if(M.tree==='park'){const a=.6;for(const s of[-1,1]){put(world,BOX,'#ff5d8f',Math.sin(a+s*.09)*(RAD+16),9,Math.cos(a+s*.09)*(RAD+16),5,20,5)}put(world,BOX,'#ffce2e',Math.sin(a)*(RAD+16),20,Math.cos(a)*(RAD+16),38,6,5,0,a)}
};

/* ---------- 船、粒子、尾浪 ---------- */
const boat=new T.Group();scene.add(boat);
{const s=new T.Shape();s.moveTo(-1.6,-3);s.lineTo(1.6,-3);s.lineTo(1.7,1);s.quadraticCurveTo(1.4,3.4,0,4.6);s.quadraticCurveTo(-1.4,3.4,-1.7,1);s.closePath();
 const ex=(d,c,y,k)=>{const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.rotateX(Math.PI/2);const m=new T.Mesh(g,mat(c));m.position.y=y;m.scale.set(k,1,k);boat.add(m)};
 ex(.8,'#ffffff',.75,.92);ex(.45,'#ff3f4f',1.2,1);ex(.08,'#ffe9c4',1.26,.84);
 put(boat,BOX,'#7fdcf0',0,1.75,1.25,2.3,.9,.12,-.45);put(boat,BOX,'#0a5a78',0,1.5,-.9,1.7,.6,.5);put(boat,CYL,'#20232e',0,1.8,.75,.4,.08,.4,1.1);
 for(const x of[-.65,.65]){put(boat,BOX,'#07364a',x,1.35,-3.25,.75,1.2,.8);put(boat,BOX,'#ffd52e',x,1.8,-3.25,.77,.22,.82)}
 for(const x of[-1.35,1.35])put(boat,CYL,'#ffffff',x,2.1,-1.7,.08,1.9,.08);put(boat,CYL,'#ffffff',0,3.05,-1.7,.08,2.7,.08,0,0,Math.PI/2)}
const NP=300,P=[],pm=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({color:'#ffffff'}),NP),dO=new T.Object3D();pm.frustumCulled=false;scene.add(pm);let pi=0;for(let i=0;i<NP;i++)P.push({l:0});
const cW=new T.Color('#ffffff'),cL=new T.Color('#ff9a1f'),cS=new T.Color('#ffe14d');for(let i=0;i<NP;i++)pm.setColorAt(i,cW);
const puff=(x,y,z,vx,vy,vz,s,l,c=cW)=>{const i=pi++%NP;Object.assign(P[i],{x,y,z,vx,vy,vz,s,l,m:l});pm.setColorAt(i,c===cW&&U.lava.value>.5?cL:c);pm.instanceColor.needsUpdate=true};
const splash=(x,z,n,v)=>{for(let i=0;i<n;i++){const a=R()*TAU,q=v*(.3+R()*.7);puff(x,.3,z,Math.sin(a)*q*.6,q*(.6+R()*.8),Math.cos(a)*q*.6,.2+R()*.35,.7+R()*.4)}};
const NW=70,hist=[],wg=new T.BufferGeometry(),wp=new Float32Array(NW*4*3),wc=new Float32Array(NW*4*4),wi=[];for(let i=0;i<NW-1;i++)for(const o of[0,2]){const a=i*4+o;wi.push(a,a+1,a+4,a+4,a+1,a+5)}
wg.setAttribute('position',new T.BufferAttribute(wp,3));wg.setAttribute('color',new T.BufferAttribute(wc,4));wg.setIndex(wi);
const wake=new T.Mesh(wg,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide}));wake.frustumCulled=false;scene.add(wake);
const ropes=[0,1,2,3].map(()=>put(scene,CYL,'#fff6d8',0,0,0,.06));
const shadM=new T.MeshBasicMaterial({color:'#04303f',transparent:true,opacity:.28,depthWrite:false}),SHG=new T.CircleGeometry(1,24).rotateX(-Math.PI/2),shads=[0,1,2,3].map(()=>{const m=new T.Mesh(SHG,shadM);m.scale.setScalar(1.7);scene.add(m);return m});
const up=new T.Vector3(0,1,0),v1=new T.Vector3(),v2=new T.Vector3();

/* 道具 */
const ITEMS={lava:'#ff4a1c',ice:'#7fe3ff',star:'#ffd52e',glue:'#4fd35a'};let items=[];
const starG=(()=>{const s=new T.Shape();for(let i=0;i<10;i++){const r=i%2?.5:1.1,a=i/10*TAU;s[i?'lineTo':'moveTo'](Math.sin(a)*r,Math.cos(a)*r)}const g=new T.ExtrudeGeometry(s,{depth:.35,bevelEnabled:false});g.translate(0,0,-.17);return g})();
const addItem=(k,near)=>{let x,z,n=0;do{const a=R()*TAU,q=near?35+R()*50:20+Math.sqrt(R())*(RAD-45);x=(near?B.x:0)+Math.sin(a)*q;z=(near?B.z:0)+Math.cos(a)*q;n++}while(n<40&&(Math.hypot(x,z)>RAD-18||obs.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+4)));
  if(n>=40)return;const g=new T.Group();if(k==='star')put(g,starG,ITEMS[k],0,1.6,0,1);else{put(g,SPH,ITEMS[k],0,1.6,0,k==='glue'?1:1.3);put(g,SPH,'#ffffff',.4,2.1,.5,.28);const m=new T.Mesh(new T.TorusGeometry(1.7,.13,8,24),mat('#ffffff'));m.rotation.x=Math.PI/2;m.position.y=.4;g.add(m)}
  g.position.set(x,0,z);scene.add(g);items.push({k,x,z,g,l:26})};

/* ---------- 狀態 ---------- */
const S={phase:'menu',t:0,left:0,clock:0,dunks:0,water:'',wt:0,itemT:0,paused:false,shake:0,cd:0};
const B={x:0,z:0,y:0,vy:0,a:0,v:0,st:0,boost:1,vx:0,vz:0,ai:{s:1,t:1,b:0}};
let RD=[];const LEN=[13.5,17.5,21.5,16],SPD=22;
const clearActors=()=>{RD.forEach(r=>{scene.remove(r.tube,r.body);if(r.tag)scene.remove(r.tag)});RD=[];if(B.body)boat.remove(B.body);if(B.tag)scene.remove(B.tag);B.tag=null;items.forEach(i=>scene.remove(i.g));items=[]};
const PC=['#ffd52e','#ff6a1f','#25b8a8','#ff4f9a','#5a7dff'];
const tagOf=(s,i)=>{const sp=new T.Sprite(new T.SpriteMaterial({depthTest:false,map:canvasTex(128,96,x=>{const F=FACES[s.pid];if(F&&F.img){x.fillStyle=PC[s.pid];x.beginPath();x.arc(64,42,42,0,7);x.fill();x.beginPath();x.moveTo(48,78);x.lineTo(80,78);x.lineTo(64,96);x.fill();x.save();x.beginPath();x.arc(64,42,36,0,7);x.clip();x.drawImage(F.img,28,6,72,72);x.restore();return}x.fillStyle='#07364a';x.beginPath();x.moveTo(20,8);x.lineTo(108,8);x.lineTo(108,60);x.lineTo(78,60);x.lineTo(64,84);x.lineTo(50,60);x.lineTo(20,60);x.fill();x.fillStyle=PC[s.pid];x.font='42px sans-serif';x.textAlign='center';x.fillText(s.dev==='key1'?'我':(s.pid+1)+'P',64,49)})}));{const k=FACES[s.pid]&&FACES[s.pid].img?1.6:1;sp.scale.set(2.2*k,1.65*k,1)}sp.renderOrder=9;scene.add(sp);return sp};
const spawn=()=>{clearActors();const d=seats[0];B.body=makeAnimal(d.a);B.body.position.set(0,1.25,-.35);B.body.scale.setScalar(1.05);boat.add(B.body);wearFace(B.body,d.pid);B.tag=FACES[d.pid]?tagOf(d):null;
  Object.assign(B,{x:0,z:0,y:0,vy:0,a:0,v:0,st:0,boost:1,vx:0,vz:0,ai:{s:1,t:1.5,b:0}});hist.length=0;
  seats.slice(1).forEach((s,i)=>{const r={s,i,x:[-5,-1.8,1.8,5][i],z:-LEN[i],y:0,vx:0,vz:0,vy:0,g:1,st:1,tired:false,F:0,score:0,dunks:0,off:0,safe:2,glue:0,face:0,hold:false,side:0,ai:{x:0,t:0,h:0},b:{},tube:makeTube(s.u),body:wearFace(makeAnimal(s.a),s.pid),tag:s.dev==='cpu'&&!FACES[s.pid]?null:tagOf(s)};scene.add(r.tube,r.body);RD.push(r)});
  U.lava.value=U.ice.value=0;S.water='';S.wt=0};

/* ---------- 輸入 ---------- */
const keys={},touch={id:null,x0:0,x:0,act:false},phones={};
const human=d=>d!=='cpu';
const inputOf=(s)=>{let x=0,y=0,a=false;const solo=!seats.some(q=>q.dev==='key2');
  const K=(l,r,u,d,...f)=>{x+=(keys[r]?1:0)-(keys[l]?1:0);y+=(keys[u]?1:0)-(keys[d]?1:0);a=a||f.some(q=>keys[q])};
  if(s.dev==='key1'){K('ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Enter','ShiftRight','Slash');if(solo)K('KeyA','KeyD','KeyW','KeyS','Space');x+=touch.x;a=a||touch.act}
  else if(s.dev==='key2')K('KeyA','KeyD','KeyW','KeyS','Space','ShiftLeft');
  else if(s.dev==='phone'){const p=phones[s.pid];if(p){x=p.x;a=p.h}}
  else if(s.dev.startsWith('pad')){let g=null;try{g=(navigator.getGamepads?[...navigator.getGamepads()].filter(Boolean):[])[+s.dev[3]]}catch(e){}
    if(g){x=Math.abs(g.axes[0]||0)>.15?g.axes[0]:0;y=-(g.axes[1]||0);if(g.buttons[14]?.pressed)x=-1;if(g.buttons[15]?.pressed)x=1;if(g.buttons[13]?.pressed)y=-1;a=[0,1,2,5,7].some(i=>g.buttons[i]?.pressed)}}
  return{x:clamp(x,-1,1),y:clamp(y,-1,1),a}};
const steerOff=(x,z,dx,dz,look,wide)=>{let best=null;for(const o of obs){if(o.k!=='rock')continue;const ox=o.x-x,oz=o.z-z,f=ox*dx+oz*dz;if(f<0||f>look)continue;const l=ox*-dz+oz*dx;if(Math.abs(l)<o.r+wide&&(!best||f<best.f))best={f,l}}return best?(best.l>0?-1:1)*(1.2-best.f/look):0};
const cpuDrive=dt=>{const q=B.ai,D=DIFFS[O.diff][2],dx=Math.sin(B.a),dz=Math.cos(B.a),d=Math.hypot(B.x,B.z);q.t-=dt;if(q.t<=0){q.s=-q.s*(R()<.85?1:0.2);if(Math.abs(q.s)<.3)q.s=R()<.5?1:-1;q.k=(.45+R()*.55)*(D<1?.72:1);q.t=.9+R()*1.7;q.b=R()<.4*D?1.2:0}
  q.b-=dt;let x=q.s*(q.k||.6);const av=steerOff(B.x,B.z,dx,dz,34,4);if(av)x=clamp(av*1.6,-1,1);
  if(d>RAD-52){const cr=(-B.x)*-dz+(-B.z)*dx,out=(B.x*dx+B.z*dz)/d;if(out>-.35)x=cr>0?1:-1}
  return{x,y:0,a:q.b>0&&!av}};
const cpuRide=(r,dt)=>{const q=r.ai;q.t-=dt;const sp=Math.hypot(r.vx,r.vz)||1,av=steerOff(r.x,r.z,r.vx/sp,r.vz/sp,30,2.6);
  if(q.t<=0){q.t=.35+R()*.5;q.x=(R()-.5)*.9;for(const it of items)if(it.k==='star'||it.k==='glue'){const ox=it.x-r.x,oz=it.z-r.z,f=(ox*r.vx+oz*r.vz)/sp,l=(ox*-r.vz+oz*r.vx)/sp;if(f>0&&f<40&&Math.abs(l)<12){q.x=Math.sign(l);break}}q.h=r.F>THR*.95&&R()<.62}
  return{x:av?clamp(av*1.8,-1,1):q.x,y:0,a:q.h&&!r.tired}};

/* ---------- 物理 ---------- */
let THR=40;
const say=(t,s=1.3)=>{$('msg').textContent=t;$('msg').style.opacity=1;S.msgT=s};
const drop=(r,why)=>{if(r.off>0||r.safe>0)return;r.off=3.6;r.dunks++;S.dunks++;r.g=0;S.shake=.5;Object.assign(r.b,{x:r.x,y:r.y+1,z:r.z,vx:r.vx*.75+(R()-.5)*8,vz:r.vz*.75+(R()-.5)*8,vy:9+R()*5,rx:0,ry:r.face,rz:0,w:(R()<.5?-1:1)*(5+R()*5),wet:false});
  sfx.fly();say(ANIMALS[r.s.a].n+(why||'被甩飛了！'));if(r.s.dev==='key1'&&navigator.vibrate)try{navigator.vibrate(120)}catch(e){}};
const setWater=k=>{S.water=k;S.wt=7;sfx[k]();say(k==='lava'?'湖水變岩漿！':'湖面結冰了！')};
const grav=26;
const step=dt=>{S.t+=dt;U.t.value+=dt;const play=S.phase==='play',D=DIFFS[O.diff];
  if(play){S.left-=dt;if(S.left<=0){S.left=0;finish();return}}
  if(S.wt>0){S.wt-=dt;if(S.wt<=0)S.water=''}
  U.lava.value+=((S.water==='lava'?1:0)-U.lava.value)*Math.min(1,dt*4);U.ice.value+=((S.water==='ice'?1:0)-U.ice.value)*Math.min(1,dt*4);
  // 船
  const ds=seats[0],di=S.phase==='count'?{x:0,y:0,a:false}:ds.dev==='cpu'?cpuDrive(dt):inputOf(ds);
  const wantB=di.a&&B.boost>.02&&!B.dry;B.boost=clamp(B.boost+dt*(wantB?-.42:.17),0,1);if(B.boost<=.02)B.dry=true;if(B.boost>.25)B.dry=false;
  const vt=SPD*D[1]*(wantB?1.38:1)*(di.y<-.3?.5:1);B.v+=(vt-B.v)*Math.min(1,dt*(wantB?2.2:1.1));
  B.st+=(di.x-B.st)*Math.min(1,dt*7);B.a-=B.st*1.32*dt*clamp(B.v/14,.3,1)*(B.y>.3?.3:1);
  const slip=S.water==='ice'?1.3:4.5,tx=Math.sin(B.a)*B.v,tz=Math.cos(B.a)*B.v;B.vx+=(tx-B.vx)*Math.min(1,dt*slip);B.vz+=(tz-B.vz)*Math.min(1,dt*slip);B.x+=B.vx*dt;B.z+=B.vz*dt;
  const bd=Math.hypot(B.x,B.z);if(bd>RAD-4){const nx=B.x/bd,nz=B.z/bd,o=B.vx*nx+B.vz*nz;B.x=nx*(RAD-4);B.z=nz*(RAD-4);if(o>0){B.vx-=nx*o*1.5;B.vz-=nz*o*1.5;const cr=nx*Math.cos(B.a)-nz*Math.sin(B.a);B.a+=(cr>0?-1:1)*2.6*dt}}
  B.vy-=grav*dt;B.y+=B.vy*dt;const bh=hAt(B.x,B.z);if(B.y<bh){if(B.vy<-9)splash(B.x,B.z,18,9);B.y=bh;B.vy=Math.max(0,B.vy)}
  for(const o of obs){const x=B.x-o.x,z=B.z-o.z,q=Math.hypot(x,z)||1;if(q<o.r+1.5&&B.y<bh+1.5){if(o.k==='rock'){const nx=x/q,nz=z/q,i=B.vx*nx+B.vz*nz;B.x=o.x+nx*(o.r+1.5);B.z=o.z+nz*(o.r+1.5);if(i<0){B.vx-=nx*i*1.7;B.vz-=nz*i*1.7;if(i<-7){B.v*=.4;sfx.rock();splash(B.x,B.z,10,8);S.shake=.4}const cr=nx*Math.cos(B.a)-nz*Math.sin(B.a);B.a+=(cr>0?1:-1)*.12}}else if(q<o.r-.5){B.vy=9.5;sfx.boing();o.sq=1}}}
  // 尾浪
  if(!hist.length||Math.hypot(hist[0].x-B.x,hist[0].z-B.z)>1.1){hist.unshift({x:B.x-Math.sin(B.a)*2,z:B.z-Math.cos(B.a)*2,rx:-Math.cos(B.a),rz:Math.sin(B.a),t:S.t});if(hist.length>NW)hist.pop()}
  if(B.y<bh+.3&&B.v>6){for(const s of[-1,1])if(R()<.6){const c=Math.cos(B.a),n=Math.sin(B.a);puff(B.x-n*3+s*c*1.2,.4,B.z-c*3-s*n*1.2,s*c*4-n*3,3+R()*4*(wantB?1.8:1),-s*n*4-c*3,.25+R()*.3,.6)}}
  if(engG&&ac){eng.frequency.value=48+B.v*2.6;engG.gain.value=.11}
  // 泳圈
  const sx=B.x-Math.sin(B.a)*3.2,sz=B.z-Math.cos(B.a)*3.2;
  for(const r of RD){const s=r.s,I=S.phase==='count'?{x:0,a:false}:r.off>0?{x:0,a:false}:s.dev==='cpu'?cpuRide(r,dt):inputOf(s),gy=hAt(r.x,r.z),wet=r.y<=gy+.06;
    let hold=I.a&&!r.tired;r.st=clamp(r.st+dt*(hold?-.36:.3),0,1);if(r.st<=0)r.tired=true;if(r.st>.4)r.tired=false;r.hold=hold;r.lean=lerp(r.lean||0,I.x,Math.min(1,dt*8));
    const dp=Math.exp(-dt*(wet?(S.water==='ice'?.1:.5):.04));r.vx*=dp;r.vz*=dp;
    let ux=sx-r.x,uz=sz-r.z,ds2=Math.hypot(ux,uz)||1;ux/=ds2;uz/=ds2;const f=I.x*(hold?8:21)*(wet?1:.35)*dt;r.vx+=-uz*f;r.vz+=ux*f;
    r.x+=r.vx*dt;r.z+=r.vz*dt;ux=sx-r.x;uz=sz-r.z;ds2=Math.hypot(ux,uz)||1;ux/=ds2;uz/=ds2;let fo=0;const L=LEN[r.i];r.d=ds2;
    if(ds2>L){r.x=sx-ux*L;r.z=sz-uz*L;const rv=(B.vx-r.vx)*ux+(B.vz-r.vz)*uz;if(rv>0){r.vx+=ux*rv;r.vz+=uz*rv;fo=rv/dt}}
    r.F+=(Math.min(fo,140)-r.F)*Math.min(1,dt*7);
    let hit=0;r.vy-=grav*dt;r.y+=r.vy*dt;const g2=hAt(r.x,r.z);
    if(r.y<g2){if(r.vy<-8){splash(r.x,r.z,12,7);hit+=(-r.vy-8)*.022;sfx.bump()}r.y=g2;r.vy=S.phase!=='count'&&U.lava.value>.6?7:Math.max(0,U.amp.value>1?r.vy*-.1:0);if(U.lava.value>.6)hit+=.035}
    // 跨越尾浪
    let bi=-1,bq=9e9;for(let i=3;i<hist.length;i+=2){const h=hist[i],q=(h.x-r.x)**2+(h.z-r.z)**2;if(q<bq){bq=q;bi=i}}
    if(bi>=0){const h=hist[bi],l=(r.x-h.x)*h.rx+(r.z-h.z)*h.rz,e=1.6+(S.t-h.t)*3,sd=l>e?1:l<-e?-1:0;if(sd!==r.side&&wet&&S.water!=='ice'){const lv=Math.abs(r.vx*h.rx+r.vz*h.rz);if(lv>7){r.vy=clamp(lv*.42,3,8.5);hit+=lv*.003}}r.side=sd}
    for(const o of obs){const x=r.x-o.x,z=r.z-o.z,q=Math.hypot(x,z)||1;if(q<o.r+1.5&&r.y<g2+2.2){if(o.k==='rock'){const nx=x/q,nz=z/q,i=r.vx*nx+r.vz*nz;r.x=o.x+nx*(o.r+1.5);r.z=o.z+nz*(o.r+1.5);if(i<0){r.vx-=nx*i*1.6;r.vz-=nz*i*1.6;if(i<-5){r.vy=6;hit+=-i*.026;r.rk=S.t;sfx.rock();splash(r.x,r.z,10,7)}}}else if(q<o.r-.4&&wet){r.vy=12.5;o.sq=1;sfx.boing()}}}
    const rd=Math.hypot(r.x,r.z);if(rd>RAD-1){const nx=r.x/rd,nz=r.z/rd,i=r.vx*nx+r.vz*nz;r.x=nx*(RAD-1);r.z=nz*(RAD-1);if(i>0){r.vx-=nx*i*1.6;r.vz-=nz*i*1.6;if(i>6){hit+=.12;sfx.bump()}}}
    // 握力
    r.safe=Math.max(0,r.safe-dt);r.glue=Math.max(0,r.glue-dt);
    if(play&&r.off<=0){const k=(hold?.25:1)*(O.sticky?.3:1)*(r.glue>0?.1:1)*(r.safe>0?0:1),ov=Math.max(0,r.F-THR)/THR;r.g-=(ov*.62*dt+hit*(hold?1.7:1))*k;if(r.F<THR&&hit===0)r.g+=dt*.15;r.g=clamp(r.g,0,1);r.score+=dt;if(r.g<=0)drop(r,S.t-(r.rk||-9)<.4?'撞飛了！':'')}
    if(r.off>0){r.off-=dt;const b=r.b;if(r.off<.55){const k=1-Math.max(0,r.off)/.55;if(!b.back){b.back=1;b.fx=b.x;b.fz=b.z;sfx.boing()}b.x=lerp(b.fx,r.x,k);b.z=lerp(b.fz,r.z,k);b.y=lerp(0,r.y+.4,k)+Math.sin(k*Math.PI)*6;b.rx=k*TAU;b.rz=0}
      else{b.vy-=grav*.85*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;const w=hAt(b.x,b.z)-.75;if(b.y<w){if(!b.wet){b.wet=true;splash(b.x,b.z,34,13);sfx.splash()}b.y=w;b.vy=0;b.vx*=Math.exp(-dt*3);b.vz*=Math.exp(-dt*3);b.rx*=.88;b.rz*=.88}else if(!b.wet){b.rx+=b.w*dt;b.rz+=b.w*.4*dt}}
      if(r.off<=0){r.off=0;r.g=1;r.st=1;r.tired=false;r.safe=1.5;r.F=0;b.back=0}}
    const tf=Math.atan2(ux,uz);let da=tf-r.face;da=Math.atan2(Math.sin(da),Math.cos(da));r.face+=da*Math.min(1,dt*10);
    if(wet&&R()<.35&&B.v>6)puff(r.x-ux*1.5+(R()-.5)*2,.3,r.z-uz*1.5+(R()-.5)*2,(R()-.5)*3,2+R()*2.5,(R()-.5)*3,.18+R()*.22,.45)}
  // 泳圈互撞
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=RD[i],b=RD[j],x=b.x-a.x,z=b.z-a.z,q=Math.hypot(x,z)||.01;if(q<3.5&&Math.abs(a.y-b.y)<2){const nx=x/q,nz=z/q,o=(3.5-q)/2,v=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;a.x-=nx*o;a.z-=nz*o;b.x+=nx*o;b.z+=nz*o;if(v>0){const k=v*.9;a.vx-=nx*k;a.vz-=nz*k;b.vx+=nx*k;b.vz+=nz*k;if(v>6&&play){const h=v*.009*(O.sticky?.3:1);if(!a.off&&!a.safe)a.g=Math.max(.02,a.g-h);if(!b.off&&!b.safe)b.g=Math.max(.02,b.g-h);sfx.bump()}}}}
  // 道具
  if(play){S.itemT-=dt;if(S.itemT<=0){S.itemT=1.5;const n=k=>items.filter(i=>i.k===k).length;if(n('star')<6)addItem('star',R()<.6);if(n('glue')<2)addItem('glue',R()<.5);if(n('lava')<2)addItem('lava',R()<.5);if(n('ice')<2)addItem('ice',R()<.5)}
    items=items.filter(it=>{it.l-=dt;let gone=it.l<=0;if(it.k==='lava'||it.k==='ice'){if(!S.water&&Math.hypot(it.x-B.x,it.z-B.z)<4){setWater(it.k);gone=true}}
      else for(const r of RD)if(!gone&&!r.off&&Math.hypot(it.x-r.x,it.z-r.z)<3.2&&r.y<5){gone=true;for(let i=0;i<10;i++)puff(r.x,r.y+2,r.z,(R()-.5)*10,3+R()*7,(R()-.5)*10,.25,.7,cS);if(it.k==='star'){r.score+=5;sfx.star()}else{r.glue=6;r.g=1;sfx.glue();say(ANIMALS[r.s.a].n+'黏住了！')}}
      if(gone)scene.remove(it.g);return!gone})}
};

/* ---------- 畫面 ---------- */
const CP=new T.Vector3(0,14,-40),CT=new T.Vector3();
const quietFar=()=>innerWidth<innerHeight?1.28:1;
const draw=dt=>{const t=S.t;water.position.set(Math.round(cam.position.x/3.4667)*3.4667,0,Math.round(cam.position.z/3.4667)*3.4667);if(sky)sky.position.set(cam.position.x,0,cam.position.z);
  boat.position.set(B.x,B.y-.15,B.z);boat.rotation.set(clamp(-B.vy*.03,-.4,.4)-clamp(B.v*.005,0,.16),B.a,B.st*.24,'YXZ');if(B.body)pose(B.body,'drive',t,B.st);if(B.tag){B.tag.visible=S.phase!=='menu';B.tag.position.set(B.x,B.y+5.6,B.z)}
  RD.forEach((r,i)=>{const off=r.off>0,k=clamp(r.F/THR-.6,0,1),menu=S.phase==='menu';r.tube.position.set(r.x,r.y,r.z);r.tube.rotation.set(clamp(-r.vy*.035,-.5,.5),r.face,(r.lean||0)*.22+Math.sin(t*5+i)*.03,'YXZ');
    if(off){const b=r.b;r.body.position.set(b.x,b.y,b.z);r.body.rotation.set(b.rx,b.ry,b.rz,'YXZ');pose(r.body,b.wet&&!b.back?'float':'fly',t)}
    else{r.body.position.set(r.x,r.y+.42,r.z);r.body.rotation.set(menu?0:.28+k*.22,r.face,(r.lean||0)*.35+(k>.4?Math.sin(t*26)*.07*k:0),'YXZ');pose(r.body,menu?'wave':'hold',t+i,menu?i:k)}
    if(r.tag){r.tag.visible=!menu;r.tag.position.set(r.body.position.x,r.body.position.y+(FACES[r.s.pid]?4.5:4.1),r.body.position.z)}
    shads[i].position.set(r.x,hAt(r.x,r.z)+.12,r.z);
    const a=v1.set(B.x-Math.sin(B.a)*3.2,B.y+1.5,B.z-Math.cos(B.a)*3.2),b=v2.set(r.x+Math.sin(r.face)*1.7,r.y+.5,r.z+Math.cos(r.face)*1.7),m=ropes[i],l=a.distanceTo(b);m.position.copy(a).add(b).multiplyScalar(.5);m.scale.set(.06,l,.06);m.quaternion.setFromUnitVectors(up,a.sub(b).normalize());m.visible=!menu});
  for(let i=0;i<NW;i++){const h=hist[i];for(let s=0;s<2;s++)for(let e=0;e<2;e++){const n=i*4+s*2+e;if(!h){const q=hist[hist.length-1]||{x:0,z:0};wp[n*3]=q.x;wp[n*3+1]=-3;wp[n*3+2]=q.z;wc[n*4+3]=0;continue}
    const age=t-h.t,w=(s?1:-1)*(1.1+age*3+(e?.55+age*.28:0)),x=h.x+h.rx*w,z=h.z+h.rz*w;wp[n*3]=x;wp[n*3+1]=hAt(x,z)+.14;wp[n*3+2]=z;wc[n*4]=wc[n*4+1]=wc[n*4+2]=1;wc[n*4+3]=clamp(.85-age*.24,0,.85)}}
  wg.attributes.position.needsUpdate=wg.attributes.color.needsUpdate=true;
  P.forEach((p,i)=>{if(p.l>0){p.l-=dt;p.vy-=16*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;dO.position.set(p.x,p.y,p.z);dO.scale.setScalar(Math.max(.001,p.s*Math.min(1,p.l/p.m*1.6)))}else dO.scale.setScalar(.0001);dO.updateMatrix();pm.setMatrixAt(i,dO.matrix)});pm.instanceMatrix.needsUpdate=true;
  for(const o of obs)if(o.m){o.sq=Math.max(0,(o.sq||0)-dt*2.5);o.m.scale.y=2.1*(1-Math.sin(o.sq*9)*o.sq*.35)}
  for(const it of items){it.g.rotation.y=t*1.8;it.g.position.y=hAt(it.x,it.z)+Math.sin(t*3+it.x)*.25}
  // 鏡頭
  if(S.phase==='menu'){const p=innerWidth<innerHeight,q=calm?0:Math.sin(t*.25)*2;v1.set(q,p?7.5:5.5,p?-1:-1.5);v2.set(0,p?-3.4:-2.6,-16);cam.position.copy(v1);cam.lookAt(v2);CP.copy(v1);CT.copy(v2)}
  else{let mx=0,mz=0;RD.forEach(r=>{mx+=r.x/4;mz+=r.z/4});let dx=B.x-mx,dz=B.z-mz,l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const sx=Math.sin(B.a),sz=Math.cos(B.a);dx=dx*.65+sx*.35;dz=dz*.65+sz*.35;l=Math.hypot(dx,dz)||1;dx/=l;dz/=l;const f=quietFar();
    v1.set(mx-dx*17*f,12.5*f,mz-dz*17*f);v2.set(lerp(mx,B.x,.5)+dx*3,.5,lerp(mz,B.z,.5)+dz*3);const k=1-Math.exp(-dt*3.6);CP.lerp(v1,k);CT.lerp(v2,1-Math.exp(-dt*6));cam.position.copy(CP);S.shake=Math.max(0,S.shake-dt);if(S.shake&&!calm){cam.position.x+=(R()-.5)*S.shake;cam.position.y+=(R()-.5)*S.shake}cam.lookAt(CT)}
  ren.render(scene,cam)};
const resize=()=>{const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?66:56;cam.updateProjectionMatrix()};addEventListener('resize',resize);

/* ---------- 介面 ---------- */
const PORT={},portrait=s=>{const F=FACES[s.pid];if(!F||!F.mat)return FACE[s.a];const k=s.pid+'-'+s.a+'-'+F.v;if(!PORT[k]){const g=wearFace(makeAnimal(s.a),s.pid);pose(g,'wave',0);ren.setPixelRatio(1);ren.setSize(128,128,false);PORT[k]=shot(g,1.85,5.2,.2);ren.setPixelRatio(Math.min(devicePixelRatio||1,1.75));resize()}return PORT[k]};
const face=(a,s)=>`<img alt="" src="${s?portrait(s):FACE[a]}">`;
const refreshFaces=()=>{RD.forEach((r,i)=>{wearFace(r.body,r.s.pid);if(r.tag)scene.remove(r.tag);r.tag=r.s.dev==='cpu'&&!FACES[r.s.pid]?null:tagOf(r.s);const m=document.querySelector('#card'+i+' img');if(m)m.src=portrait(r.s)});
  const d=seats[0];if(B.body)wearFace(B.body,d.pid);if(B.tag)scene.remove(B.tag);B.tag=FACES[d.pid]?tagOf(d):null;if(S.phase==='menu')menuUI();pub()};
const setFace=(pid,url,v,from)=>{const o=FACES[pid];if(o&&o.mat){o.mat.map.dispose();o.mat.dispose()}for(const k in PORT)if(k.startsWith(pid+'-'))delete PORT[k];delete FACES[pid];if(!url)return refreshFaces();
  const F=FACES[pid]={v,from},im=new Image();im.onload=()=>{if(FACES[pid]!==F)return;F.img=im;const t=canvasTex(256,256,(x,w)=>{x.drawImage(im,0,0,w,w);x.strokeStyle='#ffffff';x.lineWidth=16;x.beginPath();x.arc(w/2,w/2,w/2-6,0,7);x.stroke()});F.mat=new T.MeshBasicMaterial({map:t});refreshFaces()};im.onerror=()=>{if(FACES[pid]===F)delete FACES[pid]};im.src=url};
const keep=()=>{save('seats',seats);save('opt',O)};
const menuUI=()=>{const me=seats.findIndex(s=>s.dev==='key1');$('roleD').setAttribute('aria-pressed',me===0);$('roleR').setAttribute('aria-pressed',me>0);
  $('seats').innerHTML=seats.map((s,i)=>`<button class="seat${i?'':' drv'}${human(s.dev)?' hu':''}" id="seat${i}" data-i="${i}" aria-label="${i?'泳圈':'船長'}，${ANIMALS[s.a].n}，${devName(s.dev)}，點一下更換">${face(s.a,s)}${i?ANIMALS[s.a].n:'船長'}<small>${devName(s.dev)}</small></button>`).join('');
  $('maps').innerHTML=MAPS.map((m,i)=>`<button id="map${i}" data-i="${i}" aria-pressed="${i===O.map}">${m.n}</button>`).join('');
  $('durs').innerHTML=DURS.map((m,i)=>`<button id="dur${i}" data-i="${i}" aria-pressed="${i===O.dur}">${m[1]}</button>`).join('');
  $('diffs').innerHTML=DIFFS.map((m,i)=>`<button id="diff${i}" data-i="${i}" aria-pressed="${i===O.diff}">${m[0]}</button>`).join('');
  $('sticky').setAttribute('aria-pressed',O.sticky);$('mute').setAttribute('aria-pressed',O.mute)};
const pick=(id,f)=>$(id).addEventListener('click',e=>{const b=e.target.closest('button');if(b){f(+b.dataset.i,b);keep()}});
const toMenu=()=>{S.phase='menu';S.paused=false;S.wt=0;S.water='';document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);$('hud').hidden=true;$('menu').hidden=false;if(engG)engG.gain.value=0;spawn();
  B.x=9;B.z=-29;B.a=-2.5;RD.forEach((r,i)=>{r.x=[-6,-2,2,6][i];r.z=-15.5+(i%3?0:-1.2);r.face=0});P.forEach(p=>p.l=0);menuUI()};
let ed=0;const edUI=()=>{const s=seats[ed];$('edT').textContent=ed?`泳圈 ${ed} 號`:'船長';$('edA').innerHTML=ANIMALS.map((a,i)=>`<button data-i="${i}" aria-pressed="${i===s.a}">${face(i)}${a.n}</button>`).join('');$('edU').hidden=!ed;$('edU').innerHTML=TUBES.map((a,i)=>`<button data-i="${i}" aria-pressed="${i===s.u}"><img alt="" src="${TPIC[i]}">${a.n}</button>`).join('');$('edV').innerHTML=DEVS.map((d,i)=>`<button data-i="${i}" aria-pressed="${d[0]===s.dev}">${d[1]}</button>`).join('')};
pick('seats',i=>{ed=i;edUI();$('edD').hidden=false});
pick('edA',i=>{seats[ed].a=i;edUI();toMenuKeep()});pick('edU',i=>{seats[ed].u=i;edUI();toMenuKeep()});
pick('edV',i=>{const d=DEVS[i][0];if(d!=='cpu'&&d!=='phone')seats.forEach(s=>{if(s.dev===d)s.dev='cpu'});seats[ed].dev=d;edUI();toMenuKeep()});
const toMenuKeep=()=>{toMenu();$('edD').hidden=false};
pick('maps',i=>{O.map=i;buildMap(i);menuUI()});pick('durs',i=>{O.dur=i;menuUI()});pick('diffs',i=>{O.diff=i;menuUI()});
$('role').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const drv=b.dataset.r==='0',me=seats.findIndex(s=>s.dev==='key1');
  if(me<0)seats[drv?0:1].dev='key1';else if(drv&&me>0){const q=seats[0];seats[0]=seats[me];seats[me]=q}else if(!drv&&me===0){const q=seats[1];seats[1]=seats[0];seats[0]=q}keep();toMenu()});
$('sticky').onclick=()=>{O.sticky=!O.sticky;keep();menuUI()};$('mute').onclick=()=>{O.mute=!O.mute;if(out)out.gain.value=O.mute?0:.5;keep();menuUI()};
$('how').onclick=()=>$('howD').hidden=false;document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('.dlg').hidden=true);
const target=()=>Math.round(DURS[O.dur][0]/60*[3,6,9][O.diff]*(O.sticky?.35:1));
const start=()=>{audio();document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);$('menu').hidden=true;$('hud').hidden=false;spawn();Object.assign(S,{phase:'count',cd:3.4,last:4,left:DURS[O.dur][0],dunks:0,itemT:0,paused:false,goal:target()});CP.set(0,16,-46);
  const me=seats.find(s=>s.dev==='key1'),drv=seats[0]===me;$('act').hidden=!me;$('act').textContent=drv?'衝刺':'抓緊';$('tip').hidden=!me;$('tip').textContent=drv?'左右拖曳或方向鍵轉彎，急轉彎最會甩人':'左右拖曳或方向鍵閃躲，繩子繃緊時按住抓緊';S.tipT=7;
  $('cards').innerHTML=RD.map((r,i)=>`<div class="card${human(r.s.dev)?' hu':''}" id="card${i}">${face(r.s.a,r.s)}<span>${ANIMALS[r.s.a].n}<b id="sc${i}">0</b></span><div class="g"><i id="g${i}"></i><u id="u${i}"></u></div></div>`).join('');hud(1)};
let hT=0;const hud=dt=>{hT-=dt;if(hT>0)return;hT=.08;const s=Math.ceil(S.left);$('time').textContent=(s/60|0)+':'+String(s%60).padStart(2,'0');$('dunk').textContent=S.dunks+' / '+S.goal;
  RD.forEach((r,i)=>{$('sc'+i).textContent=Math.floor(r.score);const g=$('g'+i);g.style.transform=`scaleX(${r.g})`;g.style.background=r.glue>0?'#25d0ff':r.g>.5?'#18a558':r.g>.25?'#ffb300':'#e8352b';$('u'+i).style.transform=`scaleX(${r.st})`;$('card'+i).classList.toggle('off',r.off>0)});
  $('water').hidden=!S.water;if(S.water)$('water').textContent=(S.water==='lava'?'岩漿 ':'結冰 ')+Math.ceil(S.wt);
  if(seats[0].dev==='key1')$('act').style.background=`conic-gradient(var(--vest) ${B.boost*360}deg,#ffc9a8 0)`;else $('act').style.background=''};
const finish=()=>{S.phase='end';if(engG)engG.gain.value=0;sfx.end();const cap=S.dunks>=S.goal,d=seats[0];$('endT').textContent=cap?'船長獲勝！':'泳圈隊撐住了！';$('endP').textContent=`全場落水 ${S.dunks} 次，船長的目標是 ${S.goal} 次。`;
  $('rank').innerHTML=[...RD].sort((a,b)=>b.score-a.score).map(r=>`<li>${face(r.s.a,r.s)}<span>${ANIMALS[r.s.a].n}<small>${devName(r.s.dev)}，落水 ${r.dunks} 次</small></span><b>${Math.floor(r.score)} 分</b></li>`).join('');$('endD').hidden=false;pub()};
$('play').onclick=start;$('again').onclick=start;$('restart').onclick=start;$('home').onclick=$('home2').onclick=toMenu;
$('swap').onclick=()=>{const hu=seats.filter(s=>human(s.dev)).length;if(hu<2){const i=seats.findIndex(s=>human(s.dev)),j=i>0?0:1;if(i>=0){const q=seats[i];seats[i]=seats[j];seats[j]=q}}else{let j=seats.findIndex((s,i)=>i&&human(s.dev));const q=seats[0];seats[0]=seats[j];seats.splice(j,1);seats.push(q)}keep();start()};
const pause=on=>{if(S.phase!=='play'&&S.phase!=='count')return;S.paused=on;$('paD').hidden=!on;if(on&&engG)engG.gain.value=0};
$('pause').onclick=()=>pause(true);$('resume').onclick=()=>pause(false);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true)});
addEventListener('keydown',e=>{const live=S.phase==='play'||S.phase==='count';if(e.code==='Escape'){if(live)pause(!S.paused);else document.querySelectorAll('.dlg').forEach(d=>{if(d.id!=='endD')d.hidden=true});return}
  if(live&&!S.paused){keys[e.code]=true;if(/^(Arrow|Space|Enter|Slash)/.test(e.code))e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=false});addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
const cv=$('c');cv.addEventListener('pointerdown',e=>{if(touch.id!==null)return;touch.id=e.pointerId;touch.x0=e.clientX;touch.x=0;try{cv.setPointerCapture(e.pointerId)}catch(q){}});
cv.addEventListener('pointermove',e=>{if(e.pointerId!==touch.id)return;const d=e.clientX-touch.x0;touch.x=clamp(d/64,-1,1);if(Math.abs(d)>64)touch.x0=e.clientX-Math.sign(d)*64});
for(const n of['pointerup','pointercancel'])cv.addEventListener(n,e=>{if(e.pointerId===touch.id){touch.id=null;touch.x=0}});
const holdBtn=(b,f)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch(q){}b.classList.add('on');f(true)});for(const n of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>{b.classList.remove('on');f(false)});b.addEventListener('contextmenu',e=>e.preventDefault())};
holdBtn($('act'),v=>touch.act=v);

/* ---------- 自拍 ---------- */
const cam2={st:null,photo:null,x:0,y:0,z:1.3,cb:null},vid=$('fV'),fc=$('fC'),fx=fc.getContext('2d');
const camOff=()=>{if(cam2.st)cam2.st.getTracks().forEach(t=>t.stop());cam2.st=null;vid.srcObject=null};
const faceUI=()=>{const p=!!cam2.photo;$('fShot').hidden=p||!cam2.st;$('fOK').hidden=$('fZL').hidden=!p;$('fAgain').hidden=!p};
const paintFace=(x,w)=>{x.fillStyle='#9fd3de';x.fillRect(0,0,w,w);const p=cam2.photo,k=w/320;if(p){const s=Math.max(320/p.width,320/p.height)*cam2.z,a=p.width*s,b=p.height*s;cam2.x=clamp(cam2.x,-(a-320)/2,(a-320)/2);cam2.y=clamp(cam2.y,-(b-320)/2,(b-320)/2);x.drawImage(p,(160-a/2+cam2.x)*k,(160-b/2+cam2.y)*k,a*k,b*k)}
  else if(cam2.st&&vid.videoWidth){const s=Math.max(320/vid.videoWidth,320/vid.videoHeight)*1.3,a=vid.videoWidth*s,b=vid.videoHeight*s;x.save();x.translate(w,0);x.scale(-1,1);x.drawImage(vid,(160-a/2)*k,(160-b/2)*k,a*k,b*k);x.restore()}};
const faceLoop=()=>{if($('faceD').hidden){camOff();cam2.on=false;return}paintFace(fx,320);requestAnimationFrame(faceLoop)};
const camOn=async()=>{cam2.photo=null;camOff();faceUI();$('fM').textContent='打開相機中…';try{const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:960}},audio:false});if($('faceD').hidden||cam2.photo){st.getTracks().forEach(t=>t.stop());return}cam2.st=st;vid.srcObject=st;await vid.play();$('fM').textContent='把臉放進圓圈，按拍照'}
  catch(e){camOff();if(!cam2.photo)$('fM').textContent='這裡打不開相機，請按「選照片或拍照」。'}faceUI()};
const openFace=(title,has,cb)=>{cam2.cb=cb;$('fT').textContent=title;$('fDel').hidden=!has;$('faceD').hidden=false;if(!cam2.on){cam2.on=true;requestAnimationFrame(faceLoop)}camOn()};
const usePhoto=(src,w,h,flip)=>{const c=document.createElement('canvas'),k=Math.min(1,1000/Math.max(w,h));c.width=Math.max(1,w*k);c.height=Math.max(1,h*k);const x=c.getContext('2d');if(flip){x.translate(c.width,0);x.scale(-1,1)}x.drawImage(src,0,0,c.width,c.height);camOff();Object.assign(cam2,{photo:c,x:0,y:0,z:1.3});$('fZ').value=1.3;$('fM').textContent='拖曳照片、調整大小，讓臉填滿圓圈';faceUI()};
$('fShot').onclick=()=>{if(vid.videoWidth)usePhoto(vid,vid.videoWidth,vid.videoHeight,true)};$('fAgain').onclick=camOn;$('fNo').onclick=()=>$('faceD').hidden=true;
$('fDel').onclick=()=>{$('faceD').hidden=true;cam2.cb('')};$('fZ').oninput=e=>cam2.z=+e.target.value;
$('fOK').onclick=()=>{const c=document.createElement('canvas');c.width=c.height=160;paintFace(c.getContext('2d'),160);$('faceD').hidden=true;cam2.cb(c.toDataURL('image/jpeg',.82))};
$('fF').onchange=e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const u=URL.createObjectURL(f),i=new Image();i.onload=()=>{usePhoto(i,i.naturalWidth,i.naturalHeight);URL.revokeObjectURL(u)};i.onerror=()=>{$('fM').textContent='這張照片打不開，請換一張';URL.revokeObjectURL(u)};i.src=u};
{let id=null,px,py;fc.addEventListener('pointerdown',e=>{id=e.pointerId;px=e.clientX;py=e.clientY;try{fc.setPointerCapture(id)}catch(q){}});fc.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const k=320/fc.clientWidth;cam2.x+=(e.clientX-px)*k;cam2.y+=(e.clientY-py)*k;px=e.clientX;py=e.clientY});for(const n of['pointerup','pointercancel'])fc.addEventListener(n,()=>id=null)}
const seatFace=i=>{const s=seats[i];openFace(ANIMALS[s.a].n+(i?'':'船長')+'的臉',!!FACES[s.pid],u=>setFace(s.pid,u,1+Math.floor(R()*1e9)))};
$('selfie').onclick=()=>seatFace(Math.max(0,seats.findIndex(s=>s.dev==='key1')));$('edF').onclick=()=>seatFace(ed);

/* ---------- 手機把手：即時連線 ---------- */
let room=null,hosting=false,padMode=false,code='',pubT=0;
/* 手機和大螢幕同時走兩條路：
   1. WebRTC 直連（PeerJS 配對），延遲最低
   2. 公用 MQTT 中繼，網路擋住直連時使用
   每則訊息都是完整狀態並帶流水號 n，兩條路收到的舊訊息直接丟掉。 */
const NET='shuai-tube-party-',peerOpt=window.PEER_OPT||{},RELAY=window.RELAY_OPT||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const newCode=()=>Array.from({length:6},()=>'abcdefhkmnprstuvwxyz'[R()*20|0]).join('');
const myId=Array.from({length:12},()=>'abcdefghijklmnopqrstuvwxyz0123456789'[R()*36|0]).join(''),now=()=>performance.now();
const links=new Map();let myState={},seq=0,relays=[],rtc=null; // links：對方 id → {p 狀態, t 收到時間, n, via, c}
const peersNow=()=>[{peer:'me',sameTab:true,presence:myState},...[...links].map(([k,l])=>({peer:k,sameTab:false,presence:l.p}))];
const fire=()=>{const ps=peersNow();if(padMode)padPeers(ps);else if(hosting)hostPeers(ps)};
const recv=(d,via,c)=>{if(!d||typeof d!=='object'||typeof d.id!=='string'||!/^[a-z0-9]{12}$/.test(d.id)||d.id===myId||d.t!==(padMode?'host':'pad')||!Number.isFinite(d.n))return;
  let l=links.get(d.id);if(!l){if(links.size>=12)return;links.set(d.id,l={n:-1,p:{}})}if(c)l.c=c;l.t=now();if(via==='rtc')l.rt=l.t;if(d.n<=l.n)return;l.n=d.n;l.p=d;fire()};
const direct=l=>l.c&&l.c.open&&now()-(l.rt||-9e9)<2500;
const relayUp=()=>relays.some(q=>q.connected);
const sendRelay=m=>{const s=JSON.stringify(m);relays.forEach(q=>{if(q.connected)try{q.publish(NET+code+(padMode?'/pad':'/host'),s,{qos:0})}catch(e){}})};
let slowT=0;const tell=beat=>{if(!code||!myState.t)return;const m={...myState,id:myId,n:++seq},ls=[...links.values()];
  if(rtc&&rtc.open)try{rtc.send(m)}catch(e){}ls.forEach(l=>{if(l.c&&l.c.open&&l.c!==rtc)try{l.c.send(m)}catch(e){}});
  const need=padMode?!ls.some(direct):ls.some(l=>!direct(l));if((need||beat)&&now()-slowT>(padMode?60:200)){slowT=now();sendRelay(m)}else if(need&&!tell.w)tell.w=setTimeout(()=>{tell.w=0;tell()},padMode?62:205)};
let tellT=0;const makeRoom=()=>({peers:peersNow,presence:async p=>{myState={...myState,...p};if(!padMode)return tell();if(now()-tellT>30){tellT=now();tell()}else if(!tell.q)tell.q=setTimeout(()=>{tell.q=0;tellT=now();tell()},32)}});
const openRelays=onUp=>{relays.forEach(q=>q.end(true));relays=[];if(!window.mqtt)return;relays=RELAY.map(u=>{const q=mqtt.connect(u,{clientId:'shuai'+newCode()+newCode(),reconnectPeriod:2500,connectTimeout:9000,keepalive:25});
  q.on('connect',()=>{q.subscribe(padMode?NET+code+'/host':[NET+code+'/pad',NET+code+'/face'],{qos:0});onUp()});q.on('message',(t,b)=>{if(t.endsWith('/face')){if(!padMode&&keyP&&b.length<120000)openSealed(b.toString());return}if(b.length>3000)return;try{recv(JSON.parse(b.toString()),'relay')}catch(e){}});q.on('error',()=>{});return q})};
/* 自拍照：直連時走 WebRTC（本身有加密）；走中繼時用 QR code 裡的密鑰做 AES-GCM，密鑰不會送到伺服器 */
let secret='',keyP=null;const setSecret=k=>{secret=k||'';keyP=secret&&window.crypto?.subtle?crypto.subtle.digest('SHA-256',new TextEncoder().encode('tube:'+secret)).then(b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt'])):null};
const b64=u=>{let q='';for(const v of u)q+=String.fromCharCode(v);return btoa(q)},un64=q=>Uint8Array.from(atob(q),c=>c.charCodeAt(0));
const gotFace=(id,d)=>{if(padMode||!hosting||!d||!Number.isInteger(d.v)||d.v<0||typeof d.img!=='string'||d.img.length>60000||(d.img&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(d.img)))return;const pid=Object.keys(phones).find(k=>phones[k].id===id);if(pid===undefined||(FACES[pid]?FACES[pid].v:0)===d.v)return;setFace(+pid,d.img,d.v,id)};
const sendFace=async()=>{const m={v:pad.fv,img:pad.face};if(rtc&&rtc.open){try{rtc.send({t:'face',id:myId,...m})}catch(e){}return true}if(!keyP||!relayUp())return false;
  try{const iv=crypto.getRandomValues(new Uint8Array(12)),ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await keyP,new TextEncoder().encode(JSON.stringify({id:myId,...m})))),s=JSON.stringify({iv:b64(iv),ct:b64(ct)});relays.forEach(q=>{if(q.connected)q.publish(NET+code+'/face',s,{qos:0})});return true}catch(e){return false}};
const openSealed=async s=>{try{const q=JSON.parse(s),d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(q.iv)},await keyP,un64(q.ct))));gotFace(d.id,d)}catch(e){}};
const wire=c=>{c.on('open',()=>tell());c.on('data',d=>{if(d&&d.t==='face')gotFace(d.id,d);else recv(d,'rtc',c)});c.on('error',()=>{})};
let hostP=null;const netHost=()=>hostP||(hostP=new Promise(ok=>{let done=false;const up=()=>{if(!done){done=true;room=makeRoom();ok(room)}};code=newCode();setSecret([...crypto.getRandomValues(new Uint8Array(16))].map(v=>'abcdefghijklmnopqrstuvwxyz234567'[v&31]).join(''));openRelays(up);
  if(window.Peer){const p=new Peer(NET+code,peerOpt);p.on('open',up);p.on('connection',wire);p.on('error',()=>{});p.on('disconnected',()=>setTimeout(()=>{if(!p.destroyed&&p.disconnected)try{p.reconnect()}catch(e){}},2000))}
  setTimeout(()=>{if(!done){done=true;hostP=null;relays.forEach(q=>q.end(true));relays=[];ok(null)}},15000)}));
let padPeer=null,padT0=0;const dial=()=>{if(!padPeer||padPeer.destroyed||(rtc&&(rtc.open||now()-rtc.t0<20000)))return;if(padPeer.disconnected){try{padPeer.reconnect()}catch(e){}return}if(!padPeer.open)return;if(rtc)try{rtc.close()}catch(e){}rtc=padPeer.connect(NET+code,{reliable:true});if(rtc){rtc.t0=now();wire(rtc)}};
const netPad=c=>{code=c;links.clear();if(rtc)try{rtc.close()}catch(e){}rtc=null;padT0=now();$('padJ').hidden=true;$('padP').textContent='連線中…';room=makeRoom();openRelays(()=>tell(true));
  if(window.Peer&&!padPeer){padPeer=new Peer(peerOpt);padPeer.on('open',dial);padPeer.on('error',()=>{})}else dial();padSend()};
let beatT=now();setInterval(()=>{const n=now();let gone=false;if(n-beatT>2500)links.forEach(l=>l.t=n);beatT=n; // 自己卡住或切到背景時，不算對方斷線
  links.forEach((l,k)=>{if(n-l.t>6000){links.delete(k);gone=true;if(!padMode&&l.c)try{l.c.close()}catch(e){}}});if(gone)fire();
  if(padMode&&code){tell(true);dial();faceTick();if(!links.size&&n-padT0>12000){const net=relayUp()||(padPeer&&padPeer.open);$('padP').textContent=net?'找不到大螢幕（代碼 '+code+'）。請確認大螢幕還開著遊戲，再重新掃描畫面上的 QR code。':'這支手機連不上配對伺服器。請換個網路，例如關掉 Wi-Fi 改用行動網路。';$('padJ').hidden=false}}
  else if(hosting)tell(true)},700);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&padMode){keepOn();padT0=now();relays.forEach(q=>{if(!q.connected)q.reconnect()});dial()}});
const keepOn=()=>{try{navigator.wakeLock?.request('screen').catch(()=>{})}catch(e){}};
const pub=()=>{if(!hosting||!room)return;room.presence({t:'host',code,ph:S.phase,p:seats.map((s,i)=>({id:s.pid,a:s.a,d:i===0,tk:!!phones[s.pid],fv:FACES[s.pid]?FACES[s.pid].v:0,off:!!(RD[i-1]&&RD[i-1].off>0)}))}).catch(()=>{})};
const hostPeers=ps=>{const me=ps.find(p=>p.sameTab);if(!me)return;const had=Object.keys(phones);for(const k in phones)delete phones[k];let ch=false;
  for(const p of ps){const q=p.presence;if(!q||q.t!=='pad'||!Number.isInteger(q.pid)||q.pid<0||q.pid>4||phones[q.pid])continue;phones[q.pid]={x:clamp(+q.x||0,-1,1),h:q.h===true,id:q.id};const s=seats.find(z=>z.pid===q.pid);if(s&&s.dev!=='phone'){s.dev='phone';ch=true}}
  for(const k of had)if(!phones[k]){const s=seats.find(z=>z.pid===+k);if(s&&s.dev==='phone'){s.dev='cpu';ch=true}}
  for(const k in FACES)if(FACES[k].from&&(!phones[k]||phones[k].id!==FACES[k].from))setFace(k,'');
  $('phN').textContent=`已連上 ${ps.length-1} 支手機，${Object.keys(phones).length} 支選好座位`;if(ch){pub();if(S.phase==='menu'){const o=[...document.querySelectorAll('.dlg:not([hidden])')];toMenu();o.forEach(d=>d.hidden=false)}}};
$('phone').onclick=async()=>{$('phD').hidden=false;if(!hosting){$('phT').textContent='連線中…';$('qr').innerHTML='';$('code').textContent=''}
  const r=await netHost();if(!r){$('phT').textContent='連不上配對伺服器。請檢查網路後關掉再按一次，或讓電腦改連手機熱點。';return}
  $('code').textContent=code;if(PAGE_URL&&window.qrcode){const q=qrcode(0,'M');q.addData(PAGE_URL+'#pad-'+code+(secret?'-'+secret:''));q.make();$('qr').innerHTML=q.createSvgTag(5,20)}
  $('phT').textContent='用手機相機掃描，選座位就能玩，不用登入。連同一個 Wi-Fi 反應最快，用行動網路也可以。';hosting=true;pub();fire()};
const pad={host:null,pid:null,x:0,h:false,face:'',fv:null,mine:null};
let faceT=-9e9;const faceTick=async()=>{const b=$('padF');if(pad.fv===null||!pad.mine)return;if(pad.mine.fv===pad.fv){b.textContent=pad.face?'臉放上去了，按這裡重拍':'自拍，把臉放上去';return}if(now()-faceT<1800)return;faceT=now();b.textContent=await sendFace()?'照片傳送中…':'要先掃大螢幕的 QR code 連線，才能傳照片'};
$('padF').onclick=()=>openFace('拍一張你的臉',!!pad.face,u=>{pad.face=u;pad.fv=u?1+Math.floor(R()*1e9):0;faceT=-9e9;faceTick()});
const padSend=()=>{if(room)room.presence({t:'pad',host:pad.host,pid:pad.pid,x:Math.round(pad.x*100)/100,h:pad.h}).catch(()=>{})};
let padSig='';const padPeers=ps=>{const hs=ps.filter(p=>p.presence&&p.presence.t==='host'&&Array.isArray(p.presence.p)&&!p.sameTab),h=hs[0];
  if(!h){pad.host=null;if(links.size===0&&padSig&&(padT0=now()))$('padP').textContent='和大螢幕斷線了，重新連線中…';$('padS').innerHTML='';padSig='';return}
  pad.host=h.peer;$('padJ').hidden=true;const L=h.presence.p.slice(0,5).filter(s=>s&&ANIMALS[s.a]&&Number.isInteger(s.id)),mine=L.find(s=>s.id===pad.pid);
  pad.mine=mine;$('padF').hidden=!mine;$('padT').textContent=mine?(mine.d?'你是船長':ANIMALS[mine.a].n+(mine.off?'落水了！':'')):'選一個座位';$('padP').textContent=mine?(mine.d?'左右滑轉彎，按住衝刺':'左右滑閃躲，按住抓緊'):'已連上大螢幕';$('padH').textContent=mine&&mine.d?'按住衝刺':'按住抓緊';
  if(mine&&mine.off&&!pad.was&&navigator.vibrate)try{navigator.vibrate(200)}catch(e){}pad.was=!!(mine&&mine.off);
  const sig=JSON.stringify([L.map(s=>[s.id,s.a,s.d,s.tk]),pad.pid]);if(sig!==padSig){padSig=sig;$('padS').innerHTML=L.map(s=>`<button data-i="${s.id}" aria-pressed="${s.id===pad.pid}"${s.tk&&s.id!==pad.pid?' disabled':''}>${face(s.a)}${s.tk&&s.id!==pad.pid?'有人了':s.d?'船長':'泳圈'}</button>`).join('')}};
pick('padS',i=>{pad.pid=i;padSend();if(room)padPeers(room.peers())});
const bePad=()=>{padMode=true;hosting=false;$('pad').hidden=false;$('menu').hidden=true;document.querySelectorAll('.dlg').forEach(d=>d.hidden=true);keepOn();code='';relays.forEach(q=>q.end(true));relays=[];const M=location.hash.match(/^#pad-([a-z]{6})(?:-([a-z2-7]{16}))?$/)||[],c=M[1];setSecret(M[2]);padSend();if(c)netPad(c);else{$('padJ').hidden=false;$('padP').textContent='輸入大螢幕上的 6 個英文字母代碼'}};
$('padJ').addEventListener('submit',e=>{e.preventDefault();const c=$('padCode').value.trim().toLowerCase();if(/^[a-z]{6}$/.test(c)){if(c!==code)setSecret('');netPad(c)}else $('padP').textContent='代碼是 6 個英文字母，請再看一次大螢幕'});
$('bePad').onclick=bePad;
{const z=$('padZ');let id=null,x0=0;const set=x=>{pad.x=x;$('knob').style.transform=`translateX(${x*Math.min(150,z.clientWidth/2-48)}px)`;padSend()};
 z.addEventListener('pointerdown',e=>{if(id!==null)return;id=e.pointerId;x0=e.clientX;try{z.setPointerCapture(id)}catch(q){}});z.addEventListener('pointermove',e=>{if(e.pointerId===id)set(clamp((e.clientX-x0)/70,-1,1))});for(const n of['pointerup','pointercancel'])z.addEventListener(n,e=>{if(e.pointerId===id){id=null;set(0)}});
 holdBtn($('padH'),v=>{pad.h=v;padSend()})}
const route=()=>{if(/^#pad/.test(location.hash))bePad()};addEventListener('hashchange',route);

seats.forEach(s=>{if(s.dev==='phone')s.dev='cpu'}); // 上次連線的手機已經不在

/* ---------- 主迴圈 ---------- */
let last=0,acc=0;const DT=1/60;
const tick=dt=>{if(S.phase==='count'){S.cd-=dt;const n=Math.ceil(S.cd-.4);if(n!==S.last){S.last=n;n>0?sfx.tick():sfx.go()}$('count').hidden=false;$('count').textContent=n>0?n:'衝！';if(S.cd<=0){S.phase='play';$('count').hidden=true}}
  if(S.phase==='menu'){S.t+=dt;U.t.value+=dt;B.y=hAt(B.x,B.z);RD.forEach(r=>r.y=hAt(r.x,r.z))}
  else if(S.phase!=='end'){acc+=dt;let n=0;while(acc>=DT&&n++<5&&S.phase!=='end'){step(DT);acc-=DT}if(n>=5)acc=0;music(dt);hud(dt);if(S.msgT>0&&(S.msgT-=dt)<=0)$('msg').style.opacity=0;if(S.tipT>0&&(S.tipT-=dt)<=0)$('tip').hidden=true}
  pubT-=dt;if(pubT<0){pubT=.25;pub()}};
const frame=now=>{requestAnimationFrame(frame);if(window.__stop)return;const dt=Math.min(.08,(now-last)/1000||0);last=now;if(padMode)return;if(!S.paused)tick(dt);draw(S.paused?0:dt)};
buildMap(O.map);resize();toMenu();route();requestAnimationFrame(frame);
window.game={S,B,O,step,tick,draw,start,seats,rd:()=>RD,thr:v=>THR=v};
}
