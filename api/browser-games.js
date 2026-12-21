import { db } from 'hatchable';

export const access = 'public';
export const methods = ['GET'];

const SOURCE = 'https://foundplay.io/data/browser-games.json';
const MAX_TOTAL = 1000;
const ALLOWED = new Set([
  'puzzle', 'arcade', 'platformer', 'racing', 'sports', 'simulation',
  'cozy', 'educational', 'card', 'board', 'rhythm', 'music', 'idle',
  'casual', 'sandbox', 'word', 'trivia', 'math', 'logic', 'building',
  'creative', 'tycoon', 'management', 'family', 'party'
]);
const BLOCKED_GENRES = new Set([
  'action', 'shooter', 'horror', 'survival', 'fighting', 'battle royale',
  'war', 'adventure', 'rpg', 'strategy'
]);
const BLOCKED_WORDS = new Set([
  'shooter','shooting','gun','guns','weapon','weapons','war','warrior',
  'combat','battle','fight','fighting','kill','murder','zombie','horror',
  'survival','blood','violence','bomb','explosive','tactical','military',
  'knife','sword','casino','betting','gambling','poker','drug','alcohol',
  'beer','wine','vape'
]);

const FALLBACK_GAMES = [
  {id:'tic',title:'Tic-Tac-Toe',imageUrl:'/images/mini-tic-tac-toe.svg',genres:['board','puzzle'],tags:['two players','classic'],host:'PlayWorld',phone:true,multiplayer:true,description:'A local two-player classic. Take turns and get three in a row.',priceStatus:'free',localGame:true},
  {id:'four',title:'Four in a Row',imageUrl:'/images/mini-four-in-a-row.svg',genres:['board','puzzle'],tags:['two players','strategy'],host:'PlayWorld',phone:true,multiplayer:true,description:'Drop discs and connect four before your opponent.',priceStatus:'free',localGame:true},
  {id:'dice',title:'Dice Party',imageUrl:'/images/mini-dice-party.svg',genres:['party','casual'],tags:['dice','1–4 players'],host:'PlayWorld',phone:true,multiplayer:true,description:'A local pass-and-play dice game for up to four players.',priceStatus:'free',localGame:true},
  {id:'memory',title:'Memory Match',imageUrl:'/images/mini-memory-match.svg',genres:['puzzle','casual'],tags:['memory','matching'],host:'PlayWorld',phone:true,multiplayer:false,description:'Flip cards and find every matching pair.',priceStatus:'free',localGame:true},
  {id:'rps',title:'Rock Paper Scissors',imageUrl:'/images/mini-rock-paper-scissors.svg',genres:['casual','party'],tags:['quick game','computer opponent'],host:'PlayWorld',phone:true,multiplayer:false,description:'Play a quick round against the computer.',priceStatus:'free',localGame:true},
  {id:'guess',title:'Number Guess',imageUrl:'/images/mini-number-guess.svg',genres:['puzzle','educational'],tags:['numbers','logic'],host:'PlayWorld',phone:true,multiplayer:false,description:'Find the secret number in as few attempts as possible.',priceStatus:'free',localGame:true},
  {id:'g2048',title:'2048',imageUrl:'/images/mini-2048.svg',genres:['puzzle','logic'],tags:['numbers','single-player'],host:'PlayWorld',phone:true,multiplayer:false,description:'Combine matching number tiles and try to reach 2048.',priceStatus:'free',localGame:true},
  {id:'simon',title:'Simon Says',imageUrl:'/images/mini-simon-says.svg',genres:['puzzle','logic'],tags:['memory','sequence'],host:'PlayWorld',phone:true,multiplayer:false,description:'Watch and repeat the growing colour sequence.',priceStatus:'free',localGame:true},
  {id:'word',title:'Word Scramble',imageUrl:'/images/mini-word-scramble.svg',genres:['word','puzzle'],tags:['words','spelling'],host:'PlayWorld',phone:true,multiplayer:false,description:'Unscramble the letters to find the hidden word.',priceStatus:'free',localGame:true},
  {id:'math',title:'Math Sprint',imageUrl:'/images/mini-math-sprint.svg',genres:['math','educational'],tags:['arithmetic','timed'],host:'PlayWorld',phone:true,multiplayer:false,description:'Solve quick arithmetic questions before time runs out.',priceStatus:'free',localGame:true},
  {id:'reaction',title:'Reaction Test',imageUrl:'/images/mini-reaction-test.svg',genres:['arcade','casual'],tags:['reaction','reflex'],host:'PlayWorld',phone:true,multiplayer:false,description:'Wait for the green signal and test your reaction time.',priceStatus:'free',localGame:true},
  {id:'neon-reflex',title:'Neon Reflex',imageUrl:'/images/mini-neon-reflex.svg',genres:['arcade','casual'],tags:['reaction','five rounds'],host:'PlayWorld',phone:true,multiplayer:false,description:'Complete five reaction rounds and track your average time.',priceStatus:'free',localGame:true},
  {id:'pattern-pulse',title:'Pattern Pulse',imageUrl:'/images/mini-pattern-pulse.svg',genres:['puzzle','logic'],tags:['memory','colour sequence'],host:'PlayWorld',phone:true,multiplayer:false,description:'Remember and repeat the colour pattern across three rounds.',priceStatus:'free',localGame:true}
].map(game => ({...game,pageUrl:null,imageSource:'PlayWorld original mini-game',listedOn:'',plays:0,upvotes:0,source:'PlayWorld built-in games'}));

