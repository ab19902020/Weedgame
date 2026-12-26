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
| `join` / `fjoin` | `room`, `back`, `lead` / `code` | with a room code / to a friend. `back:1`: the server was started again and forgot the room; the first to return opens it anew under the same code, `lead:1` gives the old lead the lead back (once, within a minute) |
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
host: that phone works out everything that belongs to nobody (rivals in a race, zombies). If the host leaves, or says nothing for 4 seconds while
the others do, `ghost` names the next one and that phone carries on from what it knows.

A dropped connection keeps its place for 90 seconds: the same secret comes back to the same world, number, group and game (`lag` and `back` tell
the others). The phone tries again by itself, a little later each time.

Close codes: `4000` no hello, `4001` the same player connected elsewhere, `4002` turned away (old version), `1008` flooding, `1013` full.

## Positions (binary, little endian)
| byte | type | |
|---|---|---|
| 0 | u8 | `1` |
| 1, 5 | f32 | x, z |
| 9 | f32 | y |
| 13 | u32 | time on the shared clock, ms, low 32 bits |
| 17 | u8 | 0 on foot, 1 driving, 2 passenger, 3 flying, 4 parachute, 5 in a zombie game with its own scene, 6 on that game's bus |
| 18 | u16 | flags (visible, swimming, lights, brake, horn and so on, `F63` in `net63.js`) |
| 20, 22 | i16 | heading x 10000, speed x 100 |
| 24, 25 | u8 | health, wanted level |
| 26 | | on foot 15 bytes (clip, its speed and count, gun, aim, two aim angles, shots fired, pose, how far down) plus board or boat and its lean when there is one, driving 14, passenger 2, flying 17 |

The server puts the player's number behind byte 0 and passes the rest on untouched. Beyond 450 m only every fourth one goes out (every eighth to
players in a different game). Limits per connection: 75 messages and 32 KB a second, 8 KB a frame.

## Events between phones (`ev`)
The server does not look inside; it passes them on, 4096 bytes at most. `d` below. Whoever receives one checks who sent it and every number in it.

| `k` | from | what |
|---|---|---|
| `car`, `say` and so on | everybody | which car I drive, a quick phrase |
| `rdy` / `at` | player / host | loaded / the shared time of the start |
| `want` | player | "play again" to the lead |
| `bots`, `bfin`, `lap`, `fin` | host / player | races: the rivals and their finish, laps, my time |
| `sv` | player | score games: my score so far, `o` when finished |
| `bk`, `bt`, `bf`, `bo` | group | robbing a bank: what I am working on, vault, safes, alarm / money for everybody / drill repaired / how it went |
| `zn`, `zs`, `zh`, `zk`, `zq`, `zb`, `zr`, `zo` | | zombies in the open: born, state, a hit (to the host), a kill, "who is this?", a bite (to the bitten), helped up, over |
| `ps`, `pd`, `pk`, `pr`, `po` | | shootout: bots, damage, fallen, back in, final score |
| `ds`, `dw`, `do`, `dd`, `dk`, `dr` | | plane drop: soldiers near me, all soldiers (slowly), who runs which, damage, fallen, dropped in again |
| `us`, `un`, `uq`, `uh`, `uk`, `ug` | | Night Bus and Blackmoor Works: state of my own dead, born, "who is this?", a hit (to its owner), a kill, one changes owner |
| `ud`, `up`, `ux`, `ul`, `uv`, `uo` | | the same games: something in the place changed (doors, planks, breakers, announcements), power-up there / taken, grenade, helped up, over |

In the zombie games every phone runs the dead that are after its own player, so nobody is bitten late; the host adds `g` to its `us`: rounds and the
bus (Night Bus), or the part of the story, doors, waves and the hive (Works).
