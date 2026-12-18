'use strict';
const $=id=>document.getElementById(id);
const canvas=$('world'),ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
const H=360,GROUND=290,PLAYER_SIZE=54,SPEED=232,RUN_DURATION=40,QUESTION_TIMES=[5,14,23,32],QUESTION_DURATION=5.5;
const coarse=typeof matchMedia==='function'&&matchMedia('(pointer: coarse)').matches;
let renderScale=1,effectsLite=coarse||(typeof navigator!=='undefined'&&navigator.hardwareConcurrency>0&&navigator.hardwareConcurrency<=4);
let uiTick=-1,drawAt=0,previousMode='',lastQualityCheck=0,frameSamples=0,frameTotal=0,renderCost=0,renderCount=0,telemetryAt=0,adaptiveDownshift=false;
const uiMemo=new Map();
function uiText(id,value){let str=String(value),key=id+':text';if(uiMemo.get(key)!==str){uiMemo.set(key,str);$(id).textContent=str}}
function uiHidden(id,hidden){const el=$(id);if(el.hidden!==hidden)el.hidden=hidden}
function uiWidth(id,value){const str=String(value)+'%',key=id+':width';if(uiMemo.get(key)!==str){uiMemo.set(key,str);$(id).style.width=str}}
function uiProgress(id,value){const str='scaleX('+Math.max(0,Math.min(1,value)).toFixed(3)+')',key=id+':transform';if(uiMemo.get(key)!==str){uiMemo.set(key,str);$(id).style.transform=str}}
const OBSTACLE_TIMES=[2.2,3.9,11.7,13.15,20.7,22.15,29.7,31.15,38.05,39.5];
const palettes=[
 {name:'翡翠海岸',top:'#32b8d7',bottom:'#bdebd8',far:'#6ca8b5',mid:'#549987',near:'#217d65',tree:'#286d64',light:'#e9f3d3',ground:0,sky:'sky',hill:'hill',hue:'none'},
 {name:'暮紫山谷',top:'#474579',bottom:'#cfbaf0',far:'#8c89b6',mid:'#6b76a2',near:'#435c8b',tree:'#475b86',light:'#fff0df',ground:2,sky:'skyDusk',hill:'hillDusk',hue:'hue-rotate(45deg) saturate(.7) brightness(.8)'},
 {name:'落日密林',top:'#b66f7c',bottom:'#ffca94',far:'#bd9093',mid:'#936f88',near:'#75536c',tree:'#6a4966',light:'#fff0b2',ground:2,sky:'skySunset',hill:'hillSunset',hue:'hue-rotate(-39deg) saturate(1.12)'}
];
let W=960,PX=145,mode='home',time=0,menuTime=0,last=0,playerY=0,vy=0,grounded=true,gems=0,right=0,hit=0,flash=0,questions=[],answers=[],qIndex=-1,qExpiry=0,showUntil=0,coins=[],obstacles=[],soundOn=true,audio,pausedFrom='playing',lastToast=0,runNumber=0,particles=[],combo=0,bestCombo=0,cleared=0,feverUntil=0,zoneUntil=0,lastZone=-1,shake=0,floats=[];
let record={cursor:0,learned:[],best:0};
try{const r=JSON.parse(localStorage.getItem('bmquest-run-v3')||'null');if(r&&Array.isArray(r.learned))record={...record,...r};soundOn=localStorage.getItem('bmquest-run-mute')!=='1'}catch{}
const save=()=>{try{localStorage.setItem('bmquest-run-v3',JSON.stringify(record))}catch{}};
const tiles=new Image(),characters=new Image();
tiles.src='data:image/png;base64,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';characters.src='data:image/png;base64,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';
let ready=false;Promise.all([tiles.decode(),characters.decode()]).then(()=>ready=true).catch(()=>{});
const arc={};let arcReady=false,arcLayers=null,arcFrames=null;
if(typeof ARCADE_ASSETS!=='undefined'){for(const [k,v] of Object.entries(ARCADE_ASSETS)){arc[k]=new Image();arc[k].src=v}Promise.all(Object.values(arc).map(i=>i.decode())).then(()=>{arcReady=true;prepareArtCache()}).catch(()=>{})}
const distanceAt=t=>SPEED*t+.65*t*t;
const offsetAt=(arrival,t)=>distanceAt(arrival)-distanceAt(t);
const inFever=()=>mode==='playing'&&time<feverUntil;
function addScore(n,x=PX,y=GROUND-playerY-48){const earned=n*(inFever()?2:1);gems+=earned;if(earned>1)floats.push({x,y,txt:'+'+earned,life:.9,color:'#ffef8b'});return earned}
function startFever(){feverUntil=Math.max(feverUntil,time+3);$('boostBanner').hidden=false;toast('⚡ FEVER! 水晶 ×2',false);[440,660,880,1320].forEach((f,i)=>sound(f,.17,'triangle',i*.07));burst(PX,GROUND-playerY-32,'#ffdd61',30)}
function zoneFlash(){const z=Math.min(2,Math.floor(time/14));if(z!==lastZone){lastZone=z;zoneUntil=time+1.35;$('zoneBannerText').textContent=paletteAt(time).name;$('zoneBanner').hidden=false;if(z>0){sound(523,.12);sound(784,.18,'sine',.12)}}}

