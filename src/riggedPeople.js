// Cal Ward, the playable character: a Tripo rig with 21 clips (prepared by tools/characters/prepare-hero.mjs),
// its own skeleton and mixer. He is the only skinned GLB character in the game; everyone else on the street is
// the procedural crowd (humans.js), which also draws every pedestrian's hit and shot reactions.
import { markDynamic } from './sunShadow.js';
import { AnimationMixer, Group, LoopOnce, DataTexture, RGBAFormat, SRGBColorSpace, NearestFilter, SphereGeometry, Mesh, MeshStandardMaterial, Vector3, Quaternion, Matrix4, Bone, Skeleton, TextureLoader } from 'three/webgpu';
import { makeHelmet } from './helmets.js';
import { applyMxPose, BC } from './mxRider.js';
import { reactionPose } from './hitReactions.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// per-role clip names for the game's states, natural walk/run speeds (m/s) and presentation
// (v1.1.3) Cal's fight and fall clips (Meshy's library, on his own rig)
const FIGHT = ['bx_jab', 'bx_cross', 'bx_lhook', 'bx_lupper', 'bx_rupper', 'bx_rupperhook', 'bx_shorthook', 'bx_elbow', 'bx_knee', 'bx_feint',
  'bx_combo5', 'kick_high', 'kick_round', 'kick_spartan', 'kick_stepin', 'kick_straight', 'dodge_a', 'dodge_b', 'dodge_c', 'dodge_d', 'dodge_spin',
  'react_face', 'react_face1', 'react_gut', 'react_hit'];
// (v1.2.9) Cal's fighting clips on the street people's rig (tools/characters/fight_retarget.py: fight_rig.glb), for
// anyone who squares up to him (brawl.js); 'bx_guard' is his stance, the rest play once
const NPC_FIGHT = ['bx_jab', 'bx_cross', 'bx_lhook', 'bx_lupper', 'bx_rupper', 'bx_shorthook', 'bx_feint', 'bx_elbow', 'kick_round', 'kick_straight',
  'kick_stepin', 'kick_high', 'dodge_a', 'dodge_b', 'dodge_c', 'react_face', 'react_face1', 'react_gut', 'react_hit'];
// (v1.3.7) Cal's running and parkour clips on the street rig (fight_retarget.py ... chase: chase_rig.glb), for the
// police on foot (footChase.js): a sprint, vaults, a running jump, a jump to a wall and the climb, a roll, a slide
const CHASE = ['vault', 'vault_roll', 'jump_run', 'jump_grab', 'land_roll', 'slide', 'hop', 'falling_down', 'knock_down', 'stand_up1', 'tased_c',
  'climb_up', 'jump_down', 'hurdle_quick', 'drop_wall', 'ladder_on'];
