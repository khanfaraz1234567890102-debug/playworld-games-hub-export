(() => {
  const root = document.getElementById('browser-library');
  if (!root) return;

  const grid = document.getElementById('browser-games-grid');
  const search = document.getElementById('browser-games-search');
  const category = document.getElementById('browser-games-category');
  const sort = document.getElementById('browser-games-sort');
  const favoritesOnly = document.getElementById('browser-games-favorites');
  const priceFilter = document.getElementById('browser-games-price');
  const deviceFilter = document.getElementById('browser-games-device');
  const modeFilter = document.getElementById('browser-games-mode');
  const clearFavorites = document.getElementById('browser-games-clear');
  const resetFilters = document.getElementById('browser-games-reset');
  const surprise = document.getElementById('browser-games-surprise');
  const status = document.getElementById('browser-games-status');
  const count = document.getElementById('browser-games-count');
  const pagination = document.getElementById('browser-games-pagination');
  const FAV_KEY = 'playworld-browser-favorites';
  const PAGE_SIZE = 30;
  const icons = {
    puzzle: '🧩', arcade: '🕹️', platformer: '🪜', racing: '🏁',
    sports: '🏆', simulation: '🏙️', cozy: '🌿', educational: '📚',
    card: '🃏', board: '♟️', rhythm: '🎵', music: '🎧', idle: '✨',
    casual: '🎮', sandbox: '🧱', word: '🔤', trivia: '💡',
    math: '➗', logic: '🧠', building: '🏗️', creative: '🎨',
    tycoon: '🏪', management: '📊', family: '🌈', party: '🎉'
  };

  let games = [];
  let favorites = readFavorites();
  let currentPage = 1;
  let loaded = false;

  function launchLocalGame(id) {
    const button = document.querySelector('[data-game="' + id + '"], [data-extra-game="' + id + '"], [data-pw-game="' + id + '"]');
    if (button) button.click();
    else status.textContent = 'This PlayWorld mini-game is temporarily unavailable. Try again from Play now.';
  }

  function readFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch { return []; }
  }
  function saveFavorites() {
    try { localStorage.setItem(FAV_KEY, JSON.stringify(favorites)); } catch {}
  }
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }
  function gameIcon(game) {
    const first = (game.genres || []).find(g => icons[g]);
    return icons[first] || '🎮';
  }
  function fallbackCover(game) {
    const escapeSvg = value => String(value || '').replace(/[&<>"]/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
    const genre = (game.genres || [])[0] || 'gaming';
    const palettes = {
      puzzle:['#172554','#6d28d9'], arcade:['#111827','#7c3aed'], racing:['#102a43','#0e7490'],
      sports:['#123524','#2563eb'], simulation:['#1f2937','#0f766e'], cozy:['#3b1d4a','#a16207'],
      educational:['#123047','#0f766e'], board:['#172554','#4338ca'], casual:['#312e81','#be185d'],
      word:['#123047','#6d28d9'], math:['#123047','#0f766e'], logic:['#172554','#4f46e5'],
      platformer:['#1e1b4b','#7c2d12'], party:['#3b0764','#be185d'], creative:['#312e81','#0e7490']
    };
    const colors = palettes[genre] || ['#172554','#6d28d9'];
    const title = escapeSvg(game.title || 'Game');
    const category = escapeSvg(genre.toUpperCase());
    const emoji = gameIcon(game);
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 320"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="' + colors[0] + '"/><stop offset="1" stop-color="' + colors[1] + '"/></linearGradient><radialGradient id="glow"><stop stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="512" height="320" fill="url(#bg)"/><circle cx="405" cy="75" r="190" fill="url(#glow)"/><path d="M0 270 180 145 310 225 512 95V320H0" fill="#fff" opacity=".07"/><circle cx="256" cy="125" r="83" fill="#fff" opacity=".09" stroke="#fff" stroke-opacity=".3" stroke-width="3"/><text x="256" y="157" text-anchor="middle" font-size="90">' + emoji + '</text><text x="256" y="245" text-anchor="middle" fill="#fff" font-family="Arial,sans-serif" font-size="27" font-weight="700">' + title.slice(0,34) + '</text><text x="256" y="282" text-anchor="middle" fill="#dbeafe" font-family="Arial,sans-serif" font-size="15" letter-spacing="4">' + category + ' · PLAYWORLD</text></svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  function filteredGames() {
    const q = (search.value || '').trim().toLowerCase();
    const cat = category.value;
    let result = games.filter(game => {
      const matchesText = !q || [
        game.title, (game.genres || []).join(' '),
        (game.tags || []).join(' '), game.host
      ].join(' ').toLowerCase().includes(q);
      const matchesCategory = cat === 'all' || (game.genres || []).includes(cat);
      const price = priceFilter?.value || 'all';
      const matchesPrice = price === 'all' || (price === 'free' && game.priceStatus === 'free') || (price === 'paid' && game.priceStatus === 'paid') || (price === 'unknown' && game.priceStatus === 'unknown');
      const device = deviceFilter?.value || 'all';
      const matchesDevice = device === 'all' || (device === 'mobile' && game.phone === true) || (device === 'desktop' && game.phone === false) || (device === 'unknown' && game.phone == null);
      const mode = modeFilter?.value || 'all';
      const matchesMode = mode === 'all' || (mode === 'multi' && game.multiplayer === true) || (mode === 'solo' && game.multiplayer === false) || (mode === 'unknown' && game.multiplayer == null);
      const matchesFavorite = !favoritesOnly.checked || favorites.includes(game.id);
      return matchesText && matchesCategory && matchesPrice && matchesDevice && matchesMode && matchesFavorite;
    });
    if (sort.value === 'az') result.sort((a, b) => a.title.localeCompare(b.title));
    if (sort.value === 'za') result.sort((a, b) => b.title.localeCompare(a.title));
    if (sort.value === 'newest') result.sort((a, b) => (b.listedOn || '').localeCompare(a.listedOn || ''));
    if (sort.value === 'popular') result.sort((a, b) => b.plays - a.plays || b.upvotes - a.upvotes);
    return result;
  }
  function makeCard(game) {
    const card = el('article', 'browser-game-card');
    const art = el('div', 'browser-game-art', gameIcon(game));
    const artLabel = el('span', 'browser-game-art-label', (game.genres || []).slice(0, 2).join(' · ').toUpperCase());
    if (game.imageUrl) {
      try {
        const imageUrl = new URL(game.imageUrl, window.location.origin);
        const isFoundplayPreview = imageUrl.origin === 'https://foundplay.io' && imageUrl.pathname.startsWith('/games/') && imageUrl.pathname.endsWith('/opengraph-image');
        const isPlayWorldCover = imageUrl.origin === window.location.origin && imageUrl.pathname.startsWith('/images/mini-') && imageUrl.pathname.endsWith('.svg');
        if (isFoundplayPreview || isPlayWorldCover) {
          const cover = el('img', 'browser-game-cover');
          cover.src = imageUrl.href;
          cover.alt = game.title + (isPlayWorldCover ? ' — PlayWorld original cover' : ' — game preview');
          cover.loading = 'lazy';
          cover.decoding = 'async';
          if (isFoundplayPreview) cover.referrerPolicy = 'no-referrer';
          cover.addEventListener('error', () => {
            cover.src = fallbackCover(game);
            cover.alt = game.title + ' — PlayWorld category artwork';
            art.classList.add('browser-game-art-image-missing');
            artLabel.textContent = 'PLAYWORLD ARTWORK · ' + (game.genres || []).slice(0, 1).join('').toUpperCase();
          }, { once: true });
          art.append(cover);
        }
      } catch {}
    } else {
      const cover = el('img', 'browser-game-cover');
      cover.src = fallbackCover(game);
      cover.alt = game.title + ' — PlayWorld category artwork';
      art.append(cover);
      artLabel.textContent = 'PLAYWORLD ARTWORK · ' + (game.genres || []).slice(0, 1).join('').toUpperCase();
    }
    art.append(artLabel);
    card.append(art);

    const body = el('div', 'browser-game-body');
    const heading = el('div', 'browser-game-heading');
    heading.append(el('h3', '', game.title));
    const fav = el('button', 'browser-fav', favorites.includes(game.id) ? '★' : '☆');
    fav.type = 'button';
    fav.setAttribute('aria-label', favorites.includes(game.id) ? 'Remove from favourites' : 'Add to favourites');
    fav.setAttribute('aria-pressed', String(favorites.includes(game.id)));
    fav.addEventListener('click', () => {
      favorites = favorites.includes(game.id)
        ? favorites.filter(id => id !== game.id)
        : [...favorites, game.id];
      saveFavorites();
      window.PlayWorldProgress?.favorite(game.id, game.title, favorites.includes(game.id));
      render();
    });
    heading.append(fav);
    body.append(heading);

    const meta = el('div', 'browser-game-meta');
    meta.append(el('span', 'browser-meta-chip', game.phone === true ? '📱 Mobile-friendly' : game.phone === false ? '🖥️ Not marked mobile-friendly' : '📱 / 🖥️ Device info n/a'));
    meta.append(el('span', 'browser-meta-chip', game.multiplayer === true ? '👥 Multiplayer' : game.multiplayer === false ? '👤 Single-player' : '👥 Player mode n/a'));
    meta.append(el('span', 'browser-meta-chip ' + (game.priceStatus === 'free' ? 'browser-price-free' : 'browser-price-unknown'), game.priceStatus === 'free' ? 'Free on PlayWorld' : 'Price not verified'));
    body.append(meta);

    if (game.host) body.append(el('p', 'browser-game-host', 'Game site: ' + game.host));
    const tags = el('div', 'browser-game-tags');
    (game.genres || []).slice(0, 3).forEach(g => tags.append(el('span', 'browser-tag', g)));
    body.append(tags);

    const link = el('a', 'browser-game-link', game.localGame ? 'Play on this page →' : 'View game & play options ↗');
    if (game.localGame) {
      link.href = '#play';
      link.addEventListener('click', event => {
        event.preventDefault();
        launchLocalGame(game.id);
      });
    } else try {
      const url = new URL(game.pageUrl);
      if (url.origin === 'https://foundplay.io') {
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.addEventListener('click', () => {
          try {
            const recent = JSON.parse(localStorage.getItem('playworld-browser-recent') || '[]');
            localStorage.setItem('playworld-browser-recent', JSON.stringify([game.id, ...recent.filter(x => x !== game.id)].slice(0, 8)));
            window.PlayWorldProgress?.recent(game.id, game.title);
          } catch {}
        });
      } else {
        link.textContent = 'Game page unavailable';
        link.removeAttribute('href');
      }
    } catch {
      link.textContent = 'Game page unavailable';
    }
    const actions = el('div', 'browser-game-actions');
    const detailButton = el('button', 'browser-game-details', 'Game details');
    detailButton.type = 'button';
    detailButton.addEventListener('click', () => openGameDetails(game));
    actions.append(detailButton, link);
    body.append(actions);
    card.append(body);
    return card;
  }

  /* Accessible detail panel: only show facts supplied by the catalogue. */
  const detailsDialog = document.createElement('dialog');
  detailsDialog.className = 'game-details-dialog';
  detailsDialog.setAttribute('aria-labelledby', 'game-details-title');
  detailsDialog.innerHTML = `
    <section class="game-details-panel">
      <header class="game-details-header">
        <p class="eyebrow">PLAYWORLD GAME DETAILS</p>
        <button type="button" class="game-details-close" data-details-close aria-label="Close game details">×</button>
      </header>
      <h2 id="game-details-title" data-details-title></h2>
      <p class="game-details-intro" data-details-intro></p>
      <div class="game-details-stats" data-details-stats></div>
      <div class="game-details-facts" data-details-facts></div>
      <div class="game-details-tags" data-details-tags></div>
      <p class="game-details-disclaimer">PlayWorld only labels a game free when it is one of the built-in games hosted here. External listings do not include verified pricing or official age ratings in this feed; check the creator's listing before playing.</p>
      <div class="game-details-link-check"><button type="button" data-details-check>Check listing link</button><span data-details-check-status aria-live="polite">Not checked yet</span></div>
      <footer class="game-details-footer">
        <span data-details-source>Catalogue information: Foundplay</span>
        <a data-details-link target="_blank" rel="noopener noreferrer">Open game listing ↗</a>
      </footer>
    </section>`;
  document.body.append(detailsDialog);
  detailsDialog.querySelector('[data-details-close]').addEventListener('click', () => detailsDialog.close());
  detailsDialog.addEventListener('click', event => {
    if (event.target === detailsDialog) detailsDialog.close();
  });

  let selectedGame = null;
  function openGameDetails(game) {
    selectedGame = game;
    const checkButton = detailsDialog.querySelector('[data-details-check]');
    const checkStatus = detailsDialog.querySelector('[data-details-check-status]');
    checkButton.hidden = !!game.localGame;
    checkStatus.textContent = game.localGame ? 'This game runs directly on PlayWorld.' : 'Not checked yet';
    detailsDialog.querySelector('[data-details-source]').textContent = 'Catalogue information: ' + (game.source || 'Unknown source');
    detailsDialog.querySelector('[data-details-title]').textContent = game.title || 'Game details';
    detailsDialog.querySelector('[data-details-intro]').textContent =
      (game.genres || []).map(g => g.charAt(0).toUpperCase() + g.slice(1)).join(' · ') || 'Genre not supplied';
    const stats = detailsDialog.querySelector('[data-details-stats]');
    stats.replaceChildren();
    const addStat = (label, value) => {
      const item = el('div', 'game-details-stat');
      item.append(el('strong', '', value), el('span', '', label));
      stats.append(item);
    };
    addStat('Recorded plays', Number(game.plays || 0).toLocaleString());
    addStat('Catalogue upvotes', Number(game.upvotes || 0).toLocaleString());
    addStat('Listed date', game.listedOn || 'Not supplied');

    const device = game.phone === true
      ? 'Mobile-friendly flag supplied'
      : game.phone === false
        ? 'Not marked mobile-friendly in the catalogue'
        : 'Device support not specified';
    const multiplayer = game.multiplayer === true
      ? 'Listed as multiplayer'
      : game.multiplayer === false
        ? 'Listed as single-player'
        : 'Player mode not supplied';
    const facts = detailsDialog.querySelector('[data-details-facts]');
    facts.replaceChildren();
    [
      ['Game site', game.host || 'Not supplied'],
      ['Price status', game.priceStatus === 'free' ? 'Free to play on PlayWorld' : 'Not verified by PlayWorld'],
      ['Device support', device],
      ['Multiplayer', multiplayer],
      ['Official age rating', 'Not supplied by the catalogue'],
      ['Description', game.description || 'Not supplied by the catalogue']
    ].forEach(([label, value]) => {
      const item = el('div', 'game-details-fact');
      item.append(el('span', 'game-details-label', label), el('strong', 'game-details-value', value));
      facts.append(item);
    });

    const tags = detailsDialog.querySelector('[data-details-tags]');
    tags.replaceChildren();
    (game.tags || []).slice(0, 8).forEach(tag => tags.append(el('span', 'browser-tag', tag)));
    const link = detailsDialog.querySelector('[data-details-link]');
    if (game.localGame) {
      link.href = '#play';
      link.textContent = 'Play on this page ↓';
      link.hidden = false;
      link.onclick = event => {
        event.preventDefault();
        detailsDialog.close();
        launchLocalGame(game.id);
      };
    } else {
      link.textContent = 'Open game listing ↗';
      link.onclick = () => window.PlayWorldProgress?.recent(game.id, game.title);
      try {
        const url = new URL(game.pageUrl);
        if (url.origin !== 'https://foundplay.io') throw new Error('Untrusted game listing host');
        link.href = url.href;
        link.hidden = false;
      } catch {
        link.removeAttribute('href');
        link.hidden = true;
      }
    }
    if (!detailsDialog.open) detailsDialog.showModal();
  }

  detailsDialog.querySelector('[data-details-check]').addEventListener('click', async () => {
    if (!selectedGame || selectedGame.localGame) return;
    const button = detailsDialog.querySelector('[data-details-check]');
    const result = detailsDialog.querySelector('[data-details-check-status]');
    button.disabled = true;
    result.textContent = 'Checking listing…';
    try {
      const response = await fetch('/api/check-game?slug=' + encodeURIComponent(selectedGame.id), { headers:{ 'Accept':'application/json' } });
      const data = await response.json();
      result.textContent = data.message || 'Could not confirm listing status.';
      result.classList.toggle('is-reachable', data.reachable === true);
      result.classList.toggle('is-unreachable', data.reachable === false);
      if (data.reachable === false) {
        const link = detailsDialog.querySelector('[data-details-link]');
        link.removeAttribute('href');
        link.hidden = true;
      }
    } catch {
      result.textContent = 'Could not check right now. This may be a temporary network issue.';
    } finally { button.disabled = false; }
  });

  function renderPagination(pageCount) {
    pagination.replaceChildren();
    const prev = el('button', 'browser-page-btn', '← Previous');
    prev.type = 'button';
    prev.disabled = currentPage <= 1;
    prev.addEventListener('click', () => { currentPage--; render(); });
    const label = el('span', 'browser-page-label', 'Page ' + currentPage + ' of ' + pageCount);
    const next = el('button', 'browser-page-btn', 'Next →');
    next.type = 'button';
    next.disabled = currentPage >= pageCount;
    next.addEventListener('click', () => { currentPage++; render(); });
    pagination.append(prev, label, next);
  }
  function render() {
    if (!loaded) return;
    const result = filteredGames();
    const pageCount = Math.max(1, Math.ceil(result.length / PAGE_SIZE));
    currentPage = Math.min(Math.max(1, currentPage), pageCount);
    const start = (currentPage - 1) * PAGE_SIZE;
    grid.replaceChildren();
    result.slice(start, start + PAGE_SIZE).forEach(game => grid.append(makeCard(game)));
    count.textContent = result.length.toLocaleString() + ' games';
    status.textContent = result.length
      ? 'Showing ' + (start + 1) + '–' + Math.min(start + PAGE_SIZE, result.length) + ' of ' + result.length.toLocaleString() + ' matching games.'
      : 'No games match those filters. Try another search or category.';
    renderPagination(pageCount);
  }

  [search, category, sort, favoritesOnly, priceFilter, deviceFilter, modeFilter].filter(Boolean).forEach(control => {
    control.addEventListener(control === search ? 'input' : 'change', () => {
      currentPage = 1;
      render();
    });
  });
  window.addEventListener('playworld:reset', () => {
    favorites = [];
    saveFavorites();
    if (favoritesOnly) favoritesOnly.checked = false;
    currentPage = 1;
    render();
  });

  clearFavorites.addEventListener('click', () => {
    favorites = [];
    saveFavorites();
    window.PlayWorldProgress?.clearFavorites('browser');
    favoritesOnly.checked = false;
    currentPage = 1;
    render();
  });
  resetFilters?.addEventListener('click', () => {
    search.value = '';
    category.value = 'all';
    sort.value = 'popular';
    favoritesOnly.checked = false;
    if (priceFilter) priceFilter.value = 'all';
    if (deviceFilter) deviceFilter.value = 'all';
    if (modeFilter) modeFilter.value = 'all';
    currentPage = 1;
    render();
    search.focus();
  });
  surprise.addEventListener('click', () => {
    const result = filteredGames();
    if (!result.length) {
      status.textContent = 'No games match the current filters.';
      return;
    }
    const game = result[Math.floor(Math.random() * result.length)];
    if (game.localGame) launchLocalGame(game.id);
    else { window.PlayWorldProgress?.recent(game.id, game.title); window.open(game.pageUrl, '_blank', 'noopener,noreferrer'); }
  });

  const auditStatus = document.getElementById('browser-games-audit');
  if (auditStatus) {
    fetch('/api/link-audit', { headers: { 'Accept': 'application/json' } })
      .then(response => { if (!response.ok) throw new Error('Audit summary unavailable'); return response.json(); })
      .then(audit => {
        const checked = Number(audit.checked || 0);
        const reachable = Number(audit.reachable || 0);
        const missing = Number(audit.missing || 0);
        const uncertain = Number(audit.uncertain || 0);
        const date = audit.lastChecked ? new Date(audit.lastChecked).toLocaleString() : 'not available';
        auditStatus.textContent = checked
          ? 'Link audit: ' + reachable.toLocaleString() + ' of ' + checked.toLocaleString() + ' listings responded · ' + missing.toLocaleString() + ' confirmed missing · ' + uncertain.toLocaleString() + ' uncertain · checked ' + date + '. A responding page does not guarantee the game itself launches.'
          : 'No completed external link audit is available yet.';
      })
      .catch(() => { auditStatus.textContent = 'The latest link-audit summary is temporarily unavailable.'; });
  }

  status.textContent = 'Loading the game directory…';
  fetch('/api/browser-games', { headers: { 'Accept': 'application/json' } })
    .then(response => {
      if (!response.ok) throw new Error('Directory request failed');
      return response.json();
    })
    .then(payload => {
      games = Array.isArray(payload.games) ? payload.games : [];
      loaded = true;
      count.textContent = games.length.toLocaleString() + ' games';
      status.textContent = payload.fallback
        ? 'Backup mode: showing PlayWorld’s built-in games. The outside catalogue will be tried again later.'
        : 'Live catalogue: ' + Number(payload.externalTotal || games.length).toLocaleString() + ' external listings plus ' + Number(payload.builtInCount || 0) + ' PlayWorld games. External price and official age-rating details are not supplied by this data feed.';
      render();
      window.dispatchEvent(new CustomEvent('playworld:catalogue-ready', { detail:{ games } }));
      const totalStat = document.getElementById('browser-games-stat');
      if (totalStat) totalStat.textContent = games.length.toLocaleString() + '+';
      const updated = document.getElementById('browser-games-updated');
      if (updated) updated.textContent = payload.fallback ? 'Automatic backup · PlayWorld mini-games' : (payload.updatedAt ? 'Catalogue updated ' + new Date(payload.updatedAt).toLocaleDateString() : 'Price status shown separately · 30 per page');
      const sourceNote = root.querySelector('.browser-source-note');
      if (sourceNote && payload.fallback) sourceNote.textContent = 'PlayWorld backup catalogue: these thirteen mini-games run directly on this page. No external catalogue is required to play them.';
    })
    .catch(() => {
      games = [
        {id:'tic',title:'Tic-Tac-Toe',genres:['board','puzzle'],tags:['two players'],host:'PlayWorld',phone:true,multiplayer:true,description:'A local two-player classic.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'four',title:'Four in a Row',genres:['board','puzzle'],tags:['two players'],host:'PlayWorld',phone:true,multiplayer:true,description:'Connect four discs in a row.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'dice',title:'Dice Party',genres:['party','casual'],tags:['1–4 players'],host:'PlayWorld',phone:true,multiplayer:true,description:'A local pass-and-play dice game.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'memory',title:'Memory Match',genres:['puzzle','casual'],tags:['matching'],host:'PlayWorld',phone:true,multiplayer:false,description:'Find every matching pair.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'rps',title:'Rock Paper Scissors',genres:['casual','party'],tags:['computer opponent'],host:'PlayWorld',phone:true,multiplayer:false,description:'Play a quick round against the computer.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'guess',title:'Number Guess',genres:['puzzle','educational'],tags:['logic'],host:'PlayWorld',phone:true,multiplayer:false,description:'Find the secret number.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'g2048',title:'2048',genres:['puzzle','logic'],tags:['numbers'],host:'PlayWorld',phone:true,multiplayer:false,description:'Combine matching number tiles and reach 2048.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'simon',title:'Simon Says',genres:['puzzle','logic'],tags:['memory'],host:'PlayWorld',phone:true,multiplayer:false,description:'Repeat the growing colour sequence.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'word',title:'Word Scramble',genres:['word','puzzle'],tags:['words'],host:'PlayWorld',phone:true,multiplayer:false,description:'Unscramble the hidden word.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'math',title:'Math Sprint',genres:['math','educational'],tags:['arithmetic'],host:'PlayWorld',phone:true,multiplayer:false,description:'Solve quick arithmetic questions.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'reaction',title:'Reaction Test',genres:['arcade','casual'],tags:['reflex'],host:'PlayWorld',phone:true,multiplayer:false,description:'Tap when the signal turns green.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'neon-reflex',title:'Neon Reflex',genres:['arcade','casual'],tags:['reaction'],host:'PlayWorld',phone:true,multiplayer:false,description:'Complete five reaction rounds.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'},
        {id:'pattern-pulse',title:'Pattern Pulse',genres:['puzzle','logic'],tags:['memory'],host:'PlayWorld',phone:true,multiplayer:false,description:'Remember and repeat colour patterns.',priceStatus:'free',localGame:true,source:'PlayWorld built-in games'}
      ];
      loaded = true;
      count.textContent = games.length + ' backup games';
      status.textContent = 'Backup mode: the catalogue service could not be reached, so PlayWorld’s built-in games are shown instead.';
      render();
      window.dispatchEvent(new CustomEvent('playworld:catalogue-ready', { detail:{ games } }));
      const totalStat = document.getElementById('browser-games-stat');
      if (totalStat) totalStat.textContent = '13';
      const updated = document.getElementById('browser-games-updated');
      if (updated) updated.textContent = 'Local backup · PlayWorld mini-games';
      const sourceNote = root.querySelector('.browser-source-note');
      if (sourceNote) sourceNote.textContent = 'PlayWorld backup catalogue: these thirteen mini-games run directly on this page. No external catalogue is required to play them.';
    });
})();