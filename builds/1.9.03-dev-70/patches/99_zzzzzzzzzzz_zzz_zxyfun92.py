# dev-69: racing that is more fun: perfect starts, style points, kart power-ups, boost pads and drift boosts
before(A,'function podium74(racing,t){',src('fun92.js')+'\n')
rep(A,'this.dr62?.update(t,s),s.state==="countdown"','this.dr62?.update(t,s),(this.fun92?.s===s?this.fun92:(this.fun92?.clear(),this.fun92=new Fun92(this,s))).update(t),s.state==="countdown"')
rep(A,'this.dr62?.clear(),this.dr62=null','this.dr62?.clear(),this.dr62=null,this.fun92?.clear(),this.fun92=null')
rep(A,'e.input.consume("nitro")&&!s.kart&&!i.mx&&','e.input.consume("nitro")&&(s.kart?(this.fun92?.use(),false):true)&&!i.mx&&')
rep(A,'controls74(this,s,h,a);','controls74(this,s,h,a);s.thr92=h.throttle;')
rep(A,'c=pot67(e,a,c);','c=pot67(e,a,c);e.style92=this.fun92?.cash()||0;e.score92=this.fun92?.score||0;c+=e.style92;')
rep(A,'items.push(Math.round((s.speed||0)*2.23694)+" mph peak")','items.push(Math.round((s.speed||0)*2.23694)+" mph peak");if(r.score92)items.push("Style "+r.score92.toLocaleString("en-GB")+(r.style92?": +\\u00a3"+r.style92.toLocaleString("en-GB"):""))')
rep(A,'this.props?.place(B,this._m)','(B.spin92&&spinM92(this._m,B.spin92),this.props?.place(B,this._m))')
F['hud.css']+=src('fun92.css')
# "Race again" on a kart or motocross track started into the parked rivals of the race before
rep(A,'e.input.pressed.delete("nitro"),i.boost=0;let n=aK(','e.input.pressed.delete("nitro"),i.boost=0;if(t.kart||t.mx)for(const o of[...e.traffic.retiring?.keys()||[]])o.racer&&!o.player&&e.traffic.remove(o);let n=aK(')
# the start lights of the kart tracks hid the middle letters of START · FINISH: the words go left and right of them
rep(A,r'E.fillText("START \xB7 FINISH",T/2,k/2+2)}),M=','E.fillText("START",T*.24,k/2+2),E.fillText("FINISH",T*.76,k/2+2)}),M=')
rep(A,'S&&n.mxFx?.event(t,S),','S&&(n.mxFx?.event(t,S),mxLand92(n,t,S)),')
rep(A,'e.state==="racing"&&this.player(t);this.bots(t)','e.state==="racing"&&(this.player(t),this.race===e&&e.state==="racing"&&drone92(this,t));this.bots(t)')
rep(A,'.toFixed(2)}`:"";this.pop(n?`${n} \\xB7 ${N7(t.t)}`:`GATE ${t.passed.length}/${t.total} \\xB7 ${N7(t.t)}${l}`),this.look()}','.toFixed(2)}`:"";this.pop(n?`${n} \\xB7 ${N7(t.t)}`:`GATE ${t.passed.length}/${t.total} \\xB7 ${N7(t.t)}${l}`),gate92(this,i),this.look()}')
rep(A,'n===3?Math.round(t.C.prize*.2):0;a&&(s.cash','n===3?Math.round(t.C.prize*.2):0;const b92=dcash92(t);a+=b92;a&&(s.cash')
rep(A,'<span>${a?"\\xA3"+a.toLocaleString():"No prize this time"}</span>','<span>${a?"\\xA3"+a.toLocaleString():"No prize this time"}${b92?` <small>(style \\xA3${b92.toLocaleString()})</small>`:""}</span>')
rep(A,'let s=this.G;for(let n of e.gates)n.dispose(s.scene);','let s=this.G;e.ringm92&&(s.scene.remove(e.ringm92),e.ringm92.dispose?.());for(let n of e.gates)n.dispose(s.scene);')
# Every floating label in the game shares one small shape. Ending a drone race (and closing a few rooms) threw that shape away: from then on every
# picture that showed a label was refused by the graphics chip and the screen froze. The shared shape can no longer be thrown away.
rep(A,'if(super(),this.isSprite=true,this.type="Sprite",Wy===void 0){Wy=new Zt;','if(super(),this.isSprite=true,this.type="Sprite",Wy===void 0){Wy=new Zt;Wy.dispose=()=>{};')
# gates that read better against a bright sky
rep(A,'let c=new at(new Ds(n,.1,8,64),a.far);c.position.z=l','let c=new at(new Ds(n,.15,8,64),a.far);c.position.z=l*.8')
# A treetop that comes between the camera and the bike or car melts away instead of filling the screen with leaves
rep(A,'t.maskNode=E.greaterThan(.35),t.maskShadowNode','t.maskNode=E.greaterThan(.35).and(K(near92,near92.add(1.6),m).greaterThan($c(qr.xy).mul(.96).add(.02))),t.maskShadowNode')
rep(A,'t.maskNode=i$(u).greaterThan(.5).and(f.greaterThan(.35)),','t.maskNode=i$(u).greaterThan(.5).and(f.greaterThan(.35)).and(K(near92,near92.add(1.6),u).greaterThan($c(qr.xy).mul(.96).add(.02))),')
rep(A,'var Ib=Bt(1e5),Cdt=','var near92=Bt(.25),Ib=Bt(1e5),Cdt=')
rep(A,'return et.placeSun=(Et,Ct,Yt)=>{D.position.copy(B.position);','return et.placeSun=(Et,Ct,Yt)=>{D.position.copy(B.position);{const b=et.brothers,v=b?.me&&b.vehicleOf?.(b.me);near92.value=v?Math.min(8,Math.max(.25,Math.hypot(B.position.x-v.x,B.position.y-v.y,B.position.z-v.z)-1)):.25}')
# a switch for the kart power-ups in the settings
rep(A,'raceLine:["Racing line","Full (all the way round)","Corners (braking and turns)","Off"],','raceLine:["Racing line","Full (all the way round)","Corners (braking and turns)","Off"],kartItems:["Kart power-ups","On","Off"],')
rep(A,'this.hud.G.raceLine=/^Off/','this.hud.G.kartItems92=this.settings.kartItems!=="Off",this.hud.G.raceLine=/^Off/')
# narrow streets: the second car of each row starts a car's length back, so that mirrors do not touch
rep(A,'let a=6+Math.floor(n/2)*8,r=t?((e-Math.round(a/4))%s+s)%s','let a=6+Math.floor(n/2)*8+(n%2&&o14[((e|0)%s+s)%s][3]<2.6?4:0),r=t?((e-Math.round(a/4))%s+s)%s')
# the same for the races with fixed starting places
rep(A,'let s=this.G,i=this.find(t),n=s.brothers,a=n.me;if(!i)return;','let s=this.G,i=stag92(this.find(t),this),n=s.brothers,a=n.me;if(!i)return;')
rep(A,'start(t){let e=this.G,s=e.brothers.me,i=e.brothers.vehicleOf(s);if(!i)return;if(QM(e),','start(t){stag92(t,this);let e=this.G,s=e.brothers.me,i=e.brothers.vehicleOf(s);if(!i)return;if(QM(e),')
