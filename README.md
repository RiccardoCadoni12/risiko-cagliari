# Risiko Cagliari — Battaglia della Città Metropolitana

Gioco multiplayer online gratuito di **Risiko ambientato nella Città Metropolitana di Cagliari**, ottimizzato per smartphone (fino a **4 giocatori da cellulari diversi**), con **esattamente 42 territori** (come il Risiko classico) suddivisi in **7 Continenti** da **Capoterra** fino a **Geremeas e Villasimius**.

## Gioca Online
Apri il sito live da smartphone: **https://riccardocadoni12.github.io/risiko-cagliari/**

### Come giocare in 4 da cellulari diversi
1. Un giocatore apre l'app, inserisce il proprio nome e tocca **Crea Stanza 4 Giocatori**.
2. Tocca **Condividi Invito** (WhatsApp / Telegram) o comunica il **codice stanza a 4 caratteri**.
3. Gli altri 3 giocatori aprono il link dal loro cellulare e si uniscono subito alla stanza.
4. Scegliete i colori, scegliete la modalità (**Obiettivi Segreti** o **Dominio Totale**) e avviate la battaglia!

> Se siete in meno di 4 potete aggiungere **Bot IA** oppure giocare in **Locale / Passa il telefono**.

### Funzionalità Multiplayer Mobile & Regole Risiko
- **Rete P2P resistente su 4G/5G:** keepalive automatico `PING/PONG`, riconnessione trasparente con lo stesso `playerId`, protezione contro la chiusura accidentale della scheda Host.
- **Anti-deadlock per giocatori offline:** se un amico perde connessione durante la partita, l'Host può affidare temporaneamente il suo posto al **Bot IA** (un tocco dal pannello o dal dock); appena l'amico si riconnette riprende automaticamente il controllo.
- **Regole Risiko Italiano autentiche:** difesa fino a 3 dadi (parità al difensore), 42 territori + 2 Jolly, tris di carte con bonus territorio (+2), **scambio forzato immediato** se si raggiungono 5+ carte eliminando un avversario, indicatore carta garantita nel turno (`🃏 Carta +1`), collegamenti marittimi/ponti (Ponte della Scafa / SS 195 e Rotta Golfo degli Angeli Capo S. Elia ↔ Capo Carbonara).

## I 42 Territori (7 Continenti)
- **Capoterra (+2 armate, 4 territori):** Poggio dei Pini, Maddalena Spiaggia, Capoterra Centro, Frutti d'Oro - Torre Ulivi
- **Sestu (+2 armate, 4 territori):** Sestu — Corte del Sole, Sestu Centro, Cortexandra, San Gemiliano
- **Quartucciu (+2 armate, 4 territori):** Quartucciu Centro, Sant'Isidoro - Pill'e Matta, Le Serre - Su Idanu, Is Pontis Paris
- **Costa Sud-Est & Villasimius (+3 armate, 5 territori):** Capitana - Is Mortorius, Geremeas - Kal'e Moru, Torre delle Stelle, Solanas, Villasimius - Capo Carbonara
- **Quartu Sant'Elena (+4 armate, 6 territori):** Pitz'e Serra, Bellavista - Santo Stefano, Quartu Sant'Elena Centro, Poetto di Quartu, Margine Rosso, Foxi - Flumini di Quartu
- **Cagliari — Pirri & Poetto (+5 armate, 9 territori):** Giorgino - Santa Gilla, Mulinu Becciu, Pirri Centro - Terramaini, Barracca Manna - Monreale, Fonsarda - CEP, **Genneruxi**, Bonaria - Monte Urpinu, Saline di Molentargius, Sant'Elia - Poetto Cagliari
- **Cagliari — Centro & Colli (+6 armate, 10 territori):** San Michele, Sant'Avendrace, Tuvixeddu - Tuvumannu, Is Mirrionis - Is Maglias, Monte Claro - La Vega, San Benedetto, Stampace, Castello, Villanova, Marina

## Sviluppo locale
```bash
bun install
bun run test
bun run build
bun run dev
```