function resize(){const r=canvas.getBoundingClientRect();const nextWidth=Math.max(320,Math.round(H*r.width/Math.max(1,r.height)));W=nextWidth;PX=Math.round(Math.min(145,W*.23));const rw=Math.round(W*renderScale),rh=Math.round(H*renderScale);if(canvas.width!==rw||canvas.height!==rh){canvas.width=rw;canvas.height=rh;ctx.setTransform(rw/W,0,0,rh/H,0,0);ctx.imageSmoothingEnabled=false;drawAt=0}}
new ResizeObserver(resize).observe(canvas);resize();
function sound(frequency=450,duration=.1,type='triangle',delay=0){if(!soundOn)return;try{audio??=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.value=frequency;g.gain.setValueAtTime(.045,t);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration)}catch{}}
function reward(){sound(620,.12);sound(920,.17,'triangle',.1)}
function jump(){if(mode!=='playing'||!grounded)return;vy=560;grounded=false;sound(320,.1);burst(PX,GROUND-4,'#fff0be',5)}
function updateSound(){ $('sound').textContent=soundOn?'♪':'♪×';$('sound').setAttribute('aria-label',soundOn?'关闭音效':'开启音效') }
$('sound').onclick=()=>{soundOn=!soundOn;try{localStorage.setItem('bmquest-run-mute',soundOn?'0':'1')}catch{}updateSound();if(soundOn)sound()};updateSound();
function updateLearned(){ $('learnedCount').textContent=new Set(record.learned).size;$('homeBest').textContent=record.best }
updateLearned();
function setMode(m){ mode=m;document.body.dataset.mode=m;$('pause').disabled=!(m==='playing'||m==='pause');$('pause').textContent=m==='pause'?'▶':'Ⅱ'; }
function showPanel(html){$('panel').innerHTML=html;$('modal').hidden=false}
function hidePanel(){$('modal').hidden=true}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function newQuestions(){const start=((record.cursor%WORDS.length)+WORDS.length)%WORDS.length;return Array.from({length:4},(_,i)=>WORDS[(start+i)%WORDS.length])}
function prepareCoins(){coins=[];for(let t=.65;t<RUN_DURATION-.2;t+=.41){let near=OBSTACLE_TIMES.find(x=>Math.abs(x-t)<.82);let y=near!==undefined?32+Math.max(0,1-Math.abs(t-near)/.9)*105:31;coins.push({t,y,taken:false,bonus:near!==undefined&&Math.abs(t-near)<.21})}}
function startRun(retry=false){if(!retry)questions=newQuestions();runNumber=Math.floor((record.cursor%WORDS.length)/4);time=0;uiTick=-1;playerY=0;vy=0;grounded=true;gems=0;right=0;hit=0;flash=0;particles=[];floats=[];combo=0;bestCombo=0;cleared=0;feverUntil=0;zoneUntil=0;lastZone=-1;shake=0;qIndex=-1;answers=Array(4).fill(null);qExpiry=0;showUntil=0;lastToast=0;prepareCoins();obstacles=OBSTACLE_TIMES.map((t,i)=>({t,hit:false,passed:false,kind:i%3}));
 $('home').hidden=true;hidePanel();$('hud').hidden=false;$('controls').hidden=false;$('jumpHint').hidden=false;$('toast').hidden=true;$('boostBanner').hidden=true;$('zoneBanner').hidden=true;resetChallenge();setMode('playing');zoneFlash();updateHud();sound(480,.14);resize();}
