// (dev-62) the frame rate is the player's choice and nothing else: the game no longer slows itself down when the phone is warm
const RATE62 = ["Frame rate", "Smooth \xB7 60 FPS", "Maximum \xB7 up to 120 FPS", "Battery saver \xB7 30 FPS"];
const cap62 = (v) => (v === RATE62[2] ? 120 : v === RATE62[3] ? 30 : 60);
let hz62 = 60;
function rate62(P, uo, now) {
  // the fastest the screen can go, seen before the game asks it for a slower mode
  hz62 = Math.max(hz62, P.device?.hz || 60);
  const q = Number(P.Q.get("fps"));
  if (q > 0) return Math.max(15, Math.min(144, q));
  const cap = P.phoneCap || 60;
  if (cap <= 60) return cap;
  // above 60 only while the phone keeps up; after a miss it tries again later, each time after a longer wait
  if (uo?.noProbe) {
    if (!uo.again62) {
      uo.wait62 = Math.min(480, (uo.wait62 || 15) * 2);
      uo.again62 = now + uo.wait62 * 1e3;
    }
    if (now < uo.again62) return 60;
    uo.noProbe = false;
    uo.again62 = 0;
  }
  return hz62 >= 119 ? 120 : hz62 >= 89 ? 90 : 60;
}
class Pace62 {
  pacing = { limit: 60 };
  headroom = null;
  trim = 1;
  cool = null;
  coolFor = 0;
  update() {}
}