function sendFallback(res, reason) {
  console.warn('Serving PlayWorld built-in backup catalogue:', reason);
  res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
  res.setHeader('X-PlayWorld-Catalogue', 'backup');
  return res.status(200).json({
    source:'PlayWorld backup',
    sourceUrl:null,
    updatedAt:'',
    fallback:true,
    fallbackReason:'The external catalogue is temporarily unavailable.',
    totalAvailable:FALLBACK_GAMES.length,
    externalTotal:0,
    builtInCount:FALLBACK_GAMES.length,
    total:FALLBACK_GAMES.length,
    games:FALLBACK_GAMES
  });
}

async function sendCachedFallback(res, reason) {
  try {
    const cached = await db.query(
      'SELECT games, total_available, source_updated_at, cached_at FROM playworld_catalogue_cache WHERE cache_key = $1 LIMIT 1',
      ['primary']
    );
    const row = cached.rows?.[0];
    if (row && Array.isArray(row.games) && row.games.length) {
      const games = [...row.games, ...FALLBACK_GAMES];
      console.warn('Serving PlayWorld cached catalogue:', reason);
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=60');
      res.setHeader('X-PlayWorld-Catalogue', 'cached-backup');
      return res.status(200).json({
        source:'PlayWorld cached backup',
        sourceUrl:'https://foundplay.io/data',
        updatedAt:String(row.source_updated_at || ''),
        cachedAt:row.cached_at ? new Date(row.cached_at).toISOString() : '',
        fallback:true,
        fallbackReason:'The live catalogue is temporarily unavailable. Showing the last saved catalogue.',
        totalAvailable:Number(row.total_available) || row.games.length,
        externalTotal:row.games.length,
        builtInCount:FALLBACK_GAMES.length,
        total:games.length,
        games
      });
    }
  } catch (cacheError) {
    console.warn('PlayWorld cached catalogue unavailable:', String(cacheError));
  }
  return sendFallback(res, reason);
}