const BOARD = ['board_ride', 'board_tuck', 'board_push', 'board_ollie', 'board_bail', 'board_paddle'];
const FALLS = ['knock_down', 'knock_down1', 'blown_back', 'fly_up', 'falling_down', 'shot_back_fall', 'stand_up1', 'stand_up2', 'stand_up3', 'tased', 'bike_crash'];
export const ROLES = {
  cal: {
    idle: 'standing_relax', walk: 'walk', run: 'run_a', jump: 'run_upstairs', swim: 'swim', hit: 'box_01', phone: 'make_a_call_01',
    once: ['run_upstairs', 'front_kick_01', 'front_kick_02', 'box_01', 'box_02', 'turn', 'fall', 'scratch', 'punch', 'hit_react', 'death',
      'jump_run', 'vault', 'vault_roll', 'slide', 'land_roll', 'wall_flip', 'backflip', 'jump_grab', 'drink',
      'climb_up', 'jump_down', 'flip_front', 'wall_run', 'drop_wall', 'ladder_on', 'hurdle', 'hurdle_quick', ...FIGHT, ...FALLS, 'board_ollie', 'board_bail'],
    fidgets: ['scratch', 'turn'],
    // (v0.99.4) the new Cal: the project owner's Meshy character (crimson track jacket), rigged by Meshy and animated
    // from its library (tools/characters/prepare-meshy-hero.mjs). Same clip names as before, plus his own jab and
    // guard for fist fights (brawl.js), a hit reaction, a death and a sprint
    clips: ['standing_relax', 'walk', 'run_a', 'run_f', 'swim', 'run_upstairs', 'scratch', 'turn', 'dance_04', 'box_01', 'box_02', 'front_kick_01',
      'front_kick_02', 'chop', 'slash', 'shovel', 'surf', 'fall', 'sit', 'make_a_call_01', 'play_mobile_game', 'play_video_game',
      'punch', 'guard', 'hit_react', 'death', 'sprint',
      // (v0.99.5) gaits (a brisk walk, a limp and a stagger when he's been shot, a drunk's stagger, a crouch), parkour
      // (parkour.js: a running jump, vaults, a slide, a landing roll, a wall flip, a backflip, a jump to a wall and the
      // climb up it), a drink, and riding: 'ride' on a motorbike or a moped, 'ride_cycle' pedalling a push bike (both
      // posed on his own rig: tools/characters/ride_meshy.py)
      'walk_fast', 'walk_injured', 'walk_limp', 'walk_drunk', 'crouch_walk', 'jump_run', 'vault', 'vault_roll', 'slide', 'land_roll',
      'wall_flip', 'backflip', 'jump_grab', 'climb_wall', 'drink', 'ride', 'ride_cycle',
      // (v1.1.3) a sneaking crouch and a crouch to stand still in; a boxer's punches, kicks, slips and a feint (combat.js);
      // being rocked by a blow; knocked down, blown back, falling, and getting up (falls.js)
      'crouch_idle', ...FIGHT, ...FALLS,
      // (v1.3.7) up and down a ladder (Meshy's ladder climb loop: parkour.js)
      'ladder',
      // (v1.3.8) a run up a low wall and on to the top, a hop down off a ledge to land crouched, a front handspring:
      // the man in the tracksuit's clips from source-assets on to his rig (tools/characters/tripo_to_cal.py)
      'climb_up', 'jump_down', 'flip_front',
      // (v1.3.8) Meshy's library clips the owner made on him (5 Dec 2026): a diagonal wall run (the push off a wall), a
      // push off a wall and drop, climbing down a wall, stepping on to a ladder, a running hurdle and a quick one
      'wall_run', 'drop_wall', 'climb_down', 'ladder_on', 'hurdle', 'hurdle_quick',
      // (v1.5.5) Meshy's library on his rig: the slide cut down on one knee and the kneel held after it (parkour.js), the
      // skydive (freefall, belly down) and the leap out of an aircraft (parachute.js)
      'slide_low', 'kneel', 'skydive', 'bail_out',
      // (v1.6.2) swimming (swim.js): 'swim' is now Meshy's Swim Forward (the crawl, lying along the top), with its Swim
      // Idle (treading water) and an underwater breaststroke (Meshy text-to-motion), all on his rig
      'swim_idle', 'swim_under',
      // (v1.1.4) on a skateboard or a surfboard (boards.js; tools/characters/board_meshy.py)
      ...BOARD],
    // the gaits' own speeds (m/s their feet cover at time-scale 1, measured from the clips), for a.gait (player.js)
    gaits: { fast: ['walk_fast', 1.18], limp: ['walk_limp', 0.75], injured: ['walk_injured', 0.47], drunk: ['walk_drunk', 0.76], crouch: ['crouch_walk', 0.4] },
    // built in metres (1.78 m); the walk's planted foot moves at 1.34 m/s, the run's at 3.75 m/s (measured from the clips).
    // (v1.2.7) his run is Meshy's run A, chosen by the project owner from eight on trial; with a weapon out, run F
    // (v1.6.3) and flat out (his run quicker now, player.js) his sprint: its feet cover about 5.15 m/s on his rig
    sprint: ['sprint', 5.15, 5.9],
    scale: 1, walkSpeed: 1.34, runSpeed: 3.75, armedRun: ['run_f', 2.36], jumpScale: 1.2, hitScale: 1.8, swimTilt: false, prop: null, range: 160, hero: true, shadow: true,
  },
  // (v0.90) a man on the street, up close: the Drive assets' casual man (tools/characters/casual_blender.py), 75 bones,
  // in-place walk, run, idle, sit, fall and jump; coloured per person from their look through an 8 x 1 palette
  casual: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT], fidgets: null, fight: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    // the source is 1.885 m to the crown; in-place walk and run cover about 1.3 and 3.6 m/s
    scale: 0.95, walkSpeed: 1.3, runSpeed: 3.6, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 38, hero: false, shadow: true, palette: true,
  },
  // (v0.90) a police officer on foot, up close: the Drive assets' "Benjamin" (shirt, tie and cap, his own textures)
  // re-skinned on to the casual man's rig, so he has the same clips (tools/characters/officer_blender.py)
  officer: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT, ...CHASE], fidgets: null, fight: true, chase: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    // (v1.3.7) flat out after someone, Cal's sprint (its feet cover about 4.9 m/s on this rig)
    sprint: ['sprint', 4.9, 4.4],
    scale: 0.95, walkSpeed: 1.3, runSpeed: 3.6, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 45, hero: false, shadow: true,
  },
  // (v0.91) a second officer: the user's "James 5 police" (cap, duty belt, holster, cuffs and radio) on the same rig
  // (tools/characters/officer2_blender.py); half the foot officers are him
  officer2: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT, ...CHASE], fidgets: null, fight: true, chase: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    // (v1.3.7) flat out after someone, Cal's sprint (its feet cover about 4.9 m/s on this rig)
    sprint: ['sprint', 4.9, 4.4],
    scale: 0.95, walkSpeed: 1.3, runSpeed: 3.6, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 45, hero: false, shadow: true,
  },
  // (v0.91) a textured woman (the user's Renderpeople "Sophia" scan: white top, jeans, flats) on the same rig
  // (tools/characters/sophia_blender.py); about one woman in five who's drawn rigged is her, in her own clothes
  sophia: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT], fidgets: null, fight: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    scale: 0.9, walkSpeed: 1.25, runSpeed: 3.4, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 38, hero: false, shadow: true,
  },
  // (v1.6.8) two Meshy AI characters the user sent, re-skinned on to the same rig (tools/characters/meshy_npc_blender.py):
  // a builder in a hard hat, hi-vis waistcoat, tool belt and work boots, and a woman in a black lace top, ripped jeans
  // and boots. Each in their own baked texture; about one rigged man in six is the builder, one rigged woman in five her
  builder: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT], fidgets: null, fight: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    scale: 0.95, walkSpeed: 1.25, runSpeed: 3.5, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 42, hero: false, shadow: true,
  },
  lace: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT], fidgets: null, fight: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    scale: 0.9, walkSpeed: 1.25, runSpeed: 3.4, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 38, hero: false, shadow: true,
  },
  // (v1.7.5) the story's people (episodes.js), on their own Tripo rigs as they came (no re-rigging: their faces stay
  // whole). Ollie, Cal's cousin, is the "man in a jacket" (green bomber, white tee, jeans: the game's first Cal, the
  // model as tools/characters/prepare-hero.mjs made it); the two who took him are the "man in a tracksuit", one in
  // black and one in navy (one model, goonB its own colour map: tools/characters/tripo_npc.sh). The two rigs are the
  // same Tripo skeleton, so each borrows the other's clips: Ollie the jump and the climb, the kidnappers the fall
  ollie: {
    idle: 'standing_relax', walk: 'walk', run: 'run', jump: 'jump', swim: 'swim', hit: null, phone: 'make_a_call_01',
    once: ['jump', 'jump_down', 'climb', 'run_upstairs', 'turn', 'fall', 'scratch'], fidgets: ['scratch', 'turn'],
    clips: ['standing_relax', 'walk', 'run', 'swim', 'sit', 'turn', 'scratch', 'fall', 'make_a_call_01', 'run_upstairs'],
    borrow: { from: 'goonA', clips: ['jump', 'jump_down', 'climb', 'afraid'] },
    // (the source is 0.959 units tall; Ollie a little shorter than Cal. The walk covers 1.16 m/s and the run 4.18 at
    // Cal's 1.78 m, as measured for him then)
    scale: 1.74 / 0.959, walkSpeed: 1.13, runSpeed: 4.09, jumpScale: 1.1, hitScale: 1, swimTilt: false, prop: null, range: 80, hero: false, shadow: true,
  },
  goonA: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: 'swim', hit: null, phone: null,
    once: ['jump', 'fall', 'turn', 'afraid', 'agree'], fidgets: null,
    clips: ['idle', 'walk', 'run', 'jump', 'turn', 'afraid', 'agree'],
    borrow: { from: 'ollie', clips: ['fall', 'sit'] },
    scale: 1.82 / 0.971, walkSpeed: 1.2, runSpeed: 4.25, jumpScale: 1.1, hitScale: 1, swimTilt: false, prop: null, range: 100, hero: false, shadow: true,
  },
  goonB: {
    file: 'goonA', tex: 'characters/goonB.jpg',
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: 'swim', hit: null, phone: null,
    once: ['jump', 'fall', 'turn', 'afraid', 'agree'], fidgets: null,
    clips: ['idle', 'walk', 'run', 'jump', 'turn', 'afraid', 'agree'],
    borrow: { from: 'ollie', clips: ['fall', 'sit'] },
    scale: 1.75 / 0.971, walkSpeed: 1.15, runSpeed: 4.1, jumpScale: 1.1, hitScale: 1, swimTilt: false, prop: null, range: 100, hero: false, shadow: true,
  },
  // (v1.2.9) a firefighter: the casual man's rig in fire kit, a helmet and reflective bands (cells 6 and 7 of the
  // palette, look.band/band2), with his own 'hose' (braced on the branch) and 'hose_walk' clips
  // (tools/characters/firefighter_blender.py)
  firefighter: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch'], fidgets: null,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup', 'hose', 'hose_walk'],
    scale: 0.95, walkSpeed: 1.3, runSpeed: 3.6, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 55, hero: false, shadow: true, palette: true, grip: true,
  },
  // (v0.90) a woman on the street, up close: the Drive assets' base figure (Girl_Base) skinned on to the casual rig
  // (tools/characters/woman_blender.py) and dressed per person from the same palette
  woman: {
    idle: 'idle', walk: 'walk', run: 'run', jump: 'jump', swim: null, hit: null, phone: null,
    once: ['jump', 'fall', 'sitdown', 'standup', 'punch', ...NPC_FIGHT], fidgets: null, fight: true,
    clips: ['idle', 'walk', 'run', 'sit', 'fall', 'jump', 'sitdown', 'standup'],
    scale: 0.92, walkSpeed: 1.25, runSpeed: 3.4, jumpScale: 1, hitScale: 1, swimTilt: false, prop: null, range: 38, hero: false, shadow: true, palette: true,
  },
};
// hit, shot, knocked down or dead (peds.js impact / react): a passer-by drawn in full stays in full, their own fall
// clip run by the same fall the crowd's figure uses (riggedPeople.update)
const hurt = a => !!(a.react || a.impact || a.dead || a.fall > 0.05);
function roleOf(a, held = false) {
  if (a.previewRole) return a.previewRole;
  if (a.id === 'brother0') return 'cal';
  // (v1.2.9) someone already drawn in full who's hit or knocked down stays the same figure. Before, the full figure was
  // dropped for the crowd's the moment they were hurt: punch or shoot someone and they turned into somebody else
  if (a.rig && hurt(a) && held && !a.carried && a.mode !== 'inCar' && a.pose !== 'seated') return a.rig;
  // (v1.7.5) a story figure sat in a car (Ollie in your passenger seat, episodes.js) keeps his own figure and its 'sit'
  if (a.rig && !hurt(a) && !a.carried && a.mode !== 'inCar' && (a.pose !== 'seated' || a.sitRig)) return a.rig;   // (sat on a bench: the crowd's seated figure, humans.js)   // (down or hurt: the crowd's reactions draw them, humans.js)
  return null;
}
// the palette cells (casual_blender.py): skin, hair, top, trousers, shoes, eyes
const SHOES = [0x1b1b1d, 0xe6e6e2, 0x4a3122, 0x23293a];
// (v0.91) a motorbike rider's helmet, kept on the head each frame (riggedPeople.update). (v1.4.8) helmets.js: made to
// the head's size, a full-face helmet on the road and a motocross helmet (chin bar, peak, goggles) on a dirt bike, and
// turned with the head itself, not just the way the body faces (helmetPlace)
function helmetOn(slot, a, mx = false) {
  // Cal's own colours (white and red); everyone else's picked by who they are
  let h = 0; for (const ch of String(a.id || '')) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const grp = makeHelmet(mx ? 'mx' : 'road', a.id === 'brother0' ? 0 : 1 + (Math.abs(h) % 5));
  slot.mxHelmet = mx; slot.helmFit = undefined;
  slot.root.parent?.add(grp); slot.helmet = grp;
}
// the head bone's turn in the pose it was modelled in, and the skinned body's turn within the figure: so that
// head (now) x bind^-1 x mesh^-1 x figure is the helmet's turn (the figure's own when the head is as modelled)
const _hq = new Quaternion(), _mq = new Quaternion(), _fq = new Quaternion(), _m4 = new Matrix4(), _sv = new Vector3();
function helmetPlace(slot, a) {
  const H = slot.head, G = slot.helmet;
  if (slot.helmFit === undefined) {
    let mesh = null; slot.body.traverse(o => { if (o.isSkinnedMesh && o.skeleton.bones.includes(H)) mesh = o; });
    if (mesh) { const bind = new Quaternion(); _m4.copy(mesh.skeleton.boneInverses[mesh.skeleton.bones.indexOf(H)]).invert().decompose(_sv, bind, _hp); slot.helmFit = { mesh, binv: bind.invert() }; }
    else slot.helmFit = null;
  }
  slot.root.updateMatrixWorld(true);
  H.getWorldPosition(_hp); G.position.copy(_hp);
  const F = slot.helmFit;
  if (F) { H.getWorldQuaternion(_hq); F.mesh.getWorldQuaternion(_mq); slot.root.getWorldQuaternion(_fq); G.quaternion.copy(_hq).multiply(F.binv).multiply(_mq.invert()).multiply(_fq); }
  else G.quaternion.copy(slot.root.quaternion);
  G.scale.setScalar(a.look?.h || 1);
}
const _hp = new Vector3();
const _rp = {}, _ax = new Vector3(), _bq = new Quaternion(), _pq = new Quaternion(), _rq = new Quaternion();
// (v1.7.6) Lip sync on the rigged figures (a.mouth, 0 shut .. 1 wide: the line's lip-sync track, story.js / barks.js).
// The street rigs have a jaw (and lip) bones, skinned: the jaw turns down about the head's own left-right axis, the
// lower lip follows it a little further. Cal's Meshy rig has none, so he gets one: a bone at the hinge of his jaw
// (in his bind pose: 1.605 m up, level with the ears) that his chin, lower lip and jaw line are skinned to, fading out
// up to the mouth line and back towards the ears; every clone of him gets its own bone, his geometry is changed once.
const CAL_JAW = { hinge: [0, 1.605, 0.0], mouthY: 1.598, fadeY: 0.008, halfW: 0.045, fadeW: 0.022, front: 0.0, fadeZ: 0.035, depth: 0.09, from: ['Head'] };
// (v1.7.5 rework) the story's Tripo people have no jaw either: the same, in their own units (0.96 to the crown; the
// mouth line found from the face's profile), taken from the head and the face bones
const TRIPO_JAW = (mouthY, hinge) => ({ hinge: [0, hinge, 0.0], mouthY, fadeY: 0.0045, halfW: 0.025, fadeW: 0.012, front: 0.0, fadeZ: 0.02, depth: 0.05, from: ['Head', 'FacialBone'] });
const JAWS = { cal: CAL_JAW, ollie: TRIPO_JAW(0.8495, 0.856), goonA: TRIPO_JAW(0.856, 0.8625), goonB: TRIPO_JAW(0.856, 0.8625) };
// (radians at a wide-open mouth. v1.7.5 rework: Cal's was 0.085, about 2 degrees at a line's usual level, and nobody
// could see it move; now the jaw drops far enough to read on a phone, and the track is lifted (a soft syllable still
// shows))
export const LIPS = { jaw: 0.32, lip: 0.18, cal: 0.24, curve: 0.7 };
function weightCalJaw(mesh, heads, jawIdx, C = CAL_JAW) {
  const g = mesh.geometry; if (g.userData.calJaw) return; g.userData.calJaw = true;
  const P = g.attributes.position, J = g.attributes.skinIndex, W = g.attributes.skinWeight;
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (y > C.mouthY + C.fadeY || z < C.front || Math.abs(x) > C.halfW + C.fadeW || y < C.hinge[1] - C.depth) continue;
    // how much of the head's share moves with the jaw
    const k = (1 - sm(C.mouthY - C.fadeY * 0.25, C.mouthY + C.fadeY, y)) * (1 - sm(C.halfW, C.halfW + C.fadeW, Math.abs(x))) * sm(C.front, C.front + C.fadeZ, z);
    if (k < 0.02) continue;
    for (let c = 0; c < 4; c++) if (heads.includes(J.getComponent(i, c))) {
      const w = W.getComponent(i, c), mv = w * k;
      // the jaw takes over a free slot (or the smallest other one, folded into the head's)
      let slot = -1, small = 2;
      for (let d = 0; d < 4; d++) { const wd = W.getComponent(i, d); if (d !== c && wd === 0) { slot = d; break; } if (d !== c && wd < small) { small = wd; slot = d; } }
      if (slot < 0) break;
      const spare = W.getComponent(i, slot);
      W.setComponent(i, c, w - mv + spare); J.setComponent(i, slot, jawIdx); W.setComponent(i, slot, mv);
      break;
    }
  }
  J.needsUpdate = true; W.needsUpdate = true;
}
function addCalJaw(body, C = CAL_JAW) {
  let made = null;
  body.traverse(n => {
    if (!n.isSkinnedMesh || made === false) return;
    const sk = n.skeleton, hi = sk.bones.findIndex(b => b.name === 'Head'); if (hi < 0) return;
    const heads = C.from.map(f => sk.bones.findIndex(b => b.name === f)).filter(i => i >= 0);
    if (sk.bones.some(b => b.name === 'CalJaw')) { made = sk.bones.find(b => b.name === 'CalJaw'); return; }
    const head = sk.bones[hi], hinv = sk.boneInverses[hi];
    const jaw = new Bone(); jaw.name = 'CalJaw';
    // its rest: the head's frame, moved to the hinge (bind space -> head space)
    jaw.position.set(...C.hinge).applyMatrix4(hinv); head.add(jaw);
    const jinv = new Matrix4().makeTranslation(-jaw.position.x, -jaw.position.y, -jaw.position.z).multiply(hinv);
    const skel = new Skeleton([...sk.bones, jaw], [...sk.boneInverses, jinv]);
    weightCalJaw(n, heads, sk.bones.length, C);
    n.bind(skel, n.bindMatrix);
    made = jaw;
  });
  return made || null;
}
// the axis the jaw opens about, in the jaw bone's parent's frame: the figure's left-right (bind space +x), as that
// bone sees it, with the sign that takes the chin (+z, forward) down
function jawAxis(slot, bone) {
  const S = slot.skelOf ||= (() => { let s = null; slot.body.traverse(n => { if (!s && n.isSkinnedMesh && n.skeleton.bones.includes(bone)) s = n.skeleton; }); return s; })();
  if (!S) return null;
  const inv = S.boneInverses[S.bones.indexOf(bone)];
  return new Vector3(1, 0, 0).transformDirection(inv).normalize();
}
function lipSync(slot, a) {
  const m = Math.pow(Math.max(0, Math.min(1, a.mouth || 0)), LIPS.curve);
  if (!slot.lips) {
    const jaw = slot.body.getObjectByName('Jaw') || slot.body.getObjectByName('CalJaw'), lip = slot.body.getObjectByName('Lower_Lip');
    slot.lips = { jaw, lip, ja: jaw && jawAxis(slot, jaw), la: lip && jawAxis(slot, lip), s: 0 };
  }
  const L = slot.lips; if (!L.jaw || !L.ja) return false;
  // (eased: the track is 25 steps a second; a mouth doesn't snap)
  L.s += (m - L.s) * 0.55;
  if (L.s < 0.004 && m === 0) return false;
  // (Cal's Meshy head has no inside to its mouth: opened as far as a street rig's, the lips only stretch, so his
  // jaw drops less far, but enough to read as talking)
  L.jaw.quaternion.multiply(_rq.setFromAxisAngle(L.ja, L.s * (slot.role === 'cal' || L.jaw.name === 'CalJaw' ? LIPS.cal : LIPS.jaw)));
  if (L.lip && L.la) L.lip.quaternion.multiply(_rq.setFromAxisAngle(L.la, L.s * LIPS.lip));
  return true;
}
// turn a bone by `ang` about an axis given in the figure's own frame (x its left, y up, z ahead), whatever the
// bone's own axes are (the skeleton's world matrices must be current)
function bendBone(bone, body, x, y, z, ang) {
  if (!bone || Math.abs(ang) < 1e-4) return;
  body.getWorldQuaternion(_bq); bone.parent.getWorldQuaternion(_pq);
  _ax.set(x, y, z).normalize().applyQuaternion(_bq).applyQuaternion(_pq.invert());
  bone.quaternion.premultiply(_rq.setFromAxisAngle(_ax, ang));
}
// (v1.6.7) the fight clips played on the spot. As made, their hips wander off the figure's own spot: the guard stood
// 34 cm to one side, the roundhouse began 70 cm away, a jab stepped half a metre in and a knee a metre, so a blow
// started with the body jumping sideways and ended with Cal inside the man he was hitting. Their hips are held over
// the figure's spot (where its idle stands), height and all the turning kept, and the game makes the steps instead
// (combat.js meleeTick, brawl.js), to the reach each blow lands at
const FIGHT_RE = /^(bx_|kick_|dodge_|react_|front_kick_0)/, _done = new WeakSet();
export function inPlace(clips, idle) {
  const hipsOf = c => c?.tracks.find(t => /(^|[^a-z])hips\.position$/i.test(t.name));
  const ref = hipsOf(clips.find(c => c.name === idle));
  const rx = ref ? ref.values[0] : 0, rz = ref ? ref.values[2] : 0;
  for (const c of clips) {
    if (!FIGHT_RE.test(c.name) || _done.has(c)) continue;
    const t = hipsOf(c); if (!t) continue;
    for (let k = 0; k < t.values.length; k += 3) { t.values[k] = rx; t.values[k + 2] = rz; }
    _done.add(c);
  }
}
// (v1.2.8) a figure taken back from the pool keeps its palette texture and its materials: only the eight colours are
// written again, so nothing is compiled or bound anew
function dress(slot, look = {}) {
  const cols = [look.skin ?? 0xc98f6c, look.bald ? (look.skin ?? 0xc98f6c) : look.hair ?? 0x2e2018, look.top ?? 0x2b4b8c, look.legs ?? 0x1f2b44, SHOES[look.shoe | 0] ?? SHOES[0], 0x2a1c12, look.band ?? 0x808080, look.band2 ?? 0x808080];
  const old = slot.pal, d = old ? old.image.data : new Uint8Array(32);
  cols.forEach((c, i) => { d[i * 4] = c >> 16 & 255; d[i * 4 + 1] = c >> 8 & 255; d[i * 4 + 2] = c & 255; d[i * 4 + 3] = 255; });
  if (old) { old.needsUpdate = true; return; }
  const t = new DataTexture(d, 8, 1, RGBAFormat); t.colorSpace = SRGBColorSpace; t.magFilter = t.minFilter = NearestFilter; t.needsUpdate = true;
  // (only the body, which is coloured from the palette: a helmet or the like keeps its own material)
  slot.body.traverse(n => { if (n.isMesh && n.material.map) { n.material = n.material.clone(); n.material.map = t; n.material.needsUpdate = true; } });
  slot.pal = t;
}
// (v1.2.8) how many figures of one kind are kept, hidden, for the next passer-by of that kind: as many as can be shown
// at once (update draws the nearest 8), so one is never thrown away. Each figure's shaders are its own (three.js
// names the bone buffer in them after its skeleton), so a new figure means new shaders compiled mid-play
const POOL = 8;

