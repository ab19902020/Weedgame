# Run the County 1.8.88 dev-55

Built from the 1.8.86 dev-53 release (SHA-256 `284b78c4012fd242ae6d74531aba8ebbd9e341b6beef71a1b2eea0366ebfce58`) by `build54.py`,
which applies everything in `patches/`: all of 1.8.87 dev-54 plus the changes below. Android version code 10895.
`app.js`, `worker.js` and `hud.css` here are the built files. The signed installer has not been made yet.

## Changes since 1.8.87 dev-54

- **Walls and roads.** No drawn wall is left standing in a lane anywhere on the map (97 in dev-54). Buildings on raised ground were
  being missed, and dead-end drives were being treated as if they went on into the wall they stop at. No downpipe hangs over a lane.
- **Road joins.** The six kerb-high lips are ramped, corners included. The biggest step left in any lane is 12 cm.
- **Places to enter.** The shops that closed in dev-54 open again, along with some that never opened: 104 in Reading centre, against
  90 in dev-53. A building with a road straight through its front no longer offers a way in.
- **Grand Prix.** Banners and grandstand signs on the right of the track read the right way round. On a phone-sized screen the
  running order, battery and DRS button no longer cover the Focus and Exit buttons or the lap times.
- **Buses.** The driver's view looks out over the road. It used to sit between the decks, behind the stairs, a handrail and a panel.

Houses still have one front door and no back door, as asked.

## Checks

Run on a computer, not on a phone.

- Whole-map road and wall audits: see `tests/audit.txt`.
- One full Silverstone lap with the player's own car, steered by the game's race driver: 3,247 m in 81.8 s, 152 mph top speed, no
  bump, hole, height error or collision logged (`tests/lap.js`).
- Low quality: a town street, a suburb, a house, a beach and underwater photographed; no errors.
- The seven dev-53 regression scripts that report results pass.
- Building a map tile takes about 6% longer than dev-53 on average, in the background worker.

## Known, not fixed

- About 46 sloping junctions show a thin crease or sliver of tarmac where two road surfaces meet. It is only drawn, not solid.
- The buses have no dashboard or steering wheel in the driver's view.

## Not checked

- Any Android phone, and real frame rates.