export default async function (req, res) {
  try {
    const upstream = await fetch(SOURCE, {
      timeout_ms:12000,
      headers:{'User-Agent':'PlayWorldGamesHub/1.0 (https://playworld-games-hub.hatchable.site)'}
    });
    if (!upstream.ok) return await sendCachedFallback(res, 'upstream HTTP ' + upstream.status);

    const payload = await upstream.json();
    const sourceGames = Array.isArray(payload.games) ? payload.games : [];
    const seen = new Set();
    const safeGames = [];

    for (const game of sourceGames) {
      if (!game || typeof game !== 'object') continue;
      const genres = Array.isArray(game.genres) ? game.genres.map(x => String(x).toLowerCase()) : [];
      const tags = Array.isArray(game.tags) ? game.tags.map(x => String(x)) : [];
      const title = String(game.title || '').trim().slice(0,160);
      const slug = String(game.slug || '').trim();
      const host = String(game.play_host || '').trim().slice(0,180);
      if (!title || !slug || !genres.some(g => ALLOWED.has(g))) continue;
      if (genres.some(g => BLOCKED_GENRES.has(g))) continue;

      const tokens = new Set([title,tags.join(' '),host].join(' ').toLowerCase().split(/[^a-z0-9]+/));
      if ([...BLOCKED_WORDS].some(word => tokens.has(word))) continue;

      const key = title.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
      if (!key || seen.has(key)) continue;
      seen.add(key);

      let listingUrl;
      try {
        listingUrl = new URL(String(game.foundplay_url || ''));
        if (listingUrl.protocol !== 'https:' || listingUrl.hostname !== 'foundplay.io' || !listingUrl.pathname.startsWith('/games/')) continue;
      } catch { continue; }

      const safeSlug = slug.replace(/[^a-z0-9-]/gi,'').slice(0,120);
      if (!safeSlug) continue;
      safeGames.push({
        id:safeSlug,
        title,
        genres,
        tags:tags.slice(0,5).map(tag=>tag.slice(0,60)),
        host,
        pageUrl:listingUrl.href,
        imageUrl:'https://foundplay.io/games/'+encodeURIComponent(safeSlug)+'/opengraph-image?6e33937533d86fb7',
        imageSource:'Foundplay game-page preview',
        phone:game.phone === true ? true : game.phone === false ? false : null,
        multiplayer:game.multiplayer === true ? true : game.multiplayer === false ? false : null,
        listedOn:/^\d{4}-\d{2}-\d{2}$/.test(String(game.listed_on||'')) ? String(game.listed_on) : '',
        plays:Number.isFinite(Number(game.plays)) && Number(game.plays)>=0 ? Number(game.plays) : 0,
        upvotes:Number.isFinite(Number(game.upvotes)) && Number(game.upvotes)>=0 ? Number(game.upvotes) : 0,
        description:String(game.description || '').slice(0,500),
        priceStatus:'unknown',
        localGame:false,
        source:'Foundplay'
      });
    }

    if (!safeGames.length) return await sendCachedFallback(res, 'no usable listings returned');
    safeGames.sort((a,b)=>b.plays-a.plays || b.upvotes-a.upvotes || a.title.localeCompare(b.title));
    const externalLimit=Math.max(0,MAX_TOTAL-FALLBACK_GAMES.length);
    const externalGames=safeGames.slice(0,externalLimit);
    const games=[...externalGames,...FALLBACK_GAMES];
    try {
      await db.query(
        'INSERT INTO playworld_catalogue_cache (cache_key, games, total_available, source_updated_at, cached_at) VALUES ($1, $2::jsonb, $3, $4, NOW()) ON CONFLICT (cache_key) DO UPDATE SET games = EXCLUDED.games, total_available = EXCLUDED.total_available, source_updated_at = EXCLUDED.source_updated_at, cached_at = NOW()',
        ['primary', JSON.stringify(externalGames), safeGames.length, String(payload.updated || '')]
      );
    } catch (cacheError) {
      console.warn('Could not refresh PlayWorld catalogue backup:', String(cacheError));
    }
    res.setHeader('Cache-Control','public, max-age=1800, s-maxage=1800');
    return res.json({
      source:'Foundplay',
      sourceUrl:'https://foundplay.io/data',
      updatedAt:String(payload.updated || ''),
      cachedAt:new Date().toISOString(),
      fallback:false,
      totalAvailable:safeGames.length,
      externalTotal:externalGames.length,
      builtInCount:FALLBACK_GAMES.length,
      total:games.length,
      games
    });
  } catch (error) {
    return await sendCachedFallback(res, String(error));
  }
}