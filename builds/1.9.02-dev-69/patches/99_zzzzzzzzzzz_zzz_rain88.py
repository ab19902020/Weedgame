# under a closed cloud the air is grey, not clear-sky blue, and darkest near the horizon: the sky itself, the light it gives and what wet roads mirror
A='app.js'
rep(A,'r=HVt(a).toVar(),l=ke(r,1).toVar(),c=a.y;return _s(c.greaterThan(-.004)','r0=HVt(a).toVar(),r=Q(r0,H($t(r0,H(.2126,.7152,.0722))).mul(H(.95,1,1.07)).mul(Q(z(1),z(.66),Z.cloudDark)).mul(Q(z(.62),z(1),K(0,.55,a.y))),K(.7,.97,Z.cover)).toVar(),l=ke(r,1).toVar(),c=a.y;return _s(c.greaterThan(-.004)')
# and by day it is dull, not dark: the eye opens up under thick cloud
rep(A,'if(et.ibl)C.environmentIntensity*=1-L.env*open;','if(et.ibl)C.environmentIntensity*=1-L.env*open;{const k88=d*Math.max(0,Math.min(1,(cv-.6)/.35))*Math.min(1,.3+.9*Z.cloudDark.value);T.toneMappingExposure*=1+.3*k88;F.intensity*=1+.45*k88}')
# a drop that has faded out in front of the eye must not leave its shape in the contact shade (dark bars across the picture)
rep(A,'n.colorNode=ke(l,f.mul(Q(z(.2),z(.46),Z.rain)).mul(c))}','n.colorNode=ke(l,f.mul(Q(z(.2),z(.46),Z.rain)).mul(c));n.maskNode=f.mul(c).greaterThan(.1)}')
# after a long jump (a journey, a new place) the whole sky is drawn afresh at once: no straight line between old and new clouds
rep(A,'jump62(o14,js62)&&(q62&&(q62=0,part62(false)),u=true)','(jump62(o14,js62)|far88(o14.camera.position,js62))&&(q62&&(q62=0,part62(false)),u=true)')
before(A,'function jump62(o14,s){','function far88(p,s){const f=s.f88;const y=!!f&&Math.hypot(p.x-f[0],p.z-f[1])>220;if(f){f[0]=p.x;f[1]=p.z}else s.f88=[p.x,p.z];return y}\n')
