# the new crowd: 58 textured people with recorded movement (people58.js) in place of the plain figures
A='app.js'
before(A,'function kft(o14){o14.geo.setIndex(null)',src('people58.js'))
rep(A,'this.shadowsOn=!!e,this.rigs=new nF(t),','this.shadowsOn=!!e,this.rigs=new nF(t),this.c58=new Crowd58(t,!!e),')
rep(A,'let v=M.x-e.x,E=M.z-e.z,T=v*v+E*E;if(T>u)continue;let k=T<=p;if(g&&!k&&!g(M.x,(M.y||0)+1,M.z,2))continue;','let v=M.x-e.x,E=M.z-e.z,T=v*v+E*E;if(T>u)continue;let k=T<=p;if(g&&!k&&!g(M.x,(M.y||0)+1,M.z,2))continue;if(c58&&c58.can(M)&&c58.take(M,T,k))continue;')
rep(A,'for(let M=0;M<b.length;M++)b[M]=0,y[M]=false;for(let M of t){','for(let M=0;M<b.length;M++)b[M]=0,y[M]=false;const c58=this.c58?.ready?this.c58:null;c58&&c58.begin(e,Math.min(.1,i||0),P.time||0);for(let M of t){')
rep(A,'let w=0;for(let M=0;M<3;M++)this.sets[M].mesh.castShadow=','c58&&c58.end();let w=0;for(let M=0;M<3;M++)this.sets[M].mesh.castShadow=')
# ordinary people no longer borrow the few heavy rigs: those are for the story, the police and the player
rep(A,'function hVt(o14,t=false){return ','function hVt(o14,t=false){if(PPL58&&o14.id!=="brother0"&&!o14.previewRole&&!o14.story&&!o14.officer&&o14.rig!=="firefighter"&&!o14.mxBike&&PPL58.can(o14))return null;return ')

# city centres are busy places too, not only the towns of the county
rep(A,'return e}var Zjt=.5,','for(const[s,i,n]of BUSY58)e=Math.max(e,Math.min(1,1.45*(1-Math.hypot(o14-s,t-i)/n)));return e}var BUSY58=[[-4595,-9900,5200],[-1700,-10230,2600],[3010,-9230,1500],[-12104,-5182,2300],[-11524,-10520,1900],[-2100,-15566,2300]],Zjt=.74,')
