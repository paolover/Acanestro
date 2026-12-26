// Dice se è il momento di aggiornare: partite in corso o appena finite, altrimenti ogni 3 ore.
import { readFile } from 'node:fs/promises';
const D = JSON.parse(await readFile(new URL('../data/league.json', import.meta.url), 'utf8')), now = Date.now();
const gioco = D.games.some(g => !g.ok && !g.fin && now > +new Date(g.date) - 5 * 6e4 && now < +new Date(g.date) + 5 * 36e5);
console.log(gioco || now - new Date(D.updated) > 3 * 36e5 ? 'si' : 'no');
