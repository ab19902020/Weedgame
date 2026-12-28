# hats cut to the head that wears them; made hair and the character's own hair go under them
before(A,'var CG=class{constructor(t){this.G=t,this.byKey=new Map,t.tiles.listeners.push(',src('hats92.js')+'\n')
rep(A,'(f.hat!=="none"&&!t.hat45&&t.root?.parent)||(f.gear!=="none"','(f.gear!=="none"')
rep(A,'let f=this.fit,aKey=`${f.hat}|${f.gear}`;','let f=this.fit,aKey=f.gear;')
rep(A,'for(const old of [t.hat45,t.gear45])if(old){const mats=new Set;','for(const old of [t.gear45])if(old){const mats=new Set;')
rep(A,'      if(t.hat45){t.hat45.removeFromParent();t.hat45=null}\n      if(t.gear45)','      if(t.gear45)')
rep(A,'let hm=buildHat45(f.hat),gm=null;','let gm=null;')
rep(A,'      if(hm&&t.root?.parent){t.root.parent.add(hm);t.hat45=hm}\n','')
rep(A,'if(t.hat45||t.gear45)this.driveAttach(t);\n  }','hats92(this,t);if(t.hat45||t.gear45)this.driveAttach(t);\n  }')
rep(A,'''t.hat45.visible=show&&!t.helmet?.visible;
      if(t.hat45.visible&&hb)this.placeOnBone(t,hb,t.hat45);''','''t.hat45.visible=show&&!t.helmet?.visible&&(t.wearing?.mesh||t.calMeshes?.[0])?.visible!==false;''')
import re as _re
_i=F[A].index('function buildHat45(hatKey){');_j=F[A].index('\nfunction ',_i+30);F[A]=F[A][:_i]+F[A][_j+1:]
