# Run the County 1.8.99 dev-66

Every wall has its own graffiti, every shop its own sign, and Old Trafford has its real surroundings. ChatGPT's building and sound work is in as well, checked and tuned. It installs over any earlier dev build and keeps the save.
The complete game of this version is in `game/www`. `game/build.sh` builds its code from `game/base` and the `patches/` and `src/` here.

Installer: package `uk.greencounty.county1812`, version code 10906. Signed file 419,065,145 bytes, SHA-256 `c89e14f4228680dff32a533928054fbe26ea88b2e0f604f4f7730699bfbfa5e2`, certificate SHA-256 `f8af2119767ecdcdd7f8c0389fcbae7872707367b5a78c5bdb5284e7ef59e756` (the same as every version before, so it installs as an update and keeps the save).

## What changed

**Graffiti** (`src/art76.js`, `src/streetArt58.js`, `src/wall76.js`, `patches/99_zzzzzzzzzz_wall76.py`, parts in `tools/graffiti`)

- No picture is used twice. Before, a few shared sheets were repeated on every wall. Now each spot is painted from its own number: more than 20,000 pictures in the painted districts of Bristol, London,
  Manchester and Liverpool, and the old spots in Reading (counted with `tests/gcount.js`).
- Kinds: big letter pieces, throw-ups, tags, roller letters, stencils, paste-up posters and whole end walls. The styles follow what is really seen in Stokes Croft, Bedminster and Shoreditch; no real
  artist's work is copied.
- A picture is as large as its wall and never larger. Painted walls have no windows, and gable ends are painted right up into the point.
- The home towns (Reading, Bracknell, Wokingham, Woodley and the rest) follow the same rule now: side walls of shops and works, without windows. Before, the old spots there went straight across windows and
  doors.
- It is painted while you walk, on its own thread. Near walls are sharp, far ones small, and what is far behind is thrown away.

**Shop signs** (`src/sign76.js`, `src/fonts76.js`, `patches/99_zzzzzzzzzz_sign76.py`, `fonts/sign`)

- 54 lettering styles, chosen by kind of shop: pub, chip shop, barber, café, garage, solicitor and so on. Each shop has its own mix of board, colours, edge, ornament, small line and hanging sign.
- What stands behind the window fits the shop (`src/shopin77.js`, `src/room77.js`, `patches/99_zzzzzzzzzz_zroom77.py`): twenty new rooms, such as a barber, a launderette, a chemist, a butcher, a bike and tool
  shop, a florist, a record shop and a chip shop, on top of the four old ones. The trade picks the room (`tests/rooms77.cjs`). Before, every shop in London, Manchester, Liverpool and
  Bristol showed a burger bar.
- The four cities know what their real shops sell (`src/trades77.js`, `patches/99_zzzzzzzzzz_zroom78.py`, made by `tools/signs/{osm,mk}.py` and `names.cjs`): 7,111 named places have their trade from
  OpenStreetMap, so a pub called "The Bag of Nails" gets a pub sign and a bar, not a nail studio.
- Raised letters stand on a slim dark tray now, so pale letters on pale stone can be read.
- The fonts are free (OFL and Apache, see `game/www/fonts/sign/LICENCES.txt`), cut down to the letters needed.

**Old Trafford and the streets round it** (`src/trafford68.js`, `src/oldTrafford58.js`, `tools/oldtrafford/ot68.py`)

- The East Stand front as it is in 2025 and 2026: green glass, black doors of the Megastore under a white canopy, red letters, roof frames and flags. The forecourt has its paving, food stands, barriers
  and light masts.
- New on their real outlines: the hotel by the canal ("Hotel Footie"), the row of takeaways on Chester Road, two pubs ("The Bishop Blazes", "The Old Traffic") and the ticket office. Banners, scarf stalls and
  street name plates along Sir Matt Busby Way, narrowboats on the Bridgewater Canal.
- The banners on the Stretford End balcony and the name on its roof edge were mirrored. They read the right way round now. The letters on the west front stand on the wall, without a white card behind them.
- Roads, canal and outlines come from OpenStreetMap, the look of the stadium and hotel from recent pictures. For the two pubs and the takeaways no recent picture was found, so their fronts are our own design.

