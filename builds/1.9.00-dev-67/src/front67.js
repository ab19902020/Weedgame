// (1.8.98) The jewellers of the four cities: a black and gold fascia over the door, with a lit line and two gold picture lamps
function jewel67(group,t,door,top){
 const room=Math.min(t.doorX,t.W-t.doorX),w=Math.max(3.4,Math.min(6.4,room*2-.1)),H=1.06,y=top+1.14,can=document.createElement('canvas');can.width=896;can.height=Math.round(896*H/w);
 const c=can.getContext('2d'),W=can.width,h=can.height,g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#17130f');g.addColorStop(1,'#060504');c.fillStyle=g;c.fillRect(0,0,W,h);
 const gold=c.createLinearGradient(0,h*.2,0,h*.8);gold.addColorStop(0,'#fff0bd');gold.addColorStop(.5,'#d9ad52');gold.addColorStop(1,'#9c6f27');c.strokeStyle='#b98c3a';c.lineWidth=3;c.strokeRect(8,8,W-16,h-16);
 c.textAlign='center';c.textBaseline='middle';c.fillStyle=gold;c.font='600 '+Math.round(h*.5)+'px Georgia, "Times New Roman", serif';c.fillText(t.name,W/2,h*.43,W*.86);
 c.font='600 '+Math.round(h*.13)+'px Georgia, serif';c.fillStyle='#d8c08a';c.fillText('D I A M O N D S   ·   W A T C H E S   ·   G O L D',W/2,h*.8,W*.8);
 const tex=new Ae(can);tex.colorSpace=ie;const face=new at(new ne(w,H),new ps({map:tex,toneMapped:false}));face.position.set(0,y,.2);face.userData.rgSign=true;group.add(face);
 const box=(x,yy,z,a,b,d,mat)=>{const m=new at(this_geo67(),mat);m.scale.set(a,b,d);m.position.set(x,yy,z);m.userData.countyShared=true;group.add(m)},M=mats67();
 box(0,y,.1,w+.12,H+.12,.17,M.dark);box(0,y-H/2-.045,.24,w,.035,.05,M.lit);
 for(const s of [-1,1]){box(s*w*.28,y+H/2+.17,.42,.05,.05,.5,M.gold);box(s*w*.28,y+H/2+.14,.66,.34,.09,.12,M.gold)}
}
const this_geo67=()=>this_geo67.g||(this_geo67.g=new St(1,1,1)),mats67=()=>mats67.m||(mats67.m={dark:new vt({color:0x0d0b09,roughness:.5}),gold:new vt({color:0xb98a35,roughness:.35,metalness:.7}),lit:new ps({color:0xffdf9a})});
// mown stripes on the grass beside a kart track
const vg67=J=>vg67[(J/6|0)&1]||(vg67[(J/6|0)&1]=Ys([0x4b5f32,0x42562c][(J/6|0)&1]));
