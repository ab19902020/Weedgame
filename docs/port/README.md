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
