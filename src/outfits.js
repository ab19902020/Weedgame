// (v1.7.16) Cal's outfits. The project owner's second Meshy Cal, in a bomber jacket (source-assets/supplied/meshy/
// urban_character_animated.glb, its colour maps shrunk to 1024: www/characters/cal_bomber.glb), is rigged on a
// different skeleton (a Rigify-style smart rig, 74 bones) from the crimson track-jacket Cal (Meshy's 54). Rather than
// re-export a hundred clips on to it, Cal's own rig still plays everything (the clips, the aim lock, the arm IK, the
// jaw, the falls) and, worn, the bomber's skeleton is driven from it each frame: every mapped joint put where Cal's
// is and turned by as much as Cal's has turned from his T-pose (both models are bound in a T-pose). His track-jacket
// mesh is hidden meanwhile. Anything held in or hung on Cal's bones (guns, the helmet, the Taser's barbs, the wheel)
// stays where it was, as the bomber's hands, head and feet sit on Cal's joints.
// The wardrobe in the bedroom at home (Woodley) changes it; the choice is kept in the save (me.wear).
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Group, Matrix4, Quaternion, Vector3 } from 'three/webgpu';
import { markDynamic } from './sunShadow.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export const OUTFITS = {
  track: { name: 'Crimson track jacket' },
  bomber: { name: 'Bomber jacket', file: 'characters/cal_bomber.glb', scale: 0.93 },
};
export const WEAR = Object.keys(OUTFITS);

// Cal's joint -> the bomber's
const SIDE = (c, u) => [['L_' + c, u + '.L'], ['R_' + c, u + '.R']];
const LEG = (c, u) => [['Left' + c, u + '.L'], ['Right' + c, u + '.R']];
export const JOINTS = Object.fromEntries([
  ['Hips', 'spine'], ['Spine', 'spine.001'], ['Spine01', 'spine.002'], ['Spine02', 'spine.003'], ['Neck', 'spine.004'], ['Head', 'spine.005'],
  ...SIDE('Clavicle', 'shoulder'), ...SIDE('Upperarm', 'upper_arm'), ...SIDE('Forearm', 'forearm'), ...SIDE('Hand', 'hand'),
  ...LEG('UpLeg', 'thigh'), ...LEG('Leg', 'shin'), ...LEG('Foot', 'foot'), ...LEG('ToeBase', 'toe'),
  ...['Index', 'Mid', 'Ring', 'Pinky', 'Thumb'].flatMap(f => [1, 2, 3].flatMap(k => SIDE(f + k, (f === 'Thumb' ? 'thumb.0' : 'f_' + { Index: 'index', Mid: 'middle', Ring: 'ring', Pinky: 'pinky' }[f] + '.0') + k))),
]);
// the fingers keep their own lengths (only turned): the rest are put on Cal's joints
const TURN_ONLY = new Set(Object.keys(JOINTS).filter(n => /Index|Mid|Ring|Pinky|Thumb/.test(n)));

const _m = new Matrix4(), _q = new Quaternion(), _q2 = new Quaternion(), _p = new Vector3(), _s = new Vector3();

// a bone's bind (T-pose) rotation in its mesh's space
function bindRot(mesh, bone) {
  const i = mesh.skeleton.bones.indexOf(bone); if (i < 0) return null;
  _m.copy(mesh.skeleton.boneInverses[i]).invert().decompose(_p, _q, _s);
  return _q.clone();
}

