# North Bay Container Port (v1.5.2)

A working harbour on the north coast, about a kilometre east of Shurlock Bay Sands. Get there by Quayside Road
(it leaves the coast road above the beach), the **Container port** marker on the map, or Dev → Go to → Harbour.

![Aerial view](port-aerial.jpg)

- **The quay**: a level concrete yard 112 × 72 m, 3.4 m above the sea, with a sheer quay wall, fenders and bollards.
  The ground is shaped in `src/island.js` (`COASTAL_YARDS`). Unlike the resorts, the port doesn't cut a bay into the
  coastline: the beach is brought up to the quay's level, and a 9 m-deep berth is dredged in front of it.
- **The ship**: a container ship lying alongside, under two ship-to-shore gantry cranes. The cranes are built from
  merged boxes in `src/port.js` (portal legs on bogies, boom and back-reach, A-frame and forestays, machinery
  house, trolley, cab and spreader).
- **The container yard**: a close-quarters maze of 20 ft containers stacked one to three high, with lanes, cross
  stacks and L-shaped cover (`MAZE` in `src/port.js`). Behind it are four storage blocks, stacked two or three high
  (`BLOCKS`). Each stack is solid, and so are the office, the cranes' legs and the fence.
- **Harbour office, fence and floodlights**: the office stands by the gate; the floodlight heads light up at night.

![The maze](port-maze.jpg)
![The storage blocks](port-blocks.jpg)
![Alongside the ship](port-quay.jpg)

## The models

These are the owner's Meshy AI models (`source-assets/incoming/meshy-ai` on the `add-orange-mclaren-supercar` branch),
processed for a phone by `tools/coast/port_blender.py`. To rebuild them, run
`bash tools/coast/build-port.sh <meshy dir> [blender] [gltfpack]`.

| Model | Source | In game |
|---|---|---|
| Containers (blue, rusty yellow, rusty red) | 9 k, 505 k and 2.27 M triangles | A clean 598-triangle ISO box with real corrugated sides. The paint, rust and markings of each source model are baked onto it, at 1024 px. Drawn as three instanced meshes (114 containers). |
| Container ship | 168 k triangles | Decimated to 14 k triangles and scaled to 118 m long, with a normal map baked from the original and a 2048 px colour map. |
| Harbour office | 974 k triangles | Decimated to 12 k triangles, 2.9 m tall, with a 1024 px colour map. |

All three files are meshopt-compressed, about 2 MB together. They load only within 1.7 km of the port. The
containers are drawn within 900 m, and the rest of the port within 1.5 km.

## Shipment: the 4v4 mini-game (v1.5.3)

Walk up to the lit **SHIPMENT** sign outside the fence, beside the gate. Press the prompt, then pick a mode, a squad
(Task Force or Outlanders) and how good the other players are (Recruit, Regular or Veteran). You join a squad of
four against four, in first person. The developer menu's **Shipment 4v4** row starts a match straight away.

| Mode | How it's won |
|---|---|
| Team Deathmatch | The first squad to 40 kills, or the most kills in 10 minutes. You respawn after 3 s, away from the enemy. |
| Search & Destroy | One life per round. The attackers plant a bomb at **A** (in the maze) or **B** (the lane between the storage blocks). It takes 4 s to plant and goes off after 35 s. The defenders stop the plant or defuse the bomb, which takes 6 s. First to 4 rounds wins, and the sides swap after round 3. |
| Kill Confirmed | Each kill drops dog tags. Pick up the enemy's to score, or your own squad's to deny the point. First to 30. |

The other seven players are the owner's rigged Meshy soldier (`www/characters/soldier.glb`, made by
`tools/characters/soldier_blender.py`):

- **Model:** decimated to 7 k triangles.
- **Animation:** his own walk and run, plus Cal's stand, sprint, crouches, hit reaction and deaths, retargeted onto him.
- **Rifle:** each clip keeps the carbine in both hands, using two-bone IK.

How the soldiers behave (`src/shipment.js`):

- **Moving:** they find paths through the maze with A* on a half-metre grid built from the container footprints,
  and walk the straightened path. They run, sprint, or slow to a walk with the rifle up when the enemy is near.
- **Noticing you:** they see you down a clear line of sight in front of them (the stacks block it), hear gunshots
  within about 30 m, and hear footsteps close by.
- **Fighting:** they react after a short delay that depends on skill, turn and fire in bursts, and sometimes crouch
  or strafe. They flinch when hit. Their hit chance falls with distance and when the target is moving or crouched.
- **Teamwork:** each squad shares what it knows, so they hunt, flank, plant, guard and defuse.

The match also has:

- A score bar with a timer, a killfeed and hit markers.
- Medals: first blood, double and triple kills, headshot, longshot, revenge, bomb planted and defused.
- Killstreaks: a UAV at 3 kills, an airstrike at 5 (the fighter jet), and an attack helicopter at 7. The enemy squad
  can get a UAV too.
- A minimap of the yard showing your squad, the sites, the bomb and dog tags. Enemies appear on it when they fire or
  while your UAV is up.
- A scoreboard, spawn protection, and fast health regeneration.
- Cash at the end: £500 for a win, £250 for a draw and £150 for a loss.

The police stay out of it.

![The soldiers](shipment-soldiers.jpg)
![Search & Destroy](shipment-snd.jpg)
![Kill Confirmed, after a killstreak](shipment-kc.jpg)
![The result screen](shipment-end.jpg)
