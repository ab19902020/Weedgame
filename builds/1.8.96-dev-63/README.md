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
- **Off until a server is running**: the game reads the address from `server/address.json` on `main`. That file does not exist yet, so the game says "The online server is not open yet".

**Weapons and starting again**

- **Fifteen dealers** in back alleys and industrial estates of all islands sell black market guns, knives, ammunition and vests, with voices and a proper shop screen (`src/arms63.js`).
- **Fresh start**: a new game with only a knife and a pistol. **Developer mode** stays: everything unlocked and free. Both have their own save.

**Screens with text**: `src/look64.css`, `src/look64.js` and `patches/99_zzzzzz_look64.py` are empty starters for the work in `docs/chatgpt/SCREENS-TASKS.md`.

## Tested

All in a test browser on a computer with a software graphics driver and with **pretend players**, not on phones and not over the real internet.

| Check | Result |
|---|---|
| Server tests (rooms, invites, friend codes, limits, bad messages, restart) | 21 of 21 |
| Eight regression suites | all pass |
| A race, a bank job, Shipment, a plane drop, open-world zombies, Night Bus, Works and a score battle with two pretend friends | start together, end together, results the same for all |
| Lead and guest, each in: bank, Night Bus, Works | pass |
| Eight players, 150 ms delay and 8 % of the messages lost | all visible and moving smoothly; about 0.2 ms of work per frame |
| Server started again in the middle of a bank job | same room, same code, same lead, the game ended cleanly |
| Sleeping server (free hosting) | "Waking the server up…" until it answers |
| Controller: accept, decline, results, phrases | pass |
| 800×360 and 960×443 | everything readable and pressable |
| Longboard and shortboard from Quick Play | start within a second |

**Not tested**: real phones and real mobile networks; public rooms with several groups at once; the Night Bus with friends in cities other than Reading.
