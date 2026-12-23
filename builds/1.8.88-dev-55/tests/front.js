// view a site's front from outside
Q.front=async(s,d=13,h=3,side=4)=>{const hd=s.door.heading;/* outward */let nx=s.dx-s.wx,nz=s.dz-s.wz;const l=Math.hypot(nx,nz)||1;nx/=l;nz/=l;
 // outward = away from building centre
 const cx=s.o[0]+s.ax[0]*s.W/2+s.ay[0]*s.D/2,cz=s.o[1]+s.ax[1]*s.W/2+s.ay[1]*s.D/2;if((s.dx-cx)*nx+(s.dz-cz)*nz<0){nx=-nx;nz=-nz}
 await Q.go(s.dx+nx*(d+4),s.dz+nz*(d+4));const y=GC.brothers.me.y;
 Q.cam([s.dx+nx*d-nz*side,y+h,s.dz+nz*d+nx*side],[s.dx,y+2.6,s.dz],55);Q.hud(false);await Q.frames(3);return Q.info()};