function resetChallenge(){$('liveChallenge').hidden=true;$('idleChallenge').hidden=false;$('feedback').hidden=true}
function openQuestion(i){qIndex=i;const q=questions[i],distractors=(typeof MEANING_WRONGS!=='undefined'&&MEANING_WRONGS[q.id]||[]).filter(x=>x&&x!==q.meaning);const other=distractors[0]||WORDS.find(w=>w.id!==q.id&&w.meaning!==q.meaning).meaning;const options=shuffle([{label:q.meaning,good:true},{label:other,good:false}]);$('idleChallenge').hidden=true;$('liveChallenge').hidden=false;$('questionWord').textContent=q.word;$('questionNumber').textContent=(i+1)+'/4';$('questionPage').textContent='p. '+q.page;uiProgress('questionTimer',1);$('feedback').hidden=true;qExpiry=time+QUESTION_DURATION;showUntil=0;
 options.forEach((opt,n)=>{let b=$('answer'+n);b.disabled=false;b.className='choice';b.querySelector('span').textContent=opt.label;b.dataset.good=opt.good?'1':'0'});
 sound(740,.10,'sine');}
function respond(n){if(mode!=='playing'||qIndex<0||answers[qIndex]!==null||time>=qExpiry)return;let button=$('answer'+n),ok=button.dataset.good==='1';resolveQuestion(ok?'correct':'wrong',n)}
function resolveQuestion(result,choice){if(qIndex<0||answers[qIndex]!==null)return;const q=questions[qIndex];answers[qIndex]=result;
 for(let n=0;n<2;n++){let b=$('answer'+n);b.disabled=true;if(b.dataset.good==='1')b.classList.add('good');else if(choice===n)b.classList.add('bad')}
 if(result==='correct'){right++;gems+=5;floats.push({x:PX,y:GROUND-playerY-70,txt:'+5 KATA',life:1.3,color:'#baffd0'});if(!record.learned.includes(q.id)){record.learned.push(q.id);save();updateLearned()}reward();toast('✓ +5 水晶',false);burst(PX,GROUND-playerY-35,'#ffda74',10)}
 else{toast(result==='skip'?'继续跑！':'没关系，继续跑！',true);sound(280,.1,'sine')}
 $('feedback').textContent=(result==='correct'?'Betul! ':'')+q.word+' = '+q.meaning;
 $('feedback').hidden=false;showUntil=time+1.75;updateHud()}
