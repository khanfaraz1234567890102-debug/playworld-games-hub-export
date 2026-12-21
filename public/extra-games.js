(() => {
const grid=document.querySelector('.play-grid'),area=document.getElementById('game-area'),content=document.getElementById('game-content'),title=document.getElementById('game-title');
if(!grid||!area||!content||!title)return;
let activeCleanup=()=>{};
function cleanup(){try{activeCleanup();}catch{}activeCleanup=()=>{};}
window.PlayWorldCleanup=cleanup;
document.getElementById('close-game')?.addEventListener('click',cleanup);
const games=[['2048','🧩','PUZZLE','Combine matching tiles to reach 2048.','g2048'],['Simon Says','🎨','MEMORY','Repeat the growing colour sequence.','simon'],['Word Scramble','🔤','WORD','Unscramble the word in three attempts.','word'],['Math Sprint','➕','BRAIN','Solve as many quick maths questions as you can.','math'],['Reaction Test','⚡','REFLEX','Wait for green, then tap as quickly as you can.','reaction']];
games.forEach(g=>{const c=document.createElement('article');c.className='game-card extra-game-card';c.innerHTML='<div class="card-visual mini-art">'+g[1]+'</div><div class="card-body"><div class="card-meta"><span class="tag">'+g[2]+'</span><span class="difficulty">1 PLAYER · LOCAL</span></div><h3>'+g[0]+'</h3><p>'+g[3]+'</p><button class="play-button" type="button" data-extra-game="'+g[4]+'">Play game <span>→</span></button></div>';grid.append(c);});
function show(n,h){title.textContent=n;content.innerHTML=h;area.hidden=false;area.scrollIntoView({behavior:'smooth',block:'center'});}
function resetButton(t){return '<div class="extra-game-actions"><button type="button" data-reset>'+t+'</button></div>';}
function finish(id,score,detail){window.PlayWorldProgress?.finish('extra-'+id,'win',score,detail);}
function game2048(){
 let b=Array(16).fill(0),score=0,done=false;
 function spawn(){const e=b.map((v,i)=>v?null:i).filter(v=>v!==null);if(e.length)b[e[Math.floor(Math.random()*e.length)]]=Math.random()<.9?2:4;}
 function hasMoves(){if(b.some(v=>!v))return true;for(let r=0;r<4;r++)for(let c=0;c<4;c++){const i=r*4+c;if(c<3&&b[i]===b[i+1])return true;if(r<3&&b[i]===b[i+4])return true;}return false;}
 function draw(msg='Use the arrow keys or swipe.'){
  show('2048','<p class="extra-game-message">'+msg+'</p><div class="extra-game-hud"><span>Score: <b>'+score+'</b></span></div><div class="extra-board" style="grid-template-columns:repeat(4,1fr)">'+b.map(v=>'<button type="button" class="tile-'+(v>64?'high':v)+'">'+(v||'')+'</button>').join('')+'</div>'+resetButton('Restart')+'<p class="extra-game-note">Use arrow keys or swipe on the board.</p>');
  content.querySelector('[data-reset]').onclick=init;
 }
 function move(d){
  if(done)return;const before=b.join(',');
  for(let l=0;l<4;l++){
   const ids=Array.from({length:4},(_,i)=>d==='left'?l*4+i:d==='right'?l*4+3-i:d==='up'?i*4+l:(3-i)*4+l);
   let a=ids.map(i=>b[i]).filter(Boolean);
   for(let i=0;i<a.length-1;i++)if(a[i]===a[i+1]){a[i]*=2;score+=a[i];a.splice(i+1,1);}
   while(a.length<4)a.push(0);ids.forEach((id,i)=>b[id]=a[i]);
  }
  if(before!==b.join(',')){
   spawn();draw();
   if(b.includes(2048)){done=true;draw('You reached 2048! Great job.');finish('2048',50,'Reached 2048');}
   else if(!hasMoves()){done=true;draw('No more moves. Restart to play again.');}
  }
 }
 function init(){b=Array(16).fill(0);score=0;done=false;spawn();spawn();draw();}
 const key=e=>{const d={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.key];if(d&&area.contains(content)){e.preventDefault();move(d);}};
 let start=null;const onTouchStart=e=>{const t=e.changedTouches[0];start=[t.clientX,t.clientY];};const onTouchEnd=e=>{if(!start)return;const t=e.changedTouches[0],x=t.clientX-start[0],y=t.clientY-start[1];start=null;if(Math.max(Math.abs(x),Math.abs(y))>25)move(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'));};
 document.addEventListener('keydown',key);content.addEventListener('touchstart',onTouchStart,{passive:true});content.addEventListener('touchend',onTouchEnd,{passive:true});
 activeCleanup=()=>{document.removeEventListener('keydown',key);content.removeEventListener('touchstart',onTouchStart);content.removeEventListener('touchend',onTouchEnd);};window.PlayWorldCleanup=cleanup;
 init();
}
function simon(){
 let seq=[],pos=0,round=0,locked=true,run=0,sequenceTimer=null,timeouts=[];
 function stop(){run++;if(sequenceTimer){clearInterval(sequenceTimer);sequenceTimer=null;}timeouts.forEach(clearTimeout);timeouts=[];locked=true;}
 activeCleanup=stop;window.PlayWorldCleanup=cleanup;
 function later(fn,ms){const id=setTimeout(()=>{timeouts=timeouts.filter(x=>x!==id);fn();},ms);timeouts.push(id);}
 function draw(msg){show('Simon Says','<p class="extra-game-message">'+msg+'</p><div class="extra-game-hud"><span>Round: '+round+'</span></div><div class="extra-simon">'+[0,1,2,3].map(i=>'<button type="button" data-col="'+i+'" aria-label="Colour '+(i+1)+'"></button>').join('')+'</div>'+resetButton('Start / restart'));}
 function play(){const token=++run;seq.push(Math.floor(Math.random()*4));pos=0;locked=true;let i=0;sequenceTimer=setInterval(()=>{if(token!==run||!content.querySelector('.extra-simon')){clearInterval(sequenceTimer);sequenceTimer=null;return;}if(i>=seq.length){clearInterval(sequenceTimer);sequenceTimer=null;locked=false;const m=content.querySelector('.extra-game-message');if(m)m.textContent='Your turn! Repeat the sequence.';return;}const el=content.querySelector('[data-col="'+seq[i++]+'"]');if(el){el.classList.add('active');later(()=>el.classList.remove('active'),330);}},570);}
 draw('Watch the sequence, then repeat it.');content.querySelector('[data-reset]').onclick=()=>{stop();seq=[];round=1;draw('Watch the first colour…');play();};
 content.querySelectorAll('[data-col]').forEach(el=>el.onclick=()=>{if(locked)return;const n=Number(el.dataset.col);if(n!==seq[pos]){locked=true;const m=content.querySelector('.extra-game-message');if(m)m.textContent='Not quite! You reached round '+round+'. Restart to try again.';finish('simon',round*5,'Reached round '+round);return;}pos++;if(pos===seq.length){round++;locked=true;const m=content.querySelector('.extra-game-message');if(m)m.textContent='Correct! Next round…';later(play,650);}});
}
function word(){
 const words=['PLANET','PUZZLE','GALAXY','ROCKET','CASTLE','GARDEN','BRIDGE','ORANGE','SILVER','POCKET'];let answer='',tries=0,points=0,scramble='';
 function next(){answer=words[Math.floor(Math.random()*words.length)];let a=answer.split('');for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(a.join('')===answer)a.reverse();scramble=a.join('');tries=0;draw('Unscramble the letters. Three attempts!');}
 function draw(msg){show('Word Scramble','<p class="extra-game-message">'+msg+'</p><div class="extra-game-hud"><span>Points: '+points+'</span><span>Attempts left: '+(3-tries)+'</span></div><h2 style="text-align:center;letter-spacing:8px">'+scramble+'</h2><input class="extra-input" id="word-answer" maxlength="10" autocomplete="off" placeholder="Type your answer"><div class="extra-game-actions"><button id="word-check">Check</button><button id="word-next">New word</button></div>');content.querySelector('#word-check').onclick=()=>{const v=content.querySelector('#word-answer').value.trim().toUpperCase();if(v===answer){points+=10;finish('word',10,'Solved '+answer);next();}else{tries++;const m=content.querySelector('.extra-game-message');m.textContent=tries>=3?'The answer was '+answer+'. Choose New word.':'Not quite. Try again!';if(tries>=3)content.querySelector('#word-check').disabled=true;}};content.querySelector('#word-next').onclick=next;}
 next();
}
function math(){
 let score=0,seconds=30,answer=0,timer;
 activeCleanup=()=>clearInterval(timer);window.PlayWorldCleanup=cleanup;
 function question(){const a=1+Math.floor(Math.random()*12),b=1+Math.floor(Math.random()*12),op=Math.random()<.5?'+':'×';answer=op==='+'?a+b:a*b;show('Math Sprint','<p class="extra-game-message">Solve as many as you can in 30 seconds.</p><div class="extra-game-hud"><span>Score: '+score+'</span><span>Time: <b id="math-time">'+seconds+'</b>s</span></div><h2 style="text-align:center;font-size:38px">'+a+' '+op+' '+b+' = ?</h2><input class="extra-input" id="math-answer" type="number" inputmode="numeric" placeholder="Your answer"><div class="extra-game-actions"><button id="math-submit">Submit</button></div>');content.querySelector('#math-submit').onclick=check;content.querySelector('#math-answer').onkeydown=e=>{if(e.key==='Enter')check();};}
 function check(){if(Number(content.querySelector('#math-answer').value)===answer){score+=5;question();}else{const m=content.querySelector('.extra-game-message');m.textContent='Not quite — try again.';}}
 function end(){clearInterval(timer);show('Math Sprint','<p class="extra-game-message">Time is up! You scored '+score+' points.</p>'+resetButton('Play again'));content.querySelector('[data-reset]').onclick=start;finish('math',score,'Score '+score);}
 function start(){clearInterval(timer);score=0;seconds=30;question();timer=setInterval(()=>{seconds--;const el=content.querySelector('#math-time');if(el)el.textContent=seconds;if(seconds<=0)end();},1000);}
 start();
}
function reaction(){
 let state='idle',stamp=0,delay=null,times=[];
 activeCleanup=()=>{clearTimeout(delay);state='idle';};window.PlayWorldCleanup=cleanup;
 function draw(msg){show('Reaction Test','<p class="extra-game-message">'+msg+'</p><div class="extra-game-hud"><span>Best: '+(times.length?Math.min(...times)+' ms':'—')+'</span><span>Average: '+(times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length)+' ms':'—')+'</span></div><div class="extra-reaction-pad" id="reaction-pad">'+(state==='ready'?'TAP NOW!':state==='waiting'?'Wait for green…':'Ready when you are')+'</div>'+resetButton('Start test')+'<p class="extra-game-note">Five attempts make a set.</p>');const pad=content.querySelector('#reaction-pad');pad.classList.toggle('waiting',state==='waiting');pad.classList.toggle('ready',state==='ready');pad.onclick=()=>{if(state==='waiting'){clearTimeout(delay);state='idle';draw('Too soon! Press Start to try again.');}else if(state==='ready'){times.push(Math.round(performance.now()-stamp));state='idle';draw('Your time: '+times[times.length-1]+' ms');if(times.length===5){const avg=Math.round(times.reduce((a,b)=>a+b,0)/5);finish('reaction',Math.max(1,5000-avg),'Average '+avg+' ms');times=[];}}};content.querySelector('[data-reset]').onclick=()=>{clearTimeout(delay);state='waiting';draw('Wait for green…');delay=setTimeout(()=>{state='ready';stamp=performance.now();draw('GO! Tap the green panel!');},1200+Math.random()*2600);};}
 draw('Press Start, then wait for green.');
}
const launch={g2048:game2048,simon,word,math,reaction};
grid.addEventListener('click',e=>{const btn=e.target.closest('[data-extra-game]');if(!btn)return;const previous=window.PlayWorldCleanup;if(typeof previous==='function')previous();activeCleanup=()=>{};window.PlayWorldCleanup=cleanup;window.PlayWorldProgress?.start('extra-'+btn.dataset.extraGame);launch[btn.dataset.extraGame]?.();});
})();