// Dispatch, progress monitoring and last-known-position search. All times in seconds.
const Response83={
  target(W,T){
    if(W.seen){W.fix83=T;return T}
    if(W.phase!=="active"||!W.fix83)return T
    const p=W.fix83,k=Math.min(1.8,W.unseen)*Math.max(0,1-(W.bend61||0)*.3);
    return {...p,x:p.x+p.vx*k,z:p.z+p.vz*k};
  },
  evade(W,t,out,inside){
    const B=W.G.brothers,d=Math.abs(B.vehicleOf?.(B.me)?.sp??B.speedNow??0), hiding=W.hid&&d<1.6;
    const safe=out||inside||hiding;
    const rate=inside?1.2:out?(hiding?1.45:1):hiding?.94:-.37;
    W.evade=Math.max(0,W.evade+t*rate);
    if((W.hint83=(W.hint83||0)-t)<=0){
      W.hint83=5;
      const left=Math.ceil((6+W.level*3-W.evade)/Math.max(.1,rate));
      const msg=safe?(hiding?'Stay hidden':'Stay out of sight')+' · '+Math.max(1,left)+'s':
        'Police searching · leave the circle or hide';
      W.G.hud?.toast?.(msg,2.4)
    }
  },
  pulse(W,T){
    if(W.level<3||W.phase!=="active")return
    let slot=0
    for(const u of W.units){
      const r=u.law;if(!r||r.fixed||u.dead||r.mode==="stop")continue
      if(W.level===5&&r.mode==="road"){
        // Different horizons prevent every unit targeting the same junction.
        const index=slot++%5;
        r.role=index<2?'converge':'intercept';
        r.lead83=[0,0,2.4,4.2,6.2][index]
      }

    }
  },
  rearClear(W,u){
    const c=Math.cos(u.heading),s=Math.sin(u.heading),tiles=W.G.tiles;
    for(let d=2;d<=8;d+=2){
      for(const side of [-1,1]){
        const x=u.x-c*d-s*side,z=u.z-s*d+c*side;
        if(tiles.insideBuilding(x,z,u.y+1)||tiles.landcover?.(x,z)===4)return false
        const y=tiles.vehicleGround?.(x,z,u.y);
        if(y===null||Math.abs(y-u.y)>2.2)return false
      }
    }
    for(const q of W.G.traffic.list){
      if(q===u||q.hidden||Math.abs(q.y-u.y)>2.6)continue
      const x=q.x-u.x,z=q.z-u.z,f=x*c+z*s;
      if(f<0&&f> -8-(q.def?.L||4)/2&&Math.abs(z*c-x*s)<2.55)return false
    }
    return true
  },
  recover(W,u,dt,dist,T){
    const r=u.law;
    if(W.level<3||W.phase!=="active"||r.fixed||r.mode==="stop"||dist<16||!T.car)return false
    r.cool83=Math.max(0,(r.cool83||0)-dt);
    const speed=Math.abs((r.mode==="road"?u.v:u.sp)||0);
    if(speed>4){r.block83=0;r.tries83=0;return false}
    if(r.cool83>0||r.revT>0)return false
    r.block83=(r.block83||0)+dt;
    if(r.block83<(W.level===5?1.15:1.95))return false
    if(r.px83!=null&&Math.hypot(u.x-r.px83,u.z-r.pz83)>4)r.tries83=0;
    r.px83=u.x;r.pz83=u.z;r.block83=0;r.cool83=.65;r.tries83=(r.tries83||0)+1;
    r.pass62=null;r.check62=0;r.routeT=0;
    if(r.mode==="road"&&dist<225&&r.tries83%2===1){
      W.takeWheel(u);return true
    }
    if(r.mode==="drive"&&r.tries83%3!==0&&this.rearClear(W,u)){
      r.revT=.86;r.revSteer=r.tries83%2?1:-1;r.stuckT=0;return false
    }
    if(r.mode==="drive"&&!W.toRoads(u))return false
    const n=W.G.net,dir=Math.atan2(T.z-u.z,T.x-u.x)+(r.tries83%2?1:-1)*.96;
    const side=n.nearest(u.x+Math.cos(dir)*72,u.z+Math.sin(dir)*72,60,j=>(n.flags[j]&16)&&j!==(u.h>>1));
    if(side){
      u.dest=n.endNode(side.e*2);u.route=[u.h];u.ri=0;r.routeT=2.6;r.cool83=2.65
    }
    return true
  }
};
