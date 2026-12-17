function rgLook47(i,mode,old={}){
 const n=Math.abs(i|0)%96,j=n>>3,k=n%8,female=!!((j+k)&1),beach=mode==='beach',night=mode==='club';
 const street=[0x264559,0x84564b,0xf2dbbe,0x974b60,0x515779,0x305446,0xd47a30,0x252733],
 glam=[0x171628,0xb59855,0x593187,0x8c173e,0xe1e2f0,0x184b4f,0x315796,0xaa557d],
 summer=[0x00bfc4,0xfc594b,0xf9d450,0x3c81dc,0xc4eddf,0x923768,0xe4e7ed,0x40ae68],
 bottom=[0x181822,0x344655,0x65564d,0x212d43,0x54412e,0x292631],pal=night?glam:beach?summer:street;
 return {...old,citizen:null,skin:old.skin??[0xe2ac87,0x9a6040,0x724633,0xe2c1a8,0xb77a58,0x58362a,0xc78c60][(n*3)%7],
 top:pal[k],top2:pal[(k+3+j)%8],legs:beach?summer[(j+3)%8]:bottom[j%6],hair:[0x211716,0x51342a,0x161417,0x9a5934,0xd6ab72,0x45312d][(j+k*3)%6],
 face:(k+j)%4,style:female?[2,3,4,5,1][j%5]:[1,6,7,0,2][j%5],bald:!female&&j%5===3,female,
 outfit:beach?0:night?[2,5,3,7][j%4]:j%8,shoe:(j+k)%4,build:.13+.064*j,h:(female?.94:.98)+.009*(j%10),
 cap:!night&&(j===1||j===7||beach&&k===2),beanie:!night&&!beach&&j===3,hood:!night&&!beach&&j===4,
 bag:female&&!beach&&k%3===0,headphones:!night&&!beach&&j===8,backpack:!night&&!beach&&j===10,glasses:beach?k%3!==1:k===6,
 denim:!night&&!beach&&j%2===0,coat:!night&&!beach&&j===9,scarf:!night&&!beach&&j===11,
 skirt:!beach&&female&&(night||j===2),shorts:beach||!night&&j===5,tights:night&&female&&j%3===0,
 carrier:false,stoop:false,idle:night?0:n%3,swing:k,umbIdx:k%5,_pk:null,_acc:null}
}
function rgDress47(a){
 if(!a.visible||!a.look||a.hiVis||a.officer||a.carried||a.look.work||a.story||a.rgDressId===a.id||!Number.isFinite(a.x+a.z))return;
 let seed=parseInt(String(a.id).slice(1),10);if(!Number.isFinite(seed))return;
 let beach=oo.some(b=>(a.x-b.x)**2+(a.z-b.z)**2<320**2);
 a.rgDressId=a.id;
 if(!beach&&(a.rig||seed%4===0))return;
 a.look=rgLook47(beach?seed:seed-Math.floor(seed/4),beach?'beach':'street',a.look);a.rgStyled=true
}
function rgTheme47(t){return [
 ['#ff5765','#27edbf','ISLAND SOCIAL',0,140],['#ff3539','#e8efff','LIVE ROOM',3,152],
 ['#c55bff','#52d6ef','UNDERGROUND',1,146],['#fdad4e','#ed447f','LATE SESSIONS',4,142],
 ['#ff6732','#a0c5ff','WAREHOUSE',2,146],['#42e8ff','#7066fc','AFTER HOURS',0,140]][t.club-1]}
