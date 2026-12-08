# Kiln & Crown Casino

In the Road Atlas, choose **Casino → Kiln & Crown Casino** to set a waypoint to the Rose Kiln Lane entrance. Approach on foot and press Use or tap **Enter Kiln & Crown**. **Test casino floor** in the atlas opens the same hall directly. For a standalone desktop or mobile test, run `npm run serve` from the checkout and open `/kiln-crown.html` on the game server.

Walk with WASD, the touch arrows or the controller's left stick. Drag the view, use the left/right arrow keys, or turn with the right stick. Approach a chair and use E, the on-screen button or controller A. Each visit starts with 500 practice chips. Standing up during an unfinished hand forfeits the stake. **Leave casino** returns to the street. The venue contains no NPC spawns.

| Area | Contents |
| --- | --- |
| Main floor | Three roulette, three blackjack, three baccarat and three three-card poker tables |
| Cabinet banks | Sixteen each of Prism Vale, Corsair Gold, Lunar Vault, Orchard Sevens and Crown Draw video poker |
| Hospitality | Reception and cashier desks, lounge seating, two bars and the Copper Room stage |

The exterior occupies the existing named building in tile `-31_-5`. Its long frontage faces the entrance marker. The indoor floor runs in its own scene while the outdoor simulation pauses.

**Look.** The hall is modelled in Blender 5.1+ by [tools/casino/model.py](../../tools/casino/model.py): bevelled furniture, kidney tables with padded leather rails, roulette wheels whose rotors turn (`kiln_wheel_0…2`), three-tier crystal chandeliers, a walnut-and-silk panelled hall under a beamed ceiling, a marble lobby and bars with backlit onyx fronts. Cycles bakes the light of the chandeliers, downlights, table lamps, sconces and screens into every vertex (`light` in `floor.json` is the bake's scale), so the browser draws a softly lit room with no real-time lights; polished surfaces add reflections captured from the room itself, and lit glass, bulbs and screens bloom. The hall is meshopt-compressed with gltfpack. The street frontage is a limestone deco front with a twelve-metre bronze window, a crown on top, CASINO blade signs, a bulb-lit marquee canopy, a revolving door, a red carpet with ropes, planters and lamps; it carries baked ambient occlusion and is lit by the game's own sun. [tools/casino/art.py](../../tools/casino/art.py) paints the textures (carpet, marble, walnut, silk, felts, wheel, limestone).

**Playing.** Choose a stake (5, 10, 25, 50 or 100 chips) on the chip rack. Roulette has a betting board and a spinning wheel with the last numbers; the card games deal real card faces with running totals; Crown Draw shows its pay table; the slots spin their reels in turn.

Editable scenes are in [art/casino](../../art/casino). Runtime exports, original cabinet artwork and the navigation layout are in [www/assets/casino](../../www/assets/casino). The authoring source is in [tools/casino](../../tools/casino). The model workflow (`python tools/casino/art.py`, then `blender -b -P tools/casino/model.py`; `KILN_SAMPLES=32` for a quick bake) uses Blender 5.1.0, rebuilds the browser bundles, checks the exported floor and captures the previews below.

[Street frontage](kiln-frontage.png) · [Gaming hall](kiln-hall.png) · [At a table](kiln-table.png)
