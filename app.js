(()=>{
'use strict';
const $=id=>document.getElementById(id), A=$('sceneA'),B=$('sceneB'),book=$('book'),cover=$('cover'),spread=$('spread'),album=$('album'),viewer=$('viewer'),back=$('back'),pages=$('pages'),camera=$('camera'),wrap=B.firstElementChild;
const musicTrack = $('backgroundMusic'), musicToggle = $('musicToggle');
let musicEnabled = true;
musicTrack.volume = .32;
function startMusic() {
 if (musicEnabled && musicTrack.paused) musicTrack.play().catch(() => {});
}
musicToggle.addEventListener('click', event => {
 event.stopPropagation();
 musicEnabled = !musicEnabled;
 musicToggle.setAttribute('aria-pressed', String(musicEnabled));
 musicToggle.title = musicEnabled ? '关闭背景音乐' : '开启背景音乐';
 if (musicEnabled) startMusic();
 else musicTrack.pause();
});
// Browsers may defer audible playback until the first trusted interaction.
function unlockMusic(event) {
 if (!musicToggle.contains(event.target)) startMusic();
}
document.addEventListener('click', unlockMusic, true);
document.addEventListener('keydown', unlockMusic, true);
startMusic();
const urls=['assets/first.webp','assets/recipes.webp','assets/windows.webp','assets/piano.webp','assets/letter.webp','assets/memory-base.webp','assets/notes-four.webp','assets/meadow16.webp','assets/winter-paper.webp'].map(mediaURL);
const compact = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const sceneZoom = compact ? 1 : 2;
camera.style.zoom = sceneZoom;
const decodedPages = new Map();
function warmImage(src) {
 if (!decodedPages.has(src)) {
  const image = new Image();
  image.src = src;
  decodedPages.set(src, image.decode().catch(() => {}));
 }
 return decodedPages.get(src);
}
const openingImages = [urls[0], 'assets/desk.webp', 'assets/wood.webp','assets/front18.webp'].map(mediaURL).map(warmImage);
let heartZoom=0;let mode='home',page=0,opening=0,reading=0;
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),mix=(a,b,t)=>a+(b-a)*t;
function animate(ms,draw){
 return new Promise(done=>{let last,elapsed=0;if(matchMedia('(prefers-reduced-motion:reduce)').matches)ms=1;
 function frame(now){elapsed+=now-(last??now);last=now;let p=ms===1?1:clamp(elapsed/ms);draw(p);if(p<1)requestAnimationFrame(frame);else done()}
 requestAnimationFrame(frame)});
}
// Homography from one rectangular piece of paper to its four projected corners.
function project(w,h,pts){
 let [[x,y],[a,b],[c,d],[e,f]]=pts,X=x-a+c-e,Y=y-b+d-f,det=(a-c)*(f-d)-(e-c)*(b-d);
 let g=(X*(f-d)-Y*(e-c))/det,k=(Y*(a-c)-X*(b-d))/det;
 return new DOMMatrix([(a-x+g*a)/w,(b-y+g*b)/w,0,g/w,(e-x+k*e)/h,(f-y+k*f)/h,0,k/h,0,0,1,0,x,y,0,1]);
}
const initial=[[467,87],[799,45],[986,427],[583,471]],flat=[[540,54],[903,54],[903,481],[540,481]];

function cameraView(){
 const w=document.documentElement.clientWidth,h=innerHeight;
 const home=Math.min(Math.max(w/1080,h/608),w/1022,h/544);
 const open=Math.min(w/793,h/560,Math.max(w/1080,h/608));
 const l=Math.min(w/415,h/421);
 let pan=Math.sin(opening*Math.PI),s=mix(mix(home,open,opening)+.085*home*pan,l,reading);
 if(heartZoom){s=mix(s,Math.min(w/556,h/572),heartZoom)}let x=540+86*pan-211*heartZoom,y=304-26*pan;
 x=mix(x,Math.max(328,Math.min(535,w/(2*l)+2)),reading);y=mix(y,288,reading);
 camera.style.transform='translate('+((w/2-x*s)/sceneZoom)+'px,'+((h/2-y*s)/sceneZoom)+'px) scale('+s/sceneZoom+')';
}
function openingFrame(t){
 opening=smooth(t);cameraView();
 const align=smooth((t-.035)/.625),hinge=smooth((t-.29)/.71),out=smooth((t-.035)/.305);
 const quad=initial.map((v,i)=>v.map((p,j)=>mix(p,flat[i][j],align)));
 book.style.transform=align===1?'translate3d(540px,54px,0)':project(363,427,quad).toString();
 // Project one opaque face at a time, keeping the spine fixed.
 const angle = Math.PI * hinge;
 const scale = 1750 / (1750 - 363 * Math.sin(angle));
 const edge = 363 * Math.cos(angle) * scale;
 const top = 196 * (1 - scale);
 const farTop = [edge, top], farBottom = [edge, top + 427 * scale];
 const spineTop = [0, 0], spineBottom = [0, 427];
 cover.style.visibility = Math.abs(edge) < .01 ? 'hidden' : 'visible';
 if (Math.abs(edge) >= .01) {
  const corners = edge > 0 ? [spineTop, farTop, farBottom, spineBottom] : [farTop, spineTop, spineBottom, farBottom];
  cover.style.transform = project(363, 427, corners).toString();
 }
 cover.firstElementChild.style.visibility=hinge<.5?"visible":"hidden";cover.lastElementChild.style.visibility=hinge<.5?"hidden":"visible";
 cover.style.setProperty('--shade',Math.sin(hinge*Math.PI)*.85);
 $('rightPage').style.filter='brightness('+(1-.24*Math.sin(Math.PI*hinge))+')';
 $('rightPage').hidden = hinge === 0;
 $('rightPage').style.height = (427 + 23 * hinge) + 'px';
 $('ribbon').style.opacity=smooth((t-.07)/.27);
 $('original').style.opacity = 0;
 $('letter').style.transform='translate('+(-625*out)+'px,'+(55*out)+'px) rotate('+(-12*out)+'deg)';
 $('flowers').style.transform='translate('+(330*out)+'px,'+(-150*out)+'px)';
 $('buds').style.transform='translate('+(-65*out)+'px,'+(240*out)+'px)';
 for(let o of A.querySelectorAll('.obj'))o.style.opacity=out===1?0:1;
 book.style.opacity=1;$('ink').style.opacity=1-smooth(t/.09);
 shell.hidden = spread.hidden = true;
}
book.style.left=book.style.top='0px';
const noteButtons=[
 ['firstNote','第一张手写祝福','note-letter',366,174,301,174,-3],
 ['rolaNote','Rola 的手绘祝福','note-rola',710,173,273,197,3],
 ['birthdayNote','十九岁生日祝福','note-nineteen',711,376,247,202,-3],
 ['equilibriumNote','Equilibrium 的手写祝福','equilibrium',364,377,310,180,2]
].map(([id,label,file,x,y,w,h,angle])=>{
 const button=document.createElement('button');
 button.type='button';button.id=id;button.className='hotspot noteHotspot';button.hidden=true;
 button.setAttribute('aria-label','放大'+label);
 Object.assign(button.style,{left:(x-w/2)+'px',top:(y-h/2)+'px',width:w+'px',height:h+'px',transform:'rotate('+angle+'deg)'});
 button.onclick=()=>view('assets/'+file+'.webp',button);
 wrap.append(button);return button;
});
// Keep recovery scoped to a discarded tab. Opening a shared link starts at the cover.
const bookmarkKey='birthday-journal.recovery.v2';
function savedPosition(){
 if (!document.wasDiscarded) return null;
 try {return JSON.parse(sessionStorage.getItem(bookmarkKey))} catch {return null}
}
function sync(){
 let readingBook=mode==='spread';
 for(const button of noteButtons)button.hidden=!readingBook||page!==6;
 try{
  if(readingBook||mode==='end')sessionStorage.setItem(bookmarkKey,JSON.stringify({page,end:mode==='end'}));
  else if(mode==='home')sessionStorage.removeItem(bookmarkKey);
 }catch{}

 B.classList.toggle('open',readingBook);A.inert=mode!=='home';B.inert=!readingBook;
 back.classList.toggle('show',readingBook||mode==='card'||mode==='letter');
 back.disabled=!back.classList.contains('show');pages.hidden=!readingBook&&mode!=='end';
 $('count').textContent=(page+1)+' / '+urls.length;$('prev').disabled=!page;$('next').disabled=mode==='end';
 $('next').setAttribute('aria-label',page===urls.length-1?'合上书本':'下一页');
 if(mode==='end')$('count').textContent='封底';wish.hidden=!readingBook||page!==4;
 $('hs-card').hidden=page!==0;$('yogurt').hidden=page!==1;
}
async function read(to){
 if(mode!==(to?'home':'letter'))return;
 mode='busy';sync();$('hint').classList.add('hide');
 await animate(1100,t=>{reading=smooth(to?t:1-t);cameraView()});
 mode=to?'letter':'home';sync();
}
async function openBook(to){
 if(mode!==(to?'home':'spread'))return;
 if(!to)while(page>0)await turn(-1,true);
 mode='busy';sync();$('hint').classList.add('hide');
 await Promise.all(openingImages);
 if(to)warmImage(urls[1]);
 A.classList.add('moving');book.hidden=false;spread.hidden=false;
 shell.hidden=false;openingFrame(to?0:1);await animate(to?3010:2350,t=>openingFrame(to?t:1-t));
 book.hidden=true;shell.hidden=spread.hidden=!to;A.classList.remove('moving');
 if(!to)$('original').style.opacity=1;
 mode=to?'spread':'home';sync();
}
// Original Salamander Grand Piano samples by Alexander Holm, CC BY 3.0.
// https://tonejs.github.io/audio/salamander/  •  Pitch-shifted at playback.
let sampleRequest;
function loadSamples(){
 if(window.pianoSamples)return Promise.resolve(window.pianoSamples);
 if(!sampleRequest){
  sampleRequest=fetch('assets/piano-samples.json').then(response=>{
   if(!response.ok)throw new Error('钢琴音色加载失败');
   return response.json();
  }).catch(error=>{sampleRequest=null;throw error});
 }
 return sampleRequest;
}
let context,decoded;
async function prepareSound(){
 if(!context)context=new (window.AudioContext||window.webkitAudioContext)();
 if(context.state!=='running')context.resume();
 if(!decoded){
  const samples=await loadSamples();
  decoded ??= Object.entries(samples).map(([pitch,data])=>[+pitch,context.decodeAudioData(Uint8Array.from(atob(data),c=>c.charCodeAt(0)).buffer)]);
 }
}
async function strike(key,n){
  const ready=prepareSound();
  key.classList.add('down');clearTimeout(key.release);
  key.release=setTimeout(()=>key.classList.remove('down'),175);
  try {await ready} catch {return}
  const [base,buffer]=decoded.reduce((a,b)=>Math.abs(b[0]-n)<Math.abs(a[0]-n)?b:a);
  const voice=context.createBufferSource(),gain=context.createGain();
  voice.buffer=await buffer;voice.playbackRate.value=2**((n-base)/12);
  const now=context.currentTime;
  gain.gain.setValueAtTime(.78,now);gain.gain.exponentialRampToValueAtTime(.001,now+3.1);
  voice.connect(gain).connect(context.destination);voice.start(now);voice.stop(now+3.2);
}
const piano=document.createElement('div');piano.id='piano';piano.hidden=true;wrap.append(piano);
const board=document.createElement('div');board.className='board';piano.append(board);
function part(cls,x,y,w,h){
  const node=document.createElement('div');node.className=cls;
  node.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background-position:-'+x+'px -'+y+'px';
  piano.append(node);return node;
}
for(const [x,y,d,s] of [[518,233,184,39],[434,421,197,47],[440,636,190,43]]){
 let record=part('record',x-d/2,y-d/2,d,d);if(x===434)record.style.animationDirection='reverse';record.style.animationDuration=s+'s';
}
const rows=[],edges=[149,241,331,413,490,567,646,747];
for(let i=0;i<7;i++){
  let y=edges[i],h=edges[i+1]-y;
  const left=part('keyFace leftFold',609,y,224,h+.35),right=part('keyFace rightFold',833,y,185,h+.35);
  rows.push([left,right]);
}
const keyNodes=[];
function key(n,label,x,y,w,h,black=false){
 const btn=document.createElement('button');
 btn.className='key '+(black?'sharp':'natural');btn.type='button';btn.setAttribute('aria-label',label);
 btn.dataset.midi=n;btn.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;background-position:-'+x+'px -'+y+'px';
 btn.onpointerdown=e=>{if(mode==='spread'&&page===3){e.preventDefault();strike(btn,n)}};
 btn.onclick=e=>{if(!e.detail&&mode==='spread'&&page===3)strike(btn,n)};
 piano.append(btn);keyNodes.push(btn)
}
[76,74,72,71,69,67,65].forEach((n,i)=>key(n,['Mi','Re','Do','Si','La','Sol','Fa'][i],706,edges[i]+2,304,edges[i+1]-edges[i]-3));
[[75,'Re ♯',637,175,196,74],[73,'Do ♯',637,296,197,65],[70,'La ♯',618,429,215,65],[68,'Sol ♯',617,514,216,64],[66,'Fa ♯',614,604,195,67]].forEach(a=>key(...a,true));
let moving=-1;
function foldPiano(p){
 const flat=p>=.9999,theta=Math.PI*smooth(p),swing=-Math.cos(theta);
 piano.classList.toggle('playable',flat);
 piano.style.zIndex=swing>0?'4':'1';
 piano.style.clipPath='none';
 const left=moving<0;
 // The outer attachment follows the turning leaf. The paper ridge rises between both anchors.
 const span=left?224:185, fixed=left?185:224;
 const ext=Math.max(0,swing), open=smooth((p-.16)/.84);
 const base=833-moving*fixed,tip=833+moving*span*ext;
 const crease=833-moving*fixed*(1-open)*.82;
 const lift=44*Math.sin(open*Math.PI), tilt=31*Math.sin(theta);
 const points=left?[[tip,tilt],[crease,lift],[base,0]]:[[base,0],[crease,lift],[tip,tilt]];
 board.style.clipPath=left?'inset(0 0 0 224px)':'inset(0 184px 0 0)';
 const discs=piano.querySelectorAll('.record');
 for(const disc of discs)disc.style.visibility=left&&p<.999?'hidden':'visible';
 for(let i=0;i<rows.length;i++){
  const y=edges[i],h=edges[i+1]-y+.35;
  rows[i].forEach((face,j)=>{
   const w=j?185:224,x=j?833:609;
   const at=(k,v)=>{const [a,z]=points[k];return [a-x,v+z*((y+v-445)/630-.66)]};
   face.style.transformOrigin='0 0';
   face.style.transform=flat?'none':project(w,h,[at(j,0),at(j+1,0),at(j+1,h),at(j,h)]).toString();
   face.style.filter=flat?'none':'brightness('+(1-(j===+left?.31:.12)*Math.sin(theta))+')';
   face.style.visibility=flat?'hidden':'visible';
  });
 }
}
const wish=document.createElement('section');wish.id='wish';wrap.append(wish);
wish.innerHTML=`<button id="envelope" aria-label="打开蝴蝶结信封"><i></i></button>
<button id="paperHeart" aria-label="收起爱心信纸" hidden><i></i><i></i><i></i></button>
<button id="showCake" aria-label="立起生日蛋糕，许个愿"></button>
<div id="pocket"><div id="slip"></div></div>
<button id="pull" aria-label="抽出纸条，一只猫一只狗一双人一辈子，99～～"></button>`;
const heart=$('paperHeart'),env=$('envelope'),pull=$('pull'),slip=$('slip');
let heartOpen=false,amount=0,heartProgress=0,heartRun=0,slideRun=0;
// The folded note fits inside the envelope at its actual size (401.5 x 267.7).
const panels=[],xs=[0,200.75,602.25,803],ys=[0,803/3,1606/3,803];
heart.replaceChildren();
for(let j=0;j<3;j++)for(let i=0;i<3;i++){
 const piece=document.createElement('span'),x=xs[i],y=ys[j],w=xs[i+1]-x,h=ys[j+1]-y;
 piece.className='panel';piece.style.cssText='width:'+(w+.46)+'px;height:'+(h+.46)+'px;--offset:-'+x+'px -'+y+'px;background-position:var(--offset);z-index:'+(i===1?5:0)+(j===1?3:0);
 heart.append(piece);panels.push({piece,x,y,w,h,i,j});
}
function poseHeart(p){
 const phase=(a,b)=>smooth((p-a)/(b-a)),flap=phase(0,.235),pullOut=phase(.135,.485),fall=phase(.43,.96);
 const deg=flap*162;
 env.firstChild.style.transform='perspective(1200px) rotateX('+deg+'deg)';
 env.style.setProperty('--reverse','perspective(1200px) rotateX('+(deg-180)+'deg) scaleY(-1)');
 env.style.setProperty('--mouth',smooth(flap*4));
 const cx=58*(1-fall),cy=6-276*pullOut+270*fall;
 const slit=phase(.4,.51),edge=258+600*slit;
 heart.style.clipPath=p<.51?'polygon(-40px -200px,900px -200px,900px '+edge+'px,704px '+edge+'px,458px '+(edge+129)+'px,212px '+edge+'px,-40px '+edge+'px)':'none';
 const rise=Math.sin(Math.PI*phase(.14,1));
 heart.style.filter='drop-shadow(3px '+(8+rise*14)+'px '+(7+rise*12)+'px #421a1252)';
 heart.classList.toggle('settled',p>=.99999);
 const left=phase(.42,.805),right=phase(.46,.855),top=phase(.597,.947),bottom=phase(.542,1);
 const rot=-.039*Math.sin(Math.PI*pullOut)+.021*rise;
 function pt(x,y){
  let dx=x-401.5,dy=y-401.5;
  const sx=Math.sign(dx),sy=Math.sign(dy),ex=Math.max(0,Math.abs(dx)-200.75),ey=Math.max(0,Math.abs(dy)-803/6);
  const a=(1-(sx<0?left:right))*3.09,b=(1-(sy<0?top:bottom))*3.09;
  const z=ex*Math.sin(a)+(sy>0?1:-1)*ey*Math.sin(b),k=1550/(1550-z);
  dx-=sx*ex*(1-Math.cos(a));dy-=sy*ey*(1-Math.cos(b));
  return [401.5+cx+k*(dx*Math.cos(rot)-dy*Math.sin(rot)),401.5+cy+k*(dy*Math.cos(rot)+dx*Math.sin(rot)-.13*z)];
 }
 if(p<1)for(const {piece,x,y,w,h,i,j} of panels){
  const ax=i===1?1:i?right:left,ay=j===1?1:j?bottom:top;
  piece.classList.toggle('verso',ax<.492||j===2&&ay<.492);piece.style.zIndex=(j===1?10:j===2?11:0)+(i===1?1:4);piece.style.transform=project(w,h,[pt(x,y),pt(x+w,y),pt(x+w,y+h),pt(x,y+h)]).toString();
  piece.style.setProperty('--bend',Math.max(Math.sin(ax*Math.PI),Math.sin(ay*Math.PI)));
  piece.style.filter='brightness('+(1-.15*Math.sin(ax*Math.PI)-.12*(1-ay))+')';
 }
 heartZoom=phase(.4,.97)*clamp((1.34-innerWidth/innerHeight)*1.8);cameraView();
}
async function openHeart(on){
 const token=++heartRun,from=heartProgress;
 heartOpen=on;env.disabled=on;heart.hidden=false;poseHeart(from);
 await animate(Math.max(1,(on?2040:1480)*Math.abs(+on-from)),t=>{
  if(token===heartRun)poseHeart(heartProgress=mix(from,+on,t));
 });
 if(token!==heartRun)return;
 heart.hidden=!on;if(on)heart.focus({preventScroll:true});else if(mode==='spread')env.focus({preventScroll:true});
}
env.onclick=()=>openHeart(true);heart.onclick=()=>openHeart(false);
function setSlip(v){
 amount=clamp(v);slip.style.opacity=smooth(amount/.09);slip.style.transform='translateY('+207*(amount-1)+'px)';
 pull.style.transform='translateY('+207*amount+'px)';
 pull.setAttribute('aria-expanded',amount>.5);
}
function slide(v){let id=++slideRun,start=amount;return animate(690*Math.abs(start-v)+1,t=>{if(id===slideRun)setSlip(mix(start,v,smooth(t)))})}
let drag;
pull.onpointerdown=e=>{++slideRun;pull.setPointerCapture(e.pointerId);drag=[e.clientY,amount,207*wish.getBoundingClientRect().width/1672]};
pull.onpointermove=e=>{if(drag)setSlip(drag[1]+(e.clientY-drag[0])/drag[2])};
pull.onpointerup=e=>{if(drag)slide(Math.abs(e.clientY-drag[0])<5?+(drag[1]<.5):+(amount>.42));drag=null};
pull.onpointercancel=()=>{drag=null;slide(+(amount>.5))};
pull.onclick=e=>{if(!e.detail)slide(+(amount<.5))};setSlip(0);
const ritual=document.createElement('dialog');ritual.id='ritual';document.body.append(ritual);
ritual.innerHTML='<button id="dismiss" aria-label="放回蛋糕">×</button><div id="sculpt"><canvas aria-label="三维草莓蛋糕，拖动可以旋转或俯看" tabindex="0"></canvas><i id="smoke"></i></div><button id="makeWish" aria-live="polite">许个愿</button>';
const act=$('makeWish'),sculpt=$('sculpt'),canvas=sculpt.firstChild;
let stepWish=0,model;
function patisserie(){
 const T=THREE,pi=Math.PI,tau=2*pi,{sin,cos,pow,sqrt}=Math;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.05,45),root=new T.Group();scene.add(root);
 const mat=(color,roughness=.62)=>new T.MeshStandardMaterial({color,roughness});
 function mesh(g,m,parent=root){let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 function lathe(profile,m){return mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),144),m)}
 function turn(n,h,fn){
  let pos=[],idx=[];
  for(let j=0;j<=h;j++)for(let i=0;i<n;i++){
   pos.push(...fn(tau*i/n,j/h));if(j<h){let a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();return geo
 }
 const vanilla=mat(0xfff2de),pink=mat(0xffb3b9),plate=mat(0xfffaf4,.24);
 lathe([[0,-.13],[1.83,-.13],[1.86,-.11],[1.89,-.07],[2.35,.014],[2.47,.076],[2.48,.102],[2.46,.127],[2.41,.123],[2.28,.079],[2.04,.039],[1.8,.027],[0,.027]],plate);
 lathe([[0,.03],[1.865,.03],[1.908,.041],[1.94,.078],[1.95,.117],[1.95,1.39],[1.94,1.44],[1.91,1.468],[0,1.468]],pink);
 lathe([[0,1.445],[1.945,1.445],[1.95,1.47],[1.937,1.51],[1.91,1.539],[1.86,1.55],[0,1.55]],vanilla);
 // A fluted pastry nozzle turns as the piping narrows to a curled peak.
 const swirl=turn(96,48,(a,u)=>{
  let r=.344*pow(sin(pi*pow(u,.67)),.63)*(1-.29*u)*(1+.142*cos(9*a-10*u));
  return [r*sin(a)+.083*u*u,r*0+.49*u,r*cos(a)+.045*u*u*u]
 });
 const butter=mat(0xfff4e3,.74);
 const berry=mat(0xe52128,.34),seed=mat(0xffc379,.5);
 const dots=[];
 for(let j=0;j<7;j++){let t=.12+j*.124,n=Math.round(13-8*t*t);for(let i=0;i<n;i++)dots.push([(i+.5*(j%2))*tau/n,t+.012*sin(i*45+j)])}
 function radius(u){return .271*pow(Math.max(.00001,sin(pi*(.23+.77*u))),.53)*(1-.39*u)}
 let fruit=turn(120,76,(a,u)=>{
   let r=radius(u);for(let [theta,v] of dots){let dy=(v-u)*.59;if(Math.abs(dy)>.06)continue;
    let dx=2*r*sin((theta-a)/2);r-=.012*Math.exp(-dx*dx/.0004-dy*dy/.00074)}
   return [r*sin(a),.575*u,r*cos(a)]
 });
 const seedGeo=new T.SphereGeometry(1,7,5);
 const seeds=new T.InstancedMesh(seedGeo,seed,dots.length*6),dummy=new T.Object3D();root.add(seeds);
 for(let j=0;j<6;j++){
   const a=j*tau/6+.39,x=1.354*sin(a),z=1.354*cos(a);
   const cream=mesh(swirl,butter);cream.position.set(x,1.492,z);cream.rotation.y=a;
   const straw=mesh(fruit,berry);straw.position.set(x,1.808,z);straw.rotation.order='YXZ';straw.rotation.set(.115+.035*sin(j*3),a,-.08*cos(j*6));straw.updateMatrix();
   dots.forEach(([th,v],i)=>{
    const r=radius(v)-.007;dummy.position.set(r*sin(th),v*.575,r*cos(th));dummy.rotation.set(0,th,.15*sin(i));dummy.scale.set(.008,.015,.006);dummy.updateMatrix();
    seeds.setMatrixAt(j*dots.length+i,new T.Matrix4().multiplyMatrices(straw.matrix,dummy.matrix))
   })
 }
 // A single strand of piped frosting, with tiny satin bows on alternate joins.
 const silk=mat(0xec6684,.48),sugar=mat(0xfff7df,.3);
 const point=(a,y,r=1.962)=>new T.Vector3(r*sin(a),y,r*cos(a));
 function cord(path,r,m,parent=root){
   const curve=new T.CatmullRomCurve3(path);
   return mesh(new T.TubeGeometry(curve,Math.max(20,path.length*2),r,8,false),m,parent)
 }
 const joins=10;
 for(let j=0;j<joins;j++){
   const a=(j+.5)*tau/joins;
   cord(Array.from({length:25},(_,i)=>point(a+i/24*tau/joins,1.246-.344*sin(pi*i/24)**.82)),.021,butter);
   const knot=new T.Group();knot.position.copy(point(a,1.246,1.987));knot.rotation.y=a;root.add(knot);
   if(j%2===0){
    for(const d of [-1,1]){
     const curve=arr=>arr.map(([x,y,z])=>new T.Vector3(x*d,y,z));
     cord(curve([[0,0,0],[.118,.102,.02],[.225,.102,.018],[.222,.016,.025],[.14,-.017,.045],[0,0,.04]]),.024,silk,knot);
     cord(curve([[0,0,.014],[.068,-.093,.027],[.096,-.21,.023],[.144,-.262,.037]]),.024,silk,knot);
    }
   }
   const bead=mesh(new T.SphereGeometry(j%2?.046:.055,16,12),sugar,knot);bead.position.z=.054;
 }

 // Soft piped shell border at the foot.
 const pearl=new T.SphereGeometry(1,22,14);
 for(let j=0;j<56;j++){let a=j*tau/56,o=mesh(pearl,butter);o.scale.set(.135,.083,.087);o.rotation.y=a;o.position.set(1.94*sin(a),.106,1.94*cos(a))}
 lathe([[0,1.55],[.096,1.55],[.096,2.965],[.091,2.98],[0,2.98]],mat(0xfff4dd));
 const stripe=turn(20,270,(a,u)=>{let th=5.5*tau*u+a*.24;return [.097*sin(th),1.55+u*1.427+.049*cos(a),.097*cos(th)]});
 const rose=mat(0xff758c);rose.side=T.DoubleSide;
 const ribbon=mesh(stripe,rose);ribbon.geometry=turn(12,300,(a,u)=>{let th=5.5*tau*u;return [(.096+.002*cos(a))*sin(th),1.599+u*1.328+.053*sin(a),(.096+.002*cos(a))*cos(th)]});
 lathe([[0,2.97],[.013,2.97],[.013,3.095],[0,3.095]],mat(0x462924));
 const fire=mesh(turn(44,30,(a,u)=>{let r=.103*pow(Math.max(0,sin(pi*pow(u,.69))),.8);return [r*sin(a)+.036*u*u,.418*u,r*cos(a)]}),new T.MeshBasicMaterial({color:0xffe386}));
 fire.position.y=3.045;fire.castShadow=false;
 const light=new T.PointLight(0xffa348,3,6);light.position.set(0,3.2,0);scene.add(light);
 const halo=new T.Sprite(new T.ShaderMaterial());
 const surface=document.createElement('canvas');surface.width=surface.height=256;let ctx=surface.getContext('2d'),g=ctx.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'#fffdeb');g.addColorStop(.135,'#ffb126ac');g.addColorStop(.36,'#ff851c48');g.addColorStop(1,'#ff8c1600');ctx.fillStyle=g;ctx.fillRect(0,0,256,256);
 halo.material=new T.SpriteMaterial({map:new T.CanvasTexture(surface),transparent:true,blending:T.AdditiveBlending,depthWrite:false});halo.position.y=3.21;scene.add(halo);
 const key=new T.DirectionalLight(0xfff3e5,2.16);key.position.set(-4,7,4);key.castShadow=true;key.shadow.mapSize.set(compact?512:1024,compact?512:1024);Object.assign(key.shadow.camera,{left:-3,right:3,bottom:-3,top:3,near:.2,far:18});key.shadow.normalBias=.012;key.shadow.bias=-.00025;key.shadow.radius=3;scene.add(key);
 const rim=new T.DirectionalLight(0xffdfd6,1.6);rim.position.set(4,4,-6);scene.add(rim,new T.HemisphereLight(0xfffaff,0xffc0b5,1.76));
 let start,frame,yaw=0,pitch=.42,drag,last,off,velocity=0;
 function size(){let d=Math.min(compact?640:1540,Math.round(sculpt.clientWidth*Math.min(compact?1.3:2.5,devicePixelRatio+ .5)));renderer.setSize(d,d,false)}
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];velocity=0};
 canvas.onpointermove=e=>{if(!drag)return;velocity=(e.clientX-drag[0])*5/sculpt.clientWidth;yaw+=velocity;pitch=Math.max(.12,Math.min(1.16,pitch+(e.clientY-drag[1])*2.5/sculpt.clientWidth));drag=[e.clientX,e.clientY]};
 canvas.onlostpointercapture=canvas.onpointerup=()=>drag=null;
 canvas.onkeydown=e=>{if(e.key==='ArrowLeft')yaw-=.26;if(e.key==='ArrowRight')yaw+=.26};
 const still=matchMedia('(prefers-reduced-motion:reduce)');
 function draw(t){
  if(!ritual.open)return;
  const dt=Math.min(55,t-last);last=t;
  let u=still.matches?1:smooth((t-start)/1550),a=pitch+.43*(1-u);
  if(!drag&&!still.matches){yaw+=dt*.00009+velocity*dt/18;velocity*=Math.exp(-dt/172)}
  root.rotation.y=yaw-.94*(1-u);
  cam.position.set(0,1.25+10.13*sin(a),10.13*cos(a));cam.lookAt(0,1.25,0);
  const f=stepWish<2?1:1-smooth((t-off)/470),k=1+.042*sin(t*.013)+.017*sin(t*.029);
  fire.scale.set(f,k*f,f);fire.rotation.z=.09*sin(t*.014)+1.12*(1-f);
  light.intensity=f*k*(stepWish===1?5:2.6);halo.scale.setScalar(f*k*(stepWish===1?2:1.45));halo.visible=fire.visible=f>0;
  const pos=light.position.clone().project(cam);$('smoke').style.top=(50-50*pos.y)+'%';
  renderer.render(scene,cam);frame=requestAnimationFrame(draw)
 }
 window.addEventListener('resize',()=>{if(ritual.open)size()});
 return {begin(){cancelAnimationFrame(frame);size();velocity=yaw=0;pitch=.42;start=last=performance.now();draw(start)},stop(){cancelAnimationFrame(frame);renderer.setSize(1,1,false);key.shadow.map?.dispose();key.shadow.map=null},blow(){off=performance.now()}}
}
let cakeScript;
function loadCake(){
 if(window.THREE)return Promise.resolve();
 if(!cakeScript){
  cakeScript=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='three.min.js';
   script.onload=resolve;
   script.onerror=()=>{cakeScript=null;script.remove();reject(new Error('蛋糕资源加载失败'))};
   document.head.append(script);
  });
 }
 return cakeScript;
}
$('showCake').onclick=async()=>{
 const button=$('showCake');
 button.disabled=true;
 try {await loadCake()} catch {button.title='点一下重新加载蛋糕';return}
 finally {button.disabled=false}
 if(mode!=='spread'||page!==4)return;

 stepWish=0;ritual.className='';act.textContent='许个愿';ritual.showModal();act.focus();
 if(!model)model=patisserie();model.begin();
 const a=$('showCake').getBoundingClientRect(),b=sculpt.getBoundingClientRect();
 if(!matchMedia('(prefers-reduced-motion:reduce)').matches)sculpt.animate([{transform:'translate('+(a.x+a.width/2-b.x-b.width/2)+'px,'+(a.bottom-b.bottom)+'px) scale('+a.width/b.width+')'},{transform:'none'}],{duration:980,easing:'cubic-bezier(.18,.68,.27,1)'});
};
ritual.onclose=()=>model?.stop();
$('dismiss').onclick=()=>ritual.close();
ritual.onclick=e=>{if(e.target===ritual)ritual.close()};
act.onclick=()=>{
 if(++stepWish===1){ritual.classList.add('lit');act.textContent='吹灭蜡烛'}
 else if(stepWish===2){model.blow();ritual.classList.add('out');act.textContent='收起蛋糕'}
 else ritual.close();
};