export class Outfits {
  constructor(G) {
    this.G = G; this.assets = {}; this.wantFor = null;
  }
  get me() { return this.G.brothers?.me; }
  get wear() { return OUTFITS[this.me?.wear] ? this.me.wear : 'track'; }
  load(k) {
    const O = OUTFITS[k]; if (!O?.file) return null;
    return (this.assets[k] ||= new Promise((ok, no) => new GLTFLoader().load(O.file, g => ok(g.scene), undefined, no)).catch(e => { console.warn('Outfit load failed', k, e); this.assets[k] = null; return null; }));
  }
  // the hero's slot (riggedPeople.js), after its pose for the frame is final
  apply(slot) {
    if (!slot) return;
    const k = this.wear;
    if (slot.wear !== k) {
      if (slot.wearing) { slot.wearing.group.removeFromParent(); slot.wearing = null; }
      slot.wear = k; this.calVisible(slot, k === 'track');
      if (k !== 'track') {
        const p = this.load(k);
        if (p) p.then(scene => { if (scene && slot.wear === k && !slot.wearing) slot.wearing = this.dress(slot, k, scene); if (!scene && slot.wear === k) this.calVisible(slot, true); });
      }
    }
    if (slot.wearing) this.drive(slot);
  }
  calVisible(slot, on) {
    slot.calMeshes ||= (() => { const a = []; slot.body.traverse(n => { if (n.isSkinnedMesh) a.push(n); }); return a; })();
    for (const m of slot.calMeshes) m.visible = on;
  }
  // the bomber built on Cal's slot: its skeleton cloned, paired joint by joint with Cal's
  dress(slot, k, scene) {
    const O = OUTFITS[k], group = clone(scene), holder = new Group();   // (its own bones, the skin bound to them)
    let mesh = null; group.traverse(n => { if (n.isSkinnedMesh) mesh = n; if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; n.frustumCulled = false; } });
    if (!mesh) return null;
    let cal0 = null; slot.body.traverse(n => { if (!cal0 && n.isSkinnedMesh && n.skeleton.getBoneByName('Hips')) cal0 = n; });
    if (!cal0) return null;
    holder.add(group); holder.scale.setScalar(O.scale || 1);
    slot.body.add(markDynamic(holder));
    const cal = cal0;
    const pairs = [];
    const order = []; group.traverse(n => { if (n.isBone) order.push(n); });
    for (const ub of order) {
      // (three.js's loader drops the dots from node names: spine.001 is spine001)
      const cn = Object.keys(JOINTS).find(c => JOINTS[c].replace(/\./g, '') === ub.name.replace(/\./g, '')), cb = cn && cal?.skeleton.getBoneByName(cn);
      if (!cb) { pairs.push({ ub }); continue; }
      const qc = bindRot(cal, cb), qu = bindRot(mesh, ub);
      if (!qc || !qu) { pairs.push({ ub }); continue; }
      // turned as Cal's joint has turned from his T-pose: q_u = q_c * qc^-1 * qu (world)
      pairs.push({ ub, cb, off: qc.invert().multiply(qu), pos: !TURN_ONLY.has(cn) });
    }
    // (the two meshes' own turns in the body, should they differ: q_u = A * q_c * off)
    slot.body.updateMatrixWorld(true);
    const A = mesh.getWorldQuaternion(new Quaternion()).multiply(cal.getWorldQuaternion(new Quaternion()).invert());
    return { group: holder, mesh, pairs, k, A };
  }
  drive(slot) {
    const W = slot.wearing;
    slot.root.updateMatrixWorld(true);   // (Cal's bones as posed this frame)
    W.group.updateMatrixWorld(true);
    for (const P of W.pairs) {
      const b = P.ub, par = b.parent;
      if (P.cb) {
        P.cb.matrixWorld.decompose(_p, _q, _s);
        _q.premultiply(W.A).multiply(P.off);   // the world rotation wanted
        par.matrixWorld.decompose(_s, _q2, _s);
        b.quaternion.copy(_q2.invert().multiply(_q));
        if (P.pos) { _m.copy(par.matrixWorld).invert(); P.cb.getWorldPosition(_p); b.position.copy(_p.applyMatrix4(_m)); }
      }
      b.updateMatrix(); b.matrixWorld.multiplyMatrices(par.matrixWorld, b.matrix);
    }
  }
  // ---------------------------------------------------------------- the wardrobe at home
  nearWardrobe(IN, me) {
    if (!IN?.site?.brothersHome || !IN.plan) return null;
    const [lx, ly] = this.G.interiors.toLocal(IN.site, me.x, me.z), P = IN.plan;
    for (const it of P.items) {
      if (it.type !== 'wardrobe' || Math.abs(me.y - IN.floor0 - P.levels[it.lv].h) > 0.9) continue;
      if (Math.hypot(lx - it.x, ly - it.y) < Math.max(it.w || 1, it.d || 0.6) / 2 + 0.8) return it;
    }
    return null;
  }
  prompt(IN, me) {
    if (!this.nearWardrobe(IN, me)) return null;
    const next = WEAR[(WEAR.indexOf(this.wear) + 1) % WEAR.length];
    return { text: `Wardrobe · put on the ${OUTFITS[next].name.toLowerCase()}`, act: 'outfit', site: IN.site, wear: next };
  }
  act(p) {
    if (p.act !== 'outfit') return false;
    this.put(p.wear);
    return true;
  }
  put(k) {
    if (!OUTFITS[k] || !this.me) return;
    this.me.wear = k;
    this.G.hud?.toast?.(`Changed into the ${OUTFITS[k].name.toLowerCase()}`, 2.2);
    this.G.audio?.shot?.('wood', this.me.x, this.me.z, 0.25);
  }
}
