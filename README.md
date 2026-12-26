# Acanestro!

Classifica, partite e squadre della Serie A di basket maschile 2026-27, in un'app web installabile su PC, iPhone e Android.

App personale e senza scopo di lucro, non ufficiale e non collegata alla Lega Basket. I dati vengono da [legabasket.it](https://www.legabasket.it) e restano di proprietà di LBA. Le foto dei giocatori vengono da Wikimedia Commons, con autore e licenza indicati in ogni scheda. I video sono quelli del canale YouTube ufficiale della Lega.

Si può scegliere la squadra preferita: l’app ne prende i colori sociali.

- `data/`: dati e foto
- `strumenti/aggiorna.mjs`: aggiorna i dati
- `strumenti/foto.py`: cerca foto con licenza libera
- `data/correzioni.json`: correzioni a mano agli errori della fonte
- `.github/workflows/pubblica.yml`: aggiorna e pubblica da solo (ogni 3 ore circa)
- `.github/workflows/diretta.yml`: durante le partite fa partire `pubblica.yml` ogni 4 minuti
