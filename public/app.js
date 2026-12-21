const searchBox=document.getElementById('game-search'),filterBox=document.getElementById('game-filter'),ratingFilter=document.getElementById('rating-filter'),priceFilter=document.getElementById('price-filter');
const familyStartingPicks=[];
function filterCatalog(){const q=(searchBox?.value||'').trim().toLowerCase(),cat=filterBox?.value||'all',rating=ratingFilter?.value||'all',price=priceFilter?.value||'all';let shown=0;document.querySelectorAll('.catalog-card').forEach(card=>{const name=card.querySelector('h3')?.textContent||'',matchText=((card.dataset.search||'')+' '+card.innerText).toLowerCase().includes(q),matchCat=cat==='all'||card.dataset.category===cat,matchRating=rating==='all'||familyStartingPicks.includes(name),matchPrice=price==='all'||(price==='free'&&officialGameOptions[name]?.free===true);card.hidden=!(matchText&&matchCat&&matchRating&&matchPrice);if(!card.hidden)shown++;});const help=document.getElementById('filter-help');if(help)help.textContent=shown?`Showing ${shown} ${shown===1?'game':'games'}. Family-friendly starting picks are suggestions only; check official ratings for your region.`:'No games match those filters. Try another search or category.';}
searchBox?.addEventListener('input',filterCatalog);filterBox?.addEventListener('change',filterCatalog);ratingFilter?.addEventListener('change',filterCatalog);priceFilter?.addEventListener('change',filterCatalog);
const area=document.getElementById('game-area'),content=document.getElementById('game-content'),title=document.getElementById('game-title');
document.querySelectorAll('[data-game]').forEach(b=>b.addEventListener('click',()=>openGame(b.dataset.game)));
document.getElementById('close-game').addEventListener('click',()=>{window.PlayWorldCleanup?.();area.hidden=true;});
function shell(name,html){title.textContent=name;content.innerHTML=html;area.hidden=false;area.scrollIntoView({behavior:'smooth',block:'center'});}
function openGame(which){window.PlayWorldCleanup?.();window.PlayWorldProgress?.start(which);if(which==='tic')tic();else if(which==='four')four();else if(which==='dice')dice();else if(which==='memory')memory();else if(which==='rps')rps();else if(which==='guess')guess();}
function tic(){let cells=Array(9).fill(''),turn='X',done=false;const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];function draw(message=''){shell('Tic-Tac-Toe',`<p class="status" id="tic-status">${message||'Player '+turn+"'s turn"}</p><div class="board tic-board">${cells.map((v,i)=>`<button class="cell" data-i="${i}" aria-label="Square ${i+1}">${v}</button>`).join('')}</div><button class="restart" id="tic-reset">Restart game</button>`);content.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{let i=+b.dataset.i;if(done||cells[i])return;cells[i]=turn;let win=wins.some(line=>line.every(n=>cells[n]===turn));if(win){done=true;window.PlayWorldProgress?.finish('tic','win',20);draw('Player '+turn+' wins! 🎉');return;}if(cells.every(Boolean)){done=true;window.PlayWorldProgress?.finish('tic','draw',5);draw('It is a draw!');return;}turn=turn==='X'?'O':'X';draw();});document.getElementById('tic-reset').onclick=()=>{cells=Array(9).fill('');turn='X';done=false;draw();};}draw();}
function four(){let board=Array.from({length:6},()=>Array(7).fill('')),turn='red',done=false;function draw(message=''){shell('Four in a Row',`<p class="status">${message||((turn==='red'?'Red':'Yellow')+" player's turn")}</p><div class="board four-board">${board.flatMap((row,r)=>row.map((v,c)=>`<button class="four-cell ${v}" data-c="${c}" aria-label="Column ${c+1}, row ${r+1}"></button>`)).join('')}</div><button class="restart" id="four-reset">Restart game</button>`);content.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>{if(done)return;let c=+b.dataset.c,r=5;while(r>=0&&board[r][c])r--;if(r<0)return;board[r][c]=turn;let dirs=[[0,1],[1,0],[1,1],[1,-1]],won=dirs.some(([dr,dc])=>{let count=1;for(let s of [-1,1]){let rr=r+dr*s,cc=c+dc*s;while(rr>=0&&rr<6&&cc>=0&&cc<7&&board[rr][cc]===turn){count++;rr+=dr*s;cc+=dc*s;}}return count>=4;});if(won){done=true;window.PlayWorldProgress?.finish('four','win',20);draw((turn==='red'?'Red':'Yellow')+' wins! 🎉');return;}if(board.every(row=>row.every(Boolean))){done=true;window.PlayWorldProgress?.finish('four','draw',5);draw('It is a draw!');return;}turn=turn==='red'?'yellow':'red';draw();});document.getElementById('four-reset').onclick=()=>{board=Array.from({length:6},()=>Array(7).fill(''));turn='red';done=false;draw();};}draw();}
function dice(){let count=2,scores=[];function setup(){scores=Array(count).fill(null);render();}function render(){shell('Dice Party',`<div class="dice-panel"><p class="status">Choose the number of players, then take turns rolling.</p><div class="dice-controls"><label for="players">Players</label><select id="players">${[1,2,3,4].map(n=>`<option value="${n}" ${n===count?'selected':''}>${n}</option>`).join('')}</select><button class="restart" id="roll">Roll dice 🎲</button></div><div class="dice-number" id="dice-number">🎲</div><p class="status" id="dice-status">Player 1 is up!</p><div class="dice-list">${scores.map((v,i)=>`<span class="score">Player ${i+1}: ${v===null?'—':v}</span>`).join('')}</div><button class="close" id="dice-reset">New round</button></div>`);document.getElementById('players').onchange=e=>{count=+e.target.value;setup();};document.getElementById('roll').onclick=e=>{let i=scores.findIndex(v=>v===null);if(i<0)return;let v=1+Math.floor(Math.random()*6);scores[i]=v;document.getElementById('dice-number').textContent=['⚀','⚁','⚂','⚃','⚄','⚅'][v-1];let next=scores.findIndex(x=>x===null);document.getElementById('dice-status').textContent=next<0?'Round complete! '+(scores.filter(x=>x===Math.max(...scores)).length>1?'It is a tie!':'Player '+(scores.indexOf(Math.max(...scores))+1)+' wins!'):'Player '+(next+1)+' is up!';document.querySelector('.dice-list').innerHTML=scores.map((x,j)=>`<span class="score">Player ${j+1}: ${x===null?'—':x}</span>`).join('');if(next<0){e.target.disabled=true;const highest=Math.max(...scores),tied=scores.filter(x=>x===highest).length>1;window.PlayWorldProgress?.finish('dice',tied?'draw':'win',tied?5:12,tied?'Tie':'Highest roll: '+highest);}};document.getElementById('dice-reset').onclick=setup;}setup();}
function memory(){let mismatchTimer=null;window.PlayWorldCleanup=()=>{clearTimeout(mismatchTimer);mismatchTimer=null;};let deck=['🍉','🍉','🚀','🚀','🐱','🐱','⭐','⭐','🎲','🎲','🌈','🌈','🍀','🍀','🎈','🎈'].slice(0,window.playWorldDifficulty==='easy'?8:window.playWorldDifficulty==='hard'?16:12),open=[],matched=[],moves=0,locked=false;deck.sort(()=>Math.random()-.5);function draw(){shell('Memory Match',`<p class="status" id="memory-status">Find all ${deck.length/2} pairs · Moves: ${moves}</p><div class="memory-board">${deck.map((v,i)=>`<button class="memory-card" data-card="${i}" aria-label="Card ${i+1}">${matched.includes(i)||open.includes(i)?v:'?'}</button>`).join('')}</div><button class="restart" id="memory-reset">Shuffle and restart</button>`);content.querySelectorAll('[data-card]').forEach(b=>b.onclick=()=>{let i=+b.dataset.card;if(locked||matched.includes(i)||open.includes(i))return;open.push(i);if(open.length===2){moves++;if(deck[open[0]]===deck[open[1]]){matched.push(...open);open=[];}else{locked=true;mismatchTimer=setTimeout(()=>{mismatchTimer=null;if(area.hidden||!content.querySelector('.memory-board'))return;open=[];locked=false;draw();},650);}}draw();if(matched.length===deck.length){document.getElementById('memory-status').textContent='You matched every pair in '+moves+' moves! 🎉';window.PlayWorldProgress?.finish('memory','win',Math.max(5,40-moves*2),moves+' moves');}});document.getElementById('memory-reset').onclick=()=>{clearTimeout(mismatchTimer);mismatchTimer=null;deck.sort(()=>Math.random()-.5);open=[];matched=[];moves=0;locked=false;draw();};}draw();}
function rps(){let score=0,rounds=0;function draw(message='Choose your move!'){shell('Rock Paper Scissors',`<p class="status">${message}</p><p class="status">Your wins: ${score} · Rounds: ${rounds}</p><div class="rps-actions"><button class="restart" data-move="rock">✊ Rock</button><button class="restart" data-move="paper">✋ Paper</button><button class="restart" data-move="scissors">✌️ Scissors</button></div><button class="close" id="rps-reset">Reset score</button>`);content.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{const you=b.dataset.move,opts=['rock','paper','scissors'],cpu=opts[Math.floor(Math.random()*3)];rounds++;let win=you!==cpu&&((you==='rock'&&cpu==='scissors')||(you==='paper'&&cpu==='rock')||(you==='scissors'&&cpu==='paper'));if(win)score++;window.PlayWorldProgress?.finish('rps',win?'win':you===cpu?'draw':'loss',win?10:you===cpu?4:1,'Round '+rounds);draw('You chose '+you+'; computer chose '+cpu+'. '+(you===cpu?'Tie!':win?'You win this round!':'Computer wins this round!'));});document.getElementById('rps-reset').onclick=()=>{score=0;rounds=0;draw();};}draw();}
function guess(){const maxNumber=window.playWorldDifficulty==='easy'?50:window.playWorldDifficulty==='hard'?200:100;let secret=1+Math.floor(Math.random()*maxNumber),tries=0,done=false;function draw(message='I picked a number from 1 to '+maxNumber+'.'){shell('Number Guess',`<p class="status">${message}</p><form id="guess-form" class="guess-form"><label for="guess-input">Your guess</label><input id="guess-input" type="number" min="1" max="${maxNumber}" required inputmode="numeric"><button class="restart" type="submit" ${done?'disabled':''}>Check guess</button></form><p class="status">Attempts: ${tries}</p><button class="close" id="guess-reset">New number</button>`);document.getElementById('guess-form').onsubmit=e=>{e.preventDefault();if(done)return;const n=Number(document.getElementById('guess-input').value);if(!Number.isInteger(n)||n<1||n>maxNumber){draw('Enter a whole number from 1 to '+maxNumber+'.');return;}tries++;if(n===secret){done=true;window.PlayWorldProgress?.finish('guess','win',Math.max(5,35-tries*3),tries+' attempts');draw('Correct! You found it in '+tries+' attempts. 🎉');}else draw(n<secret?'Too low — try higher.':'Too high — try lower.');};document.getElementById('guess-reset').onclick=()=>{secret=1+Math.floor(Math.random()*maxNumber);tries=0;done=false;draw();};}draw();}
document.getElementById('menu-toggle')?.addEventListener('click',()=>{const nav=document.getElementById('main-nav'),btn=document.getElementById('menu-toggle'),open=btn.getAttribute('aria-expanded')==='true';btn.setAttribute('aria-expanded',String(!open));btn.setAttribute('aria-label',open?'Open navigation':'Close navigation');nav.classList.toggle('nav-open',!open);});
document.querySelectorAll('#main-nav a').forEach(a=>a.addEventListener('click',()=>{document.getElementById('main-nav').classList.remove('nav-open');const btn=document.getElementById('menu-toggle');btn?.setAttribute('aria-expanded','false');btn?.setAttribute('aria-label','Open navigation');}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const nav=document.getElementById('main-nav'),btn=document.getElementById('menu-toggle');nav?.classList.remove('nav-open');btn?.setAttribute('aria-expanded','false');btn?.setAttribute('aria-label','Open navigation');if(!area.hidden){window.PlayWorldCleanup?.();area.hidden=true;}}});
document.querySelectorAll('.catalog-card').forEach(card=>{const gameTitle=card.querySelector('h3')?.textContent||'',mature=['Grand Theft Auto','God of War','The Witcher','ELDEN RING','Red Dead Redemption','Counter-Strike 2','VALORANT'];const badge=document.createElement('small');badge.className='age-note';badge.textContent=mature.includes(gameTitle)?'Check rating · Mature themes possible':'Check official age rating';card.appendChild(badge);const art=document.createElement('div');art.className='catalog-art '+(card.dataset.category||'');art.setAttribute('aria-hidden','true');const icons={racing:'🏎️',sandbox:'🧱',action:'⚔️',sports:'🏆',shooter:'🎯',online:'🌐',rpg:'🐉'};art.textContent=icons[card.dataset.category]||'🎮';card.prepend(art);
const gameImages={
/* removed */
/* removed */
'Grand Theft Auto':'https://cdn.akamai.steamstatic.com/steam/apps/271590/header.jpg',
/* removed */
/* removed */
'Fortnite':'https://cdn.akamai.steamstatic.com/steam/apps/2344520/header.jpg',
/* removed */
'VALORANT':'https://cdn.mos.cms.futurecdn.net/QotLyoh6LR4VT8KvE3tGze.jpg',
'Counter-Strike 2':'https://cdn.akamai.steamstatic.com/steam/apps/730/header.jpg',
'God of War':'https://cdn.akamai.steamstatic.com/steam/apps/1593500/header.jpg',
'The Witcher':'https://cdn.akamai.steamstatic.com/steam/apps/292030/header.jpg',
'Marvel’s Spider-Man':'https://cdn.akamai.steamstatic.com/steam/apps/1817070/header.jpg',
'ELDEN RING':'https://cdn.akamai.steamstatic.com/steam/apps/1245620/header.jpg',
'Red Dead Redemption':'https://cdn.akamai.steamstatic.com/steam/apps/1174180/header.jpg',
/* removed */
/* removed */
/* removed */
'Genshin Impact':'https://images.squarespace-cdn.com/content/v1/611d60fe1bdfad3944022ea3/1659168836462-ZDII9AXWBTCUODLLGI71/maxresdefault.jpg',
/* removed */
/* removed */
'Brawlhalla':'/images/brawlhalla.jpg',
/* removed */
/* removed */
/* removed */
/* removed */
/* removed */
/* removed */
};
const cover=document.createElement('img');
cover.className='catalog-cover';
cover.alt=gameTitle+' official game artwork';
cover.loading='lazy';
cover.decoding='async';
cover.src=gameImages[gameTitle]||'';
cover.onerror=()=>cover.remove();
card.prepend(cover);
});
const officialGameOptions={
/* removed */
/* removed */
'Grand Theft Auto':{free:false,play:'https://www.rockstargames.com/',download:'https://store.steampowered.com/search/?term=Grand+Theft+Auto',versions:'https://www.rockstargames.com/'},
/* removed */
/* removed */
'Fortnite':{free:true,play:'https://www.fortnite.com/',download:'https://www.fortnite.com/download',versions:'https://www.fortnite.com/'},
/* removed */
'VALORANT':{free:true,play:'https://playvalorant.com/',download:'https://playvalorant.com/',versions:'https://playvalorant.com/'},
'Counter-Strike 2':{free:true,play:'https://www.counter-strike.net/cs2',download:'https://store.steampowered.com/app/730/CounterStrike_2/',versions:'https://www.counter-strike.net/'},
'God of War':{free:false,play:'https://www.playstation.com/games/god-of-war/',download:'https://store.steampowered.com/search/?term=God+of+War',versions:'https://www.playstation.com/games/god-of-war/'},
'The Witcher':{free:false,play:'https://www.thewitcher.com/',download:'https://store.steampowered.com/search/?term=The+Witcher',versions:'https://www.thewitcher.com/'},
'Marvel’s Spider-Man':{free:false,play:'https://www.playstation.com/games/marvels-spider-man-2/',download:'https://store.steampowered.com/search/?term=Marvels+Spider-Man',versions:'https://www.playstation.com/games/marvels-spider-man-2/'},
'ELDEN RING':{free:false,play:'https://en.bandainamcoent.eu/elden-ring/elden-ring',download:'https://store.steampowered.com/app/1245620/ELDEN_RING/',versions:'https://en.bandainamcoent.eu/elden-ring/elden-ring'},
'Red Dead Redemption':{free:false,play:'https://www.rockstargames.com/reddeadredemption2',download:'https://store.steampowered.com/app/1174180/Red_Dead_Redemption_2/',versions:'https://www.rockstargames.com/'},
/* removed */
/* removed */
/* removed */
'Genshin Impact':{free:true,play:'https://genshin.hoyoverse.com/',download:'https://genshin.hoyoverse.com/en/download',versions:'https://genshin.hoyoverse.com/'},
/* removed */
/* removed */
'Brawlhalla':{free:true,play:'https://www.brawlhalla.com/',download:'https://www.brawlhalla.com/download',versions:'https://www.brawlhalla.com/'},
/* removed */
/* removed */
/* removed */
'Brawlhalla':{free:true,play:'https://www.brawlhalla.com/',download:'https://www.brawlhalla.com/download',versions:'https://www.brawlhalla.com/'},
/* removed */
/* removed */
/* removed */
};
catalogCards.forEach(card=>{
 const name=card.querySelector('h3')?.textContent||'',info=officialGameOptions[name];
 if(!info)return;
 const actions=document.createElement('div');actions.className='game-options';
 const status=document.createElement('span');status.className='price-status '+(info.free?'is-free':'is-paid');status.textContent=info.free?'FREE TO PLAY':'PAID GAME · CHECK PRICE';
 const row=document.createElement('div');row.className='game-option-links';
 const play=document.createElement('a');play.href=info.play;play.target='_blank';play.rel='noopener noreferrer';play.textContent='Official game page';
 const download=document.createElement('a');download.href=info.download;download.target='_blank';download.rel='noopener noreferrer';download.textContent='Download / store';
 const versions=document.createElement('a');versions.href=info.versions;versions.target='_blank';versions.rel='noopener noreferrer';versions.textContent='Versions & editions';
 row.append(play,download);
 actions.append(status,row,versions);
 card.append(actions);
});
/* Curated legal free-play directory: browser games and genuinely free PC downloads. */
(function addFreePlayDirectory(){
 const catalog=document.getElementById('catalog');
 const tools=document.querySelector('.catalog-tools');
 if(!catalog||!tools||document.getElementById('free-play-directory'))return;
 const section=document.createElement('section');
 section.id='free-play-directory';
 section.className='free-play-directory';
 section.innerHTML=`
 <div class="free-play-heading"><div><p class="eyebrow">ZERO-COST GAME ZONE</p><h2>Free games you can actually play</h2><p>Choose browser games for the easiest start, or download free PC games from their official developers. No cracked copies or fake “free full game” links.</p></div><span class="free-stamp">100% FREE PICKS</span></div>
 <div class="free-play-grid">
  <article class="free-play-card"><span class="free-kind">IN YOUR BROWSER</span><h3>Quick browser games</h3><p>Play casual, puzzle, racing and platform games without installing a PC game. A modern browser and internet connection are needed.</p><a href="https://poki.com/en/puzzle" target="_blank" rel="noopener noreferrer">Free browser puzzles on Poki ↗</a><a href="https://poki.com/en/racing" target="_blank" rel="noopener noreferrer">Free browser racing on Poki ↗</a></article>
  <!-- removed -->
  <!-- removed -->
  <!-- removed -->
  <!-- removed -->
  <article class="free-play-card"><span class="free-kind">PLATFORM ADVENTURE</span><h3>SuperTux</h3><p>A free 2D platform adventure that can be downloaded from its official project site.</p><a href="https://www.supertux.org/download.html" target="_blank" rel="noopener noreferrer">Official free download ↗</a></article>
  <article class="free-play-card"><span class="free-kind">FREE FIGHTING · PC</span><h3>Brawlhalla</h3><p>A free-to-play platform fighting game. Optional purchases may be available; check its official PC requirements first.</p><a href="https://www.brawlhalla.com/download" target="_blank" rel="noopener noreferrer">Official PC download ↗</a></article>
 </div>
 <div class="compatibility-guide">
  <h3>Will it run on your PC?</h3>
  <div class="compatibility-grid">
   <div><strong>Browser games</strong><p>Best first choice for older computers. Use an up-to-date Chrome, Edge or Firefox browser and a stable internet connection.</p></div>
   <div><strong>Free PC downloads</strong><p>Check the game's official Windows version, 64-bit support, RAM, graphics and storage requirements before installing.</p></div>
   <div><strong>Play with friends</strong><p>Browser play does not automatically mean multiplayer. Look for an online multiplayer mode and the same game version on each device.</p></div>
  </div>
 </div>
 <p class="free-play-footnote">Important: Free alternatives are separate games, not free editions of paid titles. A browser game may still need a reasonably current browser and internet. No website can guarantee that every game runs on every PC; check Windows support and requirements before downloading. Some games need a separate launcher or app. PlayWorld does not host game installers or bypass paid licences.</p>`;
 tools.parentNode.insertBefore(section,tools);
 const css=document.createElement('style');
 css.textContent=`
 .free-play-directory{margin:28px 0 30px;padding:24px;background:#151a2e;border:1px solid #c8f16955;border-radius:16px}
 .free-play-heading{display:flex;justify-content:space-between;gap:18px;align-items:flex-start;margin-bottom:18px}
 .free-play-heading h2{font:700 27px 'Space Grotesk';margin:0 0 8px}
 .free-play-heading p:not(.eyebrow){color:#aeb4ce;font-size:12px;line-height:1.6;max-width:680px;margin:0}
 .free-stamp{white-space:nowrap;padding:8px 10px;border-radius:8px;background:#c8f16918;color:#c8f169;font-size:9px;font-weight:800;letter-spacing:1px}
 .free-play-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
 .free-play-card{padding:16px;background:#202641;border:1px solid #ffffff18;border-radius:11px;display:flex;flex-direction:column;align-items:flex-start}
 .free-kind{font-size:9px;letter-spacing:1px;color:#c8f169;font-weight:800}
 .free-play-card h3{font:700 17px 'Space Grotesk';margin:10px 0 4px}
 .free-play-card p,.free-play-footnote{font-size:11px;line-height:1.6;color:#aeb4ce}
 .free-play-card a{font-size:11px;font-weight:700;color:#c8f169;margin-top:9px;text-decoration:underline}
 .free-play-footnote{margin:16px 0 0}
 .free-alt{display:block;margin-top:9px;padding:9px 10px;background:#c8f16912;border:1px solid #c8f16940;border-radius:7px;color:#c8f169;font-size:10px;line-height:1.5}
 .compatibility-guide{margin-top:20px;padding:17px;background:#101629;border:1px solid #ffffff20;border-radius:11px}
 .compatibility-guide h3{font:700 18px 'Space Grotesk';margin:0 0 12px}
 .compatibility-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
 .compatibility-grid>div{padding:12px;background:#202641;border-radius:8px}
 .compatibility-grid strong{font-size:11px;color:#c8f169}
 .compatibility-grid p{font-size:10px;line-height:1.6;color:#aeb4ce;margin:7px 0 0}
 @media(max-width:760px){.free-play-grid{grid-template-columns:1fr}.free-play-heading{display:block}.free-stamp{display:inline-block;margin-top:12px}.compatibility-grid{grid-template-columns:1fr}}
 `;
 document.head.appendChild(css);
 const alternatives={
  /* removed */
  /* removed */
  /* removed */
  action:{label:'Free platform-adventure alternative: SuperTux',url:'https://www.supertux.org/download.html',detail:'A free 2D platform adventure, not a free edition of a paid action game.'},
  /* removed */
 };
 document.querySelectorAll('.catalog-card').forEach(card=>{
  const name=card.querySelector('h3')?.textContent||'',info=officialGameOptions[name];
  if(!info||info.free)return;
  const alt=alternatives[card.dataset.category];
  if(!alt)return;
  const note=document.createElement('a');note.className='free-alt';note.href=alt.url;note.target='_blank';note.rel='noopener noreferrer';
  note.textContent='No official free full edition listed. '+alt.label+' ↗';
  note.title=alt.detail;
  card.append(note);
 });
})();
filterCatalog();