$('answer0').onclick=()=>respond(0);$('answer1').onclick=()=>respond(1);$('start').onclick=()=>startRun();
function toast(msg,miss){$('toast').textContent=msg;$('toast').className='toast'+(miss?' miss':'');$('toast').hidden=false;lastToast=time+1.35}
function updateHud(force=true){
 // The canvas renders independently. DOM is refreshed at no more than 10Hz.
 if(!force&&time-uiTick<.10)return;uiTick=time;
 const p=paletteAt(time);uiText('biomeName',p.name);uiText('gems',gems);uiText('rightCount',right+'/4');uiText('timeLeft',Math.max(0,Math.ceil(RUN_DURATION-time))+'s');uiProgress('runProgress',time/RUN_DURATION);
 uiText('zone','ZONE '+(Math.min(2,Math.floor(time/14))+1)+'/3');uiText('speed',time>28?'TURBO':time>14?'FAST':'RUN');uiText('comboCount',combo);uiWidth('comboMeter',(combo%3)/3*100);
 const hot=inFever();uiText('scoreMult',hot?'×2':'×1');const mult=$('scoreMult');if(mult.classList.contains('hot')!==hot)mult.classList.toggle('hot',hot);uiHidden('boostBanner',!hot);
 if(time>zoneUntil)uiHidden('zoneBanner',true);
 if(qIndex>=0&&answers[qIndex]===null)uiProgress('questionTimer',(qExpiry-time)/QUESTION_DURATION);
}
function paletteAt(t){return palettes[(runNumber+Math.floor(t/14))%palettes.length]}
function finish(){if(qIndex>=0&&answers[qIndex]===null)resolveQuestion('skip');answers=answers.map(a=>a||'skip');record.best=Math.max(record.best,gems);record.cursor=(record.cursor+4)%WORDS.length;save();updateLearned();setMode('done');resetChallenge();$('jumpHint').hidden=true;$('toast').hidden=true;$('boostBanner').hidden=true;$('zoneBanner').hidden=true;showPanel('<div class="eyebrow">LARIAN SELESAI!</div><h2>跑酷完成！</h2><div class="result-star">'+(cleared>=7?'★★★':cleared>=3?'★★':'★')+'</div><div class="metrics"><div><b>'+gems+'</b>水晶分数</div><div><b>'+right+'/4</b>词汇正确</div><div><b>'+bestCombo+'</b>最高连击</div></div><p>最高纪录 '+record.best+' · 跳过 '+cleared+'/'+obstacles.length+' 个障碍</p><div class="review">'+questions.map((q,i)=>'<div class="'+(answers[i]==='correct'?'mastered':'')+'"><b>'+(answers[i]==='correct'?'✓ ':'')+esc(q.word)+'</b>'+esc(q.meaning)+'</div>').join('')+'</div><div class="actions"><button class="primary" id="nextRun">▶ 下一局 · 新词汇</button><button id="retryRun">重玩这局</button><button id="backHome">返回首页</button></div>');$('nextRun').onclick=()=>startRun();$('retryRun').onclick=()=>{record.cursor=(record.cursor-4+WORDS.length)%WORDS.length;save();startRun(true)};$('backHome').onclick=home;reward()}
function home(){setMode('home');hidePanel();$('home').hidden=false;$('hud').hidden=true;$('controls').hidden=true;$('jumpHint').hidden=true;$('toast').hidden=true;$('boostBanner').hidden=true;$('zoneBanner').hidden=true;resize()}
function pause(){if(mode==='playing'){setMode('pause');showPanel('<h2>游戏暂停</h2><p>准备好就继续跑！</p><div class="actions"><button id="resume" class="primary">▶ 继续跑酷</button><button id="quit">返回首页</button></div>');$('resume').onclick=resume;$('quit').onclick=home}else if(mode==='pause')resume()}
function resume(){hidePanel();setMode('playing');last=performance.now()}
$('pause').onclick=pause;
function esc(t){return String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
function openBook(){if(mode==='book')return;pausedFrom=mode;$('home').hidden=true;setMode('book');showPanel('<h2>词汇图鉴 · '+record.learned.length+'/48</h2><input class="search" id="search" placeholder="搜索马来文 / 华语" type="search"><div class="booklist" id="bookList"></div><button id="bookBack" class="primary">返回</button>');const render=()=>{$('bookList').innerHTML=WORDS.filter(w=>(w.word+' '+w.meaning).toLowerCase().includes($('search').value.toLowerCase())).map(w=>'<div><span><b>'+esc(w.word)+'</b><small>'+esc(w.meaning)+'</small></span><span>'+(record.learned.includes(w.id)?'✓':'p. '+w.page)+'</span></div>').join('')};$('search').oninput=render;render();$('bookBack').onclick=()=>{if(pausedFrom==='playing'||pausedFrom==='pause'){hidePanel();setMode('playing');last=performance.now()}else home()}}
$('book').onclick=openBook;
canvas.addEventListener('pointerdown',e=>{if(mode==='playing'){e.preventDefault();jump()}});
$('jumpBtn').addEventListener('pointerdown',e=>{e.preventDefault();jump()});$('jumpBtn').addEventListener('click',()=>jump());
window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea'))return;if(['Space','ArrowUp','KeyW'].includes(e.code)){if(mode==='playing'){e.preventDefault();if(!e.repeat)jump()}}else if(e.code==='Digit1'||e.code==='Numpad1')respond(0);else if(e.code==='Digit2'||e.code==='Numpad2')respond(1);else if(e.code==='Escape')pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause()});
function burst(x,y,color,count){count=effectsLite?Math.min(10,Math.max(1,Math.ceil(count*.45))):count;for(let i=0;i<count;i++)particles.push({x,y,vx:(Math.random()-.5)*145,vy:-55-Math.random()*110,life:.4+Math.random()*.35,color})}
function update(dt){time=Math.min(RUN_DURATION,time+dt);if(!grounded){playerY+=vy*dt;vy-=1550*dt;if(playerY<=0){playerY=0;vy=0;grounded=true;burst(PX,GROUND-3,'#f1d4a0',3)}}if(flash>0)flash-=dt;if(shake>0)shake=Math.max(0,shake-dt);zoneFlash();
 for(const ob of obstacles){let x=offsetAt(ob.t,time);if(!ob.passed&&Math.abs(x)<29){if(playerY<33&&!ob.hit){ob.hit=true;hit++;flash=.34;shake=.18;combo=0;feverUntil=0;gems=Math.max(0,gems-1);sound(130,.14,'square');toast('小心障碍！继续跑',true);burst(PX,GROUND-16,'#ffb79a',7)}}if(x<-32&&!ob.passed){ob.passed=true;if(!ob.hit){cleared++;combo++;bestCombo=Math.max(bestCombo,combo);addScore(2+Math.min(combo,3));floats.push({x:PX,y:GROUND-playerY-48,txt:combo+' COMBO!',life:1.0,color:'#a6fcd6'});burst(PX,GROUND-playerY-20,'#a7f1cc',8);sound(540+Math.min(combo,6)*55,.1,'sine');if(combo%3===0)startFever()}}}
 for(const c of coins){if(c.taken)continue;let x=offsetAt(c.t,time);if(Math.abs(x)<(inFever()?54:23)&&Math.abs(c.y-(playerY+27))<(inFever()?80:31)){c.taken=true;addScore(c.bonus?4:1);if(gems%3===0||c.bonus)sound(c.bonus?970:650,.07,'sine');burst(PX,GROUND-playerY-28,c.bonus?'#f6acff':'#ffda71',c.bonus?10:3)}}
 for(let i=0;i<QUESTION_TIMES.length;i++){if(time>=QUESTION_TIMES[i]&&qIndex<i){openQuestion(i);break}}
 if(qIndex>=0&&answers[qIndex]===null&&time>=qExpiry)resolveQuestion('skip')
 if(showUntil&&time>=showUntil){resetChallenge();showUntil=0}
 if(time>lastToast)uiHidden('toast',true);if(time>6)uiHidden('jumpHint',true);
 floats=floats.filter(p=>p.life>0);for(const f of floats){f.life-=dt;f.y-=30*dt}particles=particles.filter(p=>p.life>0);for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=300*dt;p.life-=dt}
 if(time>=RUN_DURATION){updateHud();finish()}}
