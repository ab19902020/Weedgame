// What you can do in a bank (v0.93): bank.js fills the branch with people, this is Cal's side of the counter.
//  - an account: the cash machines and the tellers' windows take your cash in and pay it out. Money in the bank is
//    safe: a fine when you're nicked, or the hospital's bill, only comes out of the cash on you (wanted.js).
//  - a hold-up: at a window with a weapon out, the teller empties the drawer (a few seconds, stay at the glass)
//  - the vault: at the strongroom door with a weapon, crack it (a long job, stay put), then the trolleys and the gold
// (v1.7.8) Anyone who sees it goes for the alarm (heist.js); once it's raised the police are sixty seconds out: two
// stars for a window, three for the vault, if you're still about when they get there. A branch is wary after:
// the windows have nothing for a quarter of an hour, the vault for an hour.
import * as THREE from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Counter, money } from './counter.js';
import { cash } from './food.js';

export const TELLER_TAKE = [600, 1800], VAULT_TAKE = [14000, 26000];
export const ROB_SECS = 4, CRACK_SECS = 20, SAFE_SECS = 8, SAFE_TAKE = [3000, 7000];   // (the manager's safe: the Flapper One opens it)
const WINDOW_COOL = 15 * 60, VAULT_COOL = 60 * 60;
const rnd = ([a, b]) => Math.round(a + Math.random() * (b - a));
// the account: deposit and withdraw (whole pounds), never more than there is
export function deposit(me, amount) { const a = Math.min(Math.max(0, amount), cash(me)); me.cash = Math.round((cash(me) - a) * 100) / 100; me.bank = Math.round(((me.bank || 0) + a) * 100) / 100; return a; }
export function withdraw(me, amount) { const a = Math.min(Math.max(0, amount), me.bank || 0); me.bank = Math.round(((me.bank || 0) - a) * 100) / 100; me.cash = Math.round((cash(me) + a) * 100) / 100; return a; }

