// Per la diretta: stampa 0 se c'è una partita da seguire, i secondi che mancano alla prossima se inizia entro 12 ore, altrimenti "fine".
import { readFile } from 'node:fs/promises';
const D = JSON.parse(await readFile(new URL('../data/league.json', import.meta.url), 'utf8')), now = +(process.argv[2] ? new Date(process.argv[2]) : new Date());
const inizi = D.games.filter(g => !g.ok && !g.fin).map(g => +new Date(g.date) - 5 * 6e4);
if (inizi.some(t => now >= t && now < t + 5 * 36e5)) console.log(0);
else {
  const s = Math.ceil((Math.min(...inizi.filter(t => t > now)) - now) / 1000);
  console.log(s <= 12 * 3600 ? s : 'fine');
}
