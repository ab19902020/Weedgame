# 1.8.94: feet that stay where they are put, strides that fit the speed, steps on the turn, kerbs and slopes (gait61.js)
before(A,'var sD=class{',src('gait61.js')+'\n')
# nobody goes from standing to full speed in one frame, unless they are running for it
rep(A,'d=h>0?h*1.16+.22:1.25,u=s/t,f=i/t,p=Math.hypot(u,f);','d=h>0?h*1.16+.22:1.25,u=s/t,f=i/t,p=Math.hypot(u,f);if(h>0&&!o14.officer&&!o14.infected&&o14.pose!=="flee"&&!(o14.reactT>0))d=Math.min(d,Math.max(.3,(o14.gaitSpeed||0)+.12+t*3.4));')
# the detailed characters walk the same way
rep(A,'-g,u.extra){for(let[w,M]of u.base)w.quaternion.copy(M);u.extra=false}','-g,unrig61(u),u.extra){for(let[w,M]of u.base)w.quaternion.copy(M);u.extra=false}')
rep(A,'fut(u,!l.react&&!l.fight&&!l.dead&&(f.clip===d.walk||f.clip===d.run)&&u.travel>0,s)}if(','riggait61(u,l,d,s,f.clip)||fut(u,!l.react&&!l.fight&&!l.dead&&(f.clip===d.walk||f.clip===d.run)&&u.travel>0,s)}else if(!d.hero)riggait61(u,l,d,s,f.clip);if(')
rep(A,'p.timeScale=Math.min(2.65,u.travel*p.getClip().duration/(w*s))}','const r9=u.travel*p.getClip().duration/(w*s),q9=r9<1?r9**.6:r9**.74;p.timeScale=Math.min(2.65,q9);u.amp61=q9>0?Math.max(.5,Math.min(1.24,r9/q9)):1}else if(!d.hero)u.amp61=1;')
rep(A,'(l.fight||f.clip===d.walk||f.clip===d.run)){let w=u.turnActor===l.id?u.turnAngle:x,M=x-w;x=w+Math.atan2(Math.sin(M),Math.cos(M))*-Math.expm1(-(l.fight?24:15)*s)','(l.fight||f.clip===d.walk||f.clip===d.run||f.clip===d.idle)){let w=u.turnActor===l.id?u.turnAngle:x,M=x-w;x=w+(l.fight?Math.atan2(Math.sin(M),Math.cos(M))*-Math.expm1(-24*s):Math.max(-5.2*s,Math.min(5.2*s,Math.atan2(Math.sin(M),Math.cos(M))*-Math.expm1(-(f.clip===d.run?11:8.5)*s))))')