**Your car** (`src/pair61.js`, `patches/99_zzzzzzzzzz_tough68.py`, test `tests/tough1.js`)

- The player's own cars take six times the impact (500% more) before anything dents. Into a wall at 60 mph the front damage was 59%, now 2%; at 120 mph it was 75%, now 15%. Bullets, fire and explosions
  hurt it as before.

**Buildings and stadiums** (ChatGPT, `src/edges67.js`, `patches/99_zzzzzz_world67.py`, notes in `docs/chatgpt/WORLD-AUDIT.md`)

- Nine foundations that hung in the air on a slope now reach the ground, and one roof in Bristol no longer touches the hill beside it.
- Steps on sloping pavements reach the ground at all four corners. Door handles sit on the door, also above a raised step.
- Old Trafford: both south corners are closed, with roof panels and braces. The Manchester bowl, the dock stadium in Liverpool, Anfield and the Reading stadium have closed stands, ribs, gantries and lamps.
- More depth on the London stone buildings and towers, the Manchester towers, the warehouses of Liverpool and Bristol, and the bronze statues.

**Sound** (ChatGPT, `src/audio67.js`, `patches/99_zzzzzzzzz_audio67.py`, notes in `docs/chatgpt/AUDIO-HANDOVER.md`)

- New beds under the old ones: street, rain, coast, the zombie works, the night bus, jet, canopy and stadium crowd.
- Every third shot of a pistol, rifle or shotgun has another take. Four new punches, and a new sound for cars rushing past in a race.
- All voices, songs and earlier sounds are still there.
- Tuned afterwards (`tools/county67_level.py`): the new gun takes were 3 to 7 dB quieter than the others and started late, so every third shot sounded weak. They are now as loud. Three beds dipped in
  volume each time they started again; that dip is gone.

**Also**

- A pack of cars at night bleached the road white. Headlight beams that overlap no longer add up without end (`patches/99_zzzzzzzzzz_lamp69.py`).
- The bank vault has a really round door of turned steel, with a wheel, hinges and keypad (before: eighteen flat bars that looked like stairs), and the thermal drill is a proper machine that stands
  in front of it (`src/vault79.js`, `patches/99_zzzzzzzzzz_zvault79.py`, picture test `tests/vd1.js`).
- Cars at a night meet only park where all four wheels are on level ground; one in Bristol hung over the edge of the quay.
- Headlight glow of other cars had a hard edge, seen as a pale wedge when a car came towards you at night. It is soft now and fades close to the eye.
- Makers' badges, lettering and a web address are gone from eight car models: house rule, parody names only (`tools/badge68.py`, `tools/logo68.py`).
- The orange supercar carried two sets of letters on top of each other on its number plates. It now has a clean plate, front and rear (`tools/plate68.py`).

## Checked

- Every regression suite passes: 720 uneven frames with touch and controller, the four cameras, football, bike, skate and surf, the cash drop, zombies, 42 models and 14 drivers. The server passes its 21 tests.
- Graffiti counted in all painted districts of the four cities (`tests/gcount.js`): 20,470 pictures, 20,432 different numbers. The 38 numbers that turn up twice are the
  same wall stored twice in the map: in the sample checked (11,093 pictures, 11 repeats) both were at most 1.5 cm apart. No two different places had the same picture.
- Looked at in pictures: painted walls in five cities, shop fronts in Bristol, London, Manchester, Liverpool and Reading, Old Trafford by day and night, inside and outside, the bank vault, night driving.
- Speed against 1.8.98, same places, same camera, everything loaded: the time to draw a picture is equal in Bristol, Stokes Croft and at Old Trafford (within 5%). This is on a computer without a graphics
  chip.
- **Not tested on a real phone.** Frame rate, heat and touch on Android can only be seen there. The pistol, rifle and bed sounds were measured, not listened to on phone speakers.
- Known: four real shops have the wrong trade in the map table, such as "Kool Kidz Kutz", which gets a pub sign.
