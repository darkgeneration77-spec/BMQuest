'use strict';
const $=s=>document.getElementById(s), W=1200,H=630;
const range=(start,end)=>Array.from({length:end-start},(_,i)=>i+start);
const shuffle=(items)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const batches=(words)=>Array.from({length:words.length/4},(_,i)=>words.slice(i*4,i*4+4));
const SEAL_SIZE=4, BOSS_PHASES=4;
const LEVELS=[
 {name:'翠影森林',english:'Whisperwood',icon:'🌿',theme:0,len:2860,words:range(0,16),desc:'16 词 · 词义辨认',grounds:[[0,730],[820,970],[1880,980]],platforms:[[385,414,150],[640,365,100],[1160,398,170],[1510,400,160],[2030,380,180],[2400,405,145]],gates:[240,1050,1660,2320],enemies:[470,1410,2460],gems:[210,315,448,510,690,910,1230,1300,1590,1710,1960,2100,2470,2630]},
 {name:'幽光矿洞',english:'Crystal Depths',icon:'💎',theme:1,len:3030,words:range(16,32),desc:'16 词 · 语境填词',grounds:[[0,580],[690,610],[1410,530],[2050,980]],platforms:[[280,390,180],[530,390,120],[760,350,140],[1185,384,145],[1400,344,155],[1880,385,145],[2170,350,180],[2600,410,170]],gates:[240,1080,1730,2350],enemies:[420,845,1620,2150,2770],gems:[150,350,555,740,875,950,1190,1480,1660,1850,2100,2260,2675,2900]},
 {name:'暮色古堡',english:'The Stone Citadel',icon:'🐉',theme:2,len:2060,words:range(32,48),desc:'16 词 · 成语及巨龙挑战',grounds:[[0,2060]],platforms:[[380,410,180],[720,390,150],[1040,390,180],[1810,390,150]],gates:[],enemies:[470,850],gems:[180,320,450,700,810,1060,1230],boss:1640}
];
LEVELS.forEach(l=>l.batches=batches(l.words));
const THEMES=[
 {sky1:0x122d43,sky2:0x517b75,far:0x254b56,mid:0x204d48,near:0x153e39,soil:0x203f38,stone:0x365d43,top:0x75ab56,edge:0xd6d77c,glow:0x91f1b0,trail:0xfbe4a1},
 {sky1:0x151735,sky2:0x324b65,far:0x2d3458,mid:0x333a5c,near:0x212c46,soil:0x242e49,stone:0x465475,top:0x7886af,edge:0xb1bce6,glow:0x9aefff,trail:0x8fe1ff},
 {sky1:0x241e37,sky2:0x845852,far:0x514052,mid:0x44364c,near:0x352a43,soil:0x302b3c,stone:0x544051,top:0x907474,edge:0xc4a89b,glow:0xffcc83,trail:0xffdd98}
];
let saved={cleared:[],total:0,learned:{},scores:{}}, audioOn=true, soundCtx, game, sceneRef, currentLevel=0, mode='home';
try{let data=JSON.parse(localStorage.getItem('lexiquest-bm-6-u1-v2')||'null');if(data&&Array.isArray(data.cleared))saved={...saved,...data};audioOn=localStorage.getItem('lexiquest-bm-mute')!=='1'}catch(e){}
const touch={left:false,right:false,jump:false,attack:false,interact:false};
const held={};window.addEventListener('keydown',e=>{
 if(e.target?.tagName==='INPUT')return;
 if(['ArrowLeft','ArrowRight','ArrowUp',' ','Space','KeyW','KeyA','KeyD','KeyJ','KeyE','Escape'].includes(e.code)||['ArrowLeft','ArrowRight','ArrowUp'].includes(e.key))e.preventDefault();
 held[e.code]=true;
 if(e.repeat)return;
 if(e.code==='Escape'){if(mode==='playing')pauseGame();else if(mode==='pause')closeModal();return}
 if(mode==='quiz'&&['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3'].includes(e.code)){const n=Number(e.code.slice(-1))-1;document.querySelectorAll('.options button')[n]?.click()}
});
window.addEventListener('keyup',e=>{held[e.code]=false});
window.addEventListener('blur',()=>{Object.keys(held).forEach(k=>held[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);document.querySelectorAll('.touch button').forEach(b=>b.classList.remove('active'));if(mode==='playing')pauseGame()});
document.querySelectorAll('[data-key]').forEach(b=>{
 const key=b.dataset.key;const release=e=>{touch[key]=false;b.classList.remove('active');e.preventDefault()};
 b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);touch[key]=true;b.classList.add('active');initAudio()});
 b.addEventListener('pointerup',release);b.addEventListener('pointercancel',release);b.addEventListener('lostpointercapture',release);
});
function initAudio(){if(!audioOn)return;try{soundCtx??=new(window.AudioContext||window.webkitAudioContext)();if(soundCtx.state==='suspended')soundCtx.resume()}catch(e){}}
function tone(freq=440,dt=.1,type='triangle',vol=.06,delay=0){if(!audioOn||!soundCtx)return;try{const t=soundCtx.currentTime+delay,o=soundCtx.createOscillator(),a=soundCtx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.001,t+dt);o.connect(a).connect(soundCtx.destination);o.start(t);o.stop(t+dt)}catch(e){}}
function sparkle(){tone(660,.10);tone(990,.15,'sine',.05,.07)}
function successSound(){[523,659,784,1046].forEach((n,i)=>tone(n,.25,'triangle',.06,i*.075))}
function setMode(m){mode=m;document.body.dataset.mode=m; if(sceneRef?.physics?.world){if(m==='playing')sceneRef.physics.resume();else sceneRef.physics.pause()}}
function resetInputs(){Object.keys(held).forEach(k=>held[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);document.querySelectorAll('.touch button').forEach(b=>b.classList.remove('active'))}
function showModal(html,m){resetInputs();$('home').hidden=true;$('modalPanel').innerHTML=html;$('modal').hidden=false;setMode(m)}
function closeModal(){resetInputs();$('modal').hidden=true;setMode('playing')}
function openMap(){
 let wasPlaying=mode==='playing'||mode==='pause';
 showModal('<div class="eyebrow">WORLD MAP</div><h2>选择冒险关卡</h2><p>Unit 1 共 48 个重点词汇。先完成森林，再挑战矿洞与古堡，或直接选择关卡复习。</p><div class="level-row">'+LEVELS.map((l,i)=>'<button class="level-card" data-level="'+i+'"><span>'+l.icon+'</span><b>'+l.name+(saved.cleared.includes(i)?' ✓':'')+'</b><small>'+l.desc+'</small><span class="card-status">'+(saved.cleared.includes(i)?'已完成 · 重玩':'进入冒险')+'</span></button>').join('')+'</div><button class="next" id="mapBack">'+(wasPlaying?'返回游戏':'回到标题')+'</button>','map');
 document.querySelectorAll('[data-level]').forEach(b=>b.onclick=()=>startLevel(+b.dataset.level));
 $('mapBack').onclick=()=>{if(wasPlaying)closeModal();else{$('modal').hidden=true;$('home').hidden=false;$('hud').hidden=true;$('mission').hidden=true;setMode('home')}};
}
function pauseGame(){if(mode!=='playing')return;showModal('<div class="eyebrow">PAUSED</div><h2>冒险暂停</h2><p>准备好，再继续探索。</p><div class="start-actions"><button class="gold" id="resume">继续冒险</button><button id="restart">重玩关卡</button><button id="pauseMap">世界地图</button><button id="pauseBook">词汇图鉴</button></div>','pause');$('resume').onclick=closeModal;$('restart').onclick=()=>startLevel(currentLevel);$('pauseMap').onclick=openMap;$('pauseBook').onclick=()=>glossary('pause')}
function startLevel(i){initAudio();currentLevel=i;resetInputs();$('home').hidden=true;$('modal').hidden=true;$('hud').hidden=false;$('mission').hidden=false;mode='playing';document.body.dataset.mode='playing';if(sceneRef)sceneRef.scene.restart({level:i});else game.scene.start('Adventure',{level:i});}
function tutorial(){
 showModal('<div class="eyebrow">CARA BERMAIN</div><h2>冒险指南</h2><p>完成三张地图，收集 Unit 1 的 48 个词汇。</p><div class="tutorial-steps"><div><span class="step-icon">🏃</span><b>1 · 探索</b><span>向右移动；跳过裂谷，攻击怪物。</span></div><div><span class="step-icon">💎</span><b>2 · 解开封印</b><span>走近词汇石碑，挑战自动出现。答对 4 词开路，答错可重试。</span></div><div><span class="step-icon">🐉</span><b>3 · 挑战巨龙</b><span>解除护盾后按攻击，最后进入出口。</span></div></div><div class="start-actions"><button class="gold" id="tutorialStart">出发！</button><button id="tutorialBack">返回</button></div>','tutorial');
 $('tutorialStart').onclick=()=>startLevel(0);
 $('tutorialBack').onclick=()=>{$('modal').hidden=true;$('home').hidden=false;setMode('home')};
}
$('startBtn').onclick=tutorial;$('homeMap').onclick=openMap;$('bookBtn').onclick=()=>{if(mode!=='quiz'&&mode!=='book')glossary(mode)};$('mapBtn').onclick=()=>{if(mode!=='quiz'&&mode!=='map'&&mode!=='book')openMap()};$('pauseBtn').onclick=()=>{if(mode==='playing')pauseGame();else if(mode==='pause')closeModal()};
function updateSoundButton(){$('muteBtn').textContent=audioOn?'♪ 音效':'♪ 静音'}updateSoundButton();$('muteBtn').onclick=()=>{audioOn=!audioOn;try{localStorage.setItem('lexiquest-bm-mute',audioOn?'0':'1')}catch(e){}updateSoundButton();initAudio();tone(660,.14)};

function speakMalay(word){
  if(!('speechSynthesis' in window)){return false}
  const voice=speechSynthesis.getVoices().find(v=>/^ms([-_]|$)/i.test(v.lang));
  if(!voice)return false; speechSynthesis.cancel();const msg=new SpeechSynthesisUtterance(word);msg.lang='ms-MY';msg.voice=voice;msg.rate=.86;speechSynthesis.speak(msg);return true;
}
function quiz(ids,onPass){
 const s=sceneRef, order=shuffle(ids);let step=0;
 function render(){
  const q=WORDS[order[step]],context=s.idx===1||(s.idx===2&&step%2===1);
  const choices=context?shuffle([q.word,q.wrong1,q.wrong2]):shuffle([q.meaning,...(MEANING_WRONGS[q.id]||shuffle(WORDS.filter(w=>w.id!==q.id&&w.meaning!==q.meaning)).slice(0,2).map(w=>w.meaning))]);
  const answer=context?q.word:q.meaning;
  let answered=false,attempt=0;
  s.questionsAttempted++;
  const question=context?q.cloze:q.word;
  showModal('<div class="eyebrow">BATU KATA · 课本第 '+q.page+' 页</div><div class="quiz-progress">词汇 '+(step+1)+'/'+order.length+'<span class="seal-steps">'+order.map((_,i)=>'<i class="'+(i<=step?'filled':'')+'"></i>').join('')+'</span><span id="quizCount">'+s.mastered+'/'+s.level.words.length+' 词</span></div><h2 class="quiz-title">'+(context?'Pilih perkataan yang tepat.':'Pilih maksud yang betul.')+'</h2><p>'+ (context?'选出最符合句子语境的词语。':'选择这个马来文词语正确的华语意思。')+'</p><div class="word '+(context?'context-word':'')+'">'+question+'</div>'+(!context?'<button class="listen" id="listen">♫ 朗读词语</button>':'')+'<div class="options">'+choices.map((c,i)=>'<button data-answer="'+i+'">'+ '<span class="num">'+(i+1)+'</span><span>'+c+'</span></button>').join('')+'</div><div id="feedback" class="feedback" aria-live="polite"></div><button class="gold next" id="continue" hidden>'+ (step===order.length-1?'解锁封印':'下一词')+'</button>','quiz');
  if($('listen'))$('listen').onclick=()=>{if(!speakMalay(q.word))$('feedback').textContent='此设备未提供马来语语音，仍可完成词汇挑战。'};
  document.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>{
    if(answered)return;const n=+b.dataset.answer;attempt++;
    if(choices[n]===answer){answered=true;if(attempt===1)s.firstCorrect++;
      s.mastered++;s.learnedWords.add(q.id);s.refreshHud();$('quizCount').textContent=s.mastered+'/'+s.level.words.length+' 词';
      b.classList.add('good');document.querySelectorAll('[data-answer]').forEach(x=>x.disabled=true);
      $('feedback').innerHTML='<strong>Betul! '+q.word+' = '+q.meaning+'</strong><br><span>'+q.cloze.replace('___',q.cloze.startsWith('___')?q.word[0].toUpperCase()+q.word.slice(1):q.word)+'</span><br><span>'+q.translation+'</span>';
      $('continue').hidden=false;successSound();
    }else{s.errors++;s.missed.add(q.id);b.classList.add('bad');b.disabled=true;
      $('feedback').textContent='Cuba lagi! 提示：'+(context?q.translation:q.word+' 的意思是「'+q.meaning+'」')+'。';tone(155,.23,'sine',.1)}
  });
  $('continue').onclick=()=>{if(!answered)return;step++;if(step<order.length)render();else{onPass();closeModal()}};
 }
 render();
}
function glossary(returnMode=mode){
 const seen=Object.keys(saved.learned||{}).length;
 let canReturn=returnMode==='playing'||returnMode==='pause';
 showModal('<div class="eyebrow">KOSA KATA · BUKU TEKS UNIT 1</div><h2>词汇图鉴</h2><p>48 个课本重点词汇及成语 · 本机通关记录 '+seen+'/48</p><input id="wordSearch" class="word-search" type="search" placeholder="搜索马来文或华语词义" aria-label="搜索词汇"><div class="wordbook" id="wordbook"></div><button class="gold next" id="wordbookBack">'+(canReturn?'返回冒险':'世界地图')+'</button>','book');
 function renderWords(){
  const term=$('wordSearch').value.trim().toLowerCase();
  const data=WORDS.filter(w=>w.word.toLowerCase().includes(term)||w.meaning.includes(term));
  $('wordbook').innerHTML=data.length?data.map(w=>'<article><div><b>'+w.word+'</b><span>'+w.meaning+'</span><small>课本 p. '+w.page+'</small></div><button data-say="'+w.id+'" aria-label="朗读 '+w.word+'">♫</button></article>').join(''):'<p>没有找到词汇。</p>';
  document.querySelectorAll('[data-say]').forEach(b=>b.onclick=()=>{if(!speakMalay(WORDS[+b.dataset.say].word)){b.textContent='无语音';b.disabled=true}});
 }
 $('wordSearch').oninput=renderWords;renderWords();
 $('wordbookBack').onclick=()=>canReturn?closeModal():openMap();
}
function results(s){
 const i=s.idx;const final=i===2; if(!saved.cleared.includes(i))saved.cleared.push(i);saved.total+=s.gems;
 s.learnedWords.forEach(id=>{saved.learned[id]=true});saved.scores[i]={firstCorrect:s.firstCorrect,total:s.questionsAttempted};
 try{localStorage.setItem('lexiquest-bm-6-u1-v2',JSON.stringify(saved))}catch(e){}
 successSound();
 const accuracy=s.questionsAttempted?Math.round(s.firstCorrect/Math.max(1,s.questionsAttempted)*100):100;
 showModal('<div class="eyebrow">'+(final?'QUEST COMPLETE':'LEVEL CLEARED')+'</div><h2>'+ (final?'巨龙封印解除！':'关卡完成！')+'</h2><p>'+s.level.name+' · '+(final?'你成功解开古堡的词汇封印。':'你已打开全部词汇机关。')+'</p><div class="result-stars" aria-label="表现星级 '+(accuracy>=90?3:accuracy>=70?2:1)+' 星">'+[0,1,2].map((_,n)=>'<i class="'+(n<(accuracy>=90?3:accuracy>=70?2:1)?'':'off')+'"></i>').join('')+'</div><div class="result-stats"><div><b>◆ '+s.gems+'</b><small>水晶</small></div><div><b>✦ '+s.mastered+'/'+s.level.words.length+'</b><small>完成词汇</small></div><div><b>'+accuracy+'%</b><small>首次作答正确率</small></div></div><div class="miss-review">'+(s.missed.size?'需要复习：'+[...s.missed].map(id=>WORDS[id].word+'（'+WORDS[id].meaning+'）').join('、'):'本关首次作答全部正确！')+'</div><div class="start-actions">'+(final?'<button class="gold" id="winMap">世界地图</button>':'<button class="gold" id="nextLevel">下一关</button>')+'<button id="replay">重玩本关</button></div>','complete');
 $('replay').onclick=()=>startLevel(i);if(final)$('winMap').onclick=openMap;else $('nextLevel').onclick=()=>startLevel(i+1);
}
function fail(s){tone(120,.4,'triangle',.13);showModal('<div class="eyebrow">TRY AGAIN</div><h2>冒险暂告一段落</h2><p>生命耗尽。你可以重新挑战，记住跳跃和攻击的时机，靠近石碑自动答题。</p><div class="start-actions"><button class="gold" id="retry">再试一次</button><button id="failMap">世界地图</button></div>','fail');$('retry').onclick=()=>startLevel(s.idx);$('failMap').onclick=openMap}

