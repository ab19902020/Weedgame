# (dev-57) buildings level with their own pavement, nothing overhanging below head height
W='worker.js'
before(W,'function door54(',src('seat56.js')+'\n')
# the floor follows the ground at the door
rep(W,'let J0=Hn({cls:Rt,','''if(!dt&&x0>=0&&qt&&qt.length>2){const W5=lo(qt,x0),G5=W5&&seat57(qt,W5,F0,Rt,Ut,Mt,S0,o);if(G5){D0=G5.u;tt=G5.y;gt=Math.min(gt,G5.low,tt-.55);ho=tt+Mt;t.base62[et]=tt-x}}
let J0=Hn({cls:Rt,''')
# a shop's ground floor is tall enough for a door, a sign over it and headroom
rep(W,'S0=eo?Math.max(3.4,Math.min(9.2,Mt)):Math.max(2.4,Math.min(5,Mt/Math.max(1,Vt||1)))','S0=eo?Math.max(3.4,Math.min(9.2,Mt)):Math.max(F0&&!dt?Math.min(3.35,Math.max(2.4,Mt)):2.4,Math.min(5,Mt/Math.max(1,Vt||1)))')
# walls know the ground in front of them
rep(W,'{const e54=emit67(i);if(!n&&_t===x0&&Zt===0)','{const e54=emit67(i);e54.g57=o;if(!n&&_t===x0&&Zt===0)')
rep(W,''' let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))
 let first=bottom
 for(let j=0;j<floors;j++){''',''' let floors=Math.max(1,Math.min(48,Math.floor((height+.28)/floor)))
 let first=bottom,G57=null,down57=0
 if(emit.g57&&!bay){const N=Math.min(24,Math.max(2,Math.ceil(len/2)));G57=[];let lo57=1e9;for(let k=0;k<=N;k++){const q=point(len*k/N,0,.45),y=at57(emit.g57,q[0],q[2]);G57.push(y==null?-9:y-base);if(y!=null)lo57=Math.min(lo57,y-base)}
  if(lo57<-2.35&&bottom<lo57)down57=Math.min(3,Math.floor((-lo57+.35)/floor))}
 const over57=(a,b)=>{let m=-99,N=G57.length-1;for(let k=Math.floor(a/len*N);k<=Math.ceil(b/len*N)&&k<=N;k++)m=Math.max(m,G57[k]);return m}
 for(let j=-down57;j<floors;j++){''')
rep(W,'if(hw<.22||hi-lo<.55||lo<first){rect(a,b,first,end);continue}','if(hw<.22||hi-lo<.55||lo<first||!entry&&G57&&j<3&&over57(a,b)>lo-.04){rect(a,b,first,end);continue}')
# signs keep to the level stretch round the door, and clear a tall head
rep(W,'let h=Math.min(style?.canopy?.86:.68,Math.max(.28,top-2.36))','let h=Math.min(style?.canopy?.86:.58,Math.max(.28,top-2.44))')
rep(W,'if(F<2.1)return null;let A=(c-F)/2,v=.06,w=0;','if(F<2.1)return null;let A=(c-F)/2,v=.06,w=0;if(arguments[9]){const D5=c*(i??(a.canopy?.5:.72)),[p5,q5]=level57(arguments[9],d,M,u,m,p,y,c,D5,arguments[10]);let a5=Math.max(A,p5+.08),b5=Math.min(A+F,q5-.08);if(b5-a5<2.1){a5=Math.max(.1,Math.min(c-2.25,D5-1.08));b5=a5+2.15}A=a5;F=b5-a5}')
rep(W,'Ht===x0?D0:null,Mt);','Ht===x0?D0:null,Mt,o,tt);')
# awnings, porch hoods and hanging baskets all well above head height (2.4 m and up over the pavement)
rep(W,'&&b>3.4&&e.dy>2.48;','&&b>3.4&&e.dy>2.69;')
rep(W,'G=S-Math.min(.39,e.dy-2.36),Q=.19,','G=S-Math.max(.05,Math.min(.42,e.dy-2.65)),Q=.16,')
rep(W,'f0(t,p(it,.03,S-.85),p(it,j-.05,G-.02),.04,.04,l(15))','f0(t,p(it,.03,S-.13),p(it,j-.05,G-.02),.04,.04,l(15))')
rep(W,'v?g+.39:y-.32','g+.42')
rep(W,'p=n+2.38,y=h(c-u,0)','p=n+2.62,y=h(c-u,0)')
rep(W,'[v[0],p-.35,v[1]]','[v[0],p-.24,v[1]]')