/* Personal library tools: favourites and recent activity stay on this device. */
(function addLibraryTools(){
 const cards=[...document.querySelectorAll('.catalog-card')];
 const sort=document.getElementById('catalog-sort');
 const favoritesOnly=document.getElementById('favorites-only');
 const clearFavorites=document.getElementById('clear-favorites');
 const grid=document.getElementById('catalog-grid');
 const help=document.getElementById('filter-help');
 const safeRead=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
 const safeWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
 let favorites=safeRead('playworld-favorites',[]);
 let recent=safeRead('playworld-recent',[]);
 const names=card=>card.querySelector('h3')?.textContent?.trim()||'Game';
 function paintFavorites(){
  cards.forEach(card=>{
   const name=names(card),saved=favorites.includes(name);
   let btn=card.querySelector('.favorite-button');
   if(!btn){btn=document.createElement('button');btn.type='button';btn.className='favorite-button';btn.setAttribute('aria-label','Add to favourites');card.append(btn);}
   btn.textContent=saved?'★ Saved':'☆ Favourite';
   btn.classList.toggle('saved',saved);
   btn.setAttribute('aria-pressed',String(saved));
  });
 }
 function remember(name){
  recent=[name,...recent.filter(item=>item!==name)].slice(0,6);
  safeWrite('playworld-recent',recent);
  renderRecent();
 }
 function renderRecent(){
  let panel=document.getElementById('recent-games');
  if(!panel){
   panel=document.createElement('section');panel.id='recent-games';panel.className='recent-games';
   const note=document.querySelector('.catalog-note');
   if(note)note.parentNode.insertBefore(panel,note);
   else grid?.after(panel);
  }
  panel.innerHTML='<div><p class="eyebrow">YOUR DEVICE</p><h3>Recently opened</h3></div>';
  if(!recent.length){const p=document.createElement('p');p.className='recent-empty';p.textContent='Games you open from this library will appear here.';panel.append(p);return;}
  const list=document.createElement('div');list.className='recent-list';
  recent.forEach(name=>{const item=document.createElement('span');item.className='recent-chip';item.textContent=name;list.append(item);});
  panel.append(list);
 }
 function applyFilters(){
  const only=favoritesOnly?.checked;
  cards.forEach(card=>{if(only&&!favorites.includes(names(card)))card.hidden=true;});
  if(help&&only){const visible=cards.filter(card=>!card.hidden).length;help.textContent=visible?visible+' favourite '+(visible===1?'game':'games')+' shown.':'No favourites saved yet. Tap ☆ Favourite on any game card.';}
 }
 cards.forEach(card=>{
  card.addEventListener('click',e=>{
   const btn=e.target.closest('.favorite-button');
   if(btn){e.preventDefault();e.stopPropagation();const name=names(card);favorites=favorites.includes(name)?favorites.filter(x=>x!==name):[...favorites,name];safeWrite('playworld-favorites',favorites);paintFavorites();window.PlayWorldProgress?.favorite('legacy:'+name,name,favorites.includes(name));if(favoritesOnly?.checked)applyFilters();}
   const link=e.target.closest('a');
   if(link&&link.target==='_blank')remember(names(card));
  });
 });
 document.querySelectorAll('.play-button').forEach(btn=>btn.addEventListener('click',()=>{const card=btn.closest('.game-card');if(card)remember(names(card));}));
 sort?.addEventListener('change',()=>{
  if(!grid)return;
  const sorted=[...cards];
  if(sort.value==='az')sorted.sort((a,b)=>names(a).localeCompare(names(b)));
  if(sort.value==='za')sorted.sort((a,b)=>names(b).localeCompare(names(a)));
  if(sort.value==='free')sorted.sort((a,b)=>Number(!!officialGameOptions[names(b)]?.free)-Number(!!officialGameOptions[names(a)]?.free));
  sorted.forEach(card=>grid.append(card));
 });
 favoritesOnly?.addEventListener('change',()=>{
  if(!favoritesOnly.checked){filterCatalog();return;}
  filterCatalog();applyFilters();
 });
 clearFavorites?.addEventListener('click',()=>{
  favorites=[];safeWrite('playworld-favorites',favorites);paintFavorites();window.PlayWorldProgress?.clearFavorites('legacy');
  if(favoritesOnly){favoritesOnly.checked=false;filterCatalog();}
  if(help)help.textContent='Your favourites have been cleared.';
 });
 window.addEventListener('playworld:reset',()=>{favorites=[];recent=[];safeWrite('playworld-favorites',favorites);safeWrite('playworld-recent',recent);if(favoritesOnly)favoritesOnly.checked=false;paintFavorites();renderRecent();filterCatalog();});
 paintFavorites();renderRecent();
 const originalFilter=window.filterCatalog;
 if(typeof originalFilter==='function')window.filterCatalog=()=>{originalFilter();if(favoritesOnly?.checked)applyFilters();};
})();