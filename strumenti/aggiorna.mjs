// Aggiorna data/league.json leggendo i dati pubblici di legabasket.it (progetto personale, non commerciale).
// Uso: node strumenti/aggiorna.mjs (aggiungi --tutto per rileggere l'intera stagione).   Rispetta l'attesa di 2 secondi chiesta dal robots.txt del sito.
import { readFile, writeFile, rename, mkdir } from 'node:fs/promises';
const OUT = new URL('../data/', import.meta.url), API = 'https://www.legabasket.it/api/';
let next = 0;
async function get(path) {
  for (let i = 0; ; i++) {
    const w = next - Date.now(); if (w > 0) await new Promise(r => setTimeout(r, w)); next = Date.now() + 2000;
    try { const r = await fetch(API + path, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw Error(`${r.status} ${path}`); return await r.json(); }
    catch (e) { if (i === 2) throw e; next = Date.now() + 5000 * (i + 1); }
  }
}
let old = await readFile(new URL('league.json', OUT), 'utf8').then(JSON.parse).catch(() => ({}));
// Stagione: la più recente Serie A1 di cui la Lega ha già pubblicato il calendario. Finché manca, resta quella vecchia.
const serie = (await get('championships/get-championships?items=1000')).competitions.filter(c => c.ctype_code === 'RS' && c.cserie_code === 'A1').sort((a, b) => b.year - a.year);
let first, CH, YEAR;
for (const c of serie.slice(0, 2)) {
  const d = await get(`championships/get-championships-calendar-by-id?id=${c.id}`).catch(() => null);
  if (d?.filters?.days?.length >= 20 && d.matches?.length >= 7 && d.matches.every(m => m.h_team_id && m.v_team_id)) { first = d; CH = c.id; YEAR = c.year; break; }
}
if (!first) throw Error('nessun campionato con il calendario');
const SEASON = `${YEAR}-${String(YEAR + 1).slice(2)}`;
if (old.season !== SEASON) { console.log('nuova stagione', SEASON); old = {}; }
const oldG = Object.fromEntries((old.games || []).map(g => [g.id, g]));
const sid = String, full = x => `${x.name} ${x.surname}`.trim();
const STATUS = { 0: 'scheduled', 1: 'live', 2: 'final' };
const cap = s => s.toLowerCase().replace(/(^|[\s'’.-])\p{L}/gu, c => c.toUpperCase());

const cal = async n => { const d = await get(`championships/get-championships-calendar-by-id?id=${CH}&d=${n}`); return d.matches.map(m => ({ m, n: d })); };
const ROUNDS = first.filters.days.length;
const stale = n => { const g = (old.games || []).filter(x => x.round === n); return !g.length || process.argv.includes('--tutto') || g.some(x => x.status !== 'final' && +new Date(x.date) < Date.now() + 14 * 864e5); };
const games = [];
for (let n = 1; n <= ROUNDS; n++) {
  if (!stale(n)) { games.push(...old.games.filter(x => x.round === n)); continue; }
  for (const { m } of await cal(n)) {
    if (m.day_serial !== n) throw Error(`giornata inattesa ${m.day_serial} invece di ${n}`);
    const status = STATUS[m.game_status] ?? 'scheduled', o = oldG[m.id];
    games.push({ id: sid(m.id), round: n, date: m.match_datetime, home: sid(m.h_team_id), away: sid(m.v_team_id), hs: status === 'scheduled' ? null : m.home_final_score, as_: status === 'scheduled' ? null : m.visitor_final_score, status, place: [m.plant_name, m.town_name].filter(Boolean).join(', '), url: `https://www.legabasket.it/game/${m.id}`, box: o?.box || null, tot: o?.tot || null, q: o?.q || null, ot: o?.ot || 0, video: o?.video || null, yt: o?.yt || null, fin: o?.fin || false, ok: o?.ok || false, letto: o?.letto || null });
  }
}
const row = p => ({ id: sid(p.player_id), name: `${p.player_name} ${cap(p.player_surname)}`, min: p.min, pts: p.pun, reb: p.rimbalzi_t, ast: p.ass, fg2: `${p.t2_r}/${p.t2_t}`, fg3: `${p.t3_r}/${p.t3_t}`, ft: `${p.tl_r}/${p.tl_t}`, val: p.val_lega, ro: p.rimbalzi_o, stl: p.palle_r, to: p.palle_p, blk: p.stoppate_dat, fd: p.falli_sf });
const tot = t => ({ pts: t.pun, fg2: [t.t2_r, t.t2_t], fg3: [t.t3_r, t.t3_t], ft: [t.tl_r, t.tl_t], reb: t.rimbalzi_t, ast: t.ass, to: t.palle_p, stl: t.palle_r, ro: t.rimbalzi_o, blk: t.stoppate_dat, fd: t.falli_sf, val: t.val_lega });
// Il tabellino della Lega arriva in ritardo sul punteggio e può essere corretto dopo la partita:
// "ok" = i punti dei giocatori e i totali coincidono col risultato; "fin" = ok e partita di almeno 36 ore fa, non si rilegge più.
const torna = g => !!g.box && !!g.tot && [[g.home, g.hs], [g.away, g.as_]].every(([t, n]) => g.tot[t]?.pts === n && g.box[t].reduce((s, p) => s + p.pts, 0) === n);
for (const g of games) {
  g.ok = g.status === 'final' && torna(g);
  if (!g.ok) g.fin = false;
  // Partite lette prima che si salvassero stoppate, recuperi e falli subiti: basta rileggere il tabellino.
  if (g.fin && g.tot[g.home].blk == null) {
    try { const { scores: s } = await get(`championships/get-championships-matches-scores-by-id?id=${g.id}`); g.box = { [g.home]: s.ht.rows.map(row), [g.away]: s.vt.rows.map(row) }; g.tot = { [g.home]: tot(s.ht.totals), [g.away]: tot(s.vt.totals) }; }
    catch (e) { console.error('tabellino', g.id, e.message); }
    continue;
  }
  if (g.status === 'scheduled' || g.fin || (g.ok && Date.now() - new Date(g.letto || 0) < 36e5)) continue;
  try {
    const { scores: s } = await get(`championships/get-championships-matches-scores-by-id?id=${g.id}`);
    const { match: m } = await get(`championships/get-championships-matches-by-id?id=${g.id}`);
    if (s?.ht?.rows?.length) { g.box = { [g.home]: s.ht.rows.map(row), [g.away]: s.vt.rows.map(row) }; g.tot = { [g.home]: tot(s.ht.totals), [g.away]: tot(s.vt.totals) }; }
    g.ot = m.additional_time || 0; g.q = [1, 2, 3, 4].map(i => [m[`q${i}_hs`], m[`q${i}_vs`]]); if (g.ot) g.q.push([m.ot_hs, m.ot_vs]);
    g.ok = g.status === 'final' && torna(g); g.letto = new Date().toISOString();
    g.fin = g.ok && Date.now() - new Date(g.date) > 36 * 36e5;
    if (g.status === 'final' && !g.ok) console.error('tabellino non ancora completo', g.id);
    if (g.status === 'live') g.clock = m.quarter ? `${m.quarter}° quarto` : '';
  } catch (e) { console.error('partita', g.id, e.message); }
}
const rank = await get(`championships/get-championship-ranking?id=${CH}`);
const standings = (rank.standings || []).sort((a, b) => a.position - b.position).map(s => ({ team: sid(s.team_id), pts: s.points, gp: s.game_played, w: s.wins, l: s.defeats, pf: s.points_made, ps: s.points_suffered }));
// Prima della prima giornata la classifica può mancare: tutte le squadre del calendario partono da zero.
if (!standings.length) for (const id of new Set(games.flatMap(g => [g.home, g.away]))) standings.push({ team: id, pts: 0, gp: 0, w: 0, l: 0, pf: 0, ps: 0 });
const { teams: T } = await get(`teams/get-teams?year=${YEAR}&items=100`);
const ids = new Set(standings.map(s => s.team));
const teams = T.filter(t => ids.has(sid(t.id))).map(t => ({ id: sid(t.id), name: t.name, code: t.short_code }));

const rosterOld = old.rosterDate && Date.now() - new Date(old.rosterDate) < 864e5 && Object.keys(old.rosters || {}).length === teams.length && Object.keys(old.coaches || {}).length === teams.length;
const rosters = {}, coaches = {}; let rosterDate = old.rosterDate;
if (rosterOld) { Object.assign(rosters, old.rosters); Object.assign(coaches, old.coaches); }
else { for (const t of teams) { const r = await get(`teams/get-team-roster?id=${t.id}`); coaches[t.id] = r.coach ? { id: `c-${r.coach.id}`, name: full(r.coach) } : null; rosters[t.id] = r.players.map(p => ({ id: sid(p.id), name: full(p), role: p.player_role, height: p.height, num: p.player_number, born: p.birth_date, country: p.country })); } rosterDate = new Date().toISOString(); }
// Video ufficiali: gli highlights della partita, uno per gara.
if (games.some(g => g.status === 'final' && !g.video)) try {
  const { videos } = await get('videos/get-videos?c_type=lba_tv&items=400');
  for (const g of games) { const v = !g.video?.id && videos.find(v => v.championships_match_id === +g.id && /highlights/i.test(v.title)); if (v) g.video = { id: v.id, title: v.title }; }
} catch (e) { console.error('video', e.message); }
// Gli stessi highlights sul canale YouTube ufficiale, dove il video si può incorporare. Il feed contiene solo i più recenti.
try {
  const r = await fetch('https://www.youtube.com/feeds/videos.xml?channel_id=UCKuhExlRMWgfcaD__HtN1yw', { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw Error(r.status);
  const plain = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, ' ');
  const entries = [...(await r.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({ id: e.match(/<yt:videoId>([\w-]{11})</)?.[1], title: plain(e.match(/<title>([^<]*)</)?.[1] || ''), at: new Date(e.match(/<published>([^<]*)</)?.[1]) }));
  const name = Object.fromEntries(teams.map(t => [t.id, plain(t.name)]));
  let n = 0;
  for (const g of games) if (g.status === 'final' && !g.yt) {
    const v = entries.find(v => v.id && v.title.includes('highlights') && v.title.includes(name[g.home]) && v.title.includes(name[g.away]) && v.at > new Date(g.date) && v.at - new Date(g.date) < 5 * 864e5);
    if (v) { g.yt = v.id; n++; }
  }
  console.log('youtube:', entries.length, 'video nel feed,', n, 'abbinati');
} catch (e) { console.error('youtube', e.message); }
// Correzioni a mano, per gli errori della fonte.
const fix = JSON.parse(await readFile(new URL('correzioni.json', OUT), 'utf8'));
for (const p of Object.values(rosters).flat()) if (fix.valori[p.id]) Object.assign(p, fix.valori[p.id]);
for (const [t, r] of Object.entries(rosters)) rosters[t] = r.filter(p => !fix.togli.some(x => x.id === p.id && x.squadra === t) && !p.id.startsWith('m-'));
for (const { squadra, giocatore } of fix.aggiungi) if (rosters[squadra] && !rosters[squadra].some(p => p.name.toLowerCase() === giocatore.name.toLowerCase())) rosters[squadra].push({ ...giocatore });
// La Lega a volte registra un giocatore appena arrivato con due codici: nel tabellino si usa quello del roster.
for (const g of games) for (const [t, rows] of Object.entries(g.box || {})) for (const p of rows) if (!rosters[t]?.some(x => x.id === p.id)) {
  const x = rosters[t]?.find(x => x.name.toLowerCase() === p.name.toLowerCase()); if (x) p.id = x.id;
}
// Medie calcolate dai tabellini, contando solo le partite in cui il giocatore è sceso in campo.
const S = {};
for (const g of [...games].sort((a, b) => a.date.localeCompare(b.date))) if (g.status === 'final' && g.box) for (const [t, rows] of Object.entries(g.box)) for (const p of rows) {
  if (!p.min && !p.pts) continue; const k = `${t}-${p.id}`, s = S[k] ||= { gp: 0, min: 0, pts: 0, reb: 0, ast: 0, val: 0 };
  s.gp++; for (const x of ['min', 'pts', 'reb', 'ast', 'val']) s[x] += p[x]; s.last = g.id;
}
for (const [t, r] of Object.entries(rosters)) for (const p of r) { const s = S[`${t}-${p.id}`]; Object.assign(p, { gp: s?.gp || 0, last: s?.last || null }); for (const x of ['min', 'pts', 'reb', 'ast', 'val']) p[x] = s ? Math.round(s[x] / s.gp * 10) / 10 : null; }

const D = { season: SEASON, updated: new Date().toISOString(), rounds: ROUNDS, teams, standings, games, rosters, coaches, rosterDate, sources: [['Risultati, classifica, statistiche e video', 'Lega Basket', 'https://www.legabasket.it']] };
if (teams.length < 14 || teams.length !== standings.length || games.length < ROUNDS * Math.floor(teams.length / 2)) throw Error(`dati incompleti: ${standings.length} squadre, ${games.length} partite`);
await mkdir(OUT, { recursive: true }); const tmp = new URL('league.tmp', OUT); await writeFile(tmp, JSON.stringify(D)); await rename(tmp, new URL('league.json', OUT));
console.log('ok', games.filter(g => g.box).length, 'tabellini', Object.values(rosters).flat().length, 'giocatori');
