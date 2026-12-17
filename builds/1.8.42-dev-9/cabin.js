function rearPlan9(model,kind,L,eye,roof){
 const cargo=kind==='van'&&!['policevan','vwt1','minivan'].includes(model);
 const sports=/^(sports|sport2|f40|lambo|jaguargt2|audir8|hyperw16|orange_super|f1b?|kart|backhoe|busS?)$/.test(model);
 const small=kind==='sport'||L<4.1||model==='coupe2';
 const depth=Math.min(small?.76:kind==='suv'?.97:.9,eye+L*.5-(model==='compact'?.27:.4));
 const row=!cargo&&!sports&&depth>=.59,x=eye-depth;
 return {row,cargo,x,depth,small,end:row?Math.max(-L*.5+.12,Math.min(roof,x-.33)):roof}
}
function trim9Cabin(P,L,T){
 const {eyeX:e,eye:H,inner:w,roofY:roof,floor,kind,belt,driver,plan9:R}=L;
 const {x,depth,row,cargo,small,end}=R;
 const box=(a,b,c,l,h,d,k,col,r=0,tilt=0)=>{
   if(Math.min(l,h,d)>.001)P.add(Ls(r?en(l,h,d,r,1):new St(l,h,d),a,b,c,0,0,tilt),k,col);
 };
 const thread=kind==='sport'?0xc4553b:kind==='suv'?0xbda383:0x86949e;
 const y=Math.max(floor+.155,H-(kind==='van'?1.04:.81)),dark=0x14171c;
 for(const side of [-1,1]){
   box(e-.213,y+.295,driver*side,.036,.19,.34,ue.leather,T.lower,.012,.22);
   box(e-.244,y+.38,driver*side,.01,.01,.315,ue.fabric,thread,0,.22);
   box(e+.25,floor+.014,driver*side,.57,.018,.412,ue.carpet,dark);
 }
 if(!row){
   const top=cargo?roof-.05:Math.min(belt+.025,H-.205),back=e-(cargo?.64:.53);
   box(back,(floor+top)/2,0,.06,top-floor,w*2,ue.fabric,T.lower,.015);
   box(back+.13,top,0,.26,.026,1.96*w,ue.leather,T.seat,.011);
   for(let i=-3;i<=3;i++)box(back+.035,(floor+top)/2,w*i*.24,.018,(top-floor)*.82,.028,ue.rubber,dark);
   if(cargo)box(back+.051,H-.04,0,.015,.28,.62,ue.gloss,0x22313d);
   return;
 }
 const span=w-.058,wide=!small&&w>.64,width=span*(wide?.37:.485),c=span-width;
 const high=Math.max(.29,Math.min(small?.42:.535,roof-y-.28,H-y-.27)),back=x-.09-high*.1;
 const reach=Math.min(.38,Math.max(.19,depth-.385));
 box(x+reach*.4,(y+floor)*.5,0,reach+.165,y-floor,span*2,ue.plastic,T.lower,.025);
 box(x+reach*.4,y,0,reach+.17,.13,span*2,ue.leather,T.seat,.04);
 box(back,y+high*.5,0,.14,high+.11,span*2,ue.leather,T.seat,.035,.19);
 const shelf=Math.max(.045,back-end),sy=Math.min(belt-.045,y+high-.06);
 box(end+shelf*.5,sy,0,shelf,.048,w*2,ue.carpet,T.carpet);
 box(end+.022,(sy+floor)/2,0,.054,sy-floor,w*2,ue.fabric,T.lower);
 for(const side of [-1,1]){
   const z=c*side,neck=back-.05,rest=Math.min(roof-.15,H-(small?.165:.095),y+high+.17);
   box(back+.065,y+high*.52,z,.052,high*.87,width*1.64,ue.leather,T.insert,.016,.19);
   box(x+.47*reach,y+.059,z,reach*.85,.033,width*1.65,ue.fabric,T.insert,.014);
   for(const j of [-1,1]){
     const edge=z+j*width*.805;
     box(back+.08,y+high*.51,edge,.071,high*.95,.065,ue.leather,T.seat,.022,.19);
     box(back+.115,y+high*.51,edge,.006,high*.78,.005,ue.fabric,thread,0,.19);
     box(neck,(y+high+rest)/2,z+j*.055,.012,rest-y-high,.012,ue.metal,0xaeb4bb);
   }
   for(let j=-2;j<=2;j++)box(back+.092-j*.014,y+high*.52+j*.074,z,.006,.006,width*1.4,ue.fabric,T.trim,0,.19);
   box(neck,rest,z,.119,.15,Math.min(.264,width*1.54),ue.leather,T.seat,.035,.1);
   box(neck+.055,rest,z,.019,.1,.185,ue.fabric,T.insert,.008,.1);
   box(x+.03,y+.34,side*(span-.035),.016,.57,.044,ue.fabric,dark,0,.12);
   box(x+.128,y+.087,side*(c-width+.035),.049,.075,.051,ue.rubber,dark,.006);
   box(x+.13,y+.129,side*(c-width+.035),.04,.012,.035,ue.plastic,0xc92f26);
   box(end+shelf*.54,sy+.03,z,shelf*.59,.012,.198,ue.grille,dark);
   box(x+depth*.52,floor+.015,z,depth*.6,.021,width*1.72,ue.carpet,dark);
   box(x+.19,belt-.16,side*(w-.033),.41,.048,.061,ue.soft,T.trim,.012);
   box(x+.18,belt-.119,side*(w-.052),.29,.011,.022,ue.metal,T.accent);
 }
 if(wide){
   box(back+.075,y+high*.48,0,.048,high*.78,c*.63,ue.leather,T.trim,.014,.19);
   box(back-.045,y+high+.075,0,.116,.121,.196,ue.leather,T.seat,.025);
 }
 box(e-.366,(floor+y+.13)*.5,0,.156,y+.13-floor,.197,ue.plastic,T.lower,.016);
 box(e-.45,y+.058,0,.018,.094,.169,ue.metal,T.accent);
 box(e-.462,y+.058,0,.011,.078,.154,ue.grille,dark);
 for(let j=-1;j<=1;j++)box(e-.47,y+.058+j*.019,0,.006,.006,.15,ue.plastic,T.trim);
}