function rgSign47(group,t,width,x,y,z,rot=0){
 const [primary,accent,tag]=rgTheme47(t),can=document.createElement('canvas');can.width=768;can.height=160;
 const ctx=can.getContext('2d');ctx.fillStyle='#090717';ctx.fillRect(0,0,768,160);
 ctx.strokeStyle=primary;ctx.lineWidth=5;ctx.strokeRect(6,6,756,148);
 ctx.textAlign='center';ctx.fillStyle='#fff';ctx.font='italic 900 83px sans-serif';ctx.shadowColor=primary;ctx.shadowBlur=16;
 ctx.fillText(t.name.toUpperCase(),384,94,700);ctx.font='bold 24px sans-serif';ctx.fillStyle=accent;
 ctx.fillText('•   '+tag.split('').join(' ')+'   •',384,135);
 const tex=new Ae(can),mesh=new at(new ne(width,width/4.8),new ps({map:tex,toneMapped:false,side:2}));
 mesh.position.set(x,y,z);mesh.rotation.y=rot;group.add(mesh);mesh.userData.rgSign=true;return mesh
}
function rgRoom47(I,n){
 const t=n.site,[primary,accent,tag,start,bpm]=rgTheme47(t),g=new Gt,W=t.W,D=t.D,Z=D*.46,H=n.plan.levels[0].ceil;
 n.group.add(g);
 const cube=new St(),beam=new Xt(.025,.72,1,12,1,true),mat=(color,params={})=>new ps({color,toneMapped:false,...params});
 const bars=[mat(primary),mat(accent)],black=mat(0x121022),metal=mat(0x465065);
 function mesh(geo,m,x,y,z,w,h,d){
  const o=new at(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);g.add(o);return o
 }
 const box=(...args)=>mesh(cube,...args);
 const cx=W/2+.55,fw=W-4.1,fd=Math.min(9,D-5.7);
 const floor=document.createElement('canvas');floor.width=floor.height=256;
 const ctx=floor.getContext('2d'),texture=new Ae(floor);texture.generateMipmaps=false;texture.minFilter=1006;
 box(mat(0xffffff,{map:texture}),cx,.027,Z,fw,.035,fd);
 rgSign47(g,t,Math.min(W-2,5),W/2,H-.55,D-.57,Math.PI);
 box(black,1.64,1.1,Z,1.13,.09,3.25);
 box(bars[0],2.2,.76,Z,.05,.09,3.12);
 box(metal,1.64,1.18,Z,.75,.1,.74);
 for(let side of [-1,1]){
  mesh(new Xt(.32,.32,.05,22),black,1.64,1.18,Z+side*.91,1,1,1);
  mesh(new Xt(.115,.115,.06,16),bars[1],1.64,1.19,Z+side*.91,1,1,1);
  for(let y of [.54,1.39]){let cone=mesh(new Xt(.28,.28,.055,16),metal,1.024,y,Z+side*2,1,1,1);cone.rotation.z=Math.PI/2}
  box(bars[1],W-.89,.38,Z+side*1.55,.04,.065,2.72);
  box(bars[0],W/2+side*(W/2-.2),H-.2,D/2,.08,.085,D-.5);
  box(bars[1],W/2,H-.15,D/2+side*(D/2-.23),W-.35,.055,.06)
 }
 let beams=[];
 for(let j=0;j<4;j++){
  let x=cx+fw*(j%2?1:-1)*.36,z=Z+fd*(j<2?1:-1)*.39;
  box(black,x,H-.13,z,.32,.25,.32);box(bars[j%2],x,H-.27,z,.23,.04,.23);
  const light=mesh(beam,mat(j%2?primary:accent,{transparent:true,opacity:.108,depthWrite:false,blending:2}),x,H/2,z,1,H-.28,1);
  beams.push([light,x,z])
 }
 const people=[],rows=Math.min(5,Math.floor(fd/1.3)),cols=Math.min(4,Math.floor(fw/1.32));
 function dancer(x,z,j,dj=false){
  const [wx,wz]=I.toWorld(t,x,z),heading=t.door.heading+(dj?-1:1)*Math.PI/2;
  people.push({id:'club47-'+t.id+'-'+j,x:wx,y:n.floor0+.047,z:wz,heading:heading+.26*Math.sin(j),visible:true,phase:0,t:0,speed:0,pose:'walk',rgStyled:true,rgDance:true,look:rgLook47((t.club-1)*19+j,'club'),origin:[wx,wz]})
 }
 dancer(.68,Z,0,true);
 for(let j=0;j<rows*cols;j++){let row=Math.floor(j/cols),col=j%cols;
  dancer(cx+((col+.5)/cols-.5)*fw,Z+((row+.5)/rows-.5)*fd+.18*Math.sin(j*4),j+1)}
 let last=-1;
 return {people,step(sec,budget,tempo){
  const beat=sec*tempo/60,phase=beat*Math.PI,low=budget<=24;
  if(Math.floor(sec*(low?5:10))!==last){
   last=Math.floor(sec*(low?5:10));ctx.fillStyle='#090a18';ctx.fillRect(0,0,256,256);
   for(let x=0;x<8;x++)for(let z=0;z<8;z++){
    const wave=[x+z,x-z,Math.hypot(x-3.5,z-3.5)*1.5,z,x,x*z*.42][t.club-1];
    ctx.globalAlpha=.18+.53*(.5+.5*Math.cos(wave+phase));ctx.fillStyle=(x+z+t.club)%3?primary:accent;ctx.fillRect(32*x+1,32*z+1,30,30)
   }ctx.globalAlpha=1;texture.needsUpdate=true
  }
  beams.forEach(([o,x,z],i)=>{o.visible=!low||i<2;let a=.43*Math.cos(sec*.84+i),b=.39*Math.sin(sec*.67+i*3);o.rotation.set(a,0,b);o.position.set(x+Math.sin(b)*1.22,H/2,z-Math.sin(a)*1.22)});
  for(let j=0;j<people.length;j++){let a=people[j],p=phase*(j%4===2?.5:1)+j*.79;
   a.phase=p;a.t=sec;a.x=a.origin[0]+.115*Math.sin(p)*t.ay[0];a.z=a.origin[1]+.115*Math.sin(p)*t.ay[1];
   a.visible=!low||j%3!==2}
 },dispose(){let mats=new Set;g.traverse(o=>{if(o.material)mats.add(o.material)});for(let m of mats){m.map?.dispose();m.dispose()}}}
}
function rgNight47(I,n,dt){
 const G=I.G,t=n?.site?.club?n.site:null;
 let state=I.rgLive;
 if(state&&state.t!==t){state.close();state=I.rgLive=null;I.rgDancers=null}
 if(!t)return;
 if(!state){
  let song=rgTheme47(t)[3],player=new Audio(),closed=false;
  player.preload='auto';player.volume=0;
  function resume(){if(!closed&&!document.hidden&&player.paused)player.play().catch(()=>{})}
  function change(){player.src='radio/rg'+song+'.mp3';G.hud?.toast?.(t.name+'  /  '+pZ['rg'+song+'.mp3'][0],3);resume()}
  const visibility=()=>document.hidden?player.pause():resume();
  player.onended=()=>{song=(song+(t.club%2?3:2))%5;change()};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('pointerdown',resume);
  state=I.rgLive={t,player,elapsed:0,tempo:()=>[140,146,146,152,142][song],close(){closed=true;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pointerdown',resume);player.onended=null;player.pause();player.removeAttribute('src');player.load()}};
  change()
 }
 const room=n.rgClub??=rgRoom47(I,n),mix=G.audio?.mix;
 I.rgDancers=room.people;state.elapsed+=dt;
 state.player.volume=Math.min(1,(mix?.radio??.75)*(mix?.master??.85)*.89*Math.min(1,state.elapsed*1.7));
 room.step(state.player.currentTime||state.elapsed,G.thermalGov?.pacing?.limit||60,state.tempo())
}
function rgBeach47(P,out,me){
 const props=P.beachProps;if(!props?.items?.length||me.inside||P.world.cur.rain>.45)return;
 const hr=P.world.hours();if(hr<8||hr>20)return;
 const cap=P.thermalGov?.pacing?.limit<=24?8:18;
 let count=0;
 for(let j=0;j<props.items.length&&count<cap;j++){
  let seat=props.items[j];if(!seat.type.startsWith('chair')||(seat.x-me.x)**2+(seat.z-me.z)**2>94**2)continue;
  if(!seat.rgVisitor){
   let x=seat.x+Math.cos(seat.h)*2.9,z=seat.z+Math.sin(seat.h)*2.9,y=P.tiles.terrain(x,z);
   if(y==null||y<(P.island?.seaY??12)+.38||Math.abs(y-seat.y)>.65||P.tiles.landcover?.(x,z)!==19)continue;
   seat.rgVisitor={id:'sand47-'+j,x,y,z,heading:seat.h,visible:true,rgStyled:true,look:rgLook47(j,'beach'),speed:0,phase:j,t:0,pose:'walk'}
  }
  let a=seat.rgVisitor;a.t=P.time+j;a.heading=seat.h+Math.sin(a.t*.53)*.19+(j%2?1:-1)*.82;
  a.pose=a.t%13<1.4?'wave':'walk';out.push(a);count++
 }
}
