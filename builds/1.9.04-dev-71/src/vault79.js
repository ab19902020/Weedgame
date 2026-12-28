// the bank's vault door: turned steel, really round (before: eighteen flat bars that looked like stairs from close by)
function vault79(b,t,e){
 const s=Math.min(t.w,t.h)/2-.08,i=s+.12,n=t.d/2-.05,C=Math.cos(e.rot||0),S=Math.sin(e.rot||0),N=64;
 const P=(w,v,m)=>[e.x+w*C-m*S,(e.h||0)+v,e.y+w*S+m*C],V=(w,v,m)=>[w*C-m*S,v,w*S+m*C];
 const dye=(c,k)=>{let r=c>>16&255,g=c>>8&255,l=c&255;const f=x=>Math.max(0,Math.min(255,Math.round(x*k)));return f(r)<<16|f(g)<<8|f(l)};
 // a turned surface from radius a at depth y to radius c at depth z; spun: the two bright fans light makes on brushed steel
 const turn=(a,y,c,z,col,o={})=>{const q=o.n||N,cx=o.x||0,cy=o.y??i,L=Math.hypot(a-c,z-y)||1,rn=(z-y)/L,mn=(a-c)/L;
  for(let k=0;k<q;k++){const g=k/q*Math.PI*2,h=(k+1)/q*Math.PI*2,m=(g+h)/2,cg=Math.cos(g),sg=Math.sin(g),ch=Math.cos(h),sh=Math.sin(h),
   nn=V(Math.cos(m)*rn,Math.sin(m)*rn,mn),A=P(cx+cg*a,cy+sg*a,y),B=P(cx+ch*a,cy+sh*a,y),D=P(cx+ch*c,cy+sh*c,z),E=P(cx+cg*c,cy+sg*c,z),
   l=o.spun?dye(col,.9+o.spun*Math.pow(Math.abs(Math.cos(m-.9)),6)+.015*Math.sin(m*23)):col;
   if(a>1e-4)b.tri54("plain",A,B,D,nn,l);if(c>1e-4)b.tri54("plain",A,D,E,nn,l)}};
 const can=(x,y,r,z0,z1,col,q=10)=>{turn(r,z0,r,z1,dye(col,.8),{x,y,n:q});turn(r,z1,0,z1,col,{x,y,n:q})};
 b.box("metal",e,-t.w/2,t.w/2,-t.d/2,t.d/2-.1,0,t.h,6120298);
 for(const x of[-1,1])for(const y of[.11,t.h-.11])can(x*(t.w/2-.1),y,.035,n-.05,n-.02,9410720,8);
 turn(s+.045,n-.05,s+.045,n-.02,4869973);turn(s+.045,n-.02,s+.005,n-.02,5330788);
 turn(s,n-.05,s,n+.015,8093068);turn(s,n+.015,s-.03,n+.045,13225683);turn(s-.03,n+.045,s-.17,n+.045,11844030,{spun:.3});
 turn(s-.17,n+.045,s-.18,n+.012,5330788);turn(s-.18,n+.012,s-.215,n+.012,4540492);turn(s-.215,n+.012,s-.225,n+.07,8093068);
 turn(s-.225,n+.07,.52,n+.07,10396842,{spun:.42});turn(.52,n+.07,.5,n+.1,13225683);turn(.5,n+.1,.13,n+.1,11844030,{spun:.36});
 turn(.13,n+.1,.13,n+.2,8093068,{n:20});turn(.13,n+.2,.1,n+.225,14212578,{n:20});turn(.1,n+.225,0,n+.225,13225683,{n:20});
 for(let h=0;h<16;h++){const d=(h+.5)*Math.PI/8;can(Math.cos(d)*(s-.1),i+Math.sin(d)*(s-.1),.034,n+.045,n+.08,8093068)}
 for(let h=0;h<8;h++){const d=(h+.5)*Math.PI/4,c=Math.cos(d),q=Math.sin(d);b.beam("plain",P(c*.58,i+q*.58,n+.085),P(c*(s-.25),i+q*(s-.25),n+.085),.08,.045,13225683)}
 // the wheel: five spokes, a round rim with grips
 for(let h=0;h<5;h++){const d=h*Math.PI*.4+Math.PI/2,c=Math.cos(d),q=Math.sin(d);b.beam("plain",P(c*.1,i+q*.1,n+.19),P(c*.43,i+q*.43,n+.19),.04,.03,12107202);can(c*.43,i+q*.43,.028,n+.17,n+.25,3355964,12)}
 turn(.35,n+.165,.36,n+.19,12107202);turn(.36,n+.19,.34,n+.215,14212578);turn(.34,n+.215,.315,n+.215,14212578);turn(.315,n+.215,.3,n+.19,12107202);turn(.3,n+.19,.31,n+.165,8093068);
 // keypad and hinges
 const kx=s*.42,ky=i+s*.42;b.box("plain",e,kx,kx+.2,n+.07,n+.1,ky-.02,ky+.26,2764081);b.box("glow",e,kx+.03,kx+.17,n+.1,n+.105,ky+.17,ky+.235,3866490,{flat:1.2});
 for(let y=0;y<3;y++)for(let x=0;x<3;x++)b.box("plain",e,kx+.035+x*.048,kx+.07+x*.048,n+.1,n+.108,ky+.01+y*.048,ky+.045+y*.048,10133928);
 for(const y of[-.5,.5]){b.box("plain",e,s-.12,t.w/2+.02,n-.04,n+.06,i+y-.09,i+y+.09,5330788);b.box("plain",e,t.w/2-.02,t.w/2+.07,n-.08,n+.09,i+y-.14,i+y+.14,8093068)}
}
// the thermal drill: motor, chuck and bit on two rails with magnet feet (before: one orange box on two sticks); +z points at the door
function drill79(g,body,steel){
 const dark=new ze({color:0x23262b,roughness:.62,metalness:.3}),red=new ze({color:0x8e1f1a,roughness:.5,metalness:.2});
 const box=(w,h,d,x,y,z,m)=>{const o=new at(new St(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
 const rod=(a,b,l,x,y,z,m,ax="z",n=16)=>{const o=new at(new Xt(a,b,l,n),m);if(ax==="z")o.rotation.x=Math.PI/2;else if(ax==="x")o.rotation.z=Math.PI/2;o.position.set(x,y,z);g.add(o);return o};
 box(.24,.2,.24,0,0,-.12,body);box(.255,.215,.035,0,0,-.235,dark);box(.255,.215,.03,0,0,-.005,dark);
 for(const s of[-1,1]){for(let k=0;k<4;k++)box(.006,.022,.13,s*.122,.05-k*.036,-.12,dark);rod(.015,.015,.62,s*.17,-.02,.12,steel);rod(.062,.07,.05,s*.17,-.02,.445,dark);rod(.045,.045,.012,s*.17,-.02,.415,red);box(.06,.03,.05,s*.145,-.02,-.12,dark)}
 box(.4,.035,.04,0,-.02,.16,steel);rod(.1,.1,.05,0,0,.03,dark,"z",20);rod(.082,.082,.19,0,0,.14,steel,"z",20);for(let k=0;k<3;k++)rod(.087,.087,.012,0,0,.09+k*.045,dark,"z",20);
 rod(.04,.075,.1,0,0,.285,steel,"z",12);rod(.016,.016,.34,0,.15,-.17,steel,"x",10);for(const s of[-1,1]){rod(.022,.022,.1,s*.13,.15,-.17,dark,"x",12);box(.022,.06,.03,s*.06,.12,-.17,dark)}
 box(.19,.12,.02,0,.02,-.258,dark);for(let k=0;k<3;k++)rod(.012,.012,.02,-.05+k*.05,-.07,-.26,k===1?red:steel,"z",10);
 const bit=rod(.012,.026,.17,0,0,.415,steel,"z",8);return bit}
