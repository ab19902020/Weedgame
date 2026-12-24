# Doors and windows clear of the ground: where the garden or the pavement rises along a wall, a door stands on it, a low window
# moves up with it, and one there is no room for is left out. (Each opening is found as a rectangle on its own wall; the wall's
# corners are shared, so the pieces are read through the corner list.)
W='worker.js'
# 1. where an opening is cut: the ground right at the wall sets how low it may start, and the hole, frame and door all follow
rep(W,'''   if(hw<.22||hi-lo<.55||lo<first||!entry&&G57''','''   if(emit.g57&&j<3&&(bay||j<1||top57>lo-3.5)){let g99=-99;for(let q=0;q<4;q++)for(const d of entry?[0,.2,.45]:[0,.12]){const p=point(l+(r-l)*q/3,0,d),y=at57(emit.g57,p[0],p[2]);if(y!=null)g99=Math.max(g99,y-base)}
    if(entry){const up=g99+.02-lo;if(up>0&&up<1.5){const H=Math.min(end-(hi+up>end-.12?.05:.12),hi+up);if(H-lo-up>1.45){lo+=up;hi=H}}if(g99>lo+.6){rect(a,b,first,end);continue}}
    else if(g99>lo-.1){lo=g99+.12;if(hi-lo<.8||!show&&!bay){rect(a,b,first,end);continue}}}
   if(hw<.22||hi-lo<.55||lo<first||!entry&&G57''')
rep(W,'function Kr(t,e,n,o,s,a,r,i,l){','function Kr(t,e,n,o,s,a,r,i,l,g99){')
rep(W,'Kr(i,so,tt,gt,Mt,S0,[S0,z0,m0],Ut,J0)','Kr(i,so,tt,gt,Mt,S0,[S0,z0,m0],Ut,J0,o)')
rep(W,'p=n+2.62,y=h(c-u,0)','p=n+2.62+(()=>{let m=0;for(const q of[-.5,0,.5])for(const d of[0,.2,.45]){const k=h(c+q,d),y=g99?at57(g99,k[0],k[1]):null;if(y!=null)m=Math.max(m,y-n+.005)}return m<1.5&&2.62+m<s-.2?m:0})(),y=h(c-u,0)')
# 2. whatever is still low when the tile is done
# a building whose ground floor is mostly in the hillside has its door on the floor above, at the level of the street there
rep(W,' for(let j=-down57;j<floors;j++){',''' let jd99=0;if(emit.g57&&!bay&&door>=0){let m=-99;for(const u of[-.4,0,.4])for(const d of[0,.45]){const p=point(door+u,0,d),y=at57(emit.g57,p[0],p[2]);if(y!=null)m=Math.max(m,y-base)}if(m+1.52>floor)jd99=Math.ceil((m+1.52-floor)/floor);if(jd99>=floors)jd99=99}
 for(let j=-down57;j<floors;j++){''')
rep(W,'const doorHere=j===0&&door','const doorHere=j===jd99&&door')
rep(W,'lo=entry?.015:','lo=entry?j*floor+.015:')
rep(W,'wall67(emit67(t),ot[0],ot[1],ut[0],ut[1],','wall67((()=>{const e=emit67(t);e.g57=g99;return e})(),ot[0],ot[1],ut[0],ut[1],')
# a few outlines carry no real height: give them one
rep(W,'if(h58>Mt){Mt=h58;ft[2]=h58;ho=tt+Mt}}','if(h58>Mt){Mt=h58;ft[2]=h58;ho=tt+Mt}}\nif(Mt<1.7){Mt=Rt===10?9:Rt===6||Rt===7?4.2:2.7;ft[2]=Mt;ho=tt+Mt}')