function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function sprite(img,col,row,x,y,w,h=w){if(ready){const tile=img===characters?24:18;ctx.drawImage(img,col*tile,row*tile,tile,tile,Math.round(x),Math.round(y),Math.round(w),Math.round(h))}}
function mountainLayer(t,color,y,amp,step,parallax){let off=(t*SPEED*parallax)%step;const shift=Math.floor(t*SPEED*parallax/step);ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-step,GROUND);for(let i=-1;i<=W/step+2;i++){let x=i*step-off,peak=y-Math.abs(Math.sin((i+shift)*1.81+parallax*5))*amp;ctx.lineTo(x,Math.round(peak+amp*.65));ctx.lineTo(x+step*.45,Math.round(peak));ctx.lineTo(x+step,Math.round(peak+amp*.95))}ctx.lineTo(W+step,GROUND);ctx.closePath();ctx.fill()}
function drawTree(x,y,scale,p){let z=scale;rect(x-4*z,y-64*z,8*z,64*z,p.tree);for(let n=0;n<3;n++){const yy=y-(95-n*20)*z;rect(x-(11+n*5)*z,yy, (22+n*10)*z,15*z,p.tree);rect(x-(18+n*5)*z,yy+10*z,(36+n*10)*z,14*z,p.tree)}}
function drawImg(img,x,y,w,h){if(img&&img.complete&&img.naturalWidth)ctx.drawImage(img,Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return {c,g}}
function tileAcross(layer,offset,y=0){const w=layer.width;let x=-Math.round(((offset%w)+w)%w);for(;x<W;x+=w)ctx.drawImage(layer,x,y)}
function prepareArtCache(){
 try{
  const scenery=[];
  function sprite(g,img,x,y,w,h){g.drawImage(img,Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
  function wrap(g,img,x,y,w,h,width){sprite(g,img,x,y,w,h);if(x<0)sprite(g,img,x+width,y,w,h);if(x+w>width)sprite(g,img,x-width,y,w,h)}
  for(const p of palettes){
   let sky=makeCanvas(Math.round(arc[p.sky].width*H/arc[p.sky].height),H);sprite(sky.g,arc[p.sky],0,0,sky.c.width,H);
   let hill=makeCanvas(220*4,GROUND);for(let i=0;i<4;i++){let sz=250+Math.sin(i*2.6)*30;wrap(hill.g,arc[p.hill],i*220,GROUND-sz*.73,205,sz*1.37,hill.c.width)}
   const forest=(spacing,count,alpha,scale,seed)=>{
    const o=makeCanvas(spacing*count,GROUND);o.g.globalAlpha=alpha;if(p.hue!=='none')o.g.filter=p.hue;
    for(let i=0;i<count;i++){const tree=(i+seed)%3===0?arc.tree:arc.pine,v=scale*(.84+Math.abs(Math.sin(i*5.17))* .32),w=tree.width*v,h=tree.height*v;wrap(o.g,tree,i*spacing-w*.42,GROUND-h+4,w,h,o.c.width)}
    return o.c;
   };
   let bush=makeCanvas(164*3,34);bush.g.globalAlpha=.84;if(p.hue!=='none')bush.g.filter=p.hue;for(let i=0;i<3;i++)sprite(bush.g,arc.bush,i*164,1,55,33);
   let ground=makeCanvas(256,H-GROUND);ground.g.fillStyle=p.ground===0?'#996050':'#73506b';ground.g.fillRect(0,0,ground.c.width,ground.c.height);
   if(p.hue!=='none')ground.g.filter=p.hue;for(let x=0;x<256;x+=32){sprite(ground.g,arc.grass,x,0,32,32);sprite(ground.g,arc.soil,x,32,32,32);sprite(ground.g,arc.soil,x,64,32,32)}
   ground.g.filter='none';ground.g.fillStyle=p.ground===0?'#a9e772':'#c9c0ef';ground.g.fillRect(0,0,256,2);
   scenery.push({sky:sky.c,hill:hill.c,far:forest(153,5,.67,1.05,2),near:forest(246,4,.92,1.38,1),bush:bush.c,ground:ground.c});
  }
  // Scaled animation frames and soft crystal halo are also prepared at load.
  const frames=(img,n,sw,sh,dw,dh)=>Array.from({length:n},(_,i)=>{let o=makeCanvas(dw,dh);o.g.drawImage(img,i*sw,0,sw,sh,0,0,dw,dh);return o.c});
  const halo=makeCanvas(40,40);const gr=halo.g.createRadialGradient(20,20,3,20,20,20);gr.addColorStop(0,'rgba(255,234,163,.33)');gr.addColorStop(1,'rgba(255,234,163,0)');halo.g.fillStyle=gr;halo.g.fillRect(0,0,40,40);
  arcFrames={run:frames(arc.foxRun,6,33,32,84,82),jump:frames(arc.foxJump,2,33,32,84,82),gem:frames(arc.gem,5,15,13,24,21),bonus:frames(arc.gem,5,15,13,33,29),halo:halo.c};
  arcLayers=scenery;drawAt=0;
 }catch(e){arcLayers=null;arcFrames=null;console.warn('BMQuest art cache fallback',e)}
}
function backdrop(t,p){
 let d=distanceAt(t);
 if(arcLayers){
  const l=arcLayers[palettes.indexOf(p)];
  tileAcross(l.sky,d*.045);tileAcross(l.hill,d*.13);tileAcross(l.far,d*.28);tileAcross(l.near,d*.48);tileAcross(l.bush,d*.68,GROUND-33);tileAcross(l.ground,d,GROUND);
 }else{
  let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,p.top);grad.addColorStop(1,p.bottom);ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  ctx.fillStyle=p.light;ctx.beginPath();ctx.arc(W*.76,90,40,0,Math.PI*2);ctx.fill();mountainLayer(t,p.far,185,74,218,.10);mountainLayer(t,p.mid,228,66,166,.18);
  let off=(d*.35)%102;for(let i=-1;i<W/102+2;i++)drawTree(i*102-off,GROUND-2,.77+Math.abs(Math.sin(i*7.38))*.5,p);
  rect(0,GROUND,W,H-GROUND,p.ground===0?'#996050':'#73506b');rect(0,GROUND,W,6,'#a9e772')
 }
 const n=effectsLite?6:16;ctx.globalAlpha=.3;for(let i=0;i<n;i++){let x=((i*119-d*.05)%(W+100)+W+100)%(W+100)-30,y=55+(i*47)%219+Math.sin(t*1.6+i)*7;rect(x,y,i%6===0?3:2,i%6===0?3:2,i%3?'#fff3b7':'#b8ffeb')}ctx.globalAlpha=1;
 if(!effectsLite){ctx.globalAlpha=.16;for(let i=0;i<8;i++){let x=((i*123-d*.95)%(W+150)+W+150)%(W+150)-25;rect(x,GROUND+43+(i%3)*9,18+(i%4)*4,2,'#ffe0a4')}ctx.globalAlpha=1}
}
function drawGem(x,y,t,bonus){
 const frame=Math.floor(t*10)%5;
 if(arcFrames){if(bonus||!effectsLite)ctx.drawImage(arcFrames.halo,Math.round(x-20),Math.round(y-20));const pic=bonus?arcFrames.bonus[frame]:arcFrames.gem[frame];ctx.drawImage(pic,Math.round(x-pic.width/2),Math.round(y-pic.height/2))}
 else if(arcReady){let sz=bonus?33:24;ctx.drawImage(arc.gem,frame*15,0,15,13,Math.round(x-sz/2),Math.round(y-sz*.44),sz,sz*.88)}
 else if(ready)sprite(tiles,11,7,x-12,y-12,24);else rect(x-8,y-8,16,16,'#ffcf51');
 if(bonus){rect(x+12,y-16,2,8,'#fff9d2');rect(x+9,y-13,8,2,'#fff9d2')}
}
function drawPlayer(x,y,t){
 const airtime=y>5,sz=84;
 if(arcFrames){const pic=airtime?arcFrames.jump[vy>0?0:1]:arcFrames.run[Math.floor(t*14)%6];ctx.drawImage(pic,Math.round(x-pic.width/2),Math.round(GROUND-y-pic.height+1))}else if(arcReady){const pic=airtime?arc.foxJump:arc.foxRun,frame=airtime?(vy>0?0:1):Math.floor(t*14)%6;ctx.drawImage(pic,frame*33,0,33,32,Math.round(x-sz/2),Math.round(GROUND-y-sz*.96),sz,sz*.97)}
 else if(ready)sprite(characters,airtime?0:Math.floor(t*10)%2,0,x-PLAYER_SIZE/2,GROUND-y-PLAYER_SIZE,PLAYER_SIZE);
 else rect(x-20,GROUND-y-42,40,42,'#48d48c');
}
function draw(){
 const playing=mode==='playing'||mode==='pause'||mode==='done'||(mode==='book'&&pausedFrom!=='home');const t=playing?time:menuTime,p=playing?paletteAt(t):palettes[0];
 ctx.save();if(shake>0&&mode==='playing')ctx.translate(Math.sin(t*100)*shake*12,Math.cos(t*90)*shake*7);backdrop(t,p);
 if(playing){
 for(const c of coins){if(c.t<time-1)continue;let x=PX+offsetAt(c.t,time);if(x>W+30)break;if(!c.taken&&x>-30)drawGem(x,GROUND-c.y,t+c.t,c.bonus)}
 for(const ob of obstacles){let x=PX+offsetAt(ob.t,time);if(x<-55||x>W+55)continue;
 if(arcReady&&ob.kind!==1)drawImg(arc.crate,x-19,GROUND-38,38,38);else if(ready)sprite(tiles,ob.kind===1?7:6,ob.kind===1?0:1,x-20,GROUND-39,40);else rect(x-18,GROUND-35,36,35,'#9a634d');
 if(!ob.passed&&x>PX+45&&x<PX+160){let a=.5+.25*Math.sin(t*10);ctx.globalAlpha=a;rect(x-22,GROUND-3,44,3,'#ffca68');ctx.globalAlpha=1}
 }
 const finishX=PX+offsetAt(RUN_DURATION,time);if(finishX<W+45&&finishX>-70){rect(finishX,GROUND-166,8,166,'#f4e2b8');rect(finishX+8,GROUND-166,57,38,'#fff1b0');for(let j=0;j<3;j++)for(let k=0;k<4;k++)if((j+k)%2===0)rect(finishX+8+k*14,GROUND-166+j*12,14,12,'#2c566d')}
 }else for(let i=0;i<6;i++){let x=W*.49+i*64-(menuTime*21)%64,y=GROUND-35-Math.sin(i*.9)*33;drawGem(x,y,t+i,i===3)}
 let plX=playing?PX:Math.round(W*.74),plY=playing?playerY:Math.max(0,Math.sin(menuTime*2.5)*44);
 if(playing&&inFever()){for(let i=6;i>0;i--){ctx.globalAlpha=.12+i*.015;rect(plX-i*17,GROUND-plY-49+i*2,28,4,i%2?'#ffe584':'#b9ffd5')}ctx.globalAlpha=1;ctx.fillStyle='#ffd04f25';ctx.beginPath();ctx.arc(plX,GROUND-plY-28,42+Math.sin(t*12)*3,0,Math.PI*2);ctx.fill()}
 ctx.globalAlpha=flash>0&&Math.floor(flash*20)%2===0?.45:1;ctx.fillStyle='#15293752';ctx.beginPath();ctx.ellipse(plX,GROUND+1,24,5,0,0,Math.PI*2);ctx.fill();drawPlayer(plX,plY,t);ctx.globalAlpha=1;
 if(playing&&time>14){let n=effectsLite?(inFever()?7:3):(inFever()?18:7);for(let i=0;i<n;i++){let x=((i*93-distanceAt(t)*1.5)%(W+80)+W+80)%(W+80)-40,y=44+(i*53)%224;ctx.globalAlpha=inFever()?.35:.13;rect(x,y,14+(i%3)*13,2,'#fff6c2')}ctx.globalAlpha=1}
 for(const part of particles){ctx.globalAlpha=Math.min(1,part.life*2);rect(part.x,part.y,4,4,part.color)}ctx.globalAlpha=1;
 for(const f of floats){ctx.globalAlpha=Math.min(1,f.life*2);ctx.font='900 15px system-ui';ctx.textAlign='center';ctx.lineWidth=4;ctx.strokeStyle='#142738';ctx.strokeText(f.txt,f.x,f.y);ctx.fillStyle=f.color;ctx.fillText(f.txt,f.x,f.y)}ctx.globalAlpha=1;ctx.restore();
}
function frame(now){
 let elapsed=last?Math.max(0,now-last):16.67,dt=Math.min(.25,elapsed/1000);last=now;
 if(mode==='playing'){while(dt>0&&mode==='playing'){const step=Math.min(dt,1/60);update(step);dt-=step}if(mode==='playing')updateHud(false)}
 else if(mode==='home')menuTime+=dt;
 const active=mode==='home'||mode==='playing';
 if(mode==='playing'&&elapsed<500){frameTotal+=elapsed;frameSamples++}
 if(mode==='playing'&&!adaptiveDownshift&&now-lastQualityCheck>2000&&frameSamples>=35){
  const avg=frameTotal/frameSamples;lastQualityCheck=now;
  if(avg>31){effectsLite=true;renderScale=.8;adaptiveDownshift=true;resize()}
 }
 const interval=mode==='home'?1000/30:adaptiveDownshift?1000/30-2:0;
 if(previousMode!==mode||drawAt===0||(active&&now-drawAt>=interval)){
  const begin=performance.now();draw();renderCost+=performance.now()-begin;renderCount++;drawAt=now;previousMode=mode;
 }
 if(now-telemetryAt>1000){
  if(frameSamples>0)canvas.dataset.fps=String(Math.round(1000/(frameTotal/frameSamples)));
  canvas.dataset.drawMs=renderCount?String((renderCost/renderCount).toFixed(2)):'0';
  canvas.dataset.quality=adaptiveDownshift?'smooth':effectsLite?'mobile':'high';
  if(frameSamples>=35||now-lastQualityCheck>2000){frameTotal=0;frameSamples=0}
  renderCount=0;renderCost=0;telemetryAt=now;
 }
 requestAnimationFrame(frame)
}
setMode('home');requestAnimationFrame(frame);
