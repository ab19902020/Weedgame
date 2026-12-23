    // (dev-54) the entrance itself: one leaf for a house, a glazed pair for a shop, and stone steps down to the ground
    if(entry){
     const L=l+trim,R=r-trim,B=lo+trim*.2,T=hi-trim,W=R-L
     if(pair54){
      if(!show)rect(L,R,B,T,20,depth);else
      rect(L,R,B,T,25,depth)
      for(const [a,b] of [[L,L+.07],[mid-.055,mid-.004],[mid+.004,mid+.055],[R-.07,R]])rect(a,b,B,T,26,depth+.03)
      rect(L,R,B,B+.2,26,depth+.028);rect(L,R,T-.09,T,26,depth+.028)
      if(detail)for(const s of [-1,1])rect(mid+s*.105-.016,mid+s*.105+.016,.78,1.42,24,depth+.075)
     }else face(point(L,B,depth),point(R,B,depth),point(R,T,depth),point(L,T,depth),22,[[-W/2,0],[W/2,0],[W/2,T-B],[-W/2,T-B]])
     if(detail&&emit.ground){
      const q=point(mid,0,.45),g=emit.ground(q[0],q[2]),gap=g==null?0:base+lo-g
      if(gap>.03&&gap<2.4){
       const N=Math.max(1,Math.min(9,Math.ceil(gap/.19))),rise=gap/N,w=hw+(pair54?.22:.17)
       for(let s=0;s<N;s++){
        const y=lo-s*rise-(s?0:.012),d0=s?.42+(s-1)*.29:0,d1=.42+s*.29,A=mid-w,C=mid+w,foot=lo-gap-.25
        emit(point(A,y,d1),point(C,y,d1),point(C,y,d0),point(A,y,d0),[0,1,0],[[A,d1],[C,d1],[C,d0],[A,d0]],[floor,seed,cls,style*32+23])
        face(point(A,s===N-1?foot:y-rise,d1),point(C,s===N-1?foot:y-rise,d1),point(C,y,d1),point(A,y,d1),23)
        for(const [u,k] of [[A,-1],[C,1]])emit(point(u,foot,d0),point(u,foot,d1),point(u,y,d1),point(u,y,d0),[dx*k,0,dz*k],null,[floor,seed,cls,style*32+23])
       }
       if(!pair54)emit(point(mid-.36,lo-.002,.37),point(mid+.36,lo-.002,.37),point(mid+.36,lo-.002,.05),point(mid-.36,lo-.002,.05),[0,1,0],null,[floor,seed,cls,style*32+28])
      }
     }
    }