// A four-bar paper linkage. The near ridge is the vector sum of the two wings.
const pop=document.createElement('section');pop.id='windows';pop.hidden=true;wrap.append(pop);
const shots=['assets/snap1.webp','assets/snap4.webp','assets/snap2.webp','assets/snap3.webp'];
const sides=[],photoLoads=[];
for(const side of [-1,1]){
 const shade=document.createElement('div'),card=document.createElement('div'),frame=document.createElement('div');
 shade.className='cast';card.className='photoLeaves '+(side<0?'westCard':'eastCard');frame.className='lattice '+(side<0?'west':'east');
 for(let row=0;row<2;row++){
  let i=row*2+(side>0?1:0),b=document.createElement('button'),pic=new Image();
  b.className='mount photo'+i;b.type='button';pic.src=mediaURL(shots[i].replace(".webp","-thumb.webp"));pic.alt=['一起吃蛋糕','试戴墨镜','地铁拍立得','一起吃饭'][i];pic.draggable=false;
  const aperture=document.createElement('span');aperture.className='opening';aperture.append(pic);b.append(aperture);b.onclick=()=>{if(!dragged)view(shots[i],b)};card.append(b);
  photoLoads.push(pic.decode().catch(()=>{}));
 }
 frame.innerHTML='<i></i><i></i><i></i><b></b><b></b>';
 pop.append(shade,card,frame);sides.push({side,shade,card,frame});
}
const grip=document.createElement('button');grip.id='crease';grip.setAttribute('aria-label','折起或展开四格窗');pop.append(grip);
let extension=1,dragged=false,hold=null,run=0;
function linkage(q,progress=1,fixed=1){
 extension=q;
 const angle=1.565-1.36*clamp(q),L=214,H=349,baseX=540,baseY=265-24*Math.sin(angle);
 const p=smooth(progress),swing=angle+(Math.PI-2*angle)*p;
 const u=q*p,depth=Math.sin(Math.PI*p),width=L*Math.cos(angle),z=L*Math.sin(angle);
 // One mount stays glued down. The other turns around the spine under the leaf.
 const rest=[fixed*width,z],movingEdge=[fixed*L*Math.cos(swing),L*Math.sin(swing)];
 const [l,r]=fixed===1?[movingEdge,rest]:[rest,movingEdge];
 const ridge=[(l[0]+r[0])/2,z*(1+p)+L*.82*depth];
 function at([x,z],h){return [baseX+x,baseY+h-H/2+z*(.134+.11*depth+.25*(1-q))]}
 pop.style.zIndex=progress>=.5?'5':'1';
 function panel(node,a,b){
  const pts=[at(a,0),at(b,0),at(b,H),at(a,H)];
  if(Math.abs(pts[0][0]-pts[1][0])>.001)node.style.transform=project(L,H,pts).toString();
 }
 pop.style.visibility='visible';
 for(const {side:s,card,frame,shade} of sides){
  const edge=s<0?l:r,foot=[0,0],tip=edge.map(n=>n*1.045);
  card.style.visibility=s!==fixed&&p<=.5?'hidden':'visible';
  frame.style.visibility=Math.abs(edge[0]-ridge[0])<.1?'hidden':'visible';
  panel(card,...(s<0?[tip,foot]:[foot,tip]));
  panel(frame,...(s<0?[edge,ridge]:[ridge,edge]));
  const x=at(edge,0)[0],c=at(ridge,0)[0];
  shade.style.cssText='left:'+(Math.min(x,c)+10)+'px;top:'+(baseY-H/2+14)+'px;width:'+Math.abs(c-x)+'px;height:'+H+'px;filter:blur('+(6+14*(1-u))+'px);opacity:'+(u*.4);
  card.style.filter='brightness('+(1-(1-u)*.27+(s<0?.018:-.034))+')';
  frame.style.setProperty('--tone',1-(s<0?.14:.045)*Math.sin(angle));
  frame.style.setProperty('--depth',(4+13*Math.sin(angle))+'px');
 }
 const top=at(ridge,0),bottom=at(ridge,H);
 grip.style.cssText='left:'+(top[0]-10)+'px;top:'+top[1]+'px;height:'+(bottom[1]-top[1])+'px';
}
function extend(to){
 const id=++run,from=extension;
 animate(840*Math.abs(from-to)+180,t=>{if(id===run&&page===2&&mode==='spread')linkage(mix(from,to,smooth(t)))});
}
pop.onpointerdown=e=>{
 if(mode!=='spread'||page!==2)return;
 ++run;dragged=false;hold=[e.clientX,e.clientY,extension,e.pointerId,pop.getBoundingClientRect().width/1080,e.clientX<innerWidth/2?-1:1];
};
pop.onpointermove=e=>{
 if(!hold||hold[3]!==e.pointerId)return;
 const dx=e.clientX-hold[0],dy=e.clientY-hold[1];
 if(Math.hypot(dx,dy)>5){dragged=true;pop.setPointerCapture(e.pointerId)}
 if(dragged)linkage(Math.max(.22,clamp(hold[2]+(dx*hold[5]-dy)/hold[4]/205)));
};
pop.onpointerup=pop.onpointercancel=()=>{if(hold&&dragged)extend(1);hold=null};
grip.onclick=()=>{if(!dragged)extend(extension>.82?.47:1)};

