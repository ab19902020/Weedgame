# Run the County 1.8.96 dev-63

Online with friends, gun dealers in back alleys, and a fresh start beside the developer mode. It installs over any earlier dev build and keeps the save.
The complete game of this version is in `game/www`. `game/build.sh` builds its code from `game/base` and the `patches/` and `src/` here.

Installer: package `uk.greencounty.county1812`, version code 10903. Unsigned file 414,137,873 bytes, SHA-256
`47080fc19aefcd0cc0f42b8f100c1d47ac820ad20b6fa6492f695979fbdaa9b7`. Every file in it was compared with `game/www`: identical (only `characters/soldier.glb`, which the game no longer
uses, is left out).

## What changed

**Play with friends** (`src/net*.js`, server in `server/`)

- **Online** on the title page and on the phone: choose a name and clothes, get a friend code, add friends, join them or invite them.
- **Rooms of up to eight** with a six-character code. Everybody walks and drives in the same open world and sees the others, their cars and their shots.
- **The lead friend picks any game**, the others get "Join?" and accept with one press, on the controller too. Then all start together. Nothing is fixed to certain evenings.
- **Together**: all races, circuits, karts, Formula One and scramblers, bank and jeweller robberies (everybody gets the full haul), shootouts on Shipment, plane drops, open-world zombies, Last Light, the Night
  Bus and Blackmoor Works. **At the same time with a shared score table**: football, fights, drones, surfing, skating, fishing.
- Fallen friends can be helped up in the zombie games. The wanted level is shared during a robbery.
- Quick phrases instead of open chat. Players can be blocked and reported.
- If the connection drops, the place is kept for 90 seconds. If the server starts again, everybody comes back to the same room and code.
- Money earned with friends goes to the same purse as in the normal game.
- **The server is running** (Render, free plan). The game reads its address from `server/address.json` on `main`, so it can move without a new version of the game. After 15 quiet minutes it sleeps;
  the game wakes it when the Online window opens and joins by itself, which can take up to two minutes.
- **Without internet** everything for one player works as always. Only the Online window says "No internet right now".

**Weapons and starting again**

- **Fifteen dealers** in back alleys and industrial estates of all islands sell black market guns, knives, ammunition and vests, with voices and a proper shop screen (`src/arms63.js`).
- **Fresh start**: a new game with only a knife and a pistol. **Developer mode** stays: everything unlocked and free. Both have their own save.

**Screens with text**

- New look for results, menus, shops, the phone and the online window, made by ChatGPT (`src/look64.css`, `src/look64.js`, `patches/99_zzzzzz_look64.py`; see `docs/chatgpt/DONE.md`). Checked and corrected here:
  cut names, colours lost to older rules, no selectors that cost time in every frame, and a fault in the look can never stop the game.
- **The zombie games have a look of their own** (`src/look65.css`, `src/look65.js`, `patches/99_zzzzzzz_look65.py`): grimy torn cards, dried blood, worn lettering, painted buttons, and tally scratches for waves
  and rounds. The pictures are drawn by `tools/grit65.py`. Fonts: Anton (SIL OFL) and Permanent Marker (Apache 2.0), licences in `game/www/fonts`.

## Tested

All in a test browser on a computer with a software graphics driver and with **pretend players**, not on phones. The rows marked "real server" went over the internet to the server on Render.

| Check | Result |
|---|---|
| Server tests (rooms, invites, friend codes, limits, bad messages, restart) | 21 of 21 |
| Eight regression suites | all pass |
| A race, a bank job, Shipment, a plane drop, open-world zombies, Night Bus, Works and a score battle with two pretend friends | start together, end together, results the same for all |
| Lead and guest, each in: bank, Night Bus, Works | pass |
| Eight players, 150 ms delay and 8 % of the messages lost | all visible and moving smoothly; about 0.2 ms of work per frame |
| Server started again in the middle of a bank job | same room, same code, same lead, the game ended cleanly |
| Sleeping server (free hosting) | "Waking the server up…" until it answers |
| **Real server**: connect, room, invite, race with two pretend friends | connected in 0.5 s, answer in about 0.13 s, all start together, friends' cars smooth, right results |
| **Real server** asleep | woke up and let the game in by itself, nothing to press, within about two minutes |
| **No internet at all**: race, Formula One, karts, BMX, motorbike, surf, skatepark, jet ski, speedboat, yard fight, Night Bus, Works, outbreak, swarm (and again), Last Light, night watch, Drop Zone, Shipment, football, drone, saving | each starts from its own button and can be left; saved. Overtime stays locked until the Works are won, as intended |
| 49 screens at 800×360 and 960×443 (`game/tools/screens.cjs`) | all open, looked at |
| Controller: accept, decline, phrases, and every result, pause and question card with a menu | pass; new: the race card answers to the controller, left/right works on the zombie cards |
| 800×360 and 960×443 | everything readable and pressable |
| Longboard and shortboard from Quick Play | start within a second |

**Not tested**: real phones and real mobile networks; public rooms with several groups at once; the Night Bus with friends in cities other than Reading.
