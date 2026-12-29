"""patch_npc73.py — Comprehensive NPC facing, arguing, fighting, AI & animation fixes for Run the County dev-73."""
from pathlib import Path
import sys

def rep(s, old, new, label, count=1):
    n = s.count(old)
    if n != count:
        raise SystemExit(f"ANCHOR MISMATCH [{label}]: expected {count}, found {n}\n  needle={old[:120]!r}")
    return s.replace(old, new, count)

def apply_npc_patches(s: str) -> str:
    # ------------------------------------------------------------------
    # 1. Crowd58.load: auto-calibrate paired clips (centroids + facing
    #    yaw from capture A->B / B->A vectors), orthodox boxing stance
    #    gaze alignment, kick_straight, and stand_up1 (-120.8 deg -> 0).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'for(const[n,f,k,v,loop,fps,pair]of J.clips)this.clip[n]={n,f,k,v,loop,fps,pair,d:(loop?k:k-1)/fps};',
        'for(const[n,f,k,v,loop,fps,pair]of J.clips)this.clip[n]={n,f,k,v,loop,fps,pair,d:(loop?k:k-1)/fps};'
        '{'
        'const avgXZ=c=>{let x=0,z=0;for(let i=0;i<c.k;i++){const o=(c.f+i)*87;x+=this.R[o+84];z+=this.R[o+86]}return[x/(c.k*8000),z/(c.k*8000)]},'
        'setY=(c,y)=>{if(!c)return;c.y73=y;c.cy73=Math.cos(y/2);c.sy73=Math.sin(y/2);c.c73=Math.cos(y);c.s73=Math.sin(y)};'
        'for(const p of["talk","row","row2","greet","pull","comfort"]){'
        'const a=this.clip[p+"_a"],b=this.clip[p+"_b"];if(!a||!b)continue;'
        'const[ax,az]=avgXZ(a),[bx,bz]=avgXZ(b);a.px73=ax;a.pz73=az;b.px73=bx;b.pz73=bz;'
        'setY(a,-Math.atan2(bx-ax,bz-az));setY(b,-Math.atan2(ax-bx,az-bz))}'
        'if(this.clip.salsa_a&&this.clip.salsa_b){const[ax,az]=avgXZ(this.clip.salsa_a),[bx,bz]=avgXZ(this.clip.salsa_b);'
        'this.clip.salsa_a.px73=ax;this.clip.salsa_a.pz73=az;this.clip.salsa_b.px73=bx;this.clip.salsa_b.pz73=bz;setY(this.clip.salsa_b,Math.PI)}'
        'for(const k of["guard","bx_jab","bx_cross","bx_lupper","bx_shorthook","bx_lhook","bx_rupper","bx_feint","bx_elbow"])setY(this.clip[k],-.36);'
        'setY(this.clip.kick_straight,-.18);setY(this.clip.stand_up1,2.108);'
        '}',
        'Crowd58.load clip yaw & pair centroid calibration',
    )

    # ------------------------------------------------------------------
    # 2. Crowd58.frame: apply centroid stripping & Y-axis yaw correction
    #    cleanly in Float32 space (covers direct playback, crossfades,
    #    gait61 table61, and rag61 face61 automatically).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'for(let k=0;k<3;k++)P8[k]=(R[a+84+k]*v+R[b+84+k]*u)/8000}',
        'for(let k=0;k<3;k++)P8[k]=(R[a+84+k]*v+R[b+84+k]*u)/8000;'
        'if(c.px73!=null){P8[0]-=c.px73;P8[2]-=c.pz73}'
        'if(c.y73){const cy=c.cy73,sy=c.sy73;for(let k=0;k<84;k+=4){const x=Q[k],y=Q[k+1],z=Q[k+2],w=Q[k+3];Q[k]=cy*x+sy*z;Q[k+1]=cy*y+sy*w;Q[k+2]=cy*z-sy*x;Q[k+3]=cy*w-sy*y}'
        'const px=P8[0],pz=P8[2];P8[0]=px*c.c73+pz*c.s73;P8[2]=pz*c.c73-px*c.s73}}',
        'Crowd58.frame yaw & centroid normalization',
    )

    # ------------------------------------------------------------------
    # 3. Crowd58.dress: honor e.carry58 (fixes life86 snatch thief handbag)
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(!s.hat&&!l.bald&&!s.f&&!e.staff&&R(27)<.09&&!/24|22|37|36|builder/.test(n))s.hat="beanie";',
        'if(e.carry58)s.carry=e.carry58;if(!s.hat&&!l.bald&&!s.f&&!e.staff&&R(27)<.09&&!/24|22|37|36|builder/.test(n))s.hat="beanie";',
        'Crowd58.dress honor carry58',
    )

    # ------------------------------------------------------------------
    # 4. Crowd58.choose: fix act58 priority inversion, sit_think dead
    #    ternary, hit reactions while running, and solo talk default.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(e.act58){const a=e.act58;if(c[a.clip]){if(a.t0==null)a.t0=0;return[a.clip,a.rate||1,a]}}\n'
        '  if(e.pose==="seated"||e.mode==="seated")return[s.sit||=(e.staff||s.f?["sit2","sit2","sit_think"]:["sit2","sit_think"])[Math.floor(s.R(30)*2)]=== "sit_think"&&!e.bench58?"sit2":"sit2",1];\n'
        '  if(e.hit58){s.once={clip:e.hit58.clip,t0:.06,rate:1.25};s.onceT=null;e.hit58=null}\n'
        '  if(e.fight||e.fighting69||e.fight58){if(e.atk&&e.atkId!==s.atkId&&c[e.atk]){s.atkId=e.atkId;s.once={clip:e.atk,t0:e.atkStart||0};}else if(e.dodgeClip&&e.dodgeId!==s.dodgeId){s.dodgeId=e.dodgeId;s.once={clip:c[e.dodgeClip]?e.dodgeClip:"dodge_"+"abc"[e.dodgeId%3|0],t0:0}}else if(e.punchT>0&&!(s.punchP>0)&&!e.atk)s.once={clip:["bx_cross","bx_jab","bx_lhook","bx_rupper"][s.q++%4],t0:.15};s.punchP=e.punchT||0}\n'
        '  if(r&&r!==s.reactRef&&(r.type==="jab"||r.type==="body"||r.type==="stagger")){s.reactRef=r;s.once={clip:r.type==="body"?"react_gut":r.type==="stagger"?"hit_react":s.R(s.q++%9+40)<.5?"react_face":"react_hit",t0:.06,rate:1.25}}\n'
        '  if(s.once){const o=s.once;if(s.onceT==null){s.onceT=0;return[o.clip,o.rate||1.1,o]}if(s.clip===o.clip&&s.t<c[o.clip].d-.12&&v<2.6)return[o.clip,o.rate||1.1,o];s.once=null;s.onceT=null}',
        'if(e.hit58){s.once={clip:e.hit58.clip,t0:.06,rate:1.25,hit:1};s.onceT=null;e.hit58=null}\n'
        '  if(e.fight||e.fighting69||e.fight58){if(e.atk&&e.atkId!==s.atkId&&c[e.atk]){s.atkId=e.atkId;s.once={clip:e.atk,t0:e.atkStart||0};}else if(e.dodgeClip&&e.dodgeId!==s.dodgeId){s.dodgeId=e.dodgeId;s.once={clip:c[e.dodgeClip]?e.dodgeClip:"dodge_"+"abc"[e.dodgeId%3|0],t0:0}}else if(e.punchT>0&&!(s.punchP>0)&&!e.atk)s.once={clip:["bx_cross","bx_jab","bx_lhook","bx_rupper"][s.q++%4],t0:.15};s.punchP=e.punchT||0}\n'
        '  if(r&&r!==s.reactRef&&(r.type==="jab"||r.type==="body"||r.type==="stagger")){s.reactRef=r;s.once={clip:r.type==="body"?"react_gut":r.type==="stagger"?"hit_react":s.R(s.q++%9+40)<.5?"react_face":"react_hit",t0:.06,rate:1.25,hit:1}}\n'
        '  if(e.act58&&/knock_down|falling_down|stand_up/.test(e.act58.clip)){const a=e.act58;if(c[a.clip]){if(a.t0==null)a.t0=0;return[a.clip,a.rate||1,a]}}\n'
        '  if(s.once){const o=s.once;if(s.onceT==null){s.onceT=0;return[o.clip,o.rate||1.1,o]}if(s.clip===o.clip&&s.t<c[o.clip].d-.12&&(o.hit||v<2.6))return[o.clip,o.rate||1.1,o];s.once=null;s.onceT=null}\n'
        '  if(e.act58){const a=e.act58;if(c[a.clip]){if(a.t0==null)a.t0=0;return[a.clip,a.rate||1,a]}}\n'
        '  if(e.pose==="seated"||e.mode==="seated")return[s.sit||=((e.staff||s.f?["sit2","sit2","sit_think"]:["sit2","sit_think"])[Math.floor(s.R(30)*2)]==="sit_think"&&!e.bench58?"sit_think":"sit2"),1];',
        'Crowd58.choose priority, sit_think, running hit react',
    )

    s = rep(
        s,
        'case"talk":{const o=e.partner;return[(e.angry58?["row_a","row_b"]:["talk_a","talk_b"])[o&&hash58(o.id)>s.h?0:1],1]}',
        'case"talk":{const o=e.partner;return[(e.angry58?["row_a","row_b"]:["talk_a","talk_b"])[!o||hash58(o.id)>s.h?0:1],1]}',
        'Crowd58.choose solo talk defaults to _a',
    )

    # ------------------------------------------------------------------
    # 5. Crowd58.pose:
    #    - Loop non-looping idle/pose clips smoothly instead of freezing
    #    - Paired root sway 0.5x around already-centered (0,0)
    #    - React head pitch * cos(Y)
    #    - Track s.busy73 for Props58
    #    - Suppress player head-glance during fights/arguments/scenes/chats
    # ------------------------------------------------------------------
    s = rep(
        s,
        's.rate=rate;if(at8!=null)s.t=at8;else if(c[n].pair&&c[n].loop&&!o)s.t=this.now%c[n].d;else s.t+=dt*rate;',
        's.rate=rate;if(at8!=null)s.t=at8;else if(c[n].pair&&c[n].loop&&!o)s.t=this.now%c[n].d;else{s.t+=dt*rate;if(!c[n].loop&&!o&&fall<=.012&&c[n].d>.2&&s.t>=c[n].d)s.t%=c[n].d}',
        'Crowd58.pose loop non-looping idle58 clips',
    )

    s = rep(
        s,
        'if(c[n].pair){P8[0]*=.25;P8[2]*=.25}else if(!c[n].loop&&fall<=.012){P8[0]*=.5;P8[2]*=.5}\n'
        '  if(O&&fall<=.012){const f=s.yaw??e.heading,Y=(dirn??f)-f;turn58(Q8,UP58,ax58(1,0,0,(O.spine+O.spineLo)*Math.cos(Y)*.6));turn58(Q8,UP58,ax58(0,1,0,O.twist*.6));turn58(Q8,HD58,ax58(1,0,0,O.head*.5))}',
        'if(c[n].pair){P8[0]*=.5;P8[2]*=.5}else if(!c[n].loop&&fall<=.012){P8[0]*=.5;P8[2]*=.5}\n'
        '  if(O&&fall<=.012){const f=s.yaw??e.heading,Y=(dirn??f)-f,cY=Math.cos(Y);turn58(Q8,UP58,ax58(1,0,0,(O.spine+O.spineLo)*cY*.6));turn58(Q8,UP58,ax58(0,1,0,O.twist*.6));turn58(Q8,HD58,ax58(1,0,0,O.head*cY*.5))}',
        'Crowd58.pose pair sway and O.head cos(Y)',
    )

    s = rep(
        s,
        'const seated=e.pose==="seated",busy=o||fall>.012||e.fight||e.fight58||e.idle58==="ground"||s.gs>.02||seated&&!e.wheel58||!!e.drive58||!!e.arm66;s.prop=null;',
        'const seated=e.pose==="seated",busy=o||fall>.012||e.fight||e.fight58||e.fighting69||e.idle58==="ground"||s.gs>.02||seated&&!e.wheel58||!!e.drive58||!!e.arm66;s.busy73=!!busy;s.prop=null;',
        'Crowd58.pose record busy73',
    )

    s = rep(
        s,
        'if(!L&&me&&me!==e&&s.h%4){const dx=me.x-e.x,dz=me.z-e.z',
        'if(!L&&me&&me!==e&&!e.fight&&!e.fight58&&!e.fighting69&&!e.life58&&!e.angry58&&e.mode!=="talk"&&s.h%4){const dx=me.x-e.x,dz=me.z-e.z',
        'Crowd58.pose suppress player glance during fights/arguments/chats',
    )

    s = rep(
        s,
        'if(s.stick&&/stick/.test(s.clip)){v=this.bone(D,o,12,J,0,-.08,.02,yaw,h);const g=v.y-(D[o+169]);this.at("stick",v.x,v.y,v.z,flat(),Math.max(.7,Math.min(1.25,g/.86)))}\n'
        '  if(s.carry==="pack"){v=this.bone(D,o,2,J,0,.06,0,yaw,h);this.at("pack",v.x,v.y,v.z,this.q,1,UMB58[(s.h>>3)%UMB58.length])}if(s.carry==="handbag"&&!s.prop){',
        'if(!s.busy73&&s.stick&&/stick/.test(s.clip)){v=this.bone(D,o,12,J,0,-.08,.02,yaw,h);const g=v.y-(D[o+169]);this.at("stick",v.x,v.y,v.z,flat(),Math.max(.7,Math.min(1.25,g/.86)))}\n'
        '  if(s.carry==="pack"){v=this.bone(D,o,2,J,0,.06,0,yaw,h);this.at("pack",v.x,v.y,v.z,this.q,1,UMB58[(s.h>>3)%UMB58.length])}if(!s.busy73&&s.carry==="handbag"&&!s.prop){',
        'Props58.put hide stick & handbag when busy',
    )

    # ------------------------------------------------------------------
    # 6. Crowd58.take:
    #    - Fix missing w.back check on fall/death yaw
    #    - Include e.fight58 & e.fighting69 in fast-turn branch (rate 20)
    #    - Brisker turn rate (5.5 rad/s) for arguing/scene/talk NPCs
    # ------------------------------------------------------------------
    s = rep(
        s,
        'let h=e.heading||0;if(e.pose==="flee")h+=Math.PI;if(!(s.cr>.3)&&(e.react&&(e.react.fall||e.fall)>.02||e.fall>.02&&e.react)){const w=e.react;h=(w.dir??h)+Math.PI+(w.fallTurn||0)}if(s.yaw==null)s.yaw=h;let dy=h-s.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));if(e.drive58)s.yaw=h;else if(e.fight||e.fall>.02){s.yaw+=dy*(1-Math.exp(-this.dt*(e.fight?20:14)));s.yr=0}else{const v=s.v||0,lim=v>2.2?6.5:v>.3?4.2:3.1,w=Math.max(-lim,Math.min(lim,dy*7.5));',
        'let h=e.heading||0;if(e.pose==="flee")h+=Math.PI;if(!(s.cr>.3)&&(e.react&&(e.react.fall||e.fall)>.02||e.fall>.02&&e.react)){const w=e.react;h=((w.back??1)>=0?(w.dir??h):(w.dir??h)+Math.PI)+Math.PI+(w.fallTurn||0)}if(s.yaw==null)s.yaw=h;let dy=h-s.yaw;dy=Math.atan2(Math.sin(dy),Math.cos(dy));const fgt=!!(e.fight||e.fight58||e.fighting69);if(e.drive58)s.yaw=h;else if(fgt||e.fall>.02){s.yaw+=dy*(1-Math.exp(-this.dt*(fgt?20:14)));s.yr=0}else{const v=s.v||0,lim=v>2.2?6.5:e.angry58||e.life58||e.mode==="talk"?5.5:v>.3?4.2:3.1,w=Math.max(-lim,Math.min(lim,dy*7.5));',
        'Crowd58.take w.back fall yaw + fight58/fighting69 fast-turn',
    )

    # ------------------------------------------------------------------
    # 7. Street58: go() obstacle sidestep + honest stuck check,
    #    s_chat / s_row continuous facing + visible wave/shove endings,
    #    s_brawl active range closing, symmetric circling, direct heading,
    #    synced strike hit timings, fightFx, and beaten facing,
    #    s_snatch remove road-edge warp.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'go(p,x,z8,v,dt,stop=.12){const dx=x-p.x,dz=z8-p.z,d=Math.hypot(dx,dz);if(d<stop){p.speedNow=0;return true}const st=Math.min(d,v*dt),nx=p.x+dx/d*st,nz=p.z+dz/d*st,Q8=this.G.peds;if(!Q8.bodyOK(nx,nz)||Q8.isRoad(nx,nz)&&!Q8.isRoad(p.x,p.z)){p.stuck58=(p.stuck58||0)+dt;if(p.stuck58>.8){p.stuck58=0;return true}return false}p.x=nx;p.z=nz;Q8.ground(p);const h=Math.atan2(dz,dx);let e=h-p.heading;e=Math.atan2(Math.sin(e),Math.cos(e));p.heading+=e*Math.min(1,dt*9);p.speedNow=p.gaitSpeed=v;p.pose',
        'go(p,x,z8,v,dt,stop=.12){const dx=x-p.x,dz=z8-p.z,d=Math.hypot(dx,dz);if(d<stop){p.speedNow=0;p.stuck58=0;return true}const st=Math.min(d,v*dt),ux=dx/d,uz=dz/d,Q8=this.G.peds,okPt=(X,Z)=>Q8.bodyOK(X,Z)&&(!Q8.isRoad(X,Z)||Q8.isRoad(p.x,p.z));let nx=p.x+ux*st,nz=p.z+uz*st,hx=ux,hz=uz;if(!okPt(nx,nz)){let ok=false;for(const ang of[.7,-.7,1.35,-1.35]){const c=Math.cos(ang),sn=Math.sin(ang),ex=ux*c-uz*sn,ez=ux*sn+uz*c;if(okPt(p.x+ex*st,p.z+ez*st)){nx=p.x+ex*st;nz=p.z+ez*st;hx=ex;hz=ez;ok=true;break}}if(!ok){p.stuck58=(p.stuck58||0)+dt;p.speedNow=0;if(p.stuck58>1.2){p.stuck58=0;return d<Math.max(stop*3,1.8)}return false}}else p.stuck58=0;p.x=nx;p.z=nz;Q8.ground(p);const h=Math.atan2(hz,hx);let e=h-p.heading;e=Math.atan2(Math.sin(e),Math.cos(e));p.heading+=e*Math.min(1,dt*9);p.speedNow=p.gaitSpeed=v;p.pose',
        'Street58.go sidestep and honest stuck threshold',
    )

    s = rep(
        s,
        'if(s.t>s.T-.1&&Math.random()<.5)this.once(a,"wave2")}',
        'this.face(a,b.x,b.z);this.face(b,a.x,a.z);if(c&&s.cAt)this.face(c,(a.x+b.x)/2,(a.z+b.z)/2);if(!s.waved&&s.t>s.T-1.8){s.waved=1;if(Math.random()<.5)this.once(a,"wave2")}}',
        'Street58.s_chat continuous facing & visible farewell wave',
    )

    s = rep(
        s,
        'if((s.say-=dt)<0){s.say=this.r(2.4,3.8);this.say(s.p[s.i++%2],"row")}\n'
        '  if(s.t>s.T-.4){const men=!a.look?.female&&!b.look?.female;if(men&&Math.random()<.42){s.k="brawl";s.t=0;s.T=60;s.bt=.8;s.at=1;s.hp=[4+Math.random()*3,4+Math.random()*3];a.idle58=b.idle58=null;a.fight58=b.fight58=true;return}\n'
        '   a.after58="walk_angry";b.after58=this.pick(["walk_sad","walk_angry",null]);if(Math.random()<.3)this.once(a,"pull_a")}}',
        'this.face(a,b.x,b.z);this.face(b,a.x,a.z);if((s.say-=dt)<0){s.say=this.r(2.4,3.8);this.say(s.p[s.i++%2],"row")}\n'
        '  if(!s.end73&&s.t>s.T-1.4){s.end73=1;const men=!a.look?.female&&!b.look?.female;if(men&&Math.random()<.42){s.k="brawl";s.t=0;s.T=60;s.bt=.6;s.at=1;s.hp=[4+Math.random()*3,4+Math.random()*3];a.idle58=b.idle58=null;a.act58=b.act58=null;a.fight58=b.fight58=true;return}\n'
        '   a.after58="walk_angry";b.after58=this.pick(["walk_sad","walk_angry",null]);if(Math.random()<.3)this.once(a,"pull_a")}}',
        'Street58.s_row continuous facing & visible shove ending',
    )

    s = rep(
        s,
        's_brawl(s,dt){const[a,b]=s.p;if(s.out!=null)return this.beaten(s,dt);if(!s.at){if(!this.meet(a,b,1.35,dt,2.6))return s.t>9&&this.end(s);s.at=1;this.crowd(s,5,5.5);this.say(a,"angry")}\n'
        '  // they circle, close in, trade blows\n'
        '  s.turn=(s.turn||this.r(-.3,.3));const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,w=dt*.42*Math.sign(s.turn),c=Math.cos(w),n=Math.sin(w);if(!s.mv)for(const p of s.p){const x=p.x-mx,z8=p.z-mz,X=mx+x*c-z8*n,Y=mz+x*n+z8*c;if(this.G.peds.bodyOK(X,Y)&&!this.G.peds.isRoad(X,Y)){p.x=X;p.z=Y}else s.turn*=-1;this.G.peds.ground(p)}\n'
        '  this.face(a,b.x,b.z);this.face(b,a.x,a.z);\n'
        '  if(s.hit){s.hit.t-=dt;if(s.hit.t<=0){const{q,i,kick,slip}=s.hit;s.hit=null;if(slip){this.play("swing",q,.4)}else{s.hp[i]-=kick?1.5:1;q.hit58={clip:this.pick(kick?["react_gut","react_hit"]:["react_face","react_hit","hit_react","react_face1"])};this.play(kick?"kick":"punch",q,.7);if(Math.random()<.4)this.say(q,"hit");if(s.cops86&&s.hp[i]<=0&&s.t<s.T-4)s.hp[i]=1.2;if(s.hp[i]<=0){s.out=i;s.ot=0;q.fight58=false;this.once(q,this.pick(["knock_down1","knock_down","falling_down"]));s.p[1-i].fight58=false;s.p[1-i].idle58="idle_hips";this.say(s.p[1-i],"row")}}}return}\n'
        '  if((s.bt-=dt)<=0){const i=Math.random()<.5?0:1,p=s.p[i],q=s.p[1-i],m=this.pick([["bx_jab",.42],["bx_cross",.52],["bx_lhook",.24],["bx_rupper",.3],["bx_shorthook",.4],["kick_straight",.66,1],["bx_jab",.42]]);p.atk=m[0];p.atkId=(p.atkId||0)+1;p.atkStart=0;const slip=Math.random()<.24;if(slip){q.dodgeId=(q.dodgeId||0)+1;q.dodgeClip="dodge_"+this.pick(["a","b"])}s.hit={q,i:1-i,kick:!!m[2],slip,t:m[1]};s.bt=this.r(1.15,2.1)}}\n'
        ' beaten(s,dt){const l=s.p[s.out],w=s.p[1-s.out];',
        's_brawl(s,dt){const[a,b]=s.p;if(s.out!=null)return this.beaten(s,dt);if(!s.at){if(!this.meet(a,b,1.28,dt,2.6))return s.t>9&&this.end(s);s.at=1;this.crowd(s,5,5.5);this.say(a,"angry")}\n'
        '  // maintain fighting distance, circle symmetrically without drifting, and lock facing directly\n'
        '  const dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz)||1e-4,Q8=this.G.peds;\n'
        '  if(dist>1.75){this.go(a,b.x-dx/dist*1.2,b.z-dz/dist*1.2,2.4,dt,.25);this.go(b,a.x+dx/dist*1.2,a.z+dz/dist*1.2,2.4,dt,.25);this.face(a,b.x,b.z);this.face(b,a.x,a.z);return}\n'
        '  s.turn=(s.turn||this.r(-.3,.3));const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,tgt=Math.max(1.05,Math.min(1.42,dist+(1.26-dist)*Math.min(1,dt*4))),rad=tgt*.5,ang=Math.atan2(dz,dx)+dt*.38*Math.sign(s.turn),ca=Math.cos(ang)*rad,sa=Math.sin(ang)*rad;\n'
        '  const Xa=mx-ca,Za=mz-sa,Xb=mx+ca,Zb=mz+sa,okA=Q8.bodyOK(Xa,Za)&&!Q8.isRoad(Xa,Za),okB=Q8.bodyOK(Xb,Zb)&&!Q8.isRoad(Xb,Zb);\n'
        '  if(okA&&okB){a.x=Xa;a.z=Za;b.x=Xb;b.z=Zb;Q8.ground(a);Q8.ground(b)}else s.turn*=-1;\n'
        '  const fa=Math.atan2(b.z-a.z,b.x-a.x),fb=fa+Math.PI,turnK=1-Math.exp(-dt*16);\n'
        '  a.heading+=Math.atan2(Math.sin(fa-a.heading),Math.cos(fa-a.heading))*turnK;\n'
        '  b.heading+=Math.atan2(Math.sin(fb-b.heading),Math.cos(fb-b.heading))*turnK;\n'
        '  this.face(a,b.x,b.z);this.face(b,a.x,a.z);\n'
        '  if(s.hit){s.hit.t-=dt;if(s.hit.t<=0){const{q,i,kick,slip}=s.hit;s.hit=null;if(slip){this.play("swing",q,.4)}else{s.hp[i]-=kick?1.5:1;q.hit58={clip:this.pick(kick?["react_gut","react_hit"]:["react_face","react_hit","hit_react","react_face1"])};this.play(kick?"kick":"punch",q,.7);this.G.fightFx?.hit?.(q.x,(q.y||0)+1.35,q.z,kick?1.1:.8);if(Math.random()<.4)this.say(q,"hit");if(s.cops86&&s.hp[i]<=0&&s.t<s.T-4)s.hp[i]=1.2;if(s.hp[i]<=0){s.out=i;s.ot=0;q.fight58=false;this.once(q,this.pick(["knock_down1","knock_down","falling_down"]));s.p[1-i].fight58=false;s.p[1-i].idle58="idle_hips";this.say(s.p[1-i],"row")}}}return}\n'
        '  if((s.bt-=dt)<=0){const i=Math.random()<.5?0:1,p=s.p[i],q=s.p[1-i],m=this.pick([["bx_jab",.48],["bx_cross",.60],["bx_lhook",.34],["bx_rupper",.58],["bx_shorthook",.44],["kick_straight",.72,1],["bx_jab",.48]]);p.atk=m[0];p.atkId=(p.atkId||0)+1;p.atkStart=0;const slip=Math.random()<.24;if(slip){q.dodgeId=(q.dodgeId||0)+1;q.dodgeClip="dodge_"+this.pick(["a","b"])}s.hit={q,i:1-i,kick:!!m[2],slip,t:m[1]};s.bt=this.r(1.15,2.1)}}\n'
        ' beaten(s,dt){const l=s.p[s.out],w=s.p[1-s.out];this.face(w,l.x,l.z);',
        'Street58.s_brawl range closing, symmetric circling, direct facing, synced hits',
    )

    s = rep(
        s,
        'this.G.peds.reattach(b);if(b.mode!=="walk")b.mode="walk";b.h=a.h;b.s=Math.max(0,a.s-5);b.sideSign=a.sideSign}',
        'this.G.peds.reattach(b);if(b.mode!=="walk")b.mode="walk";b.heading=Math.atan2(a.z-b.z,a.x-b.x)}',
        'Street58.s_snatch remove victim warp',
    )

    # ------------------------------------------------------------------
    # 8. Fun86.s_ruck: pass at:0 when escalating to brawl so pairs close
    #    range properly instead of punching air from 2-4.6m apart.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'const a=s.p[i],b=s.p[i+1],q={k:"brawl",p:[a,b],t:0,T:75,hp:[5+Math.random()*4,5+Math.random()*4],bt:.3+Math.random()*.5,at:1,ruck:1};',
        'const a=s.p[i],b=s.p[i+1],q={k:"brawl",p:[a,b],t:0,T:75,hp:[5+Math.random()*4,5+Math.random()*4],bt:.3+Math.random()*.5,at:0,ruck:1};',
        'Fun86.s_ruck close distance on brawl escalation',
    )

    # ------------------------------------------------------------------
    # 9. Life86: walk() sidestep + honest stuck check, n_foot carry58,
    #    drop() clean street58 scene teardown (s_rage car leak), s_break S.end(s).
    # ------------------------------------------------------------------
    s = rep(
        s,
        'for(const a of[.7,-.7,1.3,-1.3,1.9,-1.9]){const c=Math.cos(a),s=Math.sin(a),ex=ux*c-uz*s,ez=ux*s+uz*c;if(Q.bodyOK(p.x+ex*.4,p.z+ez*.4)){nx=p.x+ex*st;nz=p.z+ez*st;hx=ex;hz=ez;ok=true;break}}p.stuck86=(p.stuck86||0)+dt*(ok?.4:1);if(!ok||p.stuck86>3){p.speedNow=0;return p.stuck86>3}}',
        'for(const a of[.6,-.6,1.2,-1.2,1.8,-1.8,2.4,-2.4]){const c=Math.cos(a),s=Math.sin(a),ex=ux*c-uz*s,ez=ux*s+uz*c;if(Q.bodyOK(p.x+ex*.4,p.z+ez*.4)){nx=p.x+ex*st;nz=p.z+ez*st;hx=ex;hz=ez;ok=true;break}}p.stuck86=(p.stuck86||0)+dt*(ok?.35:1);if(!ok||p.stuck86>3){p.speedNow=0;if(p.stuck86>3){p.stuck86=0;return d<Math.max(stop*3,2.5)}return false}}',
        'Life86.walk sidestep and honest stuck threshold',
    )

    s = rep(
        s,
        't.goal={kind:"beat",x:me.x*2-t.x,z:me.z*2-t.z};if(PPL58.st.get(t))PPL58.st.get(t).carry="handbag";return j}',
        't.goal={kind:"beat",x:me.x*2-t.x,z:me.z*2-t.z};t.carry58="handbag";if(PPL58.st.get(t))PPL58.st.get(t).carry="handbag";return j}',
        'Life86.n_foot set carry58 handbag',
    )

    s = rep(
        s,
        'drop(j){if(j.done)return;j.done=true;const cop=j.c.find(c=>c&&c.kind==="police"&&!this.bad(c)),n=j.p.length;',
        'drop(j){if(j.done)return;j.done=true;if(j.s&&!j.s.done)this.G.street58?.end?.(j.s);const cop=j.c.find(c=>c&&c.kind==="police"&&!this.bad(c)),n=j.p.length;',
        'Life86.drop clean s_rage street58 scene before freeing cars',
    )

    s = rep(
        s,
        'for(const s of L){const P=s.p.slice(),w=(s.w||[]).slice();s.done=true;for(const p of w)if(p.life58===s)S.let(p,"walk_quick",25);for(const p of P){if(p.gone||p.dead)continue;if(!slow&&Math.random()<.6){slow=p;p.fight58=false;p.act58=null;p.hit58=null;S.hold(p,j,"hands_up",j.off[0])}else this.flee(p,u,9)}}',
        'for(const s of L){const P=s.p.slice(),w=(s.w||[]).slice();S.end(s);for(const p of w)if(!p.gone&&!p.dead){p.walk58="walk_quick";p.walkT58=(p.t||0)+25;(S.walks||=new Set).add(p)}for(const p of P){if(p.gone||p.dead)continue;if(!slow&&Math.random()<.6){slow=p;p.fight58=false;p.act58=null;p.hit58=null;S.hold(p,j,"hands_up",j.off[0])}else this.flee(p,u,9)}}',
        'Life86.s_break call S.end(s) cleanly',
    )

    # ------------------------------------------------------------------
    # 10. Panic88.scrap: sync hit reaction + punch SFX delay (0.38s)
    #     instead of frame-0 recoil, and re-close distance if drifted.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'else{L.face(p,q);L.face(q,p);if((k.h=(k.h??.4)-dt)<0){k.h=this.r(.75,1.3);const[a,b]=Math.random()<.5?[p,q]:[q,p];a.atk=this.pick(["bx_cross","bx_jab","bx_rupper","kick_straight","bx_lhook"]);a.atkId=(a.atkId||0)+1;b.hit58={clip:this.pick(["react_face","react_hit","react_gut"])};G8.audio?.play?.("punch",b.x,(b.y||0)+1.4,b.z,.5)}}',
        'else{if(e>1.75){L.walk(p,q.x,q.z,2.4,dt,1.15)}L.face(p,q);L.face(q,p);const fa=Math.atan2(q.z-p.z,q.x-p.x);p.heading=fa;q.heading=fa+Math.PI;'
        'if(k.pend){k.pend.t-=dt;if(k.pend.t<=0){const b=k.pend.b;k.pend=null;if(b&&!b.dead&&!b.gone){b.hit58={clip:this.pick(["react_face","react_hit","react_gut"])};G8.audio?.play?.("punch",b.x,(b.y||0)+1.4,b.z,.5)}}}'
        'else if((k.h=(k.h??.4)-dt)<0){k.h=this.r(.95,1.5);const[a,b]=Math.random()<.5?[p,q]:[q,p],mv=this.pick([["bx_cross",.56],["bx_jab",.44],["bx_rupper",.54],["kick_straight",.68],["bx_lhook",.32]]);a.atk=mv[0];a.atkId=(a.atkId||0)+1;k.pend={b,t:mv[1]}}}',
        'Panic88.scrap delayed hit recoil, range closing, direct facing',
    )

    # ------------------------------------------------------------------
    # 11. Folk59: tripping fleeing NPCs tumble forward (+PI), not back
    #     into the zombie behind them.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(!first&&d<5.5&&p.reactPose==="flee"&&!(p.fallT>0)&&!p.trip59&&Math.random()<.075){p.trip59=1;G.peds.hurt(p,p.heading,"down",2,{by:"dead",how:"tripped"});continue}',
        'if(!first&&d<5.5&&p.reactPose==="flee"&&!(p.fallT>0)&&!p.trip59&&Math.random()<.075){p.trip59=1;G.peds.hurt(p,p.heading+Math.PI,"down",2,{by:"dead",how:"tripped"});continue}',
        'Folk59 trip forward instead of backward into zombie',
    )

    # ------------------------------------------------------------------
    # 12. Pedestrians separation / keepOffRoad / kerbLeft: exempt
    #     fight58 and life58; fix step58 vs hut() 50-90m walk stutter.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'if(d.impact||f.impact||d.fight||f.fight||d.carried||f.carried||d.dead||f.dead||d.pose==="seated"||f.pose==="seated"||Math.abs(d.y-f.y)>1.2)continue;',
        'if(d.impact||f.impact||d.fight||f.fight||d.fight58||f.fight58||d.life58||f.life58||d.carried||f.carried||d.dead||f.dead||d.pose==="seated"||f.pose==="seated"||Math.abs(d.y-f.y)>1.2)continue;',
        'Pedestrians separation exempt fight58/life58',
    )

    s = rep(
        s,
        'reactT>0||d.corner||(d.mode==="walk"||d.mode==="talk"||d.mode==="scene"||d.mode==="park"||d.mode==="queue")&&d.pose!=="seated"&&this.keepOffRoad(d,t)&&this.ground(d)}for(let h=0;h<this.list.length;h++){let d=this.list[h];if(d.kerbLeft>0&&(h&3)!==c)if((d.mode==="walk"||d.mode==="talk"||d.mode==="scene"||d.mode==="park"||d.mode==="queue")&&d.pose!=="seated"&&!d.corner&&!d.impact&&!d.fight&&!d.reactT){',
        'reactT>0||d.corner||d.fight58||d.life58||(d.mode==="walk"||d.mode==="talk"||d.mode==="scene"||d.mode==="park"||d.mode==="queue")&&d.pose!=="seated"&&this.keepOffRoad(d,t)&&this.ground(d)}for(let h=0;h<this.list.length;h++){let d=this.list[h];if(d.kerbLeft>0&&(h&3)!==c)if((d.mode==="walk"||d.mode==="talk"||d.mode==="scene"||d.mode==="park"||d.mode==="queue")&&d.pose!=="seated"&&!d.corner&&!d.impact&&!d.fight&&!d.fight58&&!d.life58&&!d.reactT){',
        'Pedestrians keepOffRoad/kerbLeft exempt fight58/life58',
    )

    s = rep(
        s,
        'function step58(T,h,dt,a){const f=T.focus,x=h.x-f.x,z=h.z-f.z,d=x*x+z*z,n=d<2500?1:d<8100?2:4;h.sk58=(h.sk58||0)+dt;if((h.sn58=(h.sn58||0)+1)<n&&h.sk58<.12)return;const q=h.sk58;h.sk58=h.sn58=0;T.walk(h,Math.min(.2,q),a)}',
        'function step58(T,h,dt,a){const f=T.focus,x=h.x-f.x,z=h.z-f.z,d=x*x+z*z,n=d<2500?1:d<8100?2:4;h.sk58=(h.sk58||0)+dt;if((h.sn58=(h.sn58||0)+1)<n&&h.sk58<.12){h.skip58=true;return}const q=h.sk58;h.sk58=h.sn58=0;h.skip58=false;T.walk(h,Math.min(.2,q),a)}',
        'step58 mark skipped frame',
    )

    s = rep(
        s,
        'function hut(o14,t){if(o14.mode==="chase"){o14.gaitPhase=o14.gaitSpeed=void 0;return}',
        'function hut(o14,t){if(o14.skip58){o14.skip58=false;return}if(o14.mode==="chase"){o14.gaitPhase=o14.gaitSpeed=void 0;return}',
        'hut preserve gaitSpeed on step58 skipped frames',
    )

    # ------------------------------------------------------------------
    # 13. RH (Player Brawl): unlock Crowd58 civilian dodges, clear
    #     act58/life58 on provoke/engage, add bodyOK + vehicle check in
    #     RH.fighter so fighters don't walk through cars/walls.
    # ------------------------------------------------------------------
    s = rep(
        s,
        '||!i.people?.rigs?.active?.has(t.id)||Math.random()>((t.hp??100)>60?.28:.16))return false;',
        '||!(i.people?.rigs?.active?.has(t.id)||PPL58?.st?.has(t))||Math.random()>((t.hp??100)>60?.28:.16))return false;',
        'RH.tryDodge enable dodges for Crowd58 NPCs',
    )

    s = rep(
        s,
        't.mode="fight",t.goal=null,t.corner=null,t.stopIdx=null,this.fighters.add(t)',
        't.mode="fight",t.goal=null,t.corner=null,t.stopIdx=null,t.act58=null,t.idle58=null,t.fight58=false,t.angry58=false,t.life58=null,this.fighters.add(t)',
        'RH.provoke clear street58 flags',
    )

    s = rep(
        s,
        'engage(t){!t||t.dead||this.fighters.has(t)||(t.fight={cool:.5+Math.random()*.6,state:"idle",wt:0,strafe:Math.random()<.5?1:-1,give:0},this.fighters.add(t)',
        'engage(t){!t||t.dead||this.fighters.has(t)||(t.fight={cool:.5+Math.random()*.6,state:"idle",wt:0,strafe:Math.random()<.5?1:-1,give:0},t.act58=null,t.idle58=null,t.fight58=false,t.angry58=false,t.life58=null,this.fighters.add(t)',
        'RH.engage clear street58 flags',
    )

    s = rep(
        s,
        '}else if(!i.tiles.insideBuilding(b,y)){t.x=b,t.z=y;let w=i.tiles.ground(t.x,t.z,t.y+.6);w!=null&&(t.y=w)}',
        '}else if((!i.peds?.bodyOK||i.peds.bodyOK(b,y))&&!i.tiles.insideBuilding(b,y)&&!(i.traffic?.spatial&&(()=>{const cx=Math.floor(b/16),cz=Math.floor(y/16);for(let ox=-1;ox<=1;ox++)for(let oz=-1;oz<=1;oz++){const cell=i.traffic.spatial.get((cx+ox)*65536+(cz+oz));if(!cell)continue;for(let k=0;k<cell.length;k++){const c=cell[k];if(!c||c.hidden||c.dead||!c.def)continue;const dx=b-c.x,dz=y-c.z,r=(c.def.L||4)*.5+.5;if(dx*dx+dz*dz>r*r)continue;const ch=Math.cos(c.heading||0),sh=Math.sin(c.heading||0),fx=dx*ch+dz*sh,fz=dz*ch-dx*sh;if(Math.abs(fx)<(c.def.L||4)*.5+.26&&Math.abs(fz)<(c.def.W||1.9)*.5+.26)return true}}return false})())){t.x=b,t.z=y;let w=i.tiles.ground(t.x,t.z,t.y+.6);w!=null&&(t.y=w)}',
        'RH.fighter enforce bodyOK and vehicle collision outside',
    )

    # ------------------------------------------------------------------
    # 14. Night67: fix nonexistent dance_04/clap clips and attach spawned
    #     club/meet NPCs to nearest walkable road edge instead of h:3,s:1.
    # ------------------------------------------------------------------
    s = rep(
        s,
        "const clips=['idle_text','idle_fold','dance_04','idle_call','idle_drink','clap','idle_look','idle_hips','idle_text','idle'];",
        "const clips=['idle_text','idle_fold','dance','idle_call','idle_drink','wave2','idle_look','idle_hips','dance2','idle'];",
        'Night67 valid crowd58 clips',
    )

    s = rep(
        s,
        "const p={id:'n67-'+(++this.n),x,y,z,heading:h,look,speed:0,speedNow:0,mode:'scene',sceneT:1e6,scenePose:'idle',idle58:clip,sceneX:x+Math.cos(h)*4,sceneZ:z+Math.sin(h)*4,t:0,phase:this.n%6,alpha:1,visible:true,h:3,s:1,sideSign:1,lane:0,hp:100,night67:true,...o};",
        "const nr=g.net?.nearest?.(x,z,60,e=>g.net.walkable(e));const p={id:'n67-'+(++this.n),x,y,z,heading:h,look,speed:0,speedNow:0,mode:'scene',sceneT:1e6,scenePose:'idle',idle58:clip,sceneX:x+Math.cos(h)*4,sceneZ:z+Math.sin(h)*4,t:0,phase:this.n%6,alpha:1,visible:true,h:nr?nr.e*2:3,s:nr?nr.s:1,sideSign:1,lane:0,hp:100,night67:true,...o};",
        'Night67 attach to nearest road edge',
    )

    # ------------------------------------------------------------------
    # 15. Gang house resident(): hold hands-up facing player for 1.8s
    #     instead of overwriting on the very next frame.
    # ------------------------------------------------------------------
    s = rep(
        s,
        'e.heading=Math.atan2(e.z-l.z,e.x-l.x),e.speedNow=0,e.pose=e.onPhone?"phone":"shelter",n&&i<4&&r.time-(e.said||0)>7&&(e.said=r.time,this.say(e,"resident"),e.heading=Math.atan2(l.z-e.z,l.x-e.x),e.pose="hands")',
        'e.speedNow=0,n&&i<4&&r.time-(e.said||0)>7&&(e.said=r.time,this.say(e,"resident")),(r.time-(e.said||-99)<1.8?(e.heading=Math.atan2(l.z-e.z,l.x-e.x),e.pose="hands"):(e.heading=Math.atan2(e.z-l.z,e.x-l.x),e.pose=e.onPhone?"phone":"shelter"))',
        'Gang house resident hold hands-up reaction',
    )

    return s

if __name__ == '__main__':
    src = Path(sys.argv[1]).read_text()
    out = apply_npc_patches(src)
    Path(sys.argv[2]).write_text(out)
    print(f"NPC patches applied cleanly: {len(src)} -> {len(out)} bytes (+{len(out)-len(src)})")
