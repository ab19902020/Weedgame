# (dev-67) controllers: one layer for every make of pad, the camera on Share / View everywhere, every action within reach
import json,re
before(A,'// one step of all of it; a slip here must never stop the game',src('pad89.js')+'\n')
F['hud.css']+='\n'+src('pad89.css')
rep(A,'pad(){let t=navigator.getGamepads?.()||[],e=null;for(let s of t)if(s&&s.connected){if(s.mapping==="standard")return s;!e&&s.buttons.length>=12&&s.axes.length>=2&&(e=s)}return e}','pad(){return pad89.read()}')
rep(A,'pad(){let t=navigator.getGamepads?.()||[];for(let e of t)if(e&&e.connected&&e.mapping==="standard")return e;for(let e of t)if(e&&e.connected)return e;return null}','pad(){return pad89.raw||null}')
rep(A,'let t=[...navigator.getGamepads?.()||[]].find(i=>i&&i.connected);if(!t)return;','let t=pad89.read();if(!t||pad89.top)return;')
rep(A,'if(e.countyCab){e.countyCab.pad=false;','pad89.share(this,t,r);if(e.countyCab){e.countyCab.pad=false;')
rep(A,'if(e.outbreak?.bus27?.panel){','if(pad89.top){if(!pad89.busy){this.showCursor(false);l(yZ)?pad89.top.shut():this.menu(t,pad89.top,a,l,h)}this.previous=r;return}if(e.outbreak?.bus27?.panel){')
rep(A,'n.el.hidden?i.el("map").hidden?n.open()','n.el.hidden?i.el("map").hidden?(pad89.o9=.001,n.open())')
rep(A,'if(d?.tagName==="SELECT"&&p&&p[1]===0','d?.type==="range"&&p&&p[1]===0&&(pad89.slide(d,p[0]),p=null);if(d?.tagName==="SELECT"&&p&&p[1]===0')
rep(A,'i(sh)&&((d||h[0])?.click(),a.haptics?.select())','i(sh)&&(pad89.typed(d)?pad89.keys(d):(d||h[0])?.click(),a.haptics?.select())')
# a list that is drawn again (after buying something) keeps its place
rep(A,'!d&&h.length&&!c&&(this.focus(h[0]),d=h[0]);','if(!d&&h.length&&!c){d=pad89.again(this,e,h);this.focus(d)}pad89.keep(this,e,h,d);')
# the right stick turns the pages of the help beside the list
rep(A,'let A=d||e;for(;A&&A!==e&&','let A=e.querySelector(".now89")||d||e;for(;A&&A!==e&&')
# the zombie games: the circle button leaves the pause, as everywhere else
rep(A,'else if(t.pause&&this.paused)this.menu("resume")','else if((t.pause||t.back)&&this.paused)this.menu("resume")')
# circle goes back in every window, also where the button for it is only a picture (the phone) or says something else
rep(A,'(h.find(g=>g.dataset.x63!=null)||h.find(g=>/^(Back|TV menu|Return to console|Leave|Close|Cancel)$/i.test(g.textContent.trim()))||h.find(g=>/^(Stand up|Turn TV off)$/i.test(g.textContent.trim())))?.click()','pad89.leave(a,e,h)')
# flying, driving, on foot
rep(A,'e.flightHud.padInput(a,l,h,r),l($k)&&i.toggleMap(true)','e.flightHud.padInput(a,l,h,r),l(RM)&&i.toggleMap(true)')
rep(A,'e(17)&&(this.taps.view=true)','0')
rep(A,'l(A1)&&s.pressed.add("race"),l(m1)&&e.phone?.toggle(true);','l(A1)&&pad89.down(e,d),l(m1)&&(pad89.heal(e,d)||e.phone?.toggle(true));')
rep(A,'l(CM)&&!v&&!e.countyCab?.aimPad||','l(CM)&&!v&&!e.countyCab?.aimPad&&!pad89.fuel(e)||')
rep(A,'l(RM)&&s.pressed.add("camera")}else{s.padY=h(1),','l(RM)&&i.toggleMap(true)}else{s.padY=h(1);if(e.boat?.driving||e.estate?.care?.mode==="mower"){const q=(a.buttons[Yk]?.value||0)-(a.buttons[jk]?.value||0);if(Math.abs(q)>.05)s.padY=q}')
rep(A,'l(yd)&&(e.brothers.cam.yaw-=Math.PI/2)','l(yd)&&(e.shipment?.active?e.shipment.toggleBoard?.():i.toggleMap(true))')
rep(A,'l(nh)&&e.drone?.kit()?','l(nh)&&pad89.boom(e)?0:l(nh)&&e.drone?.kit()?')
rep(A,'l(Zb)&&s.pressed.add(this.padAim&&T?.mode?"fireMode":"pickup")','l(Zb)&&(e.shipment?.active&&!(this.padAim&&T?.mode)?e.shipment.throwFrag():s.pressed.add(this.padAim&&T?.mode?"fireMode":"pickup"))')
rep(A,'n.racing?.editor){e(pn.X)&&this.padPrimary()','n.racing?.editor){for(const[b,k]of[[pn.LEFT,"loop"],[pn.RIGHT,"p2p"],[pn.UP,"lapsUp"],[pn.DOWN,"lapsDown"],[pn.R3,"save"]])e(b)&&document.querySelector(\'#raceEd [data-a="\'+k+\'"]\')?.click();e(pn.X)&&this.padPrimary()')
# yard fights: Share pauses, and leaving is asked for there
rep(A,'if(press(8)||this.keyExit){this.leave();return}if(press(9)||this.keyPause)','if(this.keyExit||press(1)&&(this.paused||b.ended&&this.post>1.25)){this.leave();return}if(press(8)||press(9)||this.keyPause)')
rep(A,'<button data-i="8">Leave bout</button>','<button data-i="8">Leave bout   ○</button>')
# shop counters, banks and the doctor could not be used with a pad at all
rep(A,'e.id="counterPanel"','e.id="counterPanel",e.dataset.pad="menu"')
# words
rep(A,'this.toast("Controller connected",1.35)','this.toast(pad89.hello(),6)')
rep(A,'L3 the gear, touchpad the camera','L3 the gear, Share the camera')
rep(A,'h.textContent="Aim & look",h.className="prefHead"','h.textContent="Aim & look",h.className="prefHead",((q)=>{const b=document.createElement("button"),t=document.createElement("h3");t.textContent="Controller";t.className="prefHead";b.textContent="Controller: buttons, names and set-up";b.onclick=()=>pad89.page();c.append(t,b)})()')
rep(A,'let y=document.createElement("button");y.textContent="Back",y.className="menuBack",b.append(y);','{const q=document.createElement("button");q.textContent="Change the controller buttons";q.onclick=()=>pad89.page();b.querySelector("h2").after(q)}let y=document.createElement("button");y.textContent="Back",y.className="menuBack",b.append(y);')
T=[["Everywhere",[["Share (View)","Tap: next camera, first person too · hold: a list of every button on the screen"],["Options (Menu)","Tap: pause · hold: map"],["Touchpad","Map"],["In menus","Stick or D-pad to move, ✕ Cross (A) to choose, ○ Circle (B) back · ← → on sliders · ✕ Cross (A) on a line to type"]]],
["On foot",[["Left stick","Move · click (L3) to sprint (Settings: or hold ✕)"],["Right stick","Look · click (R3): look behind, or the next target"],["Share (View)","Camera: Close, First person, Far, High"],["✕ Cross (A)","Crouch · at a sprint, slide (Settings: or hold to sprint)"],["□ Square (X)","Jump, vault, climb"],["△ Triangle (Y)","Use, get in, counter in a fight"],["○ Circle (B)","Reload · melee with no gun"],["R2 (RT)","Fire / attack"],["L2 (LT)","Aim"],["L1 (LB)","Weapon wheel (hold)"],["R1 (RB)","Pick up · grab in a fight · while aiming: fire mode"],["D-pad ↑","Phone · in the plane drop: med kit"],["D-pad ↓","Start a race at a start line · eat your takeaway · say yes to a friend (← no) · else: map"],["D-pad ←","Map"],["D-pad →","Set off your bombs, fly the drone, or pick up"],["L3 + R3","Dead Eye (aiming)"],["Scope","D-pad ↑ ↓ zoom · L3 hold your breath"]]],
["Driving",[["R2 (RT)","Accelerate"],["L2 (LT)","Brake / reverse"],["R1 (RB) or ✕","Handbrake"],["Left stick","Steer"],["Right stick","Look round · hold R3: look behind"],["Share (View)","Camera: Chase, Far, High, Driver, Cinematic"],["L3","Horn"],["□ Square (X)","Focus Drive slow-mo (or L3 + R3) · at a pump: fill up"],["△ Triangle (Y)","Get out"],["○ Circle (B)","Nitro"],["L1 (LB)","Aim out of the window · with R1 fire, ○ reload, □ door, R3 next gun"],["D-pad ←","Radio: tap next station, hold the wheel"],["D-pad →","Headlights / full beam · hold: neon"],["D-pad ↑","Phone"],["D-pad ↓","Start a race · in a race, back on the track · else: map"]]],
["Dirt bike (as driving, plus)",[["Left stick ↑ ↓","Lean: pull back on a jump face and let go at the lip to pop · in the air, pitch · all the way: backflip / front flip"],["Left stick ← → in the air","Whip"],["Right stick","Move your weight"],["L1 (LB)","Clutch"],["□ ○ ✕ R1 L1 in the air","Superman · Heel Clicker · Can-Can · Nac-Nac · No-Hander (hold)"]]],
["Flying (planes and the helicopter)",[["Left stick","Pitch and roll · the helicopter: tilt the way to go (let go: it hovers)"],["R2 (RT)","Throttle, as far as it's pressed (the jet, all the way: afterburner) · helicopter: climb"],["L2 (LT)","Brakes on the ground, air brake in the air · helicopter: descend"],["L1 / R1 (LB / RB)","Rudder left / right (the tail rotor)"],["L3","Landing gear up / down"],["Right stick","Look round · hold R3: look behind"],["Share (View)","Camera: Chase, Far, High, Cockpit, Cinematic"],["✕ Cross (A)","Wheel brakes"],["□ Square (X)","Engine on / off"],["△ Triangle (Y)","Get out · up high: bail out"]]],
["Boats and boards",[["Left stick","Steer and go"],["R2 (RT) and L2 (LT)","Boat: forward, back"],["□ Square (X)","Jump, ollie, pop up on a wave"],["✕ or L3","Go faster · in the air: flip"],["R2 (RT) in the air","Board: shove-it"],["△ Triangle (Y)","Get off"]]],
["Swimming",[["Left stick","Swim"],["✕ Cross (A)","Faster"],["□ Square (X)","Up"],["○ Circle (B)","Dive, down"]]],
["Drone",[["Sticks","Left: turn, climb · right: fly"],["✕ Cross (A)","Take off / land"],["○ Circle (B)","Come home"],["□ Square (X)","Camera: normal, heat"],["△ Triangle (Y)","Put it away"],["L1 / R1 (LB / RB)","Flight mode"],["L2 (LT) and R2 (RT)","Tilt the camera · D-pad ↑ level, ↓ straight down"],["Share (View) or D-pad ←","View"],["D-pad → or L3","Drop the bomb"]]],
["Fishing",[["R2 (RT)","Cast · then reel in"],["L2 (LT)","Lift the rod · with R2 on the cast: slow the line"],["✕ Cross (A)","Strike · net the fish"],["L1 / R1 (LB / RB)","Drag down / up"],["□ Square (X)","Tackle"],["○ Circle (B)","Throw feed"],["△ Triangle (Y)","Leave · with a fish: photo"],["D-pad","↑ line clip · ↓ next rod · ← → bait"]]],
["Football",[["Left stick","Move · R2 sprint"],["✕ Cross (A)","Pass · stop a shot: fake"],["○ Circle (B)","Shoot (hold) · with R1 curl, L1 chip, both power"],["□ Square (X)","Cross"],["△ Triangle (Y)","Through ball"],["L1 (LB)","Switch player"],["L2 (LT)","Shield"],["Right stick","Skills · click (R3): flick"],["Share (View) or L3","Camera"]]],
["Shipment",[["R2, L2","Fire, aim"],["△ Triangle (Y)","Swap weapon · plant or defuse"],["R1 (RB)","Frag grenade · while aiming: fire mode"],["○ Circle (B)","Reload"],["L1 (LB)","Weapon wheel"],["D-pad →","Killstreak"],["D-pad ←","Scores"],["D-pad ↓","Next class"],["Share (View)","Camera"]]],
["Zombie games",[["R2, L2","Fire, aim"],["□ Square (X)","Use when you stand at something, else reload"],["✕ Cross (A)","Use, buy, hold the door"],["△ or R1","Next weapon"],["○ Circle (B)","Crouch"],["L1 (LB)","Grenade"],["R3","Knife, kick"],["L3","Sprint"],["D-pad ↑ →","First aid, torch"]]],
["Yard fight",[["□ △ ✕ ○","Punches and kicks · L1, R1, L2 change the move"],["R2 (RT)","Guard · with L2: low"],["R3","Slip"],["Share or Options","Pause · then ○ to leave"]]]]
js=F[A];a=js.index('zYt=[["On foot"');b=js.index('],t8=(o14,t)=>',a);assert js.count('zYt=[["On foot"')==1
F[A]=js[:a]+'zYt='+json.dumps(T,ensure_ascii=False)[:-1]+js[b:]
assert F[A].count('const pad89=new Pads89')==1