export class BankJobs {
  constructor(G, interiors) {
    this.G = G; this.I = interiors; this.counter = new Counter(G); this.robbed = new Map(); this.cracked = new Map(); this.safes = new Map(); this.job = null;
    // the safe in the manager's office (www/props/safe_closed.glb / safe_open.glb, the supplied models, steel grey)
    this.safeSrc = {}; const steel = new THREE.MeshStandardNodeMaterial({ color: 0x5d6268, roughness: 0.45, metalness: 0.6 });
    for (const k of ['closed', 'open']) new GLTFLoader().load(`props/safe_${k}.glb`, g => { g.scene.traverse(n => { if (n.isMesh) { n.material = steel; n.castShadow = true; } }); this.safeSrc[k] = g.scene; }, undefined, e => console.warn('safe model', e));
  }
  armed() { const w = this.G.combat?.weapon?.(this.G.brothers.active); return w ? (w.melee ? 'knife' : 'gun') : null; }
  spots(IN, me) {
    const K = IN.plan.bank; if (!K) return null;
    const [lx, ly] = this.I.toLocal(IN.site, me.x, me.z), near = (p, r) => Math.hypot(lx - p.x, ly - p.y) < r;
    const sf = this.safeSpot(IN);
    return { K, atm: (K.atms || []).find(p => near(p, 0.9)), win: K.windows.findIndex(p => near(p, 0.85)), vault: near({ x: K.vault.x, y: K.vault.y - 0.7 }, 1.4), safe: sf && near({ x: sf.x + sf.fx * 0.9, y: sf.y + sf.fy * 0.9 }, 0.9) };
  }
  // the safe: in the office's back corner on the vault's side, facing into the room
  safeSpot(IN) {
    const K = IN.plan.bank, D = IN.site.D; if (!K) return null;
    const x = Math.max(0.6, K.ox - 0.6), y = D - 0.6, fx = -0.7071, fy = -0.7071;
    return { x, y, fx, fy };
  }
  // the button by the counter, the cash machine or the vault door
  prompt(IN, me) {
    const S = this.spots(IN, me); if (!S || me.y - IN.floor0 > 0.9) return null;
    const s = IN.site, t = this.G.time, J = this.job;
    if (J && J.site === s) return { text: J.kind === 'safe' ? `Cracking the safe… ${Math.round(J.t / J.dur * 100)}%` : J.kind === 'vault' ? `Cracking the vault… ${Math.round(J.t / J.dur * 100)}%` : `The teller's emptying the drawer… ${Math.round(J.t / J.dur * 100)}%`, act: 'none', site: s, busy: true };
    if (S.atm) return { text: 'Cash machine', act: 'bank', site: s };
    if (S.safe) {
      if (t - (this.safes.get(s.id)?.at ?? -1e9) < VAULT_COOL) return { text: 'The safe (empty)', act: 'none', site: s };
      return this.G.brothers.me.items?.flapper ? { text: 'Crack the safe (Flapper One)', act: 'safe', site: s } : { text: 'Safe (locked: you’d need a Flapper One)', act: 'none', site: s };
    }
    if (S.win >= 0) {
      if (this.armed()) return t - (this.robbed.get(s.id) ?? -1e9) < WINDOW_COOL ? { text: 'Rob the teller (the drawer’s empty)', act: 'none', site: s } : { text: 'Rob the teller', act: 'bankRob', site: s, win: S.win };
      return { text: 'Bank counter', act: 'bank', site: s, teller: true };
    }
    if (S.vault) {
      if (t - (this.cracked.get(s.id) ?? -1e9) < VAULT_COOL) return { text: 'The vault (cleaned out)', act: 'none', site: s };
      return this.armed() ? { text: 'Crack the vault', act: 'vault', site: s } : { text: 'Vault (you’d need a weapon)', act: 'none', site: s };
    }
    return null;
  }
  act(p) {
    const IN = this.I.at(this.G.brothers.me); if (!IN) return false;
    if (p.act === 'bank') { this.account(IN, p.teller); return true; }
    if (p.act === 'bankRob') { this.start(IN, 'window', ROB_SECS, p.win); return true; }
    if (p.act === 'vault') { this.start(IN, 'vault', CRACK_SECS); return true; }
    if (p.act === 'safe') { this.job = { site: IN.site, IN, kind: 'safe', dur: SAFE_SECS, t: 0 }; this.G.hud?.toast?.('The Flapper One goes to work on the lock…', 2.5); return true; }
    return false;
  }
  // ---------------------------------------------------------------- the account
  account(IN, teller, near = null) {
    const G = this.G, me = G.brothers.me, s = IN.site;
    const row = (label, amount, f, sub) => ({ label, sub, price: amount, disabled: !(amount > 0), act: () => { const a = f(me, amount); return a > 0 ? `${f === deposit ? 'Paid in' : 'Took out'} ${money(a)}` : ''; } });
    this.counter.show({
      title: teller ? `${s.name || 'Bank'} · counter` : `${s.name || 'Bank'} · cash machine`,
      sub: teller ? 'What can I do for you today?' : 'Please insert your card',
      stats: () => [`On you ${money(cash(me))}`, `In the bank ${money(me.bank || 0)}`],
      rows: () => {
        const c = Math.floor(cash(me)), b = Math.floor(me.bank || 0);
        return [row('Pay in everything', c, deposit, 'Safe from fines and hospital bills'), row('Take out everything', b, withdraw),
          row('Pay in £100', c >= 100 ? 100 : 0, deposit), row('Take out £50', b >= 50 ? 50 : 0, withdraw),
          row('Pay in £500', c >= 500 ? 500 : 0, deposit), row('Take out £200', b >= 200 ? 200 : 0, withdraw),
          row('Pay in £1,000', c >= 1000 ? 1000 : 0, deposit), row('Take out £500', b >= 500 ? 500 : 0, withdraw)];
      },
      near: near || (() => { const IN2 = this.I.at(me); return IN2 === IN && !!this.prompt(IN, me); }),
    });
    if (teller) { const t = IN.people?.find?.(a => a.teller != null); if (t) G.barks?.say?.(t, 'bank_hello', { force: true }); }
  }
  // (v0.93) a rare find in a vault's haul: the Flapper One, the hacking gadget for cash machines (streetAtms.js)
  flapperChance(me) {
    if (me.items?.flapper || Math.random() > 0.05) return;
    (me.items ||= {}).flapper = true;
    this.G.hud?.banner?.('In among the cash bags: a Flapper One. That opens cash machines', 'clear', 6);
  }
  // ---------------------------------------------------------------- the jobs
  start(IN, kind, dur, win) {
    const G = this.G, me = G.brothers.me, s = IN.site; if (this.job) return;
    this.job = { site: s, IN, kind, dur, t: 0, win };
    const st = G.combat?.s?.[G.brothers.active]; if (st) st.aimT = dur + 1;
    IN.robbedAt = G.time;   // (bank.js: the staff put their hands up, the customers get down)
    const people = this.I.banks.people(IN), teller = people.find(a => a.teller === win) || people.find(a => a.teller != null);
    if (kind === 'window' && teller) G.barks?.say?.(teller, 'shop_armed', { force: true });
    this.alarm(kind === 'vault' ? 3 : 2, kind === 'vault' ? 'the vault' : 'an armed hold-up', IN);
    G.hud?.banner?.(kind === 'vault' ? `Cracking ${s.name || 'the bank'}'s vault: stay on it` : `Robbing ${s.name || 'the bank'}: watch who goes for the alarm`, 'pursuit', 4);
  }
  // the silent alarm: (v1.7.8) whoever in the branch sees it goes for it, and then the police are sixty seconds out
  // (heist.js); without that, straight through to the police, who come to the bank
  alarm(level, what, IN = null) {
    const G = this.G, W = G.wanted, me = G.brothers.me; if (!W) return;
    if (G.heist && IN) { G.heist.crime(IN, level, what); return; }
    W.setLevel?.(level, `Bank alarm: ${what} — police are on their way`);
    if (W.last) { W.last.x = me.x; W.last.z = me.z; }
  }
  // the safe's model in the bank you're in: shut, or open once it's been done
  placeSafe(IN) {
    if (!IN || IN.site.kind !== 'bank' || !this.safeSrc.closed || !this.safeSrc.open) return;
    const st = this.safes.get(IN.site.id) || {}, want = st.at != null && this.G.time - st.at < VAULT_COOL ? 'open' : 'closed';
    if (IN._safe?.userData.kind === want) return;
    if (IN._safe) IN._safe.removeFromParent();
    const sp = this.safeSpot(IN); if (!sp) return;
    const o = this.safeSrc[want].clone(true), [x, z] = this.I.toWorld(IN.site, sp.x, sp.y), s = IN.site;
    const wx = s.ax[0] * sp.fx + s.ay[0] * sp.fy, wz = s.ax[1] * sp.fx + s.ay[1] * sp.fy;
    o.position.set(x, IN.floor0, z); o.rotation.y = Math.atan2(wx, wz); o.userData.kind = want;
    this.G.scene.add(o); IN._safe = o;
  }
  update(dt) {
    this.counter.update();
    this.placeSafe(this.I.at(this.G.brothers.me));
    const J = this.job; if (!J) return;
    const G = this.G, me = G.brothers.me, IN = this.I.at(me), S = IN === J.IN && this.spots(IN, me);
    const there = S && (J.kind === 'vault' ? S.vault : J.kind === 'safe' ? S.safe : S.win >= 0);
    if (J.kind === 'safe' && there) {
      if ((J.t += dt) < J.dur) return;
      const take = rnd(SAFE_TAKE); me.cash = Math.round((cash(me) + take) * 100) / 100; this.safes.set(J.site.id, { at: G.time });
      G.hud?.banner?.(`+${money(take)} from the manager's safe · ${me.short} has ${money(me.cash)}`, 'clear', 5);
      this.alarm(2, 'the manager’s safe', J.IN); G.events?.emit('robbery', { site: J.site, take, bank: true });
      this.job = null; return;
    }
    if (!there || (J.kind !== 'safe' && !this.armed())) { G.hud?.toast?.(J.kind === 'vault' ? 'You left the vault — nothing taken' : 'You walked off — nothing taken', 3); this.job = null; return; }
    J.t += dt; if (J.t < J.dur) return;
    const take = rnd(J.kind === 'vault' ? VAULT_TAKE : TELLER_TAKE);
    me.cash = Math.round((cash(me) + take) * 100) / 100;
    (J.kind === 'vault' ? this.cracked : this.robbed).set(J.site.id, G.time);
    if (J.kind === 'vault') this.robbed.set(J.site.id, G.time);
    G.hud?.banner?.(`+${money(take)} ${J.kind === 'vault' ? 'from the vault: cash bags and gold' : 'from the drawer'} · ${me.short} has ${money(me.cash)}`, 'clear', 5);
    G.audio?.play?.('Car_Trunk_Open', me.x, me.y + 1, me.z, 0.3);
    G.events?.emit('robbery', { site: J.site, take, bank: true, vault: J.kind === 'vault' });
    if (J.kind === 'vault') this.flapperChance(me);
    this.job = null;
  }
}
