# Kiln & Crown Casino

In the Road Atlas, choose **Casino → Kiln & Crown Casino** to set a waypoint to the Rose Kiln Lane entrance. Approach on foot and press Use or tap **Enter Kiln & Crown**. **Test casino floor** in the atlas opens the same hall directly. For a standalone desktop or mobile test, run `npm run serve` from the checkout and open `/kiln-crown.html` on the game server.

Walk with WASD, the touch arrows or the controller's left stick. Drag the view, use the left/right arrow keys, or turn with the right stick. Approach a chair and use E, the on-screen button or controller A. Each visit starts with 500 practice chips. Standing up during an unfinished hand forfeits the stake. **Leave casino** returns to the street. The venue contains no NPC spawns.

| Area | Contents |
| --- | --- |
| Main floor | Three roulette, three blackjack, three baccarat and three three-card poker tables |
| Cabinet banks | Sixteen each of Prism Vale, Corsair Gold, Lunar Vault, Orchard Sevens and Crown Draw video poker |
| Hospitality | Reception and cashier desks, lounge seating, two bars and the Copper Room stage |

The exterior occupies the existing named building in tile `-31_-5`. Its long frontage faces the entrance marker. The indoor floor runs in its own scene while the outdoor simulation pauses.

Editable scenes are in [art/casino](../../art/casino). Runtime exports, original cabinet artwork and the navigation layout are in [www/assets/casino](../../www/assets/casino). The authoring source is in [tools/casino](../../tools/casino). The model workflow uses Blender 5.1.0, rebuilds the browser bundles, checks the exported floor and captures the previews below.

[Street frontage](kiln-frontage.png) · [Gaming hall](kiln-hall.png) · [At a table](kiln-table.png)
