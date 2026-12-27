// armed people on the runway: AR.go(), AR.ped(), AR.step(n), AR.pic(name,[eye],[at],fov)
const g=GC;window.AR={err:[],F:[]};const A=AR,E8=__ev;g.renderer.setAnimationLoop(null);
if(!A.ce){A.ce=console.error;console.error=(...a)=>{A.err.push(a.map(x=>x?.stack||String(x)).join(' ').slice(0,500));A.ce(...a)}}
A.wait=ms=>new Promise(r=>setTimeout(r,ms));
A.step=(n=1,dt=1/60)=>{for(let i=0;i<n;i++){A.hook?.();MY(dt,false)}};
A.clear=()=>{for(const v of[...g.traffic.list])if(!v.player&&Math.hypot(v.x-g.brothers.me.x,v.z-g.brothers.me.z)<500)g.traffic.remove(v);g.peds.list.length=0};
A.ped=(x,z,h=0,o={})=>{const L=E8('Es'),p={id:'cp'+Math.random().toString(36).slice(2),x,y:g.tiles.ground(x,z,(g.brothers.me.y||0)+1)??0,z,heading:h,look:L.randomLook(Math.random),speed:0,speedNow:0,mode:'scene',t:0,phase:0,alpha:1,visible:true,h:3,s:1,sideSign:1,lane:0,hp:100,...o};if(o.officer){p.look={...p.look,citizen:null,top:1382172,legs:1382172,cap:!!o.cap,bag:false,backpack:false}}g.peds.list.push(p);return p};
// what the people drawing does each frame, without the rest of the game
A.draw=async(e,a,o={})=>{const c=g.camera;c.position.set(...e);c.lookAt(...a);c.updateMatrixWorld(true);g.people.draw(g.peds.list.concat(o.me?[g.brothers.me]:[]),c.position,160,1/60,null,null);return VW(e,a,{n:o.n||2,fov:o.fov})};
A.pic=async(name,e,a,fov=34)=>{await A.draw(e,a,{fov});A.F.push([name,await GRAB()]);return A.F.length};
A.sheet=(cols=3,w=640)=>{return Promise.all(A.F.map(([n,u])=>new Promise(r=>{const i=new Image;i.onload=()=>r([n,i]);i.src=u}))).then(L=>{const h=Math.round(w*L[0][1].height/L[0][1].width),c=document.createElement('canvas');c.width=w*cols;c.height=h*Math.ceil(L.length/cols);const x=c.getContext('2d');x.font='bold 17px sans-serif';L.forEach(([n,i],k)=>{const X=(k%cols)*w,Y=(k/cols|0)*h;x.drawImage(i,X,Y,w,h);x.fillStyle='#000a';x.fillRect(X,Y,x.measureText(n).width+14,24);x.fillStyle='#fff';x.fillText(n,X+7,Y+18)});A.F=[];return c.toDataURL('image/jpeg',.88)})};
return 1
