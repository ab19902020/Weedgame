// Dimensions in world metres. Compact city islands have their own geography.
const Grounds81=(()=>{
 const sites=[
 ['london','West Arch',-6844,-9668,38,42,'#bd253b','#d2d7de',0],
 ['london','Docklands Oval',4500,-9164,17.22,31,'#742443','#c7d2dc',1],
 ['london','Cannon Park',4848,-10116,14.3,34,'#bc1732','#9cabb4',2],
 ['london','Capital Bridge',-1152,-7772,13.6,26,'#274da1','#895344',3],
 ['london','White Lane',412,-8384,14,38,'#213056','#7d8991',4],
 ['bristol','South Gate',-14256,-3196,14.45,23,'#bd182e','#905845',5],
 ['bristol','Memorial End',-14584,-7096,97.65,17,'#2773ab','#aab3b1',6],
 ['liverpool','Stanley Quay',-12504,-12012,16.85,25,'#284998','#934f33',7]
 ];
 function ring(i,t){
  const e=i===1?.68:i===3||i>=5?.31:.48;
  const p=x=>Math.sign(x)*Math.pow(Math.abs(x),e);
  return [(97-i*1.35)*p(Math.cos(t)),(77-i*1.12)*p(Math.sin(t))]
 }
 function load(city,p,T){
  for(const [c,name,x,z,base,h,seat,col,i] of sites){
   if(city!==c)continue;
   const r=Array.from({length:64},(_,j)=>{const [a,b]=ring(i,j*Math.PI/32);return [x+a,z+b]});
   p.landmarks.push({ring:r,id:'county81',oid:i,base,low:base-6,name});
   // Short sections use the world's existing vehicle, pedestrian and aircraft collision path.
   for(let j=0;j<32;j++){
    const at=k=>{
     const a=k*Math.PI/16;
     const [cx,cz]=ring(i,a),w=Math.hypot(cx,cz);
     return [x+cx,z+cz,x+cx/w*Math.pow((cx/w/60)**6+(cz/w/44.5)**6,-1/6),z+cz/w*Math.pow((cx/w/60)**6+(cz/w/44.5)**6,-1/6)]
    };
    const [a,b,u,v]=at(j),[d,e,f,g]=at(j+1);
    (T.extraFootprints||=[]).push({city81:c,pts:new Float32Array([a,b,d,e,f,g,u,v]),base:base-8,top:base+h+3})
   }
  }
 }
 function build(k,o){
  const [,name,,,base,h,seat,col,i]=sites[o.oid];
  const height=t=>h*(i>=5?.79+.21*Math.sin(t):.935+.065*Math.cos(t*2+i));
  const roof=(t,e)=>height(t)+e*(3+(i%3)*2)+2*Math.cos(2*t+i);
  bowl56(k,o.r,{words:[name.toUpperCase(),'COUNTY CUP',name.toUpperCase(),'HOME END'],cols:[[seat,'#ffffff'],['#ffffff',seat]],n:64,pl:119,pw:87,y0:0,lo:-7,seat,open:.25+i*.033,clear:i<5,rc:i===4?'#687887':'#e6e8e7',top:height,roof,masts:i===1?12:i>4?4:0,
   wall(k,Q,a,b,h0,h1,L,j){
    const l=h0*.54,r=h1*.54;
    k.quad(Q(a,-7),Q(b,-7),Q(b,r),Q(a,l),0,0,L/3,4,col,i>=3?'mill':'panel');
    k.quad(Q(a,l),Q(b,r),Q(b,h1),Q(a,h0),0,0,L/3,4,'#839aa8',j%4?'curtain':'lattice');
    k.bar(Q(a,l),Q(b,r),.88,seat);
    k.bar(Q(a,-2),Q(a,h0),.48,'#ebe6dc');
    k.bar(Q(a,h0-.2),Q(b,h1-.2),1.1,'#edf0ef');
   }});
  if(i===0){
   const arch=(t,s)=>k.P(99*Math.cos(t),34+81*Math.sin(t),s-20*Math.sin(t));
   for(let j=0;j<36;j++){
    const a=j*Math.PI/36,b=(j+1)*Math.PI/36;
    for(const side of [-2,2])k.bar(arch(a,side),arch(b,side),.95,'#ffffff');
    k.bar(arch(a,-2),arch(b,2),.35,'#d2dbe6');
    if(j%3===0)k.bar(arch(a,0),k.P(88*Math.cos(a),40,-65*Math.sin(a)),.24,'#d2dbe6')
   }
  }
 }
 function impact(W,x,y,z,v,n,ground){
  if(n<2.5)return;
  const g=W.G,len=Math.hypot(v.x,v.z)||1,u=v.x/len,w=v.z/len;
  const ref={t:0,spots:[],done:false};
  for(const [forward,side,delay] of [[0,0,0],[6,-6,.28],[9,6,.63],[14,0,1.12]]){
   const X=x+u*forward-w*side,Z=z+w*forward+u*side;
   const Y=side?Math.max(ground,Math.min(y,ground+38)):ground;
   const fire={x:X,y:Y,z:Z,heading:Math.atan2(w,u),hx:5,hz:3,h:9,heat:1.2,smoke:1,dark:.19,embers:1,light:3,t:-delay,life:165,incident81:ref};
   W.fires.push(fire);ref.spots.push(fire)
  }
  while(W.fires.length>28){const old=W.fires.shift();old.heat=0}
  ref.call=g.emergency?.report?.('bfire',ref,x,z,{label:'Aircraft fire',fy:ground+2,gy:ground,need:3,extra:{air81:true}});
 }
 function burn(a){
  const r=a.incident81;
  if(!r)return;
  r.t=Math.max(r.t,a.t);
  if(a.t>=a.life||r.done||r.put){a.heat=0;return}
  if(a.t<0)return;
  if(!a.flare81){a.flare81=true;this.G.fireFx?.explosion?.(a.x,a.y+1,a.z,2.3,'fuel')}
 }
 return {sites,load,build,impact,burn}
})();

