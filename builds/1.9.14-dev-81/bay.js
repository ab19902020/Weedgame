// Local geometry and steering helpers for the Sonning layouts.
const Ride81=(()=>{
 const unit=x=>Math.max(0,Math.min(1,x));
 const line=(x,z,a,b,h,j,kind)=>[x,z,a,b,h,j,kind];
 function extra(p){
   if(p.bowl)return [line(-6,-7,6,-7,1.78,1.78,'coping'),line(-6,7,6,7,1.78,1.78,'coping')];
   if(p.stair)return [line(-6,-1.65,6,-1.65,1.83,.52,'rail'),line(-6,1.65,6,1.65,1.83,.52,'rail'),
      line(-15,-6,-5,-6,.63,.63,'ledge'),line(6,6,16,6,.63,.63,'ledge')];
   return [];
 }
 function surface(p,x,z,y){
   if(p.bowl){
     // Rounded capsule, with parallel decks and a roll-in at the east end.
     const radius=Math.hypot(Math.max(0,Math.abs(x)-6),z);
     const t=unit((radius-3.35)/3.65);
     const wall=1.74*(1-Math.sqrt(Math.max(0,1-t*t)));
     const edge=unit((9-Math.abs(z))/1.55)*unit((17-Math.abs(x))/3.7);
     const entry=unit((x-5)/4)*unit((3-Math.abs(z))/1.5);
     y=Math.max(y,(wall*(1-entry)+1.74*t*entry)*edge);
   }
   if(p.stair){
     const high=1.3*unit((x+17)/5),drop=unit((6-x)/12);
     const steps=.13*Math.floor(10*drop+.00001);
     const top=Math.min(high,Math.abs(z)<1.55?steps:1.3*drop);
     y=Math.max(y,top*unit((4.5-Math.abs(z))/1.35));
   }
   return y;
 }
 function trim(T,p,group,steel){
   const out=[],tri=(a,b,c)=>out.push(...a,...b,...c);
   function box(x,y,z,w,h,d){
     const corners=[];
     for(let i=0;i<8;i++)corners.push([x+(i&1?w:-w)/2,y+(i&2?h:-h)/2,z+(i&4?d:-d)/2]);
     for(const [a,b,c,u] of [[0,2,3,1],[5,7,6,4],[2,6,7,3],[0,1,5,4],[0,4,6,2],[1,3,7,5]]){
       tri(corners[a],corners[b],corners[c]);tri(corners[a],corners[c],corners[u]);
     }
   }
   for(const [x,z,u,v,h,j,kind] of extra(p)){
     const dx=u-x,dy=j-h;
     const m=new T.Mesh(new T.CylinderGeometry(.05,.05,Math.hypot(dx,dy),10),steel);
     m.position.set((x+u)/2,(h+j)/2,z);m.rotation.z=Math.atan2(dy,dx)-Math.PI/2;group.add(m);
     if(kind==='rail')for(const t of [.02,.34,.66,.98]){
       const a=x+t*dx,b=h+t*dy,low=surface(p,a,z,0);box(a,(b+low)/2,z,.08,b-low,.08);
     }
   }
   // Narrow drainage strips and lane markers along the apron, outside the riding surface.
   for(const sign of [-1,1])for(let i=-24;i<=24;i+=3){
     box(i,.012,sign*9.35,2.35,.018,.095);
     for(let j=0;j<7;j++)box(i+j*.11,.009,sign*9.59,.052,.016,.16);
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(out,3));
   g.computeVertexNormals();group.add(new T.Mesh(g,steel));
 }
 function stripe(p,x,z,y){
   const seam=Math.abs(x%4)<.01||Math.abs(z%4)<.01;
   const ring=p.bowl&&Math.abs(Math.hypot(Math.max(0,Math.abs(x)-6),z)-7)<.16;
   const step=p.stair&&Math.abs(z)<1.6&&x>=-6&&x<=6&&Math.abs((x+6)%1.2)<.24;
   const accent=p.bowl?[.09,.72,.65]:p.stair?[.97,.32,.08]:p.radius>3.4?[.08,.46,.94]:[.94,.59,.09];
   if(ring||step||Math.abs(z)===8.5||Math.abs(x)===21)return accent;
   const a=.31+(y>.01?.074:0)+(seam?-.034:0)+.013*Math.sin(x*9.1+z*8.34);
   return [a*.96,a*1.03,a*1.09];
 }
 function push(k,on,run,top,power,dt){
   const cadence=.84+Math.min(1,k.v/8)*.45+(run?.14:0);
   if(on)k.stroke81=Math.max(k.stroke81||0,.23);
   if(!on&&!(k.stroke81>0)){k.pushT=0;k.kick81=0;return false}
   k.stroke81=Math.max(0,(k.stroke81||0)-dt);
   k.pushT+=dt*cadence;
   const phase=(k.pushT/.72)%1,drive=Math.sin(Math.PI*unit(phase/.57))**2;
   k.kick81=drive;
   const cap=top+(run?1.6:0);
   if(k.v<cap)k.v=Math.min(cap,k.v+(run?5.65:4.45)*(.65+.35*power)*(.19+1.86*drive)*dt);
   return true;
 }
 return {extra,surface,trim,stripe,push};
})();

