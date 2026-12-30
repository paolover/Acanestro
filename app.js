{
  let D = null, P = {}, A = {}, W = {}, R = '', last = '';
  // Colori sociali: [scuro, chiaro]. Senza una preferita l'app usa il giallo e blu di Verona.
  const COLORS = { BOL: ['#111111', '#ffffff'], VAR: ['#c8102e', '#ffffff'], NAP: ['#0a6fc2', '#ffffff'], MIL: ['#d0021b', '#ffffff'], TRV: ['#1b75bb', '#ffffff'], TVB: ['#1b75bb', '#ffffff'], VEN: ['#7b1732', '#e0b040'], VER: ['#14387f', '#ffd400'], UDI: ['#111111', '#ffffff'], TRN: ['#111111', '#ffffff'], TOR: ['#111111', '#ffffff'], TRI: ['#b3152a', '#ffffff'], REM: ['#c8102e', '#ffffff'], MXR: ['#111111', '#d4af37'], BCR: ['#660000', '#ff9e0f'], SCA: ['#1a3f94', '#ffd83a'], CAN: ['#12479a', '#ffffff'] };
  // Mascotte trovate finora: nome e pagina che la presenta. Nessuna foto con licenza libera, quindi solo il collegamento.
  const MASCOTS = {
    VER: ['Henry #14', 'https://tggialloblu.telenuovo.it/basket/2025/01/06/video-la-nuova-mascotte-della-scaligera-basket-e-henry-14-dedicata-allindimenticato-hi-fly'],
    MIL: ['Fiero Guerriero', 'https://primamerate.it/sport/gioca-con-fiero-un-pomeriggio-di-festa-insieme-alla-mascotte-dellolimpia-milano-fotogallery/'],
    UDI: ['PandApu', 'https://www.tuttoudinese.it/basket/pandapu-conquista-il-carnera-ecco-la-nuova-mascotte-dell-apu-udine-176430'],
    TRI: ['Morbin', 'https://www.ilpiccolo.it/sport/ecco-la-mascotte-morbin-con-lo-zampino-del-pec-naxt7epy'],
    TOR: ['Leo', 'https://www.derthonabasket.it/un-sabato-speciale-tutte-le-iniziative-della-giornata/'],
    VEN: ['LeoRey', 'https://www.reyer.it/news/maschile/2022-12-14/venerdi-16-dicembre-festa-di-natale-del-progetto-reyer/'] };
  let fav = null; try { fav = localStorage.getItem('preferita'); } catch {}
  function theme() {
    const [a, b] = COLORS[fav] || COLORS.VER, r = document.documentElement.style;
    r.setProperty('--team', a); r.setProperty('--band', b); r.setProperty('--court', b === '#ffffff' ? a : '#ffffff');
    document.querySelector('meta[name=theme-color]').content = a;
  }
  theme();
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safe = u => /^https:\/\//.test(u || '') ? esc(u) : '';
  const team = id => D.teams.find(t => t.id === id) || { id, name: id };
  const dot = t => `<i class="dot" style="background:linear-gradient(90deg, ${(COLORS[t.code] || ['#777777', '#dddddd']).map((c, i) => `${c} ${i ? '50%' : '0 50%'}`).join(', ')})"></i>`;
  const link = id => { const t = team(id); return `<a href="#squadra-${esc(t.id)}">${dot(t)}${esc(t.name)}</a>`; };
  const when = (d, o) => new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', ...o }).format(new Date(d));
  const full = d => when(d, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  const num = v => v == null ? '–' : Number(v).toLocaleString('it-IT', { maximumFractionDigits: 1 });
  const status = g => g.status === 'live' ? `<span class="live">In corso ${esc(g.clock)}</span>` : g.status === 'final' ? 'Finale' + (g.ot ? ' dopo supplementari' : '') : full(g.date);

  const sfondo = c => { const f = A[c]; return f ? `<p class="cr">Sullo sfondo: ${esc(f.nome)}. Foto: ${f.page ? `<a href="${safe(f.page)}" target="_blank" rel="noopener">${esc(f.author)}, ${esc(f.license)}</a>` : esc(f.credito)}</p>` : ''; };
  function classifica() {
    return `<h1>Classifica</h1><p class="muted">Le prime otto, sopra la linea, vanno ai playoff.</p>
    <table><thead><tr><th class="l">Pos.</th><th class="l">Squadra</th><th>Punti</th><th>Vinte</th><th>Perse</th><th class="wide">Fatti</th><th class="wide">Subiti</th></tr></thead><tbody>
    ${D.standings.map((s, i) => `<tr class="${i === 7 ? 'cut' : ''} ${team(s.team).code === fav ? 'fav' : ''}"><td class="l">${i + 1}</td><td class="l">${link(s.team)}</td><td class="big">${num(s.pts)}</td><td>${num(s.w)}</td><td>${num(s.l)}</td><td class="wide">${num(s.pf)}</td><td class="wide">${num(s.ps)}</td></tr>`).join('')}</tbody></table>${sfondo('HOME')}`;
  }

  const defRound = () => (D.games.find(g => g.status === 'live') || [...D.games].filter(g => g.status === 'final').sort((a, b) => b.round - a.round)[0] || D.games[0]).round;
  function partite(n) {
    n = n || defRound();
    const gs = D.games.filter(g => g.round === n).sort((a, b) => a.date.localeCompare(b.date));
    const side = (g, id, a, b) => `<div class="row ${g.status === 'final' ? (a > b ? 'win' : 'lose') : ''}"><span>${dot(team(id))}${esc(team(id).name)}</span><b>${a ?? ''}</b></div>`;
    return `<h1>${n}ª giornata</h1><div class="rounds" aria-label="Giornate">${Array.from({ length: D.rounds }, (_, i) => `<a href="#giornata-${i + 1}" ${i + 1 === n ? 'aria-current="true"' : ''}>${i + 1}</a>`).join('')}</div>
    ${gs.length ? `<div class="grid">${gs.map(g => `<a class="card" href="#partita-${esc(g.id)}"><small>${g.status === 'final' ? when(g.date, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' : ''}${status(g).replace('Finale', 'finale')}</small>${side(g, g.home, g.hs, g.as_)}${side(g, g.away, g.as_, g.hs)}</a>`).join('')}</div>` : '<p class="empty">Le partite di questa giornata non sono ancora state caricate.</p>'}${sfondo('STREET')}`;
  }

  const known = id => Object.values(D.rosters).some(r => r.some(p => p.id === id));
  const film = g => {
    const yt = /^[\w-]{11}$/.test(g.yt || ''), url = yt ? `https://www.youtube.com/watch?v=${g.yt}` : g.video.id ? `https://www.legabasket.it/lba-tv/video/${Number(g.video.id)}` : safe(g.url);
    return (yt ? `<iframe src="https://www.youtube-nocookie.com/embed/${g.yt}?playsinline=1" title="Highlights ${esc(team(g.home).name)} – ${esc(team(g.away).name)}" loading="lazy" allow="autoplay; fullscreen; encrypted-media" allowfullscreen></iframe>` : '') + `<p><a class="btn" href="${url}" target="_blank" rel="noopener">Guarda gli highlights ${yt ? 'su YouTube' : 'sul sito della Lega'}</a></p>`;
  };
  const COL = [['min', 'Min'], ['pts', 'Pt'], ['reb', 'Rimb'], ['ast', 'Ass'], ['fg2', 'T2'], ['fg3', 'T3'], ['ft', 'TL'], ['val', 'Val']];
  function partita(id) {
    const g = D.games.find(x => x.id === id); if (!g) return missing();
    const box = g.box ? [g.home, g.away].map(t => `<h2>${esc(team(t).name)}</h2><div class="scroll"><table class="box"><thead><tr><th class="l">Giocatore</th>${COL.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${[...(g.box[t] || [])].sort((a, b) => b.pts - a.pts || b.min - a.min).map(p => `<tr><td class="l">${known(p.id) ? `<a href="#giocatore-${esc(p.id)}">${esc(p.name)}</a>` : esc(p.name)}</td>${COL.map(c => `<td>${p.min ? esc(p[c[0]]) : '–'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`).join('') + '<p class="muted">Min minuti, Pt punti, Rimb rimbalzi, Ass assist, T2 tiri da due, T3 tiri da tre, TL tiri liberi, Val valutazione.</p>' : '';
    const all = g.box ? [g.home, g.away].flatMap(t => g.box[t].map(p => ({ ...p, t }))).sort((a, b) => b.pts - a.pts).slice(0, 5) : [];
    const sc = all.length ? `<h2>Migliori marcatori</h2><table><tbody>${all.map(p => `<tr><td class="l"><b>${esc(p.name)}</b><br><span class="muted">${esc(team(p.t).name)}</span></td><td class="big">${num(p.pts)}</td></tr>`).join('')}</tbody></table>` : '';
    const h = g.tot?.[g.home], a = g.tot?.[g.away], pc = x => x[1] ? `${x[0]}/${x[1]} (${Math.round(100 * x[0] / x[1])}%)` : '0/0';
    const cmp = h && a ? `<h2>Statistiche di squadra</h2><table class="cmp"><thead><tr><th class="l">${esc(team(g.home).name)}</th><th></th><th>${esc(team(g.away).name)}</th></tr></thead><tbody>${[['Tiri da due', pc(h.fg2), pc(a.fg2)], ['Tiri da tre', pc(h.fg3), pc(a.fg3)], ['Tiri liberi', pc(h.ft), pc(a.ft)], ['Rimbalzi', h.reb, a.reb], ['Assist', h.ast, a.ast], ['Palle recuperate', h.stl, a.stl], ['Palle perse', h.to, a.to]].map(x => `<tr><td class="l">${esc(x[1])}</td><td>${x[0]}</td><td>${esc(x[2])}</td></tr>`).join('')}</tbody></table>` : '';
    const qs = g.q?.length ? `<p class="qs">${g.q.map((q, i) => `<span>${i < 4 ? i + 1 + '° quarto' : 'Suppl.'} <b>${num(q[0])}–${num(q[1])}</b></span>`).join('')}</p>` : '';
    const vid = g.video ? `<h2>Highlights</h2>${film(g)}` : g.status === 'final' ? '<p class="muted">Gli highlights non sono ancora disponibili: di solito arrivano poco dopo la partita.</p>' : '';
    // Le conferenze escono sui canali delle singole squadre, senza un elenco unico: il link apre la ricerca già pronta per questa partita.
    const conf = g.status === 'final' ? `<h2>Dopo partita</h2><p><a class="btn" href="https://www.youtube.com/results?search_query=${encodeURIComponent(`conferenza stampa post partita ${team(g.home).name} ${team(g.away).name} ${when(g.date, { day: 'numeric', month: 'long', year: 'numeric' })}`)}" target="_blank" rel="noopener">Cerca la conferenza stampa su YouTube</a></p>` : '';
    return `<p><a href="#giornata-${g.round}">Torna alla ${g.round}ª giornata</a></p><h1>${esc(team(g.home).name)} – ${esc(team(g.away).name)}</h1><p class="muted">${full(g.date)}</p>
    <div class="score"><a href="#squadra-${esc(g.home)}">${esc(team(g.home).name)}</a><div><div class="big">${g.hs == null ? 'vs' : `${num(g.hs)}–${num(g.as_)}`}</div>${g.status === 'final' ? status(g) : g.status === 'live' ? 'In corso ' + esc(g.clock) : 'Da giocare'}</div><a href="#squadra-${esc(g.away)}">${esc(team(g.away).name)}</a></div>
    ${qs}${vid}${conf}${sc}${cmp}${box}${g.box && [[g.home, g.hs], [g.away, g.as_]].some(([t, n]) => g.box[t].reduce((s, p) => s + p.pts, 0) !== n) ? '<p class="muted">Le statistiche dei giocatori arrivano dalla Lega un po’ dopo il punteggio: ora non sono complete.</p>' : ''}${g.status === 'final' && !g.box ? '<p class="empty">Il tabellino completo di questa partita non è ancora collegato.</p>' : ''}
    ${safe(g.url) ? `<p><a class="btn" href="${safe(g.url)}" target="_blank" rel="noopener">Apri sul sito della Lega</a></p>` : ''}${sfondo(team(g.home).code)}`;
  }

  const abc = () => [...D.teams].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  const squadre = () => `<h1>Squadre</h1><p><label for="fav">Squadra preferita</label> <select id="fav"><option value="">Nessuna</option>${abc().map(t => `<option value="${esc(t.code)}" ${t.code === fav ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></p><p class="muted">L’app prende i suoi colori sociali.</p><div class="grid">${abc().map(t => `<a class="card team" href="#squadra-${esc(t.id)}">${dot(t)}${esc(t.name)}</a>`).join('')}</div>${sfondo('CANESTRO')}`;
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('');
  const photo = p => { const f = P[p.id]; return f ? `<img class="ph" src="${f.local ? esc(f.local) : safe(f.src)}" alt="${esc(p.name)}" loading="lazy">` : `<span class="ph" aria-hidden="true">${esc(initials(p.name))}</span>`; };
  function squadra(id) {
    const t = D.teams.find(x => x.id === id); if (!t) return missing();
    const i = D.standings.findIndex(s => s.team === id), s = D.standings[i], r = D.rosters[id] || [], al = D.coaches?.[id];
    const gs = D.games.filter(g => g.home === id || g.away === id).sort((a, b) => a.date.localeCompare(b.date));
    return `<p><a href="#squadre">Tutte le squadre</a></p><h1>${dot(t)}${esc(t.name)}</h1>${s ? `<p class="muted">${i + 1}ª in classifica, ${s.pts} punti, ${s.w} vinte e ${s.l} perse</p>` : ''}
    <button id="setfav" data-code="${esc(t.code)}" aria-pressed="${t.code === fav}">${t.code === fav ? '★ È la tua preferita' : '☆ Scegli come preferita'}</button>
    ${MASCOTS[t.code] ? `<p>Mascotte: <a href="${safe(MASCOTS[t.code][1])}" target="_blank" rel="noopener">${esc(MASCOTS[t.code][0])}</a></p>` : ''}
    ${sfondo(t.code)}
    ${al ? `<h2>Allenatore</h2><div class="grid"><div class="card player">${P[al.id] ? `<button class="ph zoom" data-id="${esc(al.id)}" aria-label="Ingrandisci la foto di ${esc(al.name)}">${photo(al)}</button>` : photo(al)}<div><b>${esc(al.name)}</b><br><small>Capo allenatore</small></div></div></div>` : ''}
    <h2>Roster</h2>${r.length ? `<div class="grid">${r.map(p => `<div class="card player">${P[p.id] ? `<button class="ph zoom" data-id="${esc(p.id)}" aria-label="Ingrandisci la foto di ${esc(p.name)}">${photo(p)}</button>` : photo(p)}<a href="#giocatore-${esc(p.id)}"><b>${esc(p.name)}</b><br><small>${esc([p.role, p.height && p.height + ' cm'].filter(Boolean).join(', '))}<br>${num(p.pts)} punti, ${num(p.reb)} rimbalzi, ${num(p.ast)} assist</small></a></div>`).join('')}</div>` : '<p class="empty">Il roster non è ancora collegato. Qui compariranno foto, ruolo, altezza e medie di ogni giocatore.</p>'}
    <h2>Partite</h2><table><tbody>${gs.map(g => `<tr><td class="l">${g.round}ª</td><td class="l"><a href="#partita-${esc(g.id)}">${esc(team(g.home).name)} – ${esc(team(g.away).name)}</a></td><td>${g.hs == null ? when(g.date, { day: 'numeric', month: 'short' }) : g.hs + '–' + g.as_}</td></tr>`).join('')}</tbody></table>`;
  }
  function giocatore(id) {
    for (const [tid, r] of Object.entries(D.rosters)) {
      const p = r.find(x => x.id === id); if (!p) continue;
      const f = P[p.id], mine = g => g.box && [g.home, g.away].some(t => g.box[t].some(x => x.id === id && x.min));
      const played = D.games.filter(g => g.status === 'final' && mine(g)).sort((a, b) => b.date.localeCompare(a.date));
      return `<p><a href="#squadra-${esc(tid)}">${esc(team(tid).name)}</a></p><div class="player top">${f ? `<button class="ph zoom" data-id="${esc(p.id)}" aria-label="Ingrandisci la foto di ${esc(p.name)}">${photo(p)}</button>` : photo(p)}<div><h1>${esc(p.name)}</h1><p class="muted">${esc([p.role, p.height && p.height + ' cm', p.num && 'n. ' + p.num, p.country].filter(Boolean).join(', '))}</p>${/^m-/.test(p.id) && !W[p.id] ? '' : `<p>${[/^m-/.test(p.id) ? '' : `<a href="https://www.legabasket.it/protagonisti/giocatori/${esc(p.id)}" target="_blank" rel="noopener">Scheda LBA</a>`, W[p.id] ? `<a href="${safe(W[p.id])}" target="_blank" rel="noopener">Wikipedia</a>` : ''].filter(Boolean).join(' · ')}</p>`}${f ? `<p class="muted cr">Foto: <a href="${safe(f.page)}" target="_blank" rel="noopener">${esc(f.author)}, ${esc(f.license)}</a></p>` : ''}</div></div>
      <h2>Medie stagionali</h2><table><tbody>${[['Partite', p.gp], ['Minuti', p.min], ['Punti', p.pts], ['Rimbalzi', p.reb], ['Assist', p.ast], ['Valutazione', p.val]].map(x => `<tr><td class="l">${x[0]}</td><td class="big">${num(x[1])}</td></tr>`).join('')}</tbody></table>
      <h2>Ultime partite</h2><table><tbody>${played.slice(0, 5).map(g => { const x = [g.home, g.away].flatMap(t => g.box[t]).find(x => x.id === id); return `<tr><td class="l"><a href="#partita-${esc(g.id)}">${esc(team(g.home).name)} – ${esc(team(g.away).name)}</a></td><td>${num(x.pts)} punti</td></tr>`; }).join('')}</tbody></table>`;
    }
    return missing();
  }
  const missing = () => '<h1>Pagina non trovata</h1><p><a href="#classifica">Vai alla classifica</a></p>';

  function render(move) {
    if (!D) return;
    const h = decodeURIComponent(location.hash.slice(1)) || 'classifica', i = h.indexOf('-'), k = i < 0 ? h : h.slice(0, i), v = i < 0 ? '' : h.slice(i + 1);
    const html = ({ classifica, partite: () => partite(), giornata: () => partite(+v), partita: () => partita(v), squadre, squadra: () => squadra(v), giocatore: () => giocatore(v), regolamento: () => R ? R + sfondo('ARBITRI') : '<h1>Regolamento</h1><p class="empty">Non riesco a caricare il regolamento. Controlla la connessione: riprovo tra poco.</p>' }[k] || missing)();
    const x = $('.rounds')?.scrollLeft;
    if (html !== last) { $('#view').innerHTML = html; last = html; }
    const tab = /^(partit|giornata)/.test(k) ? 'partite' : /^(squadr|giocatore)/.test(k) ? 'squadre' : k === 'regolamento' ? k : 'classifica';
    document.querySelectorAll('nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    const rs = $('.rounds'); if (rs) { const c = rs.querySelector('[aria-current]'); rs.scrollLeft = move || x == null ? c.offsetLeft - rs.clientWidth / 2 : x; }
    const casa = k === 'classifica', ar = casa ? A.HOME : k === 'partite' || k === 'giornata' ? A.STREET : k === 'squadre' ? A.CANESTRO : k === 'regolamento' ? A.ARBITRI : (k === 'squadra' || k === 'partita') && A[D.teams.find(t => t.id === (k === 'squadra' ? v : D.games.find(g => g.id === v)?.home))?.code];
    document.body.classList.toggle('arena', !!ar); document.body.classList.toggle('casa', casa && !!ar); document.body.classList.toggle('strada', !!ar && ar === A.STREET); document.body.classList.toggle('cesto', !!ar && ar === A.CANESTRO); document.body.classList.toggle('arbitri', !!ar && ar === A.ARBITRI); document.body.style.setProperty('--foto', ar ? `url("${ar.src}")` : 'none'); document.body.style.setProperty('--alta', ar ? `url("${ar.alta || ar.src}")` : 'none');
    giu(); if (move) { $('#zoom').close(); scrollTo(0, 0); $('#view').focus({ preventScroll: true }); }
    $('#sub').textContent = `Serie A1 ${D.season}. Dati del ${when(D.updated, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}`;
    $('#src').innerHTML = 'Fonti: ' + D.sources.map(s => `<a href="${safe(s[2])}" target="_blank" rel="noopener">${esc(s[0])}, ${esc(s[1])}</a>`).join(' · ');
  }
  // Nella pagina Squadre la foto parte sotto l’intestazione, così il canestro si vede intero; scorrendo sale con la pagina.
  const giu = () => document.body.style.setProperty('--giu', Math.max(0, $('main').getBoundingClientRect().top) + 'px');
  addEventListener('scroll', giu, { passive: true }); addEventListener('resize', giu);
  async function load() {
    let wait = 300000;
    try {
      const r = await fetch('data/league.json', { cache: 'no-cache' }); if (!r.ok) throw Error(r.status);
      D = await r.json();
      if (!Object.keys(P).length) P = await fetch('data/photos.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      if (!Object.keys(A).length) A = await fetch('data/palazzetti.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      if (!Object.keys(W).length) W = await fetch('data/wiki.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).catch(() => ({}));
      if (!R) R = await fetch('data/regolamento.html', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').catch(() => '');
      render();
      const now = Date.now();
      if (D.games.some(g => g.status === 'live' || (g.status === 'scheduled' && now > +new Date(g.date) - 6e5 && now < +new Date(g.date) + 108e5))) wait = 20000;
    } catch (e) { if (!D) $('#view').innerHTML = '<p class="empty">Non riesco a caricare i dati. Controlla la connessione: riprovo tra poco.</p>'; wait = 30000; }
    setTimeout(load, wait);
  }
  function zoom(id) {
    const al = Object.values(D.coaches || {}).find(p => p?.id === id), p = al || Object.values(D.rosters).flat().find(p => p.id === id), f = P[id], z = $('#zoom'); if (!p || !f) return;
    z.innerHTML = `<img src="${f.local ? esc(f.local) : safe(f.src)}" alt="${esc(p.name)}"><h2>${esc(p.name)}</h2><p class="cr">Foto: <a href="${safe(f.page)}" target="_blank" rel="noopener">${esc(f.author)}, ${esc(f.license)}</a></p><p class="acts"><button data-close>Chiudi</button></p>`;
    z.showModal();
  }
  $('#zoom').addEventListener('click', e => {
    if (e.target === $('#zoom') || e.target.closest('[data-close]')) $('#zoom').close();
  });
  $('#view').addEventListener('click', e => { const b = e.target.closest('.zoom'); if (b) zoom(b.dataset.id); });
  function setFav(c) { fav = c || null; try { fav ? localStorage.setItem('preferita', fav) : localStorage.removeItem('preferita'); } catch {} theme(); render(); }
  $('#view').addEventListener('change', e => { if (e.target.id === 'fav') { setFav(e.target.value); $('#fav').focus(); } });
  $('#view').addEventListener('click', e => { const b = e.target.closest('#setfav'); if (b) { setFav(b.dataset.code === fav ? null : b.dataset.code); $('#setfav').focus(); } });
  addEventListener('hashchange', () => render(true));
  let ask; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('#install').hidden = false; });
  $('#install').onclick = () => { ask?.prompt(); $('#install').hidden = true; };
  if (/iPhone|iPad/.test(navigator.userAgent) && !navigator.standalone) $('#ios').hidden = false;
  try {
    navigator.serviceWorker?.register('sw.js', { updateViaCache: 'none' }).then(r => document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); })).catch(() => {});
  } catch {}
  load();
}