const byDistance = (a, b) => a.distance - b.distance;
export class RiggedPeople {
  constructor(scene) {
    this.scene = scene;
    this.templates = new Map();
    this.active = new Map();
    this.previewRole = null;
    this.previewClip = 'Idle';
    this.lips = LIPS;
  }
  load(role) {
    if (!this.templates.has(role)) {
      this.templates.set(role, null);
      // (v1.2.8: only the model and its clips are kept, not the loader's whole asset: its parser held the file's JSON
      // (an object for every accessor, buffer view, channel and sampler, 56 thousand across the characters) and the
      // file's own bytes, for good)
      // (v1.2.9) a street role that can fight takes the shared fighting clips too (fight_rig.glb), before anyone's made
      // (v1.7.5) a role can share another's model (R.file) in its own colour map (R.tex), and borrow clips from a role
      // on the same skeleton (R.borrow)
      const R0 = ROLES[role] || {};
      const own = new Promise((ok, no) => new GLTFLoader().load('characters/' + (R0.file || role) + '.glb', ok, undefined, no)).then(async asset => {
        if (R0.tex) {
          const t = await new TextureLoader().loadAsync(R0.tex); t.flipY = false; t.colorSpace = SRGBColorSpace;
          asset.scene.traverse(n => { if (n.isMesh && n.material?.map) { n.material = n.material.clone(); t.channel = n.material.map.channel; n.material.map = t; } });
        }
        return asset;
      });
      const borrow = R0.borrow ? new Promise(ok => new GLTFLoader().load('characters/' + (ROLES[R0.borrow.from]?.file || R0.borrow.from) + '.glb', a => ok(a.animations.filter(c => R0.borrow.clips.includes(c.name))), undefined, () => ok([]))) : Promise.resolve([]);
      const extra = ROLES[role]?.fight ? (this._fight ||= new Promise(ok => new GLTFLoader().load('characters/fight_rig.glb', a => ok(a.animations), undefined, e => { console.warn('Fight clips load failed', e); ok([]); }))) : Promise.resolve([]);
      const chase = ROLES[role]?.chase ? (this._chase ||= new Promise(ok => new GLTFLoader().load('characters/chase_rig.glb', a => ok(a.animations), undefined, e => { console.warn('Chase clips load failed', e); ok([]); }))) : Promise.resolve([]);
      Promise.all([own, extra, chase, borrow]).then(([asset, more, more2, more3]) => { more = more.concat(more2, more3);
        const have = new Set(asset.animations.map(c => c.name));
        this.templates.set(role, { scene: asset.scene, animations: asset.animations.concat(more.filter(c => !have.has(c.name))) });
        inPlace(this.templates.get(role).animations, ROLES[role]?.idle);   // (v1.6.7: the fight clips on the spot)
      }, e => console.warn('Character load failed', role, e));
    }
    return this.templates.get(role);
  }
  create(role, asset) {
    const R = ROLES[role], body = clone(asset.scene), root = new Group();
    body.scale.setScalar(R.scale);
    root.add(body);
    if (R.shadow) body.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
    const mixer = new AnimationMixer(body);
    // (v1.2.8) each clip's action made the first time it's asked for (actions.walk, actions[name]), not all of them
    // up front: an action makes an interpolator and its buffers for every track of the clip, and Cal has dozens of
    // clips, the officers and passers-by a dozen, with eight of each kept ready in the pool: 70 thousand objects for
    // clips most figures never play
    const actions = {};
    for (const clip of asset.animations) {
      const name = clip.name;
      Object.defineProperty(actions, name, { configurable: true, enumerable: true, get() {
        const act = mixer.clipAction(clip);
        if (R.once.includes(name)) { act.setLoop(LoopOnce, 1); act.clampWhenFinished = true; }
        Object.defineProperty(actions, name, { value: act, writable: true, enumerable: true, configurable: true });
        return act;
      } });
    }
    this.scene.add(markDynamic(root));   // (v1.7.5: people cast into the moving shadow map, sunShadow.js)
    // the clip's own pose, saved after each update and put back before the next whenever IK or a reaction has moved
    // bones on top of it (the mixer only writes a value when it changes, so a still clip wouldn't undo them)
    if (role === 'cal') addCalJaw(body);   // (v1.7.5: his jaw, for lip sync)
    else if (JAWS[role]) addCalJaw(body, JAWS[role]);   // (and the story's Tripo people's)
    const base = []; body.traverse(n => { if (n.isBone) base.push([n, n.quaternion.clone()]); });
    // (v1.7.13) the rig's own rest pose (as modelled, upright and facing ahead), kept apart from base: combat.js
    // holds Cal's upper body in it while he aims, so the idle's sway and look-round don't move the gun
    const rest = new Map(base.map(([n, q]) => [n.name, q.clone()]));
    return {role, root, body, actions, mixer, head:body.getObjectByName('Head'), lock: 0, still: 0, base, rest, extra: false};
  }
  // pick the clip for an actor's state; one-shots (jump, kick, fidgets) hold until they finish
  choose(slot, a, R, dt) {
    // Measure actual horizontal displacement speed so characters NEVER slide in idle pose during missions/cutscenes
    let dispSpeed = 0;
    if (slot.lastX != null && dt > 0.001) {
      const ds = Math.hypot(a.x - slot.lastX, a.z - slot.lastZ) / dt;
      if (ds < 14) dispSpeed = ds; // ignore instant teleports
    }
    slot.lastX = a.x; slot.lastZ = a.z;
    const walkingNPC=!R.hero && Number.isFinite(a.gaitSpeed) && !a.officer;
    const rawSpeed = walkingNPC ? a.gaitSpeed : Math.max(a.gaitSpeed ?? a.speedNow ?? a.speed ?? 0, dispSpeed);
    slot.velSmooth = (slot.velSmooth ?? rawSpeed) + (rawSpeed - (slot.velSmooth ?? rawSpeed)) * Math.min(1, dt * 16);
    const speed = rawSpeed > 0.08 ? Math.max(rawSpeed, slot.velSmooth) : slot.velSmooth;

    if(a.pose==='seated' && slot.actions.sit)return {clip:'sit',scale:1};
    // (v1.2.9) a passer-by hit or knocked down: their fall clip held at how far down they are (peds.js a.fall, which
    // rises as they go down and comes back as they get up); rocked by a blow on their feet, they stand (the bend is
    // put on the bones after the clip, update)
    if (!R.hero && hurt(a) && slot.actions.fall) {
      const f = a.dead && !a.react ? 1 : Math.max(0, Math.min(1, a.fall || 0));
      if (f > 0.01 || slot.clip === 'fall' && f > 0.002) return { clip: 'fall', scale: 0, at: f };
      // (v1.2.9) a punch or a kick taken on their feet: Cal's own reactions, to the face or doubled over the gut
      const RT = a.react?.type;
      if ((RT === 'jab' || RT === 'body' || RT === 'stagger') && slot.actions.react_face) {
        if (slot.reactRef !== a.react) { slot.reactRef = a.react; const c = RT === 'body' ? 'react_gut' : RT === 'stagger' ? 'react_hit' : (Math.random() < 0.5 ? 'react_face' : 'react_face1'); return { clip: c, scale: 1.35, hold: true, restart: true, fade: 0.05 }; }
        if (slot.lock > 0) { slot.lock -= dt; return { clip: slot.clip, scale: slot.scale }; }
      }
      return { clip: a.fight && slot.actions.bx_guard ? 'bx_guard' : R.idle, scale: 1 };
    }
    // (v0.99.5) a move parkour.js is playing (a vault, a climb, a roll...): its clip, from where it says, at its pace
    if (a.act && slot.actions[a.act.clip]) { const r = { clip: a.act.clip, scale: a.act.scale ?? 1, start: a.act.start, restart: slot.actId !== a.act.id, fade: a.act.fade }; slot.actId = a.act.id; slot.lock = 0; return r; }
    if(a.pose==='ride_cycle' && slot.actions.ride_cycle)return {clip:'ride_cycle',scale:a.pedal ?? 1};
    // (v1.2.9) a firefighter on the hose (emergency.js carrying): braced on the branch, or walking it out
    if (a.carrying && slot.actions.hose) return speed > 0.25 ? { clip: 'hose_walk', scale: Math.max(.6, Math.min(1.6, speed / R.walkSpeed)) } : { clip: 'hose', scale: 1 };
    // (v1.3.1) off a scrambler (mxRider.js): thrown, a tumble down the dirt, up again, a jog back to the bike
    if(a.mxCrash){const A=slot.actions,C=a.mxCrash;
      if(C==='throw'&&A.bike_crash)return {clip:'bike_crash',start:BC.start,scale:BC.scale,fade:.12};
      if(C==='throw'&&(a.mxCrashT||0)<.7)return {clip:A.fly_up?'fly_up':A.blown_back?'blown_back':A.fall?'fall':R.idle,scale:A.fly_up?1.3:1.4,fade:.08};
      if(C==='throw')return {clip:A.knock_down1?'knock_down1':A.knock_down?'knock_down':A.fall?'fall':R.idle,scale:1.55,fade:.12};
      // (Cal ends the roll on his front, half up on his hands: stand_up2 starts from there)
      if(C==='stand')return {clip:A.stand_up2?'stand_up2':A.standup?'standup':R.idle,scale:A.bike_crash?2.25:1.9,fade:A.bike_crash?.3:.2};
      return {clip:R.run||R.walk,scale:1,fade:.15};}
    if(a.pose==='ride')return {clip:slot.actions.ride?'ride':slot.actions.sit?'sit':R.idle,scale:1};
    // (v1.2.9) squared up in a fist fight (brawl.js), with Cal's own moves: the blow brawl.js picked (started so it
    // lands as the wind-up ends), a slip of his, and his guard between
    if (!R.hero && a.atk && a.atkId !== slot.atkId && slot.actions[a.atk]) { slot.atkId = a.atkId; return { clip: a.atk, scale: 1, start: a.atkStart || 0, hold: true, restart: true, fade: 0.08 }; }
    if (!R.hero && a.dodgeClip && a.dodgeId !== slot.dodgeId && slot.actions[a.dodgeClip]) { slot.dodgeId = a.dodgeId; return { clip: a.dodgeClip, scale: 1.25, hold: true, restart: true, fade: 0.06 }; }
    // (v0.91) the jab as it's thrown, the guard between (a figure without Cal's clips)
    if(a.punchT>0 && slot.actions.punch && !slot.actions.bx_jab && slot.clip!=='punch')return {clip:'punch',scale:1.25,hold:true};
    if(a.fight && (slot.actions.bx_guard || slot.actions.guard) && (a.speedNow||0)<1.2 && slot.lock<=0)return {clip:slot.actions.bx_guard ? 'bx_guard' : 'guard',scale:1};   // (v0.91: on a moped or a motorbike, app.js)
    if(a.pose==='ridestand'||a.pose==='hang')return {clip:R.idle,scale:1};   // (v1.6.1 'hang': under a parachute, parachute.js)
    if (a.previewClip) return { clip: slot.actions[a.previewClip] ? a.previewClip : R.idle, scale: 1 };
    slot.lock = Math.max(0, slot.lock - dt);
    // Cancel idle fidget lock immediately if the character starts walking or running
    if (slot.lock > 0 && speed > 0.14 && R.fidgets?.includes(slot.clip)) slot.lock = 0;
    if (a.kickT > 0 && a.kickClip && slot.actions[a.kickClip] && slot.clip !== a.kickClip) { a.kickT = 0; return { clip: a.kickClip, scale: 1.5, hold: true }; }
    if (a.jumpTime > 0 && R.jump && slot.clip !== R.jump) return { clip: R.jump, scale: R.jumpScale || 1, hold: true };
    if (a.hitTime > 0 && R.hit && slot.clip !== R.hit) return { clip: R.hit, scale: R.hitScale || 1, hold: true };
    if (slot.lock > 0) return { clip: slot.clip, scale: slot.scale };
    // (v1.6.2) swimming (swim.js): the crawl along the top (faster strokes the harder he swims), treading water when he
    // stops; under the water the breaststroke, or hanging there treading (his speed through the water, up and down too)
    if (a.pose === 'swim' && R.swim) {
      const A = slot.actions, s3 = a.swimSpeed ?? speed;
      if (a.under && A.swim_under && s3 > 0.35) return { clip: 'swim_under', scale: Math.max(0.75, Math.min(1.9, s3 / 1.3)), fade: 0.4 };
      if (s3 > 0.35 || !A.swim_idle) return { clip: R.swim, scale: s3 > 0.25 ? Math.max(0.85, Math.min(2.3, s3 / 0.95)) : 0.45, fade: 0.35 };
      return { clip: 'swim_idle', scale: a.under ? 0.8 : 1, fade: 0.45 };
    }
    if (a.pose === 'jump' && R.jump) return { clip: R.jump, scale: 1 };
    if (a.phoneT > 0 && R.phone) return { clip: R.phone, scale: 1 };
    slot.jogging = speed > (walkingNPC && slot.jogging ? 1.98 : 2.35);
    if (slot.jogging) {
      slot.still = 0;
      const ar = a.weaponOut && R.armedRun;
      // (v1.6.3: past what the armed run's short stride can carry without the feet sliding, the full run, gun in hand)
      if (ar && slot.actions[ar[0]] && speed < ar[1] * 2.1) return { clip: ar[0], scale: Math.max(.6, Math.min(2.1, speed / ar[1])) };
      if (R.sprint && speed > R.sprint[2] && slot.actions[R.sprint[0]]) return { clip: R.sprint[0], scale: Math.max(.8, Math.min(1.5, speed / R.sprint[1])) };
      return { clip: R.run, scale: Math.max(.75, Math.min(1.75, speed / R.runSpeed)) };
    }
    const gait = a.gait && R.gaits?.[a.gait];
    // (v1.1.3) crouched and still: his crouch idle, not a frozen step
    if (a.gait === 'crouch' && speed <= 0.06 && a.kneel && slot.actions.kneel) { slot.still = 0; return { clip: 'kneel', scale: 1 }; }   // (v1.5.5: after a slide)
    if (a.gait === 'crouch' && speed <= 0.06 && slot.actions.crouch_idle) { slot.still = 0; return { clip: 'crouch_idle', scale: 1 }; }
    if (gait && slot.actions[gait[0]] && speed <= 3.2) { slot.still = 0; return { clip: gait[0], scale: speed > 0.06 ? Math.max(.6, Math.min(2.2, speed / gait[1])) : a.gait === 'crouch' ? 0 : 0.6 }; }
    if (speed > 0.06) { slot.still = 0; return { clip: R.walk, scale: Math.max(walkingNPC?.28:.65, Math.min(1.78, speed / R.walkSpeed)) }; }
    // standing: the hero fidgets now and then (nod, laugh, look round, take a call)
    slot.still += dt;
    if (R.fidgets && !a.armed && slot.still > 9 + (slot.wait ??= Math.random() * 8)) {
      slot.still = 0; slot.wait = Math.random() * 10;
      return { clip: R.fidgets[Math.floor(Math.random() * R.fidgets.length)], scale: 1, hold: true };
    }
    return { clip: R.idle, scale: 1 };
  }
  update(actors, cam, dt) {
    this.frameNo = (this.frameNo || 0) + 1;
    const recs = this._recs ||= [], candidates = this._cands ||= []; candidates.length = 0;
    for (const a of actors) {
      if (!a.visible || a.lostLimbs) continue;
      const role = roleOf(a, this.active.has(a.id));
      if (!role || !ROLES[role]) continue;
      const distance = (a.x-cam.x)**2 + (a.z-cam.z)**2;
      // (v1.2.9) someone already drawn in full keeps it a little further out and ahead of a newcomer at about the
      // same distance: without the margin two people either side of the eighth place, or one walking about the edge
      // of the range, swapped between the full figure and the crowd's every few frames
      const held = this.active.has(a.id), rr = ROLES[role].range * (held ? 1.15 : 1);
      if (distance < (a.mxBike?.racer ? Math.max(rr,70) : rr) ** 2) {
        const r = recs[candidates.length] ||= {}; r.a = a; r.role = role; r.distance = a.id === 'brother0' ? -2 : a.mxBike?.racer || a.fight || a.story ? -1 : held ? distance * 0.6 : distance;   // (v1.6.7: and whoever's squared up to him: a fight's never with the crowd's stand-in)   // (v1.6.5: Cal always first: tied with the riders before, a full field could squeeze him out and your bike got its stand-in rider)
        candidates.push(r);
      }
    }
    candidates.sort(byDistance);
    const visible = this._vis ||= new Set(); visible.clear();
    for (let ci = 0; ci < candidates.length && ci < 8; ci++) {
      const { a, role } = candidates[ci];
      const asset = this.load(role);
      if (!asset) continue;
      const R = ROLES[role];
      let slot = this.active.get(a.id);
      if (slot && slot.role !== role) { this.remove(a.id, slot); slot = null; }
      if (!slot) {
        slot = this.kept?.get(a.id);
        if (slot && slot.role === role) { this.kept.delete(a.id); slot.root.visible = true; }
        else {
          slot = this.pool?.[role]?.pop();
          if (slot) { this.scene.add(slot.root); slot.root.visible = true; } else slot = this.create(role, asset);
          if (R.palette) dress(slot, a.look);
          if (a.helmet) helmetOn(slot, a, !!a.mxHelmet);
        }
        this.active.set(a.id, slot);
      }
      if(slot.helmet&&slot.mxHelmet!==!!a.mxHelmet){slot.helmet.parent?.remove(slot.helmet);slot.helmet=null;}
      if(a.helmet&&!slot.helmet)helmetOn(slot,a,!!a.mxHelmet);
      if(!a.helmet&&slot.helmet){slot.helmet.parent?.remove(slot.helmet);slot.helmet=null;}
      if(slot.helmet)slot.helmet.visible=!a.headLost;
      visible.add(a.id);
      if (R.hero) this.heroSlot = slot;   // (v1.3.1: the Taser's barbs stick in him, taser.js)
      const pick = this.choose(slot, a, R, dt);
      const action = slot.actions[pick.clip] || slot.actions[R.idle];
      if (slot.clip !== pick.clip || pick.restart) {
        const previous = slot.clip !== pick.clip ? slot.actions[slot.clip] : null;
        action.reset().play();
        if (pick.start) action.time = pick.start;
        if ((pick.clip === R.walk || pick.clip === R.run) && !a.previewClip)
          action.time = (a.gaitPhase ?? a.phase ?? 0) / (2*Math.PI) * action.getClip().duration;
        if (previous) action.crossFadeFrom(previous, pick.fade ?? .15, false);
        slot.clip = pick.clip;
        slot.lock = pick.hold ? (action.getClip().duration - (pick.start || 0)) / pick.scale - .15 : 0;
      }
      if (a.previewClip && R.once.includes(pick.clip) && !action.isRunning()) action.reset().play();
      action.timeScale = slot.scale = pick.scale;
      if (pick.at != null) { action.enabled = true; action.paused = false; action.time = pick.at * action.getClip().duration * 0.999; }
      const dn = a.act ? 0 : (a.down || 0);   // (v1.1.3: a clip that puts him down does it itself, falls.js)
      // (v1.6.2) swimming under the water he's turned about his hips (0.4 m up the breaststroke), not his feet
      const swimP = a.pose === 'swim' ? (a.swimPitch || 0) : 0, piv = swimP ? 0.4 : 0;
      slot.root.position.set(a.x,a.y+dn*0.14+piv,a.z);
      if (!R.hero) slot.body.scale.setScalar(R.scale * (a.look?.h || 1));   // (as tall as the crowd draws them)
      slot.root.rotation.order = 'YXZ';
      let hdg = a.heading + (a.pose === 'flee' ? Math.PI : 0);
      if (pick.at != null) {
        // the clip falls back the way they face: turned (quickly, as the blow turns them) so they go down the way
        // the blow or the car sends them, as the crowd's figure does
        const RR = a.react, want = RR ? ((RR.back ?? 1) >= 0 ? RR.dir : RR.dir + Math.PI) + (RR.fallTurn || 0) + Math.PI : a.heading;
        let fh = slot.fallHd ?? hdg, d = want - fh; d = Math.atan2(Math.sin(d), Math.cos(d));
        slot.fallHd = fh = fh + d * Math.min(1, dt * 14); hdg = fh;
      } else slot.fallHd = undefined;
      slot.root.rotation.y = Math.PI/2-hdg;
      slot.root.rotation.x = -dn * Math.PI / 2 * 0.95 + (a.tiltX || 0) - swimP;   // (v1.1.4: leant with a board, boards.js)   // down (wanted.js: Tasered, or wasted): flat on his back
      slot.root.rotation.z = a.bank || 0;   // (leant into a bend with his bike: app.js)
      const swim = pick.clip === R.swim, clipFall = !R.hero && slot.actions.fall && hurt(a);   // (the clip lays them down)
      slot.body.rotation.x = swim && R.swimTilt ? Math.PI*.46 : clipFall ? 0 : -(a.fall || 0)*Math.PI/2;
      slot.body.position.y = (swim && R.swimTilt ? .5 : clipFall ? 0 : .15*(a.fall || 0)) - piv;
      // Restore the sampled pose before the mixer evaluates the next frame.
      if (slot.extra) { for (const [bone, q] of slot.base) bone.quaternion.copy(q); slot.extra = false; }
      if (slot.fullHeadScale) slot.head.scale.copy(slot.fullHeadScale);
      slot.mixer.update(dt);
      if (slot.head && a.headLost) {
        (slot.fullHeadScale ||= slot.head.scale.clone()).copy(slot.head.scale);
        slot.head.scale.multiplyScalar(0.001);
      } else slot.fullHeadScale = null;
      for (const e of slot.base) e[1].copy(e[0].quaternion);
      // Cal's arms (weapons, fists: combat.js)
      if (a.mxBike) { if(applyMxPose(slot,a,dt))slot.extra=true; }
      else if (R.hero && this.onHero?.(slot, a, dt) !== false) slot.extra = true;
      // a passer-by rocked by a punch or a shot: the crowd figure's reaction (hitReactions.js) as bends of the spine,
      // chest and head, towards where the blow sends them, fading as they go down (the fall clip takes over)
      if (!R.hero && a.react && slot.actions.fall && !/^react_/.test(slot.clip)) {
        const P = reactionPose(a.react, _rp), w = 1 - Math.min(1, (a.fall || 0) * 1.6);
        if (w > 0.01) {
          const B = slot.bones ||= { sp: slot.body.getObjectByName('Spine'), s1: slot.body.getObjectByName('Spine_1') || slot.body.getObjectByName('Spine 1'), ch: slot.body.getObjectByName('Chest'), hd: slot.head };
          slot.body.updateMatrixWorld(true);
          const rel = a.react.dir - (slot.fallHd ?? a.heading), dz = Math.cos(rel), dx = -Math.sin(rel);
          const spn = (P.spine + P.spineLo) * w, ax = dz, az = -dx;   // (tip the up axis towards (dx, dz): about up x d)
          bendBone(B.sp, slot.body, ax, 0, az, spn * 0.35); bendBone(B.s1, slot.body, ax, 0, az, spn * 0.3); bendBone(B.ch, slot.body, ax, 0, az, spn * 0.35);
          bendBone(B.ch, slot.body, 0, 1, 0, (P.twist + P.writheRoll) * w);
          bendBone(B.hd, slot.body, ax, 0, az, P.head * w);
          slot.extra = true;
        }
      }
      // (v1.6.7) the snap of a blow (combat.js / brawl.js a.whip), on top of whatever clip is playing: the head thrown
      // round and back the way it was hit, the chest following it a beat later, then a damped spring back
      if (a.whip) {
        const W = a.whip; W.t = (W.t || 0) + dt;
        if (W.t > 0.7) a.whip = null;
        else {
          const B = slot.bones ||= { sp: slot.body.getObjectByName('Spine'), s1: slot.body.getObjectByName('Spine_1') || slot.body.getObjectByName('Spine 1'), ch: slot.body.getObjectByName('Chest') || slot.body.getObjectByName('Spine02'), hd: slot.head };
          slot.body.updateMatrixWorld(true);
          const rel = W.dir - (R.hero ? a.heading : (slot.fallHd ?? a.heading)), dz = Math.cos(rel), dx = -Math.sin(rel), ax = dz, az = -dx;
          // (a fast rise, then an underdamped swing back through rest)
          const sh = t => t < 0 ? 0 : Math.exp(-t * 7.5) * Math.sin(Math.min(t * 26, Math.PI / 2 + (t * 26 - Math.PI / 2) * 0.55));
          const hk = sh(W.t) * W.k, ck = sh(W.t - 0.035) * W.k;
          bendBone(B.hd, slot.body, ax, 0, az, hk * (W.head ? 0.62 : 0.25));
          bendBone(B.hd, slot.body, 0, 1, 0, hk * W.side * (W.head ? 0.55 : 0.15));
          bendBone(B.ch, slot.body, ax, 0, az, ck * (W.head ? 0.2 : 0.42));
          bendBone(B.sp, slot.body, ax, 0, az, ck * (W.head ? 0.1 : 0.3));
          bendBone(B.ch, slot.body, 0, 1, 0, ck * W.side * 0.22);
          slot.extra = true;
        }
      }
      // (v1.2.9) where his hands are, for what he holds (emergency.js: the branch between them, the jet from it)
      if (R.grip && a.carrying) {
        const B = slot.hands ||= { l: slot.body.getObjectByName('hand_L'), r: slot.body.getObjectByName('hand_R') };
        if (B.l && B.r) { slot.root.updateMatrixWorld(true); B.l.getWorldPosition(_hp); a.gripL = [_hp.x, _hp.y, _hp.z]; B.r.getWorldPosition(_hp); a.gripR = [_hp.x, _hp.y, _hp.z]; a.gripAt = this.frameNo; }
      }
      if ((a.mouth || slot.lips?.s > 0.004) && lipSync(slot, a)) slot.extra = true;   // (v1.7.6: talking)
      if (slot.helmet && slot.head) helmetPlace(slot, a);
      if (R.hero) this.outfits?.apply(slot);   // (v1.7.16: the bomber jacket, outfits.js, on his pose)
    }
    for (const [id,slot] of this.active) if (!visible.has(id)) this.remove(id,slot);
    return visible;
  }
  // Cal out of range (the drone flown far off) is hidden and kept for when he's near again (building a rig clones
  // a 78-bone skeleton: a hitch); the preview figure is thrown away.
  // (v1.2.8) A passer-by out of range is hidden and pooled for the next one of the same kind, who gets their colours
  // written into it. Before, each was thrown away and the next built from scratch: the skeleton cloned again (4 ms) and
  // the dressed materials disposed, which let three.js free their shaders, so they were compiled again (a hitch of
  // tens of milliseconds, on the phone more) every time someone walked into range
  remove(id,slot) {
    this.active.delete(id);
    if (/^brother/.test(id)) { if(slot.helmet)slot.helmet.visible=false; slot.root.visible = false; (this.kept ||= new Map()).set(id, slot); return; }
    if (slot.helmet) { slot.helmet.parent?.remove(slot.helmet); slot.helmet = null; }
    slot.mixer.stopAllAction();
    const P = this.pool ||= {}, list = P[slot.role] ||= [];
    if (!ROLES[slot.role]?.hero && id !== 'rig-preview' && list.length < POOL) {
      if (slot.extra) { for (const [bone, q] of slot.base) bone.quaternion.copy(q); slot.extra = false; }
      // (out of the scene while it waits: its 78 bones aren't walked every frame, and nothing is disposed, so its
      // shaders stay built)
      slot.root.visible = false; this.scene.remove(slot.root);
      slot.clip = undefined; slot.lock = 0; slot.still = 0; slot.scale = 1; slot.actId = undefined; slot.wait = undefined;
      slot.lastX = slot.lastZ = slot.velSmooth = undefined; slot.fallHd = undefined; slot.atkId = slot.dodgeId = slot.reactRef = undefined;
      list.push(slot); return;
    }
    slot.pal?.dispose(); if (slot.pal) slot.body.traverse(n => { if (n.isMesh) n.material.dispose(); });
    slot.mixer.uncacheRoot(slot.body);
    slot.body.traverse(node => { if (node.isSkinnedMesh) node.skeleton.dispose(); });
    this.scene.remove(slot.root);
  }
}
