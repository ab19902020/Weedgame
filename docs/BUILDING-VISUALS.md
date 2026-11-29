# Building visuals pass (v0.52.0, branch grok/building-visuals)

Base: `ccr-bbaa98a4-rl1pwj` at 745de43 (v0.51.0 plus the race-furniture commit).

## What changed
- **Roofs** (`src/tileWorker.js` `addRoof`): eaves overhang about 0.30 m on houses and 0.18 m on other buildings, with soffits.
  Gable verges are 0.16 m (houses) and 0.10 m (others), with an underside. Each roof end is checked against the land cover
  0.9 m past the fitted rectangle, so a terrace or semi does not push its roof into the house next door. Hipped ends follow
  the same rule. Dormers use the same rule and shape as kestrel's, with a ridge cap and a sill board added.
- **Roof coverings** (`src/materials.js`): procedural UK slate, plain clay tile or concrete interlocking tile, drawn course
  by course with lip shadow, joints, per-tile tone and moss. The pattern fades to its average when a tile is smaller than
  a pixel. Ridge and hip tiles have a joint every 45 cm. The photo layers (timber shingle and barrel tile) are kept only as
  30% weathering grain, and roof normal-map strength is cut to 20%.
- **Façades** (shader only): a soldier-course or stone lintel over windows on brick houses and flats, and a shadow under
  each sill.
- **Shopfronts** (`addShopDressing`, building batch): pilasters, console brackets and a cornice, painted a dark shade of
  the brand colour (stone on some). Some independents and cafes get striped or plain canvas awnings with a valance and cheeks.
- **Pubs**: the frontage is painted in the pub's colours, with small panes and etched lower lights. There is a hanging sign
  on an iron bracket at first floor, or a forecourt sign post on single-storey pubs. The sign glows slightly at night.
  Hanging baskets too.
- **Pub interior** (`src/interiorMesh.js`): the bar counter has a panelled front, kick plinth, brass foot rail and drip
  trays. The back bar has a worktop, cupboard doors, glass shelves, a row of optics, a cornice and a pelmet light.
  Shop and house interiors are unchanged; they already had skirting, coving, dado rails and photo-shelf gondolas.

New building-material parts: 14 pub sign board, 15 ironwork, 16 awning canvas, 17 hanging basket, 18 shopfront joinery.

## Performance (fixed views, `/workspace/weedgame/buildings/shots.js`, medium preset, 915x412)
Backend: WebGL2 on SwiftShader (software). Frame times are meaningless here, so there is no device fps; check on the
Honor Magic 6 Pro.
The number of building meshes is the same in every view (all detail goes into each tile's existing building batch), so
these changes add no draw calls. The scene-wide calls and triangles below move between runs because traffic and
pedestrians are random.

| view | building meshes before / after | building tris before / after | scene calls before / after | scene tris before / after |
|---|---|---|---|---|
| house street | 25 / 25 | 120,683 / 121,711 (+0.9%) | 130 / 119 | 478,836 / 369,307 |
| pub (Swan Inn) | 23 / 23 | 39,506 / 41,207 (+4.3%) | 134 / 134 | 571,577 / 547,064 |
| shop parade (Woodley precinct) | 25 / 25 | 102,731 / 107,442 (+4.6%) | 201 / 202 | 572,169 / 566,498 |
| roofs from above | 24 / 24 | 115,291 / 116,319 (+0.9%) | 122 / 118 | 558,183 / 546,921 |
| pub interior (Bull and Chequers) | 23 / 23 | 113,466 / 114,994 | 183 / 159 | 751,612 / 586,214 |
| interior meshes / tris | 9 / 9 | 15,458 / 17,078 (+10%) | | |

Detail geometry (soffits, dormers, shop dressing) stays off the far LOD (`coarse`). Only the overhang changes the far
roof silhouette, and it adds no triangles.

## Overlap with visual/aerial-buildings-kestrel (37e1747, not merged here)
- Same: the roof normal-hint scaling and the dormer rule and shape were taken from kestrel so the two agree. `addRoof`
  will still conflict textually when merging; keep this branch's version, which is kestrel's plus overhangs and verges.
- Kestrel only: windows on rear shop walls and big-store sides, felt laps on flat roofs, door and fascia positions from
  `site.wallEntry`, interior stair and door fixes, drone and transport geometry. None of that is touched here, so it
  should merge cleanly apart from `addRoof` and nearby lines in `materials.js` (flat-roof `flatCol`, which is unchanged
  here).
