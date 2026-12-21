(() => {
  'use strict';
  const STORE = 'playworld-progress-v1';
  const PREFS = 'playworld-discovery-preferences';
  const DIFFICULTY = 'playworld-difficulty';
  const SOUND = 'playworld-sound-enabled';
  const read = (key, fallback) => { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const safeGet = (key, fallback='') => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const today = () => new Date().toLocaleDateString('en-CA');
  const weekKey = () => {
    const d = new Date();
    const day = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - day);
    return d.toLocaleDateString('en-CA');
  };
  const fresh = () => ({
    sessions:0, completions:0, wins:0, points:0, recent:[], favorites:[], unique:[],
    achievements:[], results:[],
    daily:{date:today(),plays:0,complete:false,rewarded:false},
    weekly:{week:weekKey(),points:0,matches:0}
  });
  const savedState = read(STORE, {});
  let state = Object.assign(fresh(), savedState && typeof savedState === 'object' && !Array.isArray(savedState) ? savedState : {});
  ['sessions','completions','wins','points'].forEach(key => {
    const value = Number(state[key]);
    state[key] = Number.isFinite(value) ? Math.max(0, value) : 0;
  });
  if (!state.daily || typeof state.daily !== 'object' || state.daily.date !== today()) {
    state.daily = {date:today(),plays:0,complete:false,rewarded:false};
  } else {
    state.daily.plays = Number.isFinite(Number(state.daily.plays)) ? Math.max(0, Number(state.daily.plays)) : 0;
    state.daily.complete = state.daily.complete === true;
    state.daily.rewarded = state.daily.rewarded === true;
  }
  if (!state.weekly || typeof state.weekly !== 'object' || state.weekly.week !== weekKey()) {
    state.weekly = {week:weekKey(),points:0,matches:0};
  } else {
    state.weekly.points = Number.isFinite(Number(state.weekly.points)) ? Math.max(0, Number(state.weekly.points)) : 0;
    state.weekly.matches = Number.isFinite(Number(state.weekly.matches)) ? Math.max(0, Number(state.weekly.matches)) : 0;
  }
  ['recent','favorites','unique','achievements','results'].forEach(k => { if (!Array.isArray(state[k])) state[k] = []; });
  state.recent = state.recent.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string').slice(0,10);
  state.favorites = state.favorites.filter(x => x && typeof x.id === 'string' && typeof x.name === 'string');
  state.unique = state.unique.filter(x => typeof x === 'string').slice(0,500);
  state.achievements = state.achievements.filter(x => typeof x === 'string');
  state.results = state.results.filter(x => x && typeof x === 'object' && typeof x.id === 'string' && Number.isFinite(Number(x.score))).slice(0,40);
  let catalogue = [];
  const save = () => { write(STORE, state); window.dispatchEvent(new CustomEvent('playworld:progress')); };
  const emit = () => window.dispatchEvent(new CustomEvent('playworld:progress'));
  const nameFromId = (id, name) => name || ({
    tic:'Tic-Tac-Toe',four:'Four in a Row',dice:'Dice Party',memory:'Memory Match',
    rps:'Rock Paper Scissors',guess:'Number Guess','extra-g2048':'2048','extra-simon':'Simon Says','extra-word':'Word Scramble','extra-math':'Math Sprint','extra-reaction':'Reaction Test','neon-reflex':'Neon Reflex','pattern-pulse':'Pattern Pulse'
  }[id] || id);
  const addRecent = (id, name) => {
    const item = {id:String(id),name:nameFromId(id,name)};
    state.recent = [item,...state.recent.filter(x => x.id !== item.id)].slice(0,10);
  };
  const achievements = [
    ['first-play','First Steps','Play your first game.'],
    ['explorer','Curious Explorer','Open five different games.'],
    ['first-finish','Round Complete','Finish your first mini-game.'],
    ['triple-win','Winning Streak','Win three mini-game rounds.'],
    ['collector','Game Collector','Save three favourite games.'],
    ['point-maker','Point Maker','Earn 50 PlayWorld points.']
  ];
  const unlock = () => {
    const checks = {
      'first-play':state.sessions >= 1,
      explorer:state.unique.length >= 5,
      'first-finish':state.completions >= 1,
      'triple-win':state.wins >= 3,
      collector:state.favorites.length >= 3,
      'point-maker':state.points >= 50
    };
    let changed = false;
    for (const [id] of achievements) if (checks[id] && !state.achievements.includes(id)) {
      state.achievements.push(id); changed = true;
    }
    return changed;
  };
  let activeGame = null;
  window.PlayWorldProgress = {
    start(id, name) {
      const gameName = nameFromId(id,name);
      activeGame = String(id);
      state.sessions += 1;
      if (!state.unique.includes(String(id))) state.unique.push(String(id));
      state.daily.plays += 1;
      addRecent(id,gameName);
      if (unlock()) state.points += 5;
      save();
    },
    recent(id,name) {
      addRecent(id,name);
      const key=String(id);
      const builtIn=['tic','four','dice','memory','rps','guess','g2048','simon','word','math','reaction','neon-reflex','pattern-pulse'];
      if(!builtIn.includes(key)){
        state.sessions+=1;
        if(!state.unique.includes(key))state.unique.push(key);
        state.daily.plays+=1;
        if(unlock())state.points+=5;
      }
      save();
    },
    favorite(id,name,saved) {
      const item={id:String(id),name:nameFromId(id,name)};
      state.favorites = saved
        ? [item,...state.favorites.filter(x=>x.id!==item.id)]
        : state.favorites.filter(x=>x.id!==item.id);
      unlock(); save();
    },
    clearFavorites(scope='all') {
      if (scope === 'browser') state.favorites = state.favorites.filter(item => String(item.id).startsWith('legacy:'));
      else if (scope === 'legacy') state.favorites = state.favorites.filter(item => !String(item.id).startsWith('legacy:'));
      else state.favorites = [];
      save();
    },
    finish(id,outcome,points,extra) {
      const gameId=String(id || activeGame || 'game');
      const score=Math.max(0,Math.min(10000,Number(points)||0));
      state.completions += 1;
      if (outcome === 'win') state.wins += 1;
      state.points += score;
      state.weekly.points += score;
      state.weekly.matches += 1;
      state.daily.complete = true;
      if (!state.daily.rewarded) {
        state.daily.rewarded = true;
        state.points += 10;
        state.weekly.points += 10;
      }
      const gameName=nameFromId(gameId);
      state.results.unshift({id:gameId,name:gameName,outcome:String(outcome||'complete'),score,at:new Date().toISOString(),detail:extra||''});
      state.results=state.results.slice(0,40);
      unlock(); save();
      activeGame=null;
    }
  };

  // Bring forward favourites saved by the older catalogue tools.
  const legacy = read('playworld-favorites', []);
  if (Array.isArray(legacy)) legacy.forEach(name => {
    if (typeof name === 'string' && !state.favorites.some(x=>x.name===name)) state.favorites.push({id:'legacy:'+name,name});
  });

  // Restore discovery preferences on this device.
  const prefs = read(PREFS, {});
  const preferenceIds = ['browser-games-category','browser-games-price','browser-games-device','browser-games-mode','browser-games-sort'];
  preferenceIds.forEach(id => {
    const control=document.getElementById(id);
    if (control && id === 'browser-games-price' && prefs[id] === 'paid') {
      control.value='all';
      prefs[id]='all';
      write(PREFS,prefs);
    } else if (control && typeof prefs[id] === 'string' && [...control.options].some(o=>o.value===prefs[id] && !o.disabled)) {
      control.value=prefs[id];
      control.dispatchEvent(new Event('change',{bubbles:true}));
    }
    control?.addEventListener('change',()=>{
      const next=read(PREFS,{});
      next[id]=control.value;
      write(PREFS,next);
    });
  });

  const library=document.createElement('section');
  library.id='my-library';
  library.className='section pw-panel';
  library.innerHTML='<div class="section-head"><div><p class="eyebrow">YOUR SPACE · SAVED ON THIS DEVICE</p><h2>My Library</h2></div><p>Your favourites, recent games, progress and achievements. No account required; this library stays in this browser only.</p></div><div class="pw-stats" data-pw-stats></div><div class="pw-preferences"><h3>Saved discovery preferences</h3><p data-pw-preferences>Your search filters are saved automatically in this browser.</p><button type="button" data-pw-open-filters>Open discovery filters ↓</button></div><div class="pw-library-columns"><div><h3>Saved favourites</h3><div class="pw-chip-list" data-pw-favourites></div></div><div><h3>Recently played</h3><div class="pw-chip-list" data-pw-recent></div></div></div><div class="pw-achievements"><h3>Achievements</h3><div class="pw-achievement-list" data-pw-achievements></div></div><div class="pw-data-tools"><div><h3>Your data, your choice</h3><p>Export a copy of your local PlayWorld library or clear the saved data from this browser. Nothing is uploaded by these actions.</p></div><div class="pw-data-actions"><button type="button" data-pw-export>Export my data</button><button type="button" data-pw-reset>Reset local data</button></div><p class="pw-data-status" data-pw-data-status aria-live="polite"></p></div>';
  const root=document.getElementById('browser-library');
  if (root) root.parentNode.insertBefore(library,root);
  if(root){
    const highlights=document.createElement('section');highlights.className='pw-discovery-highlights';highlights.id='discovery-highlights';
    highlights.innerHTML='<div class="section-head"><div><p class="eyebrow">DISCOVER SOMETHING NEW</p><h2>Game highlights</h2></div><p>Browse recorded popularity, recent additions and trending picks based on recent listings plus recorded plays.</p></div><section class="pw-shelf-section"><div class="pw-shelf-heading"><h3>Trending picks</h3><p>Recent listings with recorded activity</p></div><div class="pw-shelf-grid" data-pw-shelf="trending"></div></section><section class="pw-shelf-section"><div class="pw-shelf-heading"><h3>Recently Added</h3><p>Newest listing dates first</p></div><div class="pw-shelf-grid" data-pw-shelf="recent"></div></section><section class="pw-shelf-section"><div class="pw-shelf-heading"><h3>Popular</h3><p>Highest recorded play counts</p></div><div class="pw-shelf-grid" data-pw-shelf="popular"></div></section>';
    const catalogueGrid=root.querySelector('#browser-games-grid');
    if(catalogueGrid)catalogueGrid.insertAdjacentElement('beforebegin',highlights);
  }

  const challenges=document.createElement('section');
  challenges.id='play-challenges';
  challenges.className='section pw-panel pw-challenges';
  challenges.innerHTML='<div class="section-head"><div><p class="eyebrow">PLAY · EARN · IMPROVE</p><h2>Challenges & Leaderboard</h2></div><p>Take a daily challenge, build your weekly score and track your personal bests. Scores are stored locally on this device, not shared online.</p></div><div class="pw-challenge-grid"><article class="pw-challenge-card"><span class="pw-kicker">DAILY CHALLENGE</span><h3>Finish one mini-game</h3><p data-pw-daily>Complete any built-in mini-game today to earn a 10-point bonus.</p><div class="pw-progress"><i data-pw-daily-bar></i></div></article><article class="pw-challenge-card"><span class="pw-kicker">WEEKLY CHALLENGE</span><h3>Earn 50 points</h3><p data-pw-weekly>Play mini-games and collect 50 points this week.</p><div class="pw-progress"><i data-pw-weekly-bar></i></div></article><article class="pw-challenge-card"><span class="pw-kicker">LOCAL PLAYWORLD CUP</span><h3>Complete three rounds</h3><p data-pw-tournament>Finish three mini-game rounds to complete your weekly local cup.</p><div class="pw-progress"><i data-pw-tournament-bar></i></div></article></div><div class="pw-library-columns"><div><h3>Personal leaderboard</h3><p class="pw-muted">Your best scores on this browser. This is not a global or online ranking.</p><div data-pw-leaderboard></div></div><div><h3>Recent results</h3><div data-pw-results></div></div></div>';
  if (root) root.insertAdjacentElement('afterend',challenges);

  function launchLocal(id) {
    const button = document.querySelector('[data-game="' + id + '"], [data-extra-game="' + id + '"], [data-pw-game="' + id + '"]');
    if (button) button.click();
  }
  function makeChip(text) {
    const a=document.createElement('a');a.className='pw-chip';a.textContent=text;a.href='#browser-library';
    a.addEventListener('click',event=>{
      event.preventDefault();
      const local=catalogue.find(game=>game.localGame&&game.title===text);
      if(local){launchLocal(local.id);return;}
      const search=document.getElementById('browser-games-search');
      if(search){
        ['browser-games-category','browser-games-price','browser-games-device','browser-games-mode'].forEach(id=>{const control=document.getElementById(id);if(control){control.value='all';control.dispatchEvent(new Event('change',{bubbles:true}));}});
        const favOnly=document.getElementById('browser-games-favorites');if(favOnly){favOnly.checked=false;favOnly.dispatchEvent(new Event('change',{bubbles:true}));}
        search.value=text;search.dispatchEvent(new Event('input',{bubbles:true}));
      }
      document.getElementById('browser-library')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
    });
    return a;
  }
  function renderProgress() {
    if(!library.isConnected || !challenges.isConnected) return;
    const stats=library.querySelector('[data-pw-stats]');
    stats.replaceChildren();
    [['Games opened',state.sessions],['Finished rounds',state.completions],['PlayWorld points',state.points],['Favourites',state.favorites.length]].forEach(([label,value])=>{
      const item=document.createElement('div');item.className='pw-stat';
      const strong=document.createElement('strong');strong.textContent=Number(value).toLocaleString();
      const small=document.createElement('span');small.textContent=label;
      item.append(strong,small);stats.append(item);
    });
    const prefText=library.querySelector('[data-pw-preferences]');
    const savedPrefs=read(PREFS,{});
    const filterLabels={
      'browser-games-category':{all:'All genres',puzzle:'Puzzle',arcade:'Arcade',racing:'Racing',sports:'Sports',simulation:'Simulation',platformer:'Platformer',cozy:'Cozy',casual:'Casual'},
      'browser-games-price':{all:'Any price status',free:'Free on PlayWorld',paid:'Paid pricing not supplied',unknown:'Price not verified'},
      'browser-games-device':{all:'Any device',mobile:'Mobile-friendly',desktop:'Not marked mobile-friendly',unknown:'Device not specified'},
      'browser-games-mode':{all:'Any player mode',multi:'Multiplayer (listed)',solo:'Single-player (listed)',unknown:'Player mode not specified'},
      'browser-games-sort':{popular:'Popular first',newest:'Recently added',az:'Name A–Z',za:'Name Z–A'}
    };
    const parts=Object.entries(filterLabels).map(([id,labels])=>labels[savedPrefs[id]||'all']).filter(Boolean);
    prefText.textContent=parts.length?'Saved filters: '+parts.join(' · '):'No special filters saved. Your preferences will appear here when you change the discovery controls.';
    const favs=library.querySelector('[data-pw-favourites]');favs.replaceChildren();
    state.favorites.slice(0,12).forEach(item=>favs.append(makeChip(item.name)));
    if(!state.favorites.length){const p=document.createElement('p');p.className='pw-muted';p.textContent='Tap the star on a game card to save it here.';favs.append(p);}
    const rec=library.querySelector('[data-pw-recent]');rec.replaceChildren();
    state.recent.slice(0,8).forEach(item=>rec.append(makeChip(item.name)));
    if(!state.recent.length){const p=document.createElement('p');p.className='pw-muted';p.textContent='Games you open will appear here.';rec.append(p);}
    const ach=library.querySelector('[data-pw-achievements]');ach.replaceChildren();
    achievements.forEach(([id,title,description])=>{
      const item=document.createElement('div');item.className='pw-achievement'+(state.achievements.includes(id)?' unlocked':'');
      const mark=document.createElement('span');mark.textContent=state.achievements.includes(id)?'★':'◇';
      const body=document.createElement('div');const strong=document.createElement('strong');strong.textContent=title;
      const p=document.createElement('p');p.textContent=description;body.append(strong,p);item.append(mark,body);ach.append(item);
    });
    const dailyDone=state.daily.complete;
    challenges.querySelector('[data-pw-daily]').textContent=dailyDone?'Complete! Your daily 10-point bonus has been added.':'Complete any built-in mini-game today to earn a 10-point bonus.';
    challenges.querySelector('[data-pw-daily-bar]').style.width=dailyDone?'100%':'0%';
    const weekly=Math.min(50,state.weekly.points);
    challenges.querySelector('[data-pw-weekly]').textContent=weekly>=50?'Weekly target reached! Keep playing for a new personal best.':weekly+' / 50 points earned this week.';
    challenges.querySelector('[data-pw-weekly-bar]').style.width=(weekly/50*100)+'%';
    const matches=Math.min(3,state.weekly.matches);
    challenges.querySelector('[data-pw-tournament]').textContent=matches>=3?'Cup complete! You finished three rounds on this device.':matches+' / 3 rounds completed this week.';
    challenges.querySelector('[data-pw-tournament-bar]').style.width=(matches/3*100)+'%';
    const leaderboard=challenges.querySelector('[data-pw-leaderboard]');leaderboard.replaceChildren();
    const bestByGame=new Map();
    state.results.forEach(result=>{const old=bestByGame.get(result.id);if(!old||result.score>old.score)bestByGame.set(result.id,result);});
    const best=[...bestByGame.values()].sort((a,b)=>b.score-a.score).slice(0,8);
    if(!best.length){const p=document.createElement('p');p.className='pw-muted';p.textContent='Finish a mini-game to create your first personal score.';leaderboard.append(p);}
    best.forEach((item,index)=>{
      const row=document.createElement('div');row.className='pw-leader-row';
      const rank=document.createElement('b');rank.textContent='#'+(index+1);
      const title=document.createElement('span');title.textContent=item.name;
      const score=document.createElement('strong');score.textContent=item.score+' pts';
      row.append(rank,title,score);leaderboard.append(row);
    });
    const results=challenges.querySelector('[data-pw-results]');results.replaceChildren();
    state.results.slice(0,6).forEach(item=>{
      const row=document.createElement('div');row.className='pw-result-row';
      const label=document.createElement('span');label.textContent=item.name+' · '+item.outcome;
      const score=document.createElement('strong');score.textContent=item.score+' pts';
      row.append(label,score);results.append(row);
    });
    if(!state.results.length){const p=document.createElement('p');p.className='pw-muted';p.textContent='Your completed rounds will appear here.';results.append(p);}
  }
  library.querySelector('[data-pw-open-filters]')?.addEventListener('click',()=>{document.getElementById('browser-library')?.scrollIntoView({behavior:'smooth',block:'start'});document.getElementById('browser-games-search')?.focus();});
  library.querySelector('[data-pw-export]')?.addEventListener('click',()=>{
    const data={exportedAt:new Date().toISOString(),progress:state,discoveryPreferences:read(PREFS,{}),difficulty:safeGet(DIFFICULTY,'normal'),soundEnabled:read(SOUND,false),browserFavourites:read('playworld-browser-favorites',[]),browserRecent:read('playworld-browser-recent',[]),legacyFavourites:read('playworld-favorites',[]),legacyRecent:read('playworld-recent',[])};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='playworld-my-library.json';document.body.append(link);link.click();link.remove();URL.revokeObjectURL(url);
    library.querySelector('[data-pw-data-status]').textContent='Your PlayWorld data export has been prepared on this device.';
  });
  library.querySelector('[data-pw-reset]')?.addEventListener('click',()=>{
    if(!window.confirm('Clear your saved PlayWorld favourites, recent games, scores, achievements and preferences from this browser? This cannot be undone unless you exported a copy first.'))return;
    ['playworld-progress-v1','playworld-discovery-preferences','playworld-difficulty','playworld-sound-enabled','playworld-browser-favorites','playworld-browser-recent','playworld-favorites','playworld-recent'].forEach(key=>{try{localStorage.removeItem(key);}catch{}});
    state=fresh();difficulty='normal';soundEnabled=false;window.playWorldDifficulty='normal';
    const difficultyControl=document.getElementById('pw-difficulty');if(difficultyControl)difficultyControl.value='normal';
    const soundControl=document.getElementById('pw-sound');if(soundControl)soundControl.checked=false;
    ['browser-games-search','browser-games-category','browser-games-price','browser-games-device','browser-games-mode','browser-games-sort'].forEach((id)=>{const control=document.getElementById(id);if(control){control.value=id==='browser-games-search'?'':id==='browser-games-sort'?'popular':'all';control.dispatchEvent(new Event(id==='browser-games-search'?'input':'change',{bubbles:true}));}});
    const favOnly=document.getElementById('browser-games-favorites');if(favOnly)favOnly.checked=false;
    window.dispatchEvent(new CustomEvent('playworld:reset'));
    save();renderProgress();library.querySelector('[data-pw-data-status]').textContent='Local PlayWorld data has been cleared from this browser.';
  });
  window.addEventListener('playworld:progress',renderProgress);
  preferenceIds.forEach(id=>document.getElementById(id)?.addEventListener('change',renderProgress));
  document.getElementById('browser-games-reset')?.addEventListener('click',()=>{
    const defaults={'browser-games-category':'all','browser-games-price':'all','browser-games-device':'all','browser-games-mode':'all','browser-games-sort':'popular'};
    write(PREFS,defaults);renderProgress();
  });
  renderProgress();

  // A few editor-selected highlights, all driven by the real catalogue fields.
  function renderShelf(host,items,emptyText) {
    if(!host)return;
    host.replaceChildren();
    if(!items.length){const p=document.createElement('p');p.className='pw-muted';p.textContent=emptyText;host.append(p);return;}
    items.forEach(game=>{
      const card=document.createElement('article');card.className='pw-shelf-card';
      const icon=document.createElement('span');icon.className='pw-shelf-icon';icon.textContent=({racing:'🏁',sports:'🏆',puzzle:'🧩',arcade:'🕹️',simulation:'🏙️',cozy:'🌿',platformer:'🪜',casual:'🎮'}[(game.genres||[])[0]]||'🎮');
      const title=document.createElement('strong');title.textContent=game.title;
      const detail=document.createElement('small');
      detail.textContent=game.localGame?'Free · Play on this page':(Number(game.plays||0).toLocaleString()+' recorded plays · '+(game.listedOn||'listing date not supplied'));
      const action=game.localGame?document.createElement('button'):document.createElement('a');
      action.className='pw-shelf-action';action.textContent=game.localGame?'Play':'Open listing ↗';
      if(game.localGame){action.type='button';action.addEventListener('click',()=>launchLocal(game.id));}
      else {action.href=game.pageUrl;action.target='_blank';action.rel='noopener noreferrer';action.addEventListener('click',()=>window.PlayWorldProgress.recent(game.id,game.title));}
      card.append(icon,title,detail,action);host.append(card);
    });
  }
  function drawHighlights() {
    const source=catalogue.filter(g=>!g.localGame);
    const recent=source.filter(g=>g.listedOn).sort((a,b)=>String(b.listedOn).localeCompare(String(a.listedOn)));
    const popular=[...source].sort((a,b)=>Number(b.plays||0)-Number(a.plays||0)||Number(b.upvotes||0)-Number(a.upvotes||0));
    const cutoff=new Date();cutoff.setDate(cutoff.getDate()-30);
    const fresh=source.filter(g=>g.listedOn && new Date(g.listedOn+'T00:00:00')>=cutoff);
    const trending=(fresh.length?fresh:recent).slice().sort((a,b)=>Number(b.plays||0)-Number(a.plays||0)||String(b.listedOn||'').localeCompare(String(a.listedOn||'')));
    renderShelf(document.querySelector('[data-pw-shelf="trending"]'),trending.slice(0,6),'No recently listed titles are available yet.');
    renderShelf(document.querySelector('[data-pw-shelf="recent"]'),recent.slice(0,6),'New arrivals will appear here when the provider supplies listing dates.');
    renderShelf(document.querySelector('[data-pw-shelf="popular"]'),popular.slice(0,6),'Popularity data is not available right now.');
  }
  window.addEventListener('playworld:catalogue-ready',event=>{
    catalogue=Array.isArray(event.detail?.games)?event.detail.games:[];
    const known=new Map(catalogue.map(g=>[String(g.id),g]));
    const favIds=read('playworld-browser-favorites',[]);
    if(Array.isArray(favIds)) favIds.forEach(id=>{const game=known.get(String(id));if(game&&!state.favorites.some(x=>x.id===String(id)))state.favorites.push({id:String(id),name:game.title});});
    const recentIds=read('playworld-browser-recent',[]);
    if(Array.isArray(recentIds)) recentIds.slice(0,6).reverse().forEach(id=>{const game=known.get(String(id));if(game&&!state.recent.some(x=>x.id===String(id)))addRecent(id,game.title);});
    unlock();save();drawHighlights();
  });

  // New original PlayWorld mini-games, with touch-first controls.
  const playGrid=document.querySelector('.play-grid');
  if(playGrid){
    const additions=document.createElement('div');additions.className='pw-playzone-additions';
    additions.innerHTML='<div class="pw-playzone-head"><div><p class="eyebrow">PLAYZONE ORIGINALS</p><h3>New PlayWorld challenges</h3><p>Two original quick games, designed for mouse, keyboard and touch. Difficulty applies to games with adjustable challenge levels.</p></div><div class="pw-settings"><label>Difficulty <select id="pw-difficulty"><option value="easy">Easy</option><option value="normal">Normal</option><option value="hard">Hard</option></select></label><label class="pw-sound-toggle"><input type="checkbox" id="pw-sound"> Sound effects</label></div></div><div class="pw-original-grid"><article class="game-card"><div class="card-visual mini-art pw-neon-art">⚡</div><div class="card-body"><div class="card-meta"><span class="tag">REFLEX</span><span class="difficulty">5 rounds · Solo</span></div><h3>Neon Reflex</h3><p>Wait for the green signal, then tap as quickly as you can.</p><button class="play-button" type="button" data-pw-game="neon-reflex">Play original <span>→</span></button></div></article><article class="game-card"><div class="card-visual mini-art pw-pattern-art">🟣</div><div class="card-body"><div class="card-meta"><span class="tag">MEMORY</span><span class="difficulty">3 rounds · Solo</span></div><h3>Pattern Pulse</h3><p>Watch the colour sequence and repeat it in the same order.</p><button class="play-button" type="button" data-pw-game="pattern-pulse">Play original <span>→</span></button></div></article></div>';
    playGrid.insertAdjacentElement('afterend',additions);
  }
  let difficulty=safeGet(DIFFICULTY,'normal');
  if(!['easy','normal','hard'].includes(difficulty))difficulty='normal';
  window.playWorldDifficulty=difficulty;
  const difficultySelect=document.getElementById('pw-difficulty');
  if(difficultySelect){difficultySelect.value=difficulty;difficultySelect.addEventListener('change',()=>{difficulty=difficultySelect.value;window.playWorldDifficulty=difficulty;try{localStorage.setItem(DIFFICULTY,difficulty);}catch{}});}
  let soundEnabled=read(SOUND,false)===true;
  const soundToggle=document.getElementById('pw-sound');
  if(soundToggle){soundToggle.checked=soundEnabled;soundToggle.addEventListener('change',()=>{soundEnabled=soundToggle.checked;write(SOUND,soundEnabled);});}
  function beep(freq=540,duration=0.07){
    if(!soundEnabled)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
      const ctx=new Audio();const oscillator=ctx.createOscillator();const gain=ctx.createGain();
      oscillator.type='sine';oscillator.frequency.value=freq;gain.gain.value=0.035;
      oscillator.connect(gain);gain.connect(ctx.destination);oscillator.start();oscillator.stop(ctx.currentTime+duration);
      oscillator.onended=()=>ctx.close();
    }catch{}
  }
  document.addEventListener('click',event=>{if(event.target.closest('#game-area, .pw-original-grid'))beep();},true);

  let activePlayCleanup=()=>{};
  function openPanel(name,html){
    const area=document.getElementById('game-area'),title=document.getElementById('game-title'),content=document.getElementById('game-content');
    title.textContent=name;content.replaceChildren();const wrapper=document.createElement('div');wrapper.className='pw-game-panel';wrapper.innerHTML=html;content.append(wrapper);
    area.hidden=false;area.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
  }
  function launchOriginal(id,name){
    window.PlayWorldCleanup?.();
    window.PlayWorldProgress.start(id,name);
    if(id==='neon-reflex') playReflex(); else playPattern();
  }
  document.querySelectorAll('[data-pw-game]').forEach(button=>button.addEventListener('click',()=>launchOriginal(button.dataset.pwGame,button.dataset.pwGame==='neon-reflex'?'Neon Reflex':'Pattern Pulse')));

  function playReflex(){
    let round=0,times=[],ready=false,started=0,timer=null,finished=false;
    const area=document.getElementById('game-content');
    activePlayCleanup=()=>{clearTimeout(timer);finished=true;ready=false;};
    window.PlayWorldCleanup=()=>{try{activePlayCleanup();}catch{}};
    const maxRounds=5;
    const paint=message=>{
      openPanel('Neon Reflex','<p class="status" data-reflex-message>'+message+'</p><div class="pw-reflex-stage"><button type="button" data-reflex-tap>START ROUND</button></div><p class="status" data-reflex-progress>Round '+(round+1)+' of '+maxRounds+' · Best time: '+(times.length?Math.min(...times)+' ms':'—')+'</p><button type="button" class="restart" data-reflex-again>Restart challenge</button>');
      area.querySelector('[data-reflex-tap]').addEventListener('click',tap);
      area.querySelector('[data-reflex-again]').addEventListener('click',()=>{clearTimeout(timer);round=0;times=[];ready=false;finished=false;paint('Ready? Wait for the green signal.');});
    };
    const next=()=>{
      ready=false;
      const button=area.querySelector('[data-reflex-tap]');
      const message=area.querySelector('[data-reflex-message]');
      button.textContent='WAIT…';button.classList.remove('ready');
      message.textContent='Wait for green. Do not tap early.';
      timer=setTimeout(()=>{
        if(finished)return;
        ready=true;started=performance.now();button.textContent='TAP NOW!';button.classList.add('ready');
        message.textContent='GO! Tap the green button!';
      },900+Math.random()*1800);
    };
    function tap(){
      if(finished)return;
      if(round===0 && !ready && times.length===0 && area.querySelector('[data-reflex-tap]').textContent==='START ROUND'){
        round=1;next();return;
      }
      if(!ready){clearTimeout(timer);round=Math.max(0,round-1);paint('Too early! Wait for the green signal and try again.');return;}
      const elapsed=Math.round(performance.now()-started);times.push(elapsed);ready=false;
      if(times.length>=maxRounds){
        finished=true;const average=Math.round(times.reduce((a,b)=>a+b,0)/times.length);
        const points=Math.max(5,Math.round(100-average/8));
        window.PlayWorldProgress.finish('neon-reflex','win',points,average+' ms average');
        openPanel('Neon Reflex','<p class="status">Challenge complete! Average reaction time: <strong>'+average+' ms</strong>.</p><p class="status">Your score: '+points+' points.</p><p class="status">Round times: '+times.join(' · ')+' ms</p><button type="button" class="restart" data-reflex-replay>Play again</button>');
        area.querySelector('[data-reflex-replay]').addEventListener('click',()=>{launchOriginal('neon-reflex','Neon Reflex');});
      }else{
        round+=1;paint('Nice! '+elapsed+' ms. Get ready for the next round.');next();
      }
    }
    paint('Ready? Wait for the green signal.');
  }

  function playPattern(){
    const colours=['lime','violet','cyan','amber'];
    const labels=['Green','Purple','Blue','Amber'];
    let round=1,sequence=[],input=[],showing=false,done=false;
    const pendingTimers=[];
    const schedule=(fn,ms)=>{const timer=setTimeout(()=>{const i=pendingTimers.indexOf(timer);if(i>=0)pendingTimers.splice(i,1);fn();},ms);pendingTimers.push(timer);return timer;};
    activePlayCleanup=()=>{pendingTimers.forEach(clearTimeout);pendingTimers.length=0;done=true;showing=false;};
    window.PlayWorldCleanup=()=>{try{activePlayCleanup();}catch{}};
    const targetRounds=3;
    const sequenceBase=difficulty==='easy'?2:difficulty==='hard'?4:3;
    const area=document.getElementById('game-content');
    const makeSequence=length=>Array.from({length},()=>Math.floor(Math.random()*colours.length));
    function draw(message){
      openPanel('Pattern Pulse','<p class="status" data-pattern-message>'+message+'</p><div class="pw-pattern-lights" data-pattern-lights></div><div class="pw-pattern-buttons">'+colours.map((c,i)=>'<button type="button" class="pw-pattern-button '+c+'" data-pattern-choice="'+i+'">'+labels[i]+'</button>').join('')+'</div><p class="status" data-pattern-round>Round '+round+' of '+targetRounds+'</p><button type="button" class="restart" data-pattern-start>Show pattern</button>');
      area.querySelectorAll('[data-pattern-choice]').forEach(button=>button.addEventListener('click',()=>choose(Number(button.dataset.patternChoice))));
      area.querySelector('[data-pattern-start]').textContent=done?'Play again':'Show pattern';
      area.querySelector('[data-pattern-start]').addEventListener('click',()=>{if(done)launchOriginal('pattern-pulse','Pattern Pulse');else showSequence();});
    }
    function showSequence(){
      if(showing||done)return;
      showing=true;input=[];sequence=makeSequence(sequenceBase+round-1);
      const lights=area.querySelector('[data-pattern-lights]');const message=area.querySelector('[data-pattern-message]');
      message.textContent='Watch carefully…';
      let index=0;
      const showNext=()=>{
        if(index>=sequence.length){lights.replaceChildren();message.textContent='Your turn! Repeat the pattern.';showing=false;return;}
        lights.textContent=labels[sequence[index]];
        lights.className='pw-pattern-lights '+colours[sequence[index]];
        index++;
        schedule(()=>{lights.textContent='';lights.className='pw-pattern-lights';schedule(showNext,180);},500);
      };
      showNext();
    }
    function choose(value){
      if(showing||done||!sequence.length)return;
      input.push(value);beep(380+value*90,0.09);
      if(input[input.length-1]!==sequence[input.length-1]){
        done=true;window.PlayWorldProgress.finish('pattern-pulse','loss',Math.max(5,(round-1)*10),'Reached round '+round);
        draw('Not quite. You completed '+(round-1)+' rounds.');
        return;
      }
      if(input.length===sequence.length){
        if(round>=targetRounds){
          done=true;const points=round*10+sequence.length*2;
          window.PlayWorldProgress.finish('pattern-pulse','win',points,'Completed all patterns');
          draw('Perfect! You completed all three patterns and earned '+points+' points.');
        }else{
          round+=1;draw('Correct! Round '+(round-1)+' complete. Ready for the next pattern?');
        }
      }
    }
    draw('Press “Show pattern” to begin. Repeat the colours in order.');
  }

  // Track clicks in the original catalogue and its saved local favourites.
  document.addEventListener('click',event=>{
    const fav=event.target.closest('.favorite-button');
    if(fav){
      const card=fav.closest('.catalog-card');const name=card?.querySelector('h3')?.textContent?.trim()||'Game';
      window.PlayWorldProgress.favorite('legacy:'+name,name,fav.getAttribute('aria-pressed')==='true');
    }
    const launched=event.target.closest('.play-button[data-game]');
    if(launched){const card=launched.closest('.game-card');if(card)window.PlayWorldProgress.recent(launched.dataset.game,card.querySelector('h3')?.textContent||launched.dataset.game);}
  });
})();