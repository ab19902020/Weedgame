# Buildings on hills, once more: nothing buried, nothing to bump a head on.
W='worker.js'
# a building whose slope would cover more than half its wall stands a storey (or two) higher; sheds only as much as they need
before(W,'function seat57(ring,',r'''
function lift58(base,h,ring,storey,kind,g){
 if(kind===13||kind===8||!(h>1.8))return h
 const S=Nn(ring,g,256);if(!S||S.length<4)return h;S.sort((a,b)=>a-b)
 const bur=S[Math.floor((S.length-1)*.95)]-base;if(!(bur>h*.46)||bur>13)return h
 if(kind===4||kind===5||h<3.1&&bur<h+1.1)return Math.min(h+3,bur+1.75)
 const st=Math.max(2.5,Math.min(3.6,storey||2.8)),n=Math.ceil((bur+st*.92-h)/st);return h+Math.max(0,Math.min(4,n))*st
}
''')
rep(W,'gt=Math.min(gt,G5.low,tt-.55);ho=tt+Mt;t.base62[et]=tt-x}}','gt=Math.min(gt,G5.low,tt-.55);ho=tt+Mt;t.base62[et]=tt-x}}\nif(tt<11.4&&!(ft[14]>.5)&&isle57(t.ix,t.iz)&&qt&&qt.length>2){tt=13.05;gt=Math.min(gt,11.2);ho=tt+Mt;t.base62[et]=tt-x}\nif(qt&&qt.length>2){const h58=lift58(tt,Mt,qt,S0,Rt,o);if(h58>Mt){Mt=h58;ft[2]=h58;ho=tt+Mt}}\n')
# the doorstep is as high as the higher side of the door
rep(W," return{u,y:y+(work?.035:.06+(seed%3)*.055),low:S[0]-.6}"," for(const k of[-1,1]){const h=at(Math.max(0,Math.min(1,u+k*(work?.85:.5)/W.L)));if(h!=null&&h>y&&h<y+.7)y=h}\n return{u,y:y+(work?.035:.06+(seed%3)*.055),low:S[0]-.6}")
# signs: at least 2.35 m over the pavement along their whole length, or on the level part of the front, or none
rep(W,'if(b5-a5<2.1){a5=','''if(b5-a5<2.1){let p0=-1,pb=0,pe=0;for(let q=0;q<=c+.01;q+=.6){const y5=at57(arguments[9],d+u*q+p*.6,M+m*q+y*.6),ok=y5==null||y5-arguments[10]<.13&&y5-arguments[10]>-1.15;if(ok){if(p0<0)p0=q;if(q-p0>pe-pb){pb=p0;pe=q}}else p0=-1}if(pe-pb>2.6){a5=pb+.1;b5=Math.min(pe-.1,a5+F)}}
if(b5-a5<2.1){a5=''')
rep(W,'let C=i??(a.canopy?.5:.72);return t.push({x0:d+u*A+p*v','''let C=i??(a.canopy?.5:.72);{const M8=arguments[8]??s,cap=M8-g.h-.1;let dy=Math.max(g.dy,Math.min(2.5,cap));if(arguments[9]){let top=-1e9;for(let q=0;q<=F+.01;q+=.5){const y5=at57(arguments[9],d+u*(A+q)+p*.3,M+m*(A+q)+y*.3);if(y5!=null)top=Math.max(top,y5-arguments[10])}if(top>-1e8&&dy-top<2.35)dy=Math.min(Math.max(dy,cap),top+2.4);if(top>-1e8&&dy-top<2.2)return{fl:c,box:g,doorU:w+l.L*C}}g.dy=dy}return t.push({x0:d+u*A+p*v''')
