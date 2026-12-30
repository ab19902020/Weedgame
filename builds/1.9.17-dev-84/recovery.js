// Free roam only. Pick an actual loaded surface and leave all game state alone on failure.
const Rescue916={
  space(G,x,y,z,r,ignore){
    if(![x,y,z].every(Number.isFinite)||!G.tiles.bodyClear(x,z,r,y))return false
    for(const q of G.traffic.list){
      if(q===ignore||q.hidden||Math.abs(q.y-y)>2.5)continue
      const c=Math.cos(q.heading||0),s=Math.sin(q.heading||0),dx=x-q.x,dz=z-q.z
      if(Math.abs(dx*c+dz*s)<(q.def?.L||4.5)/2+r&&Math.abs(dz*c-dx*s)<(q.def?.W||2)/2+r)return false
    }
    return true
  },
  spot(G,m,v){
    const n=G.net,t=G.tiles,ref=v||m;
    const road=e=>(n.flags[e]&16)&&!/footway|steps|cycle|pedestrian|path/.test(n.classes[n.cls[e]])
    let best=null,score=Infinity
    for(const rad of [0,12,32,68,122]){
      for(let j=0;j<(rad?8:1);j++){
        const a=j*Math.PI/4,d=n.nearest(ref.x+rad*Math.cos(a),ref.z+rad*Math.sin(a),90,road)
        if(!d)continue
        const heading=Math.atan2(d.dz,d.dx),width=(n.width[d.e]||6)/2
        for(const dir of [1,-1]){
          if(v&&dir<0&&(n.flags[d.e]&1))continue
          const h=heading+(dir<0?Math.PI:0),c=Math.cos(h),s=Math.sin(h)
          for(const along of [0,5,-5,10,-10]){
            const side=v?Math.max(.4,width*.48):width+.89
            const x=d.x+s*side+c*along,z=d.z-c*side+s*along,dist=Math.hypot(x-ref.x,z-ref.z)
            if(dist<2||dist>145||dist>=score||!Number.isFinite(t.terrain(x,z)))continue
            const y=v?t.vehicleGround(x,z,ref.y+2):t.ground(x,z,ref.y+2)
            if(!Number.isFinite(y)||!this.space(G,x,y,z,v?v.def.W/2+.2:.5,v)||t.landcover?.(x,z)===4)continue
            if(v){
              const arm=Math.max(.5,(v.def.L-v.def.W)/2)
              if(![-arm,arm].every(k=>{
                const xx=x+c*k,zz=z+s*k,yy=t.vehicleGround(xx,zz,y+.8)
                return Number.isFinite(yy)&&Math.abs(y-yy)<.95&&this.space(G,xx,yy,zz,v.def.W/2+.2,v)
              }))continue
            }else{
              const [u,w]=G.brothers.collideCircle(x,z,.48,y)
              if(Math.hypot(u-x,w-z)>.035)continue
            }
            best={x,y,z,heading:h};score=dist
          }
        }
      }
      if(best)break
    }
    return best
  },
  locked(G){
    return G.wanted?.holding?.()||G.royale?.active||G.shipment?.active||G.outbreak?.active||G.stadium?.active||G.net63?.game||G.net63?.play?.cur||G.racing?.race||G.waterRace79?.active||G.streetRaces?.st||G.flight?.active||G.drone?.active||G.parachute?.state||G.transit?.ride||G.interiors?.homeTV?.seated||G.duty34||G.stack72
  },
  stop(B,m,v,p){
    Object.assign(m,p,{swimming:false})
    B.vel.x=B.vel.z=B.speedNow=B.stillT=0;B.revHold=false
    B.cam.yaw=p.heading+Math.PI;B.cam.pitch=.28;B.cam.cine=null
    if(v){
      Object.assign(v,p,{v:0,sp:0,ph:null,_sus:null,_air:null,steer:0,brake:false,reversing:false})
      B.G.carDyn.loose.delete(v)
    }
    B.G.parkour?.reset()
  },
  request(G){
    const B=G.brothers,m=B.me,v=B.vehicleOf(m),say=s=>G.hud.toast(s,3)
    if(this.locked(G))return say("Return to free roam first")
    if(m.inside){
      const site=G.interiors.byId.get(m.inside)
      if(site&&site.ay&&Number.isFinite(site.dx)&&Number.isFinite(site.dz)){
        G.interiors.leave(site);return
      }
      return say("Use the exit for this activity")
    }
    if(v&&Math.abs(v.sp||v.v||0)>3)return say("Stop the vehicle before recovering")
    if(G._needGround&&G._wait916<12)return say("Waiting for the streets to load")
    let p=this.spot(G,m,v)
    if(!p)return say("No safe road nearby. Try again once the area has loaded.")
    if(G.boat?.driving)G.boat.leave()
    if(G.boards?.mode==="skate")G.boards.stepOff()
    else if(G.boards?.riding)G.boards.putDown()
    this.stop(B,m,v,p);G._needGround=false;G._wait916=0
    say(v?"Vehicle back on the road":"Moved to a clear roadside")
  },
  ground(G,dt,start){
    if(!G._needGround){G._wait916=0;G._sent916=false;return}
    const B=G.brothers,m=B.me
    G._wait916=(G._wait916||0)+dt
    if(G._wait916<22||G._sent916||this.locked(G)||m.inside||G.boat?.driving)return
    if(Number.isFinite(G.tiles.terrain(m.x,m.z)))return
    const v=B.vehicleOf(m),p=this.spot(G,m,v)
    if(p){this.stop(B,m,v,p);G._needGround=false;G.hud.toast("Ground unavailable · moved to a nearby road",4);return}
    if(G.tiles.pending?.size&&G._wait916<50)return
    G._sent916=true
    this.stop(B,m,v,{x:start.x,y:0,z:start.z,heading:start.h})
    G.hud.toast("Ground unavailable · returning to Woodley",5)
  }
}
