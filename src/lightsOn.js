// (v1.2.8) When a car's headlights are on. Before, the player's car waited for daylight to fall below 0.6 and traffic
// for night to pass 0.4: at about eight in the evening the street lamps were on and it was dark enough to want them,
// and nobody's lights were on, yours included (the Lights button aside). And a car that's switched on stays on until
// it's clearly lighter again (a margin), so a value hovering about its threshold can't flick them on and off.
//
//   was    the car's lights as they are now
//   night  U.night (0 day .. 1 night), rain: rain/snow 0..1, fog: the world's fog density
//   th     this driver's own threshold on night: traffic has one each, so a street of cars comes on over a few
//          minutes of dusk as real drivers do, each switching once; the player's car comes on at the first of dusk
export function lightsWanted(was, night, rain = 0, fog = 0, th = 0.02) {
  if (was) return night > th - 0.015 || rain > 0.3 || fog > 0.004;
  return night > th || rain > 0.4 || fog > 0.006;
}
// a traffic driver's own threshold, fixed for the car (between the first of dusk and properly dark)
export function driverThreshold(v) {
  if (v._lightTh != null) return v._lightTh;
  let h = 0x9e3779b9;
  const id = String(v.id ?? '');
  for (let i = 0; i < id.length; i++) { h = Math.imul(h ^ id.charCodeAt(i), 0x85ebca6b); h ^= h >>> 13; }
  h = Math.imul(h ^ (h >>> 16), 0xc2b2ae35); h ^= h >>> 16;
  return (v._lightTh = 0.03 + ((h >>> 0) / 4294967296) * 0.22);
}
