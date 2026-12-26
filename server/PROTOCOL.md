# Run the County online: what the game and the server say to each other

One WebSocket per player. Text frames are JSON objects with a type in `t`. Binary frames are positions. Protocol version: `1`.
The rules are in `party.mjs`, the network part in `server.mjs`, the game side in `net63.js`, `netui63.js` and `netgame63.js`.

## Who is who
The phone makes a secret of 32 random bytes once and keeps it. The server never stores it: it hashes it to a player id, an 8 character friend code
and a block id. Nothing else about a player is asked or kept. The friends list and the block list live on the phone.

## Phone to server
| `t` | with | meaning |
|---|---|---|
| `hello` | `v`, `secret`, `name`, `look`, `open`, `friends[]`, `blocks[]` | first message, within 10 s |
| `ping` | `c` | clock and round trip, answered with `pong{c,s}` |
| `freq` / `facc` / `fdec` / `fdel` | `code` or `n` | ask, accept, decline, remove a friend |
| `block` / `unblock` / `report` | `n` or `code` / `b` / `why` | `why`: `name`, `cheating`, `spoiling`, `other` |
| `create` | `pub` | new world, the whole group moves along (lead only) |
| `quick` | | into an open world that has room (lead only) |
| `join` / `fjoin` | `room` / `code` | with a room code / to a friend |
| `pinv` / `pacc` / `pdec` | `n` or `code` / `id` | invite to the group, accept, decline |
| `pkick` / `plead` / `pleave` | `n` | lead: remove, hand over; leave the group |
| `pick` | `g`, `a` | the lead proposes a game (`g` up to 40 characters, `a` up to 600) |
| `ans` / `go` / `cancel` | `id`, `yes` | answer; lead: start now, call it off |
| `gleave` | | out of the running game |
| `ev` | `k`, `d`, `s`, `to[]` | passed on to the world, to the game (`s:"g"`) or to the group (`s:"p"`) |
| `env` | `d` | time of day and weather, from the world's host only |
| `open` / `me` / `leave` / `bye` | | friends may join; new name or look; leave the world; go offline |

## Server to phone
`welcome`, `friends`, `friend`, `freq`, `fadd`, `world`, `join`, `gone`, `lag`, `back`, `card`, `host`, `left`, `party`, `pinv`, `pno`, `kicked`,
`prop`, `propend`, `start`, `gleft`, `ghost`, `ev`, `env`, `pong`, `blocked`, `me`, `ok`, and
`err{k}` with `lead`, `full`, `room`, `off`, `shut`, `wait`, `gone`, `self`, `code`, `reported`, `bad`, `old`.

`start{id,g,a,seed,at,host,who[]}` goes to everybody who said yes, with the same seed and the same time on the shared clock. One of them is the
host: that phone works out everything that belongs to nobody (rivals in a race, zombies). If the host leaves, `ghost` names the next one.

Close codes: `4000` no hello, `4001` the same player connected elsewhere, `4002` turned away (old version), `1008` flooding, `1013` full.

## Positions (binary, little endian)
| byte | type | |
|---|---|---|
| 0 | u8 | `1` |
| 1, 5 | f32 | x, z |
| 9 | f32 | y |
| 13 | u32 | time on the shared clock, ms, low 32 bits |
| 17 | u8 | 0 on foot, 1 driving, 2 passenger, 3 flying, 4 parachute |
| 18 | u16 | flags (visible, swimming, lights, brake, horn and so on, `F63` in `net63.js`) |
| 20, 22 | i16 | heading x 10000, speed x 100 |
| 24, 25 | u8 | health, wanted level |
| 26 | | on foot 15 bytes, driving 14, passenger 2, flying 17 |

The server puts the player's number behind byte 0 and passes the rest on untouched. Beyond 450 m only every fourth one goes out (every eighth to
players in a different game). Limits per connection: 75 messages and 32 KB a second, 8 KB a frame.