class Adventure extends Phaser.Scene {
 constructor(){super('Adventure')}
 init(data){this.idx=data.level??0;this.level=LEVELS[this.idx];this.theme=THEMES[this.level.theme];this.hp=3;this.gems=0;this.mastered=0;this.errors=0;this.questionsAttempted=0;this.firstCorrect=0;this.missed=new Set();this.learnedWords=new Set();this.checkpoint=100;this.invuln=0;this.lastAttack=-500;this.facing=1;this.lastInteract=false;this.lastJump=false;this.bossPhase=0;this.bossShield=true;this.bossDead=false;this.gateObjects=[];this.enemyObjects=[];this.projectiles=[];this.coinObjects=[];this.fx=[];this.lastBossShot=0;this.lastHint='';this.endShown=false;}
 create(){
  sceneRef=this;this.physics.world.setBounds(0,-100,this.level.len,1000);this.cameras.main.setBounds(0,0,this.level.len,H);this.drawBackground();this.makeTextures();
  this.solids=this.physics.add.staticGroup();this.blocks=this.physics.add.staticGroup();this.collectibles=this.physics.add.staticGroup();
  this.level.grounds.forEach(([x,w])=>this.platform(x,510,w,120,true));this.level.platforms.forEach(([x,y,w])=>this.platform(x,y,w,22,false));
  this.player=this.physics.add.sprite(100,465,'hero0').setScale(2.0).setDepth(12);
  this.player.body.setSize(21,34).setOffset(6,4);this.player.setCollideWorldBounds(false);this.player.body.setGravityY(900);
  this.physics.add.collider(this.player,this.solids);this.physics.add.collider(this.player,this.blocks);
  this.cameras.main.startFollow(this.player,true,.10,.1, -180,0);this.cameras.main.setDeadzone(120,630);
  this.level.gems.forEach((x,i)=>this.addGem(x, (i%4===2&& this.level.platforms.find(p=>Math.abs(x-(p[0]+p[2]/2))<p[2]/2))? this.level.platforms.find(p=>Math.abs(x-(p[0]+p[2]/2))<p[2]/2)[1]-38:470));
  this.level.gates.forEach((x,i)=>this.addGate(x,i));this.level.enemies.forEach((x,i)=>this.addEnemy(x,i));
  if(this.level.boss)this.addBoss();
  this.portal=this.add.container(this.level.len-95,465).setDepth(8);this.portal.add(this.add.rectangle(0,-40,85,155,0x182d35).setStrokeStyle(7,0x8cb1a3));this.portalRing=this.add.ellipse(0,-40,59,123,this.theme.glow,.17).setStrokeStyle(2,this.theme.glow);this.portal.add(this.portalRing);this.portal.add(this.add.text(0,-127,'EXIT',{fontFamily:'monospace',fontSize:'15px',color:'#e6e6bf',fontStyle:'bold'}).setOrigin(.5));this.tweens.add({targets:this.portalRing,alpha:.4,duration:1100,yoyo:true,repeat:-1});
  this.particles=this.add.particles(0,0,'spark',{lifespan:500,speed:{min:40,max:170},scale:{start:1,end:0},gravityY:130,emitting:false}).setDepth(20);
  this.sword=this.add.graphics().setDepth(18).setVisible(false);
  this.playerLight=this.add.circle(100,470,30,0xfff0af,.08).setDepth(11);
  this.label=this.add.text(100,408,'',{fontSize:'17px',fontFamily:'Arial, sans-serif',fontStyle:'bold',color:'#fcf0c7',backgroundColor:'#0a202b',padding:{x:7,y:5}}).setOrigin(.5).setDepth(21).setVisible(false);
  this.refreshHud();this.hint(this.level.boss?'寻找石像巨龙，解开四道词汇封印。':'向右探索，收集水晶，靠近石碑，词汇挑战会自动开始。');
  if(mode!=='playing')this.physics.pause();else this.physics.resume();
 }
 drawBackground(){
  const t=this.theme,idx=this.idx,rand=Phaser.Math.RND;
  const g=this.add.graphics().setScrollFactor(0).setDepth(-20);
  g.fillGradientStyle(t.sky1,t.sky1,t.sky2,t.sky2,1);g.fillRect(0,0,W,H);
  if(idx!==1){const moon=idx===0?{x:922,y:110,r:50}:{x:972,y:95,r:55};for(let n=5;n>0;n--){g.fillStyle(idx===0?0xffefd4:0xffb776,.045);g.fillCircle(moon.x,moon.y,moon.r+n*15)}g.fillStyle(idx===0?0xffedc5:0xffc798,.95);g.fillCircle(moon.x,moon.y,moon.r);}
  for(let i=0;i<70;i++){let x=rand.between(0,W),y=rand.between(28,330);g.fillStyle(idx===1?0x98c9f5:0xffe9c4,rand.realInRange(.13,.55));g.fillRect(x,y,rand.between(1,3),rand.between(1,3))}
  for(let layer=0;layer<3;layer++){
   let p=this.add.graphics().setScrollFactor(.10+layer*.16).setDepth(-19+layer),color=[t.far,t.mid,t.near][layer];const step=layer===0?180:110;
   p.fillStyle(color);p.beginPath();p.moveTo(-100,H);
   for(let x=-100;x< W+this.level.len*.46+200;x+=step){let y=idx===1?250+Math.sin(x*.011+layer)*60+layer*50:250+layer*57+Math.sin(x*.007+layer*2)*55+rand.between(-35,24);p.lineTo(x,y)}
   p.lineTo(W+this.level.len*.46+400,H);p.closePath();p.fillPath();
   if(idx===0){for(let x=-60;x<W+this.level.len*.47;x+=rand.between(70,155)){let y=H-70,ht=rand.between(130,300)+layer*20,ww=rand.between(40,95);p.fillStyle(color);p.fillRect(x-ww*.09,y-ht*.8,ww*.18,ht);for(let j=0;j<4;j++){let dy=y-ht+j*ht*.17;p.fillTriangle(x,dy-30,x-ww*(.38+j*.13),dy+ht*.31,x+ww*(.38+j*.13),dy+ht*.31)}}}
   if(idx===1){p.fillStyle(color);for(let x=0;x<W+this.level.len*.47;x+=rand.between(85,160)){p.fillTriangle(x-35,0,x+46,0,x,rand.between(65,220)+layer*22);p.fillTriangle(x-42,H,x+43,H,x,rand.between(220,420))}}
   if(idx===2){p.fillStyle(color);for(let x=0;x<W+this.level.len*.47;x+=rand.between(145,245)){let y=rand.between(120,290)+layer*38;p.fillRect(x,y,100,H-y);p.fillTriangle(x-12,y,x+50,y-75,x+112,y);p.fillRect(x+40,y+50,16,45);p.fillStyle(0xffbd78,.2);p.fillRect(x+40,y+50,16,35);p.fillStyle(color)}}
  }
  const haze=this.add.graphics().setScrollFactor(0).setDepth(-10);for(let j=0;j<6;j++){haze.fillStyle(this.theme.glow,.017);haze.fillEllipse(200+j*200,340+j%2*30,400,150)}
  for(let i=0;i<24;i++){const x=rand.between(0,W),y=rand.between(80,500),p=this.add.circle(x,y,rand.between(1,3),t.glow,rand.realInRange(.25,.65)).setScrollFactor(0).setDepth(-5);this.tweens.add({targets:p,y:y-rand.between(12,55),alpha:.03,duration:rand.between(1800,4500),yoyo:true,repeat:-1,delay:rand.between(0,2500)})}
 }
 makeTextures(){
   if(this.textures.exists('hero0'))return;
   const g=this.make.graphics({x:0,y:0,add:false});
   const r=(x,y,w,h,c)=>{g.fillStyle(c);g.fillRect(x,y,w,h)};
   for(let frame=0;frame<4;frame++){
    g.clear();let dark=0x152b35,hood=0x4f8b76,light=0xa3d9ad,skin=0xf1c28d;
    // outlines, hood, face, scarf and boots
    r(9,2,15,2,dark);r(6,4,21,15,dark);r(5,8,23,10,dark);r(7,5,18,12,hood);r(9,4,13,3,light);r(13,8,12,9,skin);r(11,9,3,7,0x35765f);r(20,10,2,3,dark);r(24,10,2,3,dark);r(17,16,8,2,0xe0a17a);r(8,17,18,3,dark);
    r(9,18,16,4,0xf2ba5b);r(6,19,7,4,0xf6d78a);r(frame%2?1:3,21,8,3,0xe5a64e);r(9,22,16,11,dark);r(11,23,12,8,0x478b76);r(13,24,4,6,0x8fc49d);r(23,22,5,9,0x8c5f49);r(24,26,5,4,skin);r(8,31,17,3,0xe0b65d);r(15,31,4,3,0xf5e4a7);
    if(frame===1){r(9,34,6,5,dark);r(20,33,7,5,dark);r(8,38,8,2,0x976958);r(21,37,8,2,0x976958)}else if(frame===2){r(11,34,6,4,dark);r(17,35,7,5,dark);r(10,38,8,2,0x976958);r(17,39,10,1,0x976958)}else{r(10,34,6,5,dark);r(19,34,6,5,dark);r(8,38,8,2,0x976958);r(19,38,9,2,0x976958)}
    if(frame===3){r(26,21,4,3,0xf5d08b);r(27,5,3,17,0xe0f8e4);r(28,4,3,14,0x8caeb3)}
    g.generateTexture('hero'+frame,34,42);
   }
   for(let i=0;i<2;i++){g.clear();r(5,9,24,16,0x142e37);r(9,5,16,3,0x142e37);r(7,8,20,16,i?0x91b257:0x718c4f);r(12,6,10,3,0xb8d176);r(10,13,4,4,0xffdb83);r(21,13,4,4,0xffdb83);r(11,14,2,2,0x212b2e);r(22,14,2,2,0x212b2e);r(13,20,10,2,0x30473a);r(4,23,10,3,0x142e37);r(21,23,9,3,0x142e37);r(5,8,5,5,0xa0c36d);r(21,6,5,5,0xa0c36d);g.generateTexture('slime'+i,34,28)}
   for(let i=0;i<2;i++){g.clear();r(12,8,12,13,0x24283f);r(14,11,8,9,0x7e74a9);r(14,12,2,2,0xe4b3ff);r(20,12,2,2,0xe4b3ff);r(9,i?4:15,6,8,0x686a98);r(2,i?6:17,9,5,0x383e68);r(23,i?4:15,6,8,0x686a98);r(28,i?6:17,8,5,0x383e68);g.generateTexture('bat'+i,38,28)}
   g.clear();g.fillStyle(0xffe1a0);g.fillPoints([{x:10,y:0},{x:20,y:10},{x:10,y:24},{x:0,y:10}],true);g.fillStyle(0xf6a54e);g.fillPoints([{x:10,y:4},{x:18,y:10},{x:10,y:21},{x:5,y:10}],true);r(8,4,3,7,0xfff8cf);g.generateTexture('gem',20,24);
   g.clear();g.fillStyle(0xfff0a7);g.fillCircle(4,4,4);g.generateTexture('spark',8,8);
   g.clear();r(17,13,49,67,0x252c3a);r(9,24,65,40,0x594b63);r(18,15,46,49,0x88727e);r(20,10,11,10,0xac8f8c);r(51,10,10,10,0xac8f8c);r(22,24,38,25,0x4a3e52);r(24,27,10,8,0xffbc72);r(48,27,10,8,0xffbc72);r(26,29,4,5,0xfff5ba);r(50,29,4,5,0xfff5ba);r(31,42,24,5,0xbf9c88);r(12,7,8,16,0xaea0a3);r(63,7,8,16,0xaea0a3);r(6,51,19,23,0x766273);r(57,51,19,23,0x766273);r(13,70,19,9,0x3a3749);r(51,70,19,9,0x3a3749);
   g.fillStyle(0x665568);g.fillTriangle(14,36,0,18,0,56);g.fillTriangle(68,36,84,18,84,56);g.fillStyle(0xffbf77);g.fillCircle(42,57,7);g.fillStyle(0xffe6a2);g.fillCircle(42,57,3);g.generateTexture('boss',84,82);g.destroy();
 }
 platform(x,y,w,h,ground){
  const t=this.theme;let body=this.add.rectangle(x+w/2,y+h/2,w,h,t.soil).setDepth(1);this.solids.add(body);body.body.updateFromGameObject();
  let g=this.add.graphics().setDepth(2);g.fillStyle(t.stone);g.fillRect(x,y,w,Math.min(h,25));g.fillStyle(t.top);g.fillRect(x,y,w,10);g.fillStyle(t.edge);g.fillRect(x,y,w,3);g.fillStyle(t.soil);g.fillRect(x,y+25,w,Math.max(0,h-25));
  g.lineStyle(1,t.edge,.15);
  for(let xx=x+5;xx<x+w-8;xx+=28){const offset=(xx%67)/4;g.lineBetween(xx,y+12,xx+16,y+11+offset);if(ground){g.lineBetween(xx,y+38,xx+17,y+43+offset);g.lineBetween(xx+15,y+72,xx+26,y+67)}}
  if(ground){for(let xx=x+21;xx<x+w-15;xx+=47){if(this.idx===0){g.fillStyle(0x497d4d);g.fillTriangle(xx-8,y,xx-4,y-17,xx+1,y);g.fillTriangle(xx,y,xx+9,y-12,xx+10,y);if(xx%3===0){g.fillStyle(0xf1cca0);g.fillCircle(xx-4,y-13,2)}}else if(this.idx===1){if(xx%5===0){g.fillStyle(0x4bb294);g.fillTriangle(xx-8,y,xx,y-22,xx+11,y);g.fillStyle(0x88e0c8);g.fillTriangle(xx,y-22,xx+3,y-7,xx+11,y)}}else{g.fillStyle(0xb3805d);g.fillRect(xx,y-5,4,5)}}}
 }
 addGem(x,y){const c=this.collectibles.create(x,y,'gem').setDepth(6).setScale(.88);c.refreshBody();this.coinObjects.push(c);const glow=this.add.circle(x,y,15,0xffe49a,.12).setDepth(5);c.glow=glow;this.tweens.add({targets:[c,glow],y:y-9,duration:850+(x%280),yoyo:true,repeat:-1,ease:'Sine.inOut'});this.physics.add.overlap(this.player,c,()=>{if(!c.active)return;let pos={x:c.x,y:c.y};this.tweens.killTweensOf([c,glow]);c.destroy();glow.destroy();this.gems++;this.particles?.explode(9,pos.x,pos.y);sparkle();this.refreshHud()});}
 addGate(x,i){
  const t=this.theme,container=this.add.container(x,510).setDepth(9);let glow=this.add.rectangle(0,-196,26,392,t.glow,.13);let shaft=this.add.rectangle(0,-196,12,392,t.stone).setStrokeStyle(2,t.glow,.65);let rune=this.add.rectangle(-43,-48,54,85,t.stone).setStrokeStyle(3,t.edge);let gem=this.add.text(-43,-60,'✦',{fontSize:'38px',color:'#fce4a1'}).setOrigin(.5);let words=this.add.text(-43,-21,'BATU KATA',{fontFamily:'monospace',fontSize:'10px',color:'#ebf3cf'}).setOrigin(.5);container.add([glow,shaft,rune,gem,words]);rune.setInteractive({useHandCursor:true});rune.on('pointerdown',()=>{if(mode==='playing'&&!this.gateObjects[i].open&&Math.abs(this.player.x-x)<150)quiz(this.level.batches[i],()=>this.openGate(this.gateObjects[i]))});let block=this.add.rectangle(x,310,18,400,0x000000,0);this.blocks.add(block);block.body.updateFromGameObject();this.gateObjects.push({x,i,container,block,glow,shaft,gem,open:false});this.tweens.add({targets:glow,alpha:.35,duration:900,yoyo:true,repeat:-1});
 }
 addEnemy(x,i){const bat=this.idx===1&&i%2===1;let e=this.physics.add.sprite(x,bat?420:480,bat?'bat0':'slime0').setScale(bat?1.7:1.9).setDepth(10);e.body.setAllowGravity(false);e.body.setSize(bat?29:26,bat?22:22);e.baseX=x;e.baseY=e.y;e.bat=bat;e.dir=i%2===0?1:-1;e.life=1;e.activeEnemy=true;e.setImmovable(true);this.enemyObjects.push(e);this.physics.add.overlap(this.player,e,()=>{if(e.activeEnemy)this.hurt(e.x)});}
 addBoss(){let x=this.level.boss;this.boss=this.physics.add.sprite(x,421,'boss').setScale(2.15).setDepth(10);this.boss.body.setAllowGravity(false);this.boss.body.setImmovable(true);this.boss.body.setSize(72,73).setOffset(6,8);this.bossBarrier=this.add.circle(x,420,100,this.theme.glow,.09).setStrokeStyle(4,this.theme.glow,.65).setDepth(13);this.tweens.add({targets:this.bossBarrier,alpha:.45,duration:800,yoyo:true,repeat:-1});this.bossLabel=this.add.text(x,289,'石像巨龙   ♥ ♥ ♥ ♥',{fontFamily:'Arial',fontSize:'20px',fontStyle:'bold',color:'#ffd28d',backgroundColor:'#162633',padding:{x:9,y:7}}).setOrigin(.5).setDepth(14);this.physics.add.overlap(this.player,this.boss,()=>{if(!this.bossDead&&!this.bossShield)this.hurt(this.boss.x)});}
 hint(s){if(s!==this.lastHint){this.lastHint=s;$('mission').textContent=s}}
 refreshHud(){if(!this.player)return;$('hp').textContent='♥'.repeat(this.hp)+'♡'.repeat(3-this.hp);$('levelName').textContent=this.level.name;$('coins').textContent=this.gems;$('mastery').textContent=this.mastered+'/'+this.level.words.length;$('sealCount').textContent=Math.floor(this.mastered/4)+' / 4 封印';$('progress').style.width=Math.round(100*this.mastered/this.level.words.length)+'%';}
 openGate(g){g.open=true;g.block.destroy();this.tweens.killTweensOf(g.glow);this.tweens.add({targets:[g.glow,g.shaft],alpha:0,duration:550,onComplete:()=>{g.glow.destroy();g.shaft.destroy()}});g.gem.setColor('#a1f2bb').setText('✓');this.hp=Math.min(3,this.hp+1);this.checkpoint=g.x+75;this.particles.explode(25,g.x,424);this.refreshHud();}
 hurt(sourceX){if(this.bossDead&&this.idx===2)return;if(this.time.now<this.invuln||mode!=='playing')return;this.hp--;this.invuln=this.time.now+1200;this.refreshHud();this.cameras.main.shake(125,.005);tone(135,.22,'sawtooth',.04);this.player.setVelocity(this.player.x<sourceX?-260:260,-280);this.particles.explode(12,this.player.x,this.player.y);if(this.hp<=0)fail(this);}
 fall(){if(mode!=='playing')return;this.hp--;this.refreshHud();tone(110,.3,'triangle');if(this.hp<=0){fail(this);return}this.player.setPosition(this.checkpoint,460);this.player.setVelocity(0,0);this.invuln=this.time.now+1200;this.cameras.main.flash(250,80,110,120);}
 attack(now){if(now-this.lastAttack<360)return;this.lastAttack=now;tone(170,.12,'sawtooth',.04);let x=this.player.x+this.facing*42,y=this.player.y-6;this.sword.clear();this.sword.lineStyle(9,0xffe4a0,.95);this.sword.beginPath();this.sword.arc(x,y,42,this.facing===1?-1.35:1.8,this.facing===1?1.35:4.5,false);this.sword.strokePath();this.sword.lineStyle(3,0xffffff,.8);this.sword.beginPath();this.sword.arc(x,y,48,this.facing===1?-1.3:1.85,this.facing===1?1.3:4.45,false);this.sword.strokePath();this.sword.setVisible(true);this.time.delayedCall(150,()=>this.sword.setVisible(false));
  for(let e of this.enemyObjects){if(e.activeEnemy&&Math.abs(e.y-this.player.y)<62&&Math.abs(e.x-this.player.x)<105&&((e.x-this.player.x)*this.facing>-15)){e.activeEnemy=false;this.particles.explode(18,e.x,e.y);e.disableBody(true,true);this.gems+=2;sparkle();this.refreshHud();}}
  if(this.boss&&!this.bossDead&&Math.abs(this.boss.x-this.player.x)<165&&Math.abs(this.boss.y-this.player.y)<145){if(this.bossShield){this.hint('护盾尚未解除！请向巨龙靠近，自动挑战词汇。');tone(95,.22,'triangle')}else{
    this.bossPhase++;this.particles.explode(45,this.boss.x,this.boss.y);this.cameras.main.shake(240,.008);successSound();this.bossLabel.setText('石像巨龙   '+'♥ '.repeat(BOSS_PHASES-this.bossPhase)+'♡ '.repeat(this.bossPhase));this.boss.setTint(0xffdc91);this.time.delayedCall(210,()=>this.boss?.clearTint());this.player.setVelocityX(-150);
    if(this.bossPhase>=BOSS_PHASES){this.bossDead=true;this.bossBarrier.setVisible(false);this.bossLabel.setText('封印解除！');this.boss.disableBody(true,true);this.gems+=10;this.refreshHud();this.hint('巨龙已被击败！进入右侧出口。')}
    else{this.bossShield=true;this.bossBarrier.setVisible(true);this.hint('巨龙重新筑盾。解读下一个词汇！')}
  }}
 }
 shootBoss(now){if(!this.boss||this.bossDead||Math.abs(this.player.x-this.boss.x)>620||now-this.lastBossShot<2600)return;this.lastBossShot=now;
  let dir=this.player.x<this.boss.x?-1:1;let orb=this.add.circle(this.boss.x+dir*74,465,13,0xf5a76c,.95).setStrokeStyle(3,0xffe0a0).setDepth(10);this.physics.add.existing(orb);orb.body.setAllowGravity(false);orb.body.setVelocityX(dir*225);this.projectiles.push(orb);tone(110,.15,'sine',.035);this.physics.add.overlap(this.player,orb,()=>{if(orb.active){this.hurt(orb.x);orb.destroy()}});this.time.delayedCall(3400,()=>{if(orb.active)orb.destroy()})
 }
 update(now,delta){
  if(!this.player||mode!=='playing')return;
  const p=this.player,k=held;let left=touch.left||k.KeyA||k.ArrowLeft,right=touch.right||k.KeyD||k.ArrowRight,jump=touch.jump||k.Space||k.KeyW||k.ArrowUp,hit=touch.attack||k.KeyJ,interact=touch.interact||k.KeyE;
  let grounded=p.body.blocked.down||p.body.touching.down;
  if(now>this.invuln-1000){p.setVelocityX(left&&!right?-245:right&&!left?245:0)}
  if(left&&!right){this.facing=-1;p.setFlipX(true)}else if(right&&!left){this.facing=1;p.setFlipX(false)}
  if(jump&&!this.lastJump&&grounded){p.setVelocityY(-510);tone(290,.13,'triangle',.04);this.particles.explode(4,p.x,p.y+28)}
  this.lastJump=!!jump;if(hit)this.attack(now);
  p.setTexture(now-this.lastAttack<150?'hero3':Math.abs(p.body.velocity.x)>1&&grounded?'hero'+(1+Math.floor(now/120)%2):'hero0');
  p.setAlpha(now<this.invuln&&Math.floor(now/90)%2===0?.4:1);this.playerLight.setPosition(p.x,p.y);
  if(p.x<25)p.setX(25);if(p.x>this.level.len-20)p.setX(this.level.len-20);if(p.y>660){this.fall();return}
  this.enemyObjects.forEach(e=>{if(!e.activeEnemy)return;e.setX(e.baseX+Math.sin(now*.0018+e.baseX)*62);if(e.bat)e.setY(e.baseY+Math.sin(now*.005+e.baseX)*30);else e.setY(e.baseY+Math.sin(now*.005)*3);e.setFlipX(Math.cos(now*.0018+e.baseX)<0);e.setTexture((e.bat?'bat':'slime')+(Math.floor(now/270)%2));});
  this.shootBoss(now);this.projectiles=this.projectiles.filter(o=>o.active);
  let nearby=this.gateObjects.find(g=>!g.open&&Math.abs(p.x-g.x)<(interact?150:112)&&Math.abs(p.y-460)<170);
  this.label.setVisible(false);
  // Physical seals can only be opened by passing the vocabulary encounter.
  if(nearby){this.hint('词汇石碑：答对 4 词解除封印。');this.label.setPosition(nearby.x-43,377).setText('✦  词汇挑战').setVisible(true);p.setVelocity(0);quiz(this.level.batches[nearby.i],()=>this.openGate(nearby));return;}
  else if(this.boss&&!this.bossDead&&Math.abs(p.x-this.boss.x)<260){
   if(this.bossShield){this.hint('巨龙护盾：靠近后自动挑战词汇。');this.label.setPosition(this.boss.x,252).setText('✦  词汇挑战').setVisible(true);if(Math.abs(p.x-this.boss.x)<205||interact){p.setVelocity(0);quiz(this.level.batches[this.bossPhase],()=>{this.hp=Math.min(3,this.hp+1);this.bossShield=false;this.bossBarrier.setVisible(false);this.particles.explode(24,this.boss.x,400);this.refreshHud();this.invuln=this.time.now+700;this.hint('护盾已解除！靠近巨龙，按 J / 攻击。')})}}
   else this.hint('护盾已解除！靠近巨龙，按 J / 攻击。')
  }else if(p.x>this.level.len-280){this.hint(this.mastered===this.level.words.length&&(!this.boss||this.bossDead)?'向右进入出口，完成本关。':'出口尚未解锁。完成全部词汇封印。')}
  else this.hint(this.idx===2?'寻找石像巨龙，解开四道词汇封印。':this.idx===1?'小心裂谷和飞行怪物！寻找词汇石碑。':'探索森林，收集水晶，攻击怪物，解锁词汇石碑。')
  this.lastInteract=!!interact;
  if(!this.endShown&&p.x>this.level.len-130&&this.mastered===this.level.words.length&&(!this.boss||this.bossDead)){this.endShown=true;results(this)}
 }
}
document.body.dataset.mode='home';
game=new Phaser.Game({type:Phaser.AUTO,parent:'game',width:W,height:H,backgroundColor:'#132b35',render:{antialias:false,pixelArt:true,roundPixels:true},scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH,width:W,height:H},physics:{default:'arcade',arcade:{gravity:{y:0},debug:false}},scene:[Adventure],audio:{noAudio:true},input:{keyboard:true,touch:true}});