function loadAlbumPhotos(){
 for(const img of album.querySelectorAll('img[data-thumb]')){
  img.src=mediaURL(img.dataset.thumb);
  img.removeAttribute('data-thumb');
 }
}
const cards=[...album.querySelectorAll('.print')].sort((a,b)=>parseFloat(a.style.left)-parseFloat(b.style.left)).map((item,i)=>({item,t:item.style.transform,x:parseFloat(item.style.left)+parseFloat(item.style.width)/2-836,i}));
function unfold(progress, copies=[]){
 cards.forEach(({item,t,x,i},index)=>{
  const u=clamp((progress-.035*Math.abs(i-3))/.895), rise=smooth(u), folded=1-rise;
  const depth=rise*(9+22*Math.sin(Math.PI*u)), rotation=(i%2?-1:1)*(75*folded+4);
  const transform='translate3d('+(-x*.89*folded)+'px,'+((3-i)*46*folded-3*rise)+'px,'+depth+'px) rotateX('+(-48*folded)+'deg) rotateY('+rotation+'deg) '+t;
  for(const card of [item,copies[index]]){
   if(!card)continue;
   card.style.transformOrigin='50% 92%';
   card.style.transform=transform;
   card.style.setProperty('--support',(1+depth*.65)+'px');
   card.style.boxShadow='0 1px #b89d80,1px '+(2+depth*.6)+'px '+(2+depth*.7)+'px #36140555';
  }
 });
}
const winter=(()=>{
 const stage=document.createElement('div');stage.id='winter';stage.hidden=true;wrap.append(stage);
 const make=(scale=compact?1:2)=>{const e=document.createElement('canvas');e.width=694*scale;e.height=424*scale;const c=e.getContext('2d');c.scale(scale,scale);return c};
 const paper=make(),swing=make(),dust=make(),grain=make(),load=src=>{const i=new Image();i.dataset.source=src;return i};
 stage.setAttribute('role','img');stage.setAttribute('aria-label','暖白镂空雪花立体拱门，浅蓝背带裙的棕发黏土女孩在秋千上轻轻摇晃。');
 stage.append(paper.canvas,grain.canvas,swing.canvas,dust.canvas);
 const girl=load('assets/clay15.webp'), openArch=load('assets/arch15-48.webp');
 const frames=load('assets/winter-fold-15.webp'), opposite=load('assets/winter-fold-16.webp');
 let seed=21378,random=()=>((seed=seed*16807%2147483647)/2147483647),tick=0,last=0,phase=0,prepared;
 function prepare(){
  if(prepared)return prepared;
  const tile = document.createElement('canvas');
  tile.width = tile.height = 128;
  const ctx = tile.getContext('2d'), weave = ctx.createImageData(128, 128);
  for (let i = 0; i < weave.data.length; i += 4) {
   const x = i / 4 % 128, y = Math.floor(i / 512);
   const a = 4 * Math.cos(x * 1.55) + 3 * Math.cos(y * 1.65) + 9 * (random() + random() - 1);
   weave.data.fill(a > 0 ? 255 : 52, i, i + 3);
   weave.data[i + 3] = Math.abs(a) * 1.24;
  }
  ctx.putImageData(weave, 0, 0);
  grain.save();
  grain.resetTransform();
  grain.fillStyle = grain.createPattern(tile, 'repeat');
  grain.fillRect(0, 0, grain.canvas.width, grain.canvas.height);
  grain.restore();
  return prepared = (async () => {
   const images = [girl, openArch, frames, opposite];
   for (let start = 0; start < images.length; start += 4) {
    await Promise.all(images.slice(start, start + 4).map(image => {
     image.src = mediaURL(image.dataset.source);
     return image.decode();
    }));
   }
  })().catch(error=>{prepared=null;throw error});
 }
 function line(c,x,y,X,Y,w,col){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
 function shadow(c,x,y,w,h){
  c.save();c.translate(x,y);c.scale(w,h);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#4e391e54');g.addColorStop(1,'#4e391e00');c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function seat(u,theta,reverse=false){
  const c=swing; c.clearRect(0,0,694,424);
  const mid=347+(reverse?-1:1)*172*(1-u),top=139-17*(1-u),k=.1+.9*u;
  c.save();c.translate(mid,top);
  shadow(c,-27,183,93*k,18);
  c.scale(k,1);const dx=155*Math.sin(theta),dy=155*Math.cos(theta);
  for(const sign of [-1,1]){
   const x=sign*58;
   line(c,x,-17,x+dx,dy,3.8,'#866a45');line(c,x-.45,-17,x-.45+dx,dy-1,2.35,'#f4dfb5');
   for(let j=-15;j<154;j+=5){let a=x+(j+17)*dx/(dy+17);line(c,a-1.4,j,a+1.2,j+1.8,.82,'#b6996d')}
   c.fillStyle='#876a48';c.beginPath();c.arc(x,-17,2.2,0,7);c.fill()
  }
  c.translate(dx,dy-155);const plank=c.createLinearGradient(0,149,0,160);plank.addColorStop(0,'#f2dcb3');plank.addColorStop(.56,'#d6ae7b');plank.addColorStop(.6,'#9b784e');plank.addColorStop(1,'#735230');
  c.fillStyle=plank;c.beginPath();c.roundRect(-67,149,134,11,2);c.fill();
  shadow(c,0,152,51,4);
  c.translate(0,153);c.transform(1,0,.14*(1-u),.7+.3*u,0,0);
  c.shadowColor="#42231347";c.shadowBlur=9;c.shadowOffsetX=-5;c.shadowOffsetY=6;c.drawImage(girl,-65,-134,130,158.38);c.restore()
 }
 function draw(t,reverse=false){
  cancelAnimationFrame(tick);stage.hidden=false;
  const v=48*smooth(t),f=Math.max(4,Math.min(48,v)),i=Math.floor(f),u=(1-Math.cos(Math.PI*f/48))/2;
  const sheet=reverse?opposite:frames;
  function paintTile(index){
   paper.drawImage(sheet,index%4*480,Math.floor(index/4)*293,480,293,0,0,694,424);
  }
  if(i===48) paper.drawImage(openArch,0,0,694,424);
  else {
   const position=(f-4)/4,index=Math.floor(position);
   paintTile(index);paper.globalAlpha=position-index;paintTile(index+1);paper.globalAlpha=1;
  }
  stage.style.zIndex=t<.5?'1':'5';
  const edge=Math.max(0,347+Math.min(0,Math.cos(Math.PI*smooth(t)))*367);
  stage.style.clipPath=reverse?'inset(0 '+edge+'px 0 0 round 16px)':'inset(0 0 0 '+edge+'px round 16px)';
  seat(u,0,reverse);dust.clearRect(0,0,694,424)
 }
 const snow=Array.from({length:78},()=>[random()*694,random()*424,random()*1.4+.48,random()*14+9,random()*6]);
 function loop(now){
  if(stage.hidden||page!==8||mode!=='spread')return;
  if(now-last>32){
   last=now;let sec=(now-phase)/1000;seat(1,.038*Math.sin(sec*1.94)*(.6+.4*Math.exp(-sec*.4)));
   dust.clearRect(0,0,694,424);
   for(const [x,y,r,v,f] of snow){let h=(y+sec*v)%424;dust.globalAlpha=Math.min(1,h/32,(424-h)/30)*.8;dust.fillStyle='#fffef7';dust.beginPath();dust.arc(x+9*Math.sin(sec*.6+f),h,r,0,7);dust.fill()}
  }tick=requestAnimationFrame(loop)
 }
 return {prepare,get ready(){return prepare()},frame:draw,stop(){stage.hidden=true;cancelAnimationFrame(tick)},play(){draw(1);phase=performance.now();if(!matchMedia('(prefers-reduced-motion:reduce)').matches)tick=requestAnimationFrame(loop)}}
})();
const clovers=(()=>{
 const canvas=(w,h,scale=compact?1:2)=>{const el=document.createElement('canvas');el.width=w*scale;el.height=h*scale;const c=el.getContext('2d');c.scale(scale,scale);return c};
 const g=canvas(760,520),node=g.canvas;node.id='luck';node.hidden=true;node.setAttribute('role','img');node.setAttribute('aria-label','如果幸福是个圈，我希望幸福永远环绕你。立体四叶草环里，小白猫正用铅笔写作业。');wrap.append(node);
 let seed=1729,rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const leaf=new Path2D('M0 4 C-8 -2 -29 -16 -28 -31 C-27 -44 -13 -48 0 -34 C11 -51 27 -45 28 -32 C30 -19 13 -4 0 4Z');

 function stamp(i){
  const c=canvas(120,120,3);c.translate(60,60);c.lineJoin=c.lineCap='round';
  const ink=['#558d2d','#619b2e','#4b882d','#67a433'][i%4];
  const petals=Array.from({length:4},(_,k)=>[k*Math.PI/2+(rnd()-.5)*.09,.92+rnd()*.12,.96+rnd()*.08]);
  for(let pass=0;pass<3;pass++)for(let [a,h,w] of petals){
   c.save();c.rotate(a);c.scale(w,h);
   if(pass<2){c.strokeStyle=c.fillStyle=pass?ink:'#fffdf0';c.lineWidth=pass?7.4:15.4;c.fill(leaf);c.stroke(leaf)}
   else{
    let t=c.createLinearGradient(-25,-20,25,-20);
    const colors=[['#c5e04d','#d8e85b'],['#b3d842','#d6e857'],['#cde953','#e3ee67'],['#a8d038','#cdec64']][i%4];
    t.addColorStop(0,colors[0]);t.addColorStop(.48,colors[1]);t.addColorStop(.51,colors[0]);t.addColorStop(1,colors[1]);c.fillStyle=t;c.fill(leaf);
    c.save();c.clip(leaf);
    for(let n=0;n<42;n++){c.strokeStyle=n%2?'#fffe9026':'#74993417';c.lineWidth=1+rnd()*5;let xx=rnd()*54-27,yy=-45*rnd();c.beginPath();c.moveTo(xx,yy);c.lineTo(xx+4,yy+12);c.stroke()}
    c.restore()
   }c.restore()
  }
  c.fillStyle='#cce855';c.beginPath();c.arc(0,0,9,0,7);c.fill();
  for(let k=0;k<4;k++){c.rotate(Math.PI/2);c.strokeStyle=ink;c.lineWidth=3.4+rnd();c.beginPath();c.moveTo(.5,-4);c.quadraticCurveTo(-.8,-13,rnd()*2-1,-21-rnd()*6);c.stroke()}
  let pix=c.getImageData(0,0,360,360);for(let i=0;i<pix.data.length;i+=4){if(!pix.data[i+3])continue;let v=(rnd()+rnd()-1)*19;for(let j=0;j<3;j++)pix.data[i+j]+=v}c.putImageData(pix,0,0);
  return c.canvas
 }
 // Two continuous card halves have matching straight hinges along the gutter.
 const faces=[],W=262,H=440;
 function make(){
  if(faces.length)return;
  const items=[];
  for(let i=0;i<16;i++){
   const theta=2*Math.PI*i/16,rad=[45,44,53,46,48,47,47,44,43,46,48,52,45,46,55,43][i];
   items.push({x:195*Math.sin(theta),y:-155*Math.cos(theta),r:rad,a:Math.PI*.25+.33*Math.sin(i*1.53)+.08*rnd(),pic:stamp(i)})
  }
  const all=canvas(2*W,H);all.translate(W,H/2);
  all.beginPath();all.ellipse(0,0,195,155,0,0,7);all.strokeStyle='#fffbdf';all.lineWidth=24;all.stroke();
  for(let group of [1,0])for(let i=group;i<16;i+=2){
   let {pic,x,y,r,a}=items[i];all.save();all.translate(x,y);all.rotate(a);
   all.shadowColor='#45440088';all.shadowBlur=6;all.shadowOffsetY=4;all.shadowOffsetX=-2;
   const size=r*2.35;all.drawImage(pic,-size/2,-size/2,size,size);
   all.restore()
  }
  for(const {pic} of items)pic.width=pic.height=1;
  const seam=all.createLinearGradient(-8,0,7,0);seam.addColorStop(0,'#43340700');seam.addColorStop(.46,'#4a3e1160');seam.addColorStop(.51,'#ffffd791');seam.addColorStop(1,'#fff0');all.globalCompositeOperation='source-atop';all.fillStyle=seam;all.fillRect(-8,-220,15,440);
  for(let k=0;k<2;k++){
   const front=canvas(W,H);front.drawImage(all.canvas,k*all.canvas.width/2,0,all.canvas.width/2,all.canvas.height,0,0,W,H);
   const mask=(color,blur)=>{const b=canvas(W,H);if(blur){
     b.shadowColor='#000';b.shadowOffsetX=2*W+60;b.shadowBlur=blur*1.55;
     b.drawImage(front.canvas,-W-30,0,W,H);b.shadowColor='transparent';
    }else b.drawImage(front.canvas,0,0,W,H);b.globalCompositeOperation='source-in';b.fillStyle=color;b.fillRect(0,0,W,H);return b.canvas};
   faces.push({front:front.canvas,edge:mask('#ac9456',0),shade:mask('#433509',13),back:mask('#f4eccf',0)})
  }
 }
 function poly(p,col){g.fillStyle=col;g.beginPath();for(let [x,y] of p)g.lineTo(x,y);g.closePath();g.fill()}
 function draw(v, movingRight=false){
  make();node.hidden=false;
  const a=Math.PI*smooth(v), ca=Math.cos(a), sa=Math.sin(a);
  const fixedSide=movingRight?-1:1;
  const arm=38, offset=arm*Math.cos(a/2)*fixedSide, lift=arm*Math.sin(a/2);
  node.style.zIndex='6';
  g.clearRect(0,0,760,520);g.save();g.translate(380,273);
  // The bookmark is inside the turning spread. The outer edge of the
  // opaque leaf uncovers it continuously from fore-edge to gutter.
  const boundary=347*ca*2700/(2700-347*sa);
  g.beginPath();
  if(fixedSide===1)g.rect(boundary,-273,380-boundary,520);
  else g.rect(-380,-273,380-boundary,520);
  g.clip();
  function edge(side,x,y,raised){
   const moving=side!==fixedSide;
   const px=(moving?ca*fixedSide:side)*x+offset*raised;
   const z=(moving?sa*x:0)+lift*raised, k=2700/(2700-z);
   return [px*k,y*k-.032*z];
  }
  const sides=ca>0?[fixedSide,-fixedSide]:[-fixedSide,fixedSide];
  function face(side,img,dx=0,dy=0,alpha=1){
   const src=side<0?[W,0]:[0,W];
   const quad=[edge(side,src[0],-H/2,1),edge(side,src[1],-H/2,1),edge(side,src[1],H/2,1),edge(side,src[0],H/2,1)];
   // Both top and bottom corners must meet at the spine under perspective.
   const [tl,tr,br,bl]=quad;
   function triangle(origin,xAxis,yAxis,corners){
    g.save();g.translate(dx,dy);g.globalAlpha=alpha;
    g.beginPath();
    for(const point of corners)g.lineTo(point[0],point[1]);
    g.closePath();g.clip();
    g.transform(xAxis[0]/W,xAxis[1]/W,yAxis[0]/H,yAxis[1]/H,origin[0],origin[1]);
    g.drawImage(img,0,0,W,H);g.restore();
   }
   const delta=(p,q)=>[p[0]-q[0],p[1]-q[1]];
   triangle(tl,delta(tr,tl),delta(br,tr),[tl,tr,br]);
   triangle(tl,delta(br,bl),delta(bl,tl),[tl,br,bl]);
  }
  const q=Math.sin(a/2);
  for(let s of sides)face(s,faces[s>0?1:0].shade,-15*q,26*q,.43*q);
  for(let s of sides){
   for(const [x,y] of [[190,0],[139,-110],[139,110],[49,150],[49,-150]]){
    const bottom=edge(s,x,y,0),top=edge(s,x,y,1),width=10,dx=s*width*(s>0?1:-ca);
    let mx=(bottom[0]+top[0])/2-6*q,my=(bottom[1]+top[1])/2+13*q;
    const side=(p,offset)=>[p[0]+dx*offset,p[1]+2*offset];
    poly([side(bottom,-1),side(bottom,1),side([mx,my],1),side([mx,my],-1)],'#ad9d55');
    poly([side(top,-1),side(top,1),side([mx,my],1),side([mx,my],-1)],'#fff7c9')
   }
  }
  for(let s of sides){
   const f=faces[s>0?1:0];face(s,f.edge,-.9,2.4);face(s,s!==fixedSide&&ca>0?f.back:f.front);
   face(s,f.edge,0,0,s<0?.08+.24*sa:.018)
  }
  g.restore()
 }
 return {draw,make,hide(){node.hidden=true}}
})();

// Independent slices follow the changing tangent of a curved paper leaf.
async function turn(dir,quick=false){
 const target=page+dir;if(mode!=='spread'||viewer.open||!urls[target])return;
 mode='turn';
 if(page===4){if(heartOpen||amount)await Promise.all([openHeart(false),slide(0)]);wish.hidden=true}
 sync();
 if(target===2||target===3)loadSamples().catch(()=>{});
 if(target===3||target===4)loadCake().catch(()=>{});
 if(target===4||target===5||target===6)loadAlbumPhotos();
 await warmImage(urls[target]);
 const lucky=page===7||target===7;if(lucky)clovers.draw(page===7?1:0,Math.max(page,target)===8);
 const snowTurn=page===8||target===8;if(snowTurn){await winter.ready;winter.frame(page===8?1:0,false)}
 const windowsTurn=page===2||target===2,startExt=page===2?extension:1;
 if(windowsTurn){++run;await Promise.all(photoLoads);linkage(startExt,page===2?1:0,Math.min(page,target)===1?1:-1);pop.hidden=false}
 const old=page,mem=target===5||old===5,music=target===3||old===3; if(music){moving=Math.max(old,target)===4?1:-1;piano.hidden=false; foldPiano(old===3?1:0)}
 const still=document.createElement('div');still.className='sheet';still.style.backgroundImage='url("'+urls[old]+'")';
 still.style.maskImage=dir>0?'linear-gradient(to right,black 50%,transparent 50%)':'linear-gradient(to left,black 50%,transparent 50%)';//dir>0?'inset(0 50% 0 0)':'inset(0 0 0 50%)';
 if(old===0)still.style.backgroundSize='1080px 644px';
 wrap.insertBefore(still,album);spread.classList.toggle('first',target===0);spread.src=urls[target];
 const leaf=document.createElement('div');
 leaf.className='slat wholeLeaf';
 leaf.style.height='424px';leaf.style.zIndex='2';wrap.append(leaf);
 let movingAlbum, copies;
 if(mem){
  const stationaryLeft=(old===5)===(dir===1);
  album.hidden=false;album.style.zIndex='1';
  movingAlbum=album.cloneNode(true);movingAlbum.removeAttribute('id');movingAlbum.classList.add('albumLeaf');
  movingAlbum.inert=true;movingAlbum.setAttribute('aria-hidden','true');
  movingAlbum.style.left=-(stationaryLeft?540:193)+'px';movingAlbum.style.top='-61px';
  leaf.append(movingAlbum);
  copies=[...movingAlbum.querySelectorAll('.print')].sort((a,b)=>parseFloat(a.style.left)-parseFloat(b.style.left));
  album.style.clipPath=stationaryLeft?'inset(0 50% 0 0)':'inset(0 0 0 50%)';
  unfold(old===5?1:0,copies);
 }
 await animate(quick?560:lucky?2470:snowTurn?2230:mem?2050:windowsTurn?2210:1640,t=>{
   const a=Math.PI*smooth(t);
   if(windowsTurn){
    const progress=target===2?t:1-t;
    linkage(startExt,progress,Math.min(old,target)===1?1:-1);
   }
   let m=target===5?t:1-t;
   if(snowTurn)winter.frame(target===8?t:1-t,false);
   if(lucky)clovers.draw(target===7?t:1-t,Math.max(page,target)===8);
   if(music)foldPiano(target===3?t:1-t);
   if(mem){
    unfold(m,copies);
    movingAlbum.hidden=(a<Math.PI/2?old:target)!==5;
   }
   const cos=Math.cos(a), z=347*Math.sin(a), k=2700/(2700-z);
   const x=540+dir*347*cos*k, top=273+(61-273)*k-z*.032;
   const outerTop=[x,top], outerBottom=[x,top+424*k];
   const positive=dir*cos>=0, idx=cos>=0?old:target;
   leaf.style.visibility=Math.abs(x-540)<.05?'hidden':'visible';
   if(Math.abs(x-540)>=.05){
    const corners=positive?[[540,61],outerTop,outerBottom,[540,485]]:[outerTop,[540,61],[540,485],outerBottom];
    leaf.style.transform=project(347,424,corners).toString();
   }
   if(leaf.pageIndex!==idx){
    leaf.pageIndex=idx;
    leaf.style.backgroundImage='url("'+urls[idx]+'")';
    leaf.style.backgroundSize=idx===0?'1080px 644px':'1080px 608px';
    leaf.style.backgroundPosition=(positive?-540:-193)+'px '+(idx===0?-65:-61)+'px';
    leaf.classList.toggle('maskKey',idx===3);
    leaf.style.setProperty('--key-left',positive?'0':'56%');
    leaf.style.setProperty('--key-right',positive?'64%':'0');
   }
   leaf.style.setProperty('--shade',(.24*Math.sin(a)).toFixed(3));
 });
 leaf.remove();still.remove();page=target;pop.hidden=page!==2;if(page===2)linkage(1);piano.hidden=page!==3;album.hidden=page!==5;album.style.clipPath='none';album.style.opacity=1;
 if(page===7)clovers.draw(1);else clovers.hide();
 if(urls[page+1])warmImage(urls[page+1]);
 if(page===7)winter.prepare().catch(()=>{});if(snowTurn){if(page===8)winter.play();else winter.stop()}
 mode='spread';sync();
}
function card(on){
 if(mode!==(on?'spread':'card')||page!==0)return;
 mode=on?'card':'spread';sync();
 $('cardLayer').classList.toggle('show',on);$('cardLayer').setAttribute('aria-hidden',!on);
 const r=$('hs-card').getBoundingClientRect(),off='translate(-50%,-50%) translate('+(r.left+r.width/2-innerWidth/2)+'px,'+(r.top+r.height/2-innerHeight/2)+'px) rotate(-9deg) scale(.5)';
 const floating=$('cardFloat');floating.style.transition='none';
 if(on){floating.style.transform=off;void floating.offsetWidth}
 floating.style.transition='transform .8s cubic-bezier(.2,.78,.25,1),opacity .4s';floating.style.transform=on?'translate(-50%,-50%) rotate(-2deg)':off;floating.style.opacity=on?1:0;
}
// The right board closes over the left stack. Keep the outer face up at rest.
const endBoard = document.createElement('div');
endBoard.id = 'endBoard';
endBoard.hidden = true;
wrap.append(endBoard);
const boardEdge=document.createElement('div');
boardEdge.id='boardEdge';boardEdge.hidden=true;wrap.append(boardEdge);
const endLining=document.createElement('div');
endLining.className='endLining';endBoard.append(endLining);
// Copy the illustrated right endpaper, including the outer binding and the
// snow mechanism, onto the inside of the rotating board.
const binding=document.createElement('div');binding.className='bindingCopy';endLining.append(binding);
const endSnow=document.createElement('canvas');
endSnow.width=694;endSnow.height=848;endLining.append(endSnow);
const endCtx=endSnow.getContext('2d');
async function closeLast(closing,instant=false) {
 if (mode !== (closing ? 'spread' : 'end') || page !== urls.length-1) return;
 mode='busy';sync();
 await warmImage(mediaURL('assets/back18.webp'));
 const snow=$('winter');
 binding.style.backgroundImage=getComputedStyle(shell).backgroundImage;
 binding.style.clipPath=getComputedStyle(shell).clipPath;
 endBoard.hidden=boardEdge.hidden=false;
 shell.style.maskImage=spread.style.maskImage='linear-gradient(to right,black 50%,transparent 50%)';
 function paint(t){
  const angle=Math.PI*smooth(t), sin=Math.sin(angle), cos=Math.cos(angle);
  const front=cos>=0, depth=363*sin, scale=1750/(1750-depth);
  const edge=363*cos*scale, top=210*(1-scale);
  const far=[edge,top],bottom=[edge,top+450*scale];
  winter.frame(1-t,true);
  snow.style.clipPath='inset(0 50% 0 0 round 16px)';
  snow.style.zIndex='1';
  if(front){
   endCtx.clearRect(0,0,694,848);
   for(const canvas of snow.children)endCtx.drawImage(canvas,canvas.width/2,0,canvas.width/2,canvas.height,0,0,694,848);
  }
  endLining.hidden=!front;
  endBoard.classList.toggle('outside',!front);
  endBoard.style.zIndex='6';
  endBoard.style.visibility=Math.abs(edge)<.03?'hidden':'visible';
  if(Math.abs(edge)>=.03)endBoard.style.transform=project(363,450,front?[[0,0],far,bottom,[0,450]]:[far,[0,0],[0,450],bottom]).toString();
  const thickness=5*sin*scale;
  boardEdge.style.transform='translate('+edge+'px,'+top+'px) scale('+thickness+','+scale+')';
 }
 if(instant)paint(closing?1:0);
 else {paint(closing?0:1);await animate(2050,time=>paint(closing?time:1-time));}
 if(closing){winter.stop();mode='end'}
 else {
  shell.style.maskImage=spread.style.maskImage='';
  endBoard.hidden=boardEdge.hidden=true;mode='spread';winter.play();
 }
 sync();
}
function forward(){return page===urls.length-1?closeLast(true):turn(1)}
function backward(){return mode==='end'?closeLast(false):turn(-1)}
function goBack(){if(mode==='end')closeLast(false);else if(mode==='card')card(false);else if(mode==='letter')read(false);else if(mode==='spread')openBook(false)}
$('hs-notebook').onclick=()=>openBook(true);$('letter').onclick=()=>read(true);
$('letter').onkeydown=e=>{if(['Enter',' '].includes(e.key))read(true)};
back.onclick=goBack;$('hs-card').onclick=()=>card(true);$('cardLayer').onclick=()=>card(false);
window.onkeydown=e=>{if(viewer.open||ritual.open)return;if(e.key==='Escape')goBack();if(e.key==='ArrowRight')forward();if(e.key==='ArrowLeft')backward()};
window.onresize=cameraView;
  function view(src,source){
    if(mode!=='spread'||viewer.open)return;
    const img=viewer.querySelector('img');img.src=mediaURL(src);viewer.classList.toggle('food',page===1);viewer.classList.toggle('fullPrint',page===5||page===2);
    const box=source.getBoundingClientRect();viewer.showModal();
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)viewer.animate([{opacity:.45,transform:'translate('+(box.x+box.width/2-innerWidth/2)+'px,'+(box.y+box.height/2-innerHeight/2)+'px) scale(.3)'},{opacity:1,transform:'rotate(-1deg)'}],{duration:460,easing:'cubic-bezier(.16,.78,.2,1)'});
  }
  viewer.onclick=()=>viewer.close();
  viewer.addEventListener('close',()=>viewer.querySelector('img').removeAttribute('src'));
  $('prev').onclick=backward;$('next').onclick=forward;
  $('yogurt').onclick=e=>view('assets/mem17.webp',e.currentTarget);
  album.querySelectorAll('.print,.strip span').forEach((item,i)=>{
    item.tabIndex=0;item.role='button';item.setAttribute('aria-label','查看'+item.querySelector('img').alt);
    item.onclick=()=>view(item.querySelector('img').dataset.full,item);
    item.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();item.click()}};
  });
const shell=document.createElement('div');shell.id='shell';spread.before(shell);spread.classList.add('first');
async function restorePosition(saved){
 mode='busy';sync();
 page=saved.page;
 if(page>=4&&page<=6)loadAlbumPhotos();
 spread.src=urls[page];spread.classList.toggle('first',page===0);
 openingFrame(1);book.hidden=true;shell.hidden=spread.hidden=false;
 $('hint').classList.add('hide');
 if(page===2){pop.hidden=false;linkage(1)}
 if(page===3){piano.hidden=false;foldPiano(1)}
 if(page===5){album.hidden=false;unfold(0);await animate(1250,t=>unfold(t))}
 if(page===7)clovers.draw(1);
 if(page===8)await winter.ready;
 mode='spread';sync();
 if(page===8){if(saved.end)await closeLast(true,true);else winter.play()}
}
shell.hidden=book.hidden=spread.hidden=true;cameraView();
const saved=savedPosition();
if(saved && Number.isInteger(saved.page) && saved.page>=0 && saved.page<urls.length){
 restorePosition(saved).catch(()=>{mode='spread';sync()});
}else sync();
setTimeout(()=>$('hint').classList.add('hide'),6500);
})();
