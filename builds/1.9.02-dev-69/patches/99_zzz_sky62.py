# 1.8.95: when the clock jumps (sleeping, a race or a game at another hour) the sky picture and its light on the buildings are
# made again at once; before, day light could stay on a night street for 8 s, or for a whole race.
before(A,'function n1t(o14){','''// true two frames after the clock has jumped (by then sun, moon and colours have followed)
function jump62(o14,s){const h=o14.world?.hours?.();if(!Number.isFinite(h))return false;const o=s.h;s.h=h;if(o!==undefined){const d=Math.abs(h-o);if(Math.min(d,24-d)>.3)s.n=3}return s.n>0&&--s.n===0}
''')
rep(A,'},update(w,M=false){if(m>=0){y.step();return}if(u-=w,!(u>0&&!M)){if(!M&&s.environment&&o14.racing?.race?.state==="racing"){u=2;return}',
      '},update(w,M=false){const j62=jump62(o14,js62);if(j62){u=0;m=-1}if(m>=0){y.step();return}if(u-=w,!(u>0&&!M)){if(!j62&&!M&&s.environment&&o14.racing?.race?.state==="racing"){u=2;return}')
rep(A,'let c=new Bw(e),h=t,','let js62={},c=new Bw(e),h=t,')
rep(A,'let q62=0;','let q62=0;const js62={};')
rep(A,'s.updateMatrixWorld(true),u||!r){for(let p=0;p<6;p++)h(p);r=true;return}','s.updateMatrixWorld(true),jump62(o14,js62)&&(q62&&(q62=0,part62(false)),u=true),u||!r){for(let p=0;p<6;p++)h(p);r=true;return}')
# ... and the sky's colours, otherwise worked out twice a second, follow the jump in the same frame
rep(A,'this._skyT=(this._skyT??0)-t','Math.abs(this.s.t-(this._t62??this.s.t))>1e3&&(this._skyT=0),this._t62=this.s.t,this._skyT=(this._skyT??0)-t')
