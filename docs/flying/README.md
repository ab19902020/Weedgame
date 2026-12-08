# Flying, and the last Meshy extras (v1.5.4)

## Loddon Vale Airfield

The airfield is in open farmland north of Twyford, near Ruscombe. It has an 800 m east–west runway (09/27) with
edge lights for night flying, plus an apron, a helipad, an arched hangar, a windsock that follows the wind, and an
office with the **Aircraft sales** desk inside the door. Find it on the map, or use Dev → Aircraft → *Go to the
airfield*.

![The jet on the runway](jet-takeoff.jpg)
![The helicopter in forward flight](heli.jpg)

## The three aircraft

Buy them at the sales desk. You pay from the bank first, then from cash. Once an aircraft is yours, it stays where
you landed it. If you crash it, the insurers put a new one on its stand.

| Aircraft | Price | How it flies |
|---|---|---|
| **Skylark 172** light plane | £250,000 | A forgiving trainer. It lifts off at about 55 kt, cruises at about 110 kt, and stalls if you let it get slow (about 50 kt in level flight). |
| **Kingfisher H-5** helicopter | £650,000 | The collective sets your climb rate, and the cyclic tilts the helicopter. Let go of the cyclic and it levels itself and holds a hover. It gets extra lift in forward flight and close to the ground. |
| **Kestrel F-9** fighter jet | £1,000,000 | Fly-by-wire up to 9 g, with an afterburner (the top of the throttle lever, or R1 / F). Drag climbs steeply near the speed of sound, which is about where it tops out. |

Each aircraft has its own physics (`src/flightModel.js`, stepped at 120 Hz):

- **Lift:** comes from airspeed and angle of attack, so you can stall.
- **Drag:** includes the drag of lift.
- **Thrust:** each aircraft has its own engine thrust.
- **Ground handling:** brakes, nosewheel steering, and a rotation limit so you can't scrape the tail.
- **Crashes:** a hard landing, a wingtip, the nose, water, buildings or a rotor strike all end in an explosion.

Each also has its own sound (`audio.js flight`):

| Aircraft | Sound |
|---|---|
| Light plane | Flat-four engine and propeller |
| Helicopter | Blade slap, turbine whine and tail rotor |
| Jet | Turbine whine and roar, plus the afterburner's rumble and crackle |

Wind noise builds with speed. The cockpit view muffles all of it.

The models are the owner's Meshy aircraft, re-baked in Blender:

- **Helicopter:** the main and tail rotors are separate parts, and each spins.
- **Light plane:** the propeller is a separate part and spins.
- **Jet:** each of its three nozzles has an afterburner flame.

### Controls

| | Touch | Keyboard | Pad |
|---|---|---|---|
| Pitch / roll | Left stick | W S / arrows | Left stick |
| Throttle (planes) | Lever on the right | Shift / Ctrl | R2 / L2 |
| Collective / yaw (heli) | Right stick | Shift / Ctrl, Q E | Right stick |
| Rudder | Rudder buttons | A D / Q E | Right stick |
| Brake | Brake | B / Space | Cross |
| Afterburner (jet) | Top of the lever | F | R1 |
| Engine / view / get out | Buttons at the top | I / V / G | Square / D-pad / Triangle |

The HUD shows:

- Airspeed and altitude tapes, vertical speed and radio altitude.
- G and angle of attack, or ground speed in the helicopter.
- A heading tape, with the airfield's bearing and distance.
- An engine panel.
- Warnings: STALL, PULL UP, LOW ROTOR and ENGINE OFF.

### Developer menu

Dev → **Aircraft** has these buttons:

- **Light plane**, **Helicopter** and **Fighter jet**: each gives you that aircraft free and puts you in it. The
  planes start on the runway threshold. The helicopter starts on its pad, or beside you if you're far from the
  airfield.
- **Give all three**.
- **Go to the airfield**.
- **Land / get out**.

## The yacht, the Leonida, two boards and the police motorbike

These are the owner's last Meshy uploads, processed by `tools/vehicles/meshy_extras_blender.py`. To rebuild them,
run `bash tools/vehicles/bake-meshy-extras.sh <meshy dir> [blender] [gltfpack]`.

| Model | In game |
|---|---|
| **Azure Odyssey** (18 m flybridge motor yacht) | Five lie at anchor about 230 m off the four resort hotels and Coral Bay. Each swings to the wind and rides the swell (`src/yachts.js`). The boats you drive bump off them. |
| **Leonida Nexus** (8.4 m black bowrider) | A second boat you can drive (`boat.js HULLS`). One is moored beside the speedboat off Palm Point, Sonning Bay, Coral Bay and Sunset Beach. It's a little heavier and quicker than the speedboat, and you stand at the helm on the port side. |
| **Midnight Glide** and **Radical Ride** | Two more skateboards on the Sonning Bay Skatepark rack (`boards.js`), which now holds five. The Radical Ride is a cruiser on big soft wheels and the quickest of the five. |
| **Police motorbike** | A big white tourer with blue and yellow battenberg panels, used as a skin on the road motorcycle (`glbBikes.js`). Its tyres are separate parts so they spin. One is parked on the kerb outside each of the four police stations, and Dev → Vehicles → Bikes has a **Police motorbike** button. |

![The Leonida under way](leonida.jpg)
![A Leonida moored off Palm Point, with a yacht at anchor beyond it](yacht.jpg)
![The skatepark rack, with five boards](skate-rack.jpg)
![The police motorbike outside Reading police station](police-bike.jpg)
