# v1.5.5: sprint controls, the low slide, Focus on Square, respray, the drivable yacht, bailing out

## Controller changes

| What | Change |
|---|---|
| **Sprint** | Settings → *Controller sprint* has two schemes. **L3 (click while moving)** is the default: click the left stick to sprint. **A / Cross (hold)** is the old way. With L3 sprint, Cross crouches, and at a sprint it slides. |
| **Focus Drive** | Square (X on Xbox) has its own button for Focus Drive. R3 is only look-behind now. L3 + R3 still works. On a dirt bike in the air, Square is still the trick button. |

## The slide into a kneel

At a sprint, crouch to slide in feet first. The slide finishes low, down on one knee, and Cal stays in the kneel
until you move off (in a crouch walk) or stand up.

The animations come from Meshy's library, added to Cal's rig:

| Clip on Cal | Meshy action | Use |
|---|---|---|
| `slide_low` | Slide Light (516) | The slide, cut by `tools/characters/trim-clip.mjs` where he comes to rest on one knee |
| `kneel` | Slide Light (516) | The kneel, held from the end of `slide_low` |
| `skydive` | Free Fall (502) | Free fall after bailing out |
| `bail_out` | Leap (501) | The jump out of the aircraft |

Five more clips were bought and kept in `source-assets/supplied/characters/meshy-anims/`, but aren't used:
`slide_right`, `slide_roll`, `slide_stumble`, `crouch_walk_low` and `dive_land`. They didn't fit (a sideways slide,
a roll, a stumble, a crouch walk with a torch held out, a head-first dive).

![Down on one knee at the end of a slide](slide-kneel.jpg)

## Respray: aircraft and boats

Every car colour, the metals included, can go on the helicopter, both planes, the sports boat, the Leonida and the
yacht. Open **Phone → Respray**, or press **Paint** on an aircraft you own at the Loddon Vale sales desk.

| Craft | Price per respray |
|---|---|
| Skylark 172 | £4,500 |
| Kingfisher H-5 | £6,500 |
| Kestrel F-9 | £9,500 |
| Sports boat | £1,800 |
| Leonida Nexus | £2,200 |
| Azure Odyssey | £12,000 |

How it works (`src/craftPaint.js`):

- Each Meshy model has one texture, with its body colour baked in among the glass, tyres, trim and decals.
- The shader picks out the texels close to that body colour (in hue and brightness) and swaps in the paint. Each
  texel stays as light or dark as it was, so the shading, panel lines and dirt remain.
- The speedboat has named materials, so its gelcoat takes the paint directly.

![The Azure Odyssey in Bayside Blue, Cal on the flybridge](yacht-blue.jpg)
![The helicopter in Emerald Pearl, its blue trim kept](heli-green.jpg)
![The respray picker](respray-panel.jpg)
![Phone → Respray](respray-phone.jpg)

## The Azure Odyssey, drivable

The 18 m yacht was the only boat in the repo you couldn't take out. It's now a third hull (`boat.js YACHT_HULL`).

- **Where:** moored further out than the other boats, off Palm Point, Coral Bay and Sunset Beach.
- **Helm:** you stand on the flybridge under the hardtop.
- **Handling:** twin diesels push it to about 35 knots. It turns wide and slow and rides through the swell.

The five yachts at anchor off the resorts are still there as scenery.

![A red Leonida with the blue yacht beyond](leonida-red.jpg)

## Bailing out

You can bail out once you're 30 m or more above the ground. The Exit button turns red and reads *Bail out*; on a pad
it's Triangle, and on the keyboard G.

| Phase | What happens |
|---|---|
| **Out of the aircraft** | Cal goes over the side. In the jet, the ejection seat fires him up and clear. |
| **Free fall** | The stick tracks him forward or slides him sideways. Use or Jump pulls the cord, and the canopy opens itself at 70 m. |
| **Canopy** | A seven-cell ram-air canopy, with Cal's hands up on the toggles. The stick turns it; pushed forward it flies faster and steeper, pulled back it flares. |
| **Landing** | He lands on the ground, on a roof, or in the water, and rolls out of a fast landing. Hitting the ground in free fall kills him. |

![The canopy opening](canopy-opening.jpg)
![Turning under the canopy, the abandoned helicopter beyond](canopy.jpg)

### The aircraft you leave

The aircraft flies on with nobody at the controls, trailing smoke (`flight.js derelict`):

- **Plane:** glides on and down.
- **Helicopter:** sinks fast, turning.

Wherever it touches down is a crash: a fireball and a burning wreck (`src/wreckage.js`). If it hits a building:

| Building | Result |
|---|---|
| **Small** (under 260 m² and 13 m high): a house, a shop, garages | Flattened. The building shader cuts it away whole, and a heap of brick, block, timber and slates burns where it stood. It stops being solid, so you can walk over it. |
| **Big**: flats, offices, hotels | A massive hole is blown where the aircraft went in, up to about 7 m across and two storeys high. The windows along that front blow in and the floors behind catch fire. |

A crash with you still aboard does the same. A flattened building is rebuilt once you're more than 900 m away.

![A house flattened by a crash, the rubble burning](house-flattened.jpg)
