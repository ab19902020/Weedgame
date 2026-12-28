// Which walls carry paint: never the street front, seldom the back of a house, and only where the city really has it. They get no
// windows. Each goes to the game with its real height, and the gable above it if there is one.
const AZ76=[// centre, radius, how many of the side walls are painted, by thousand
 [-11900,-6230,520,820],[-12250,-5530,240,900],[-13100,-3780,620,560],[-11500,-6480,620,620],[-10500,-6580,520,520],[-12500,-5180,1000,260],[-13900,-4300,500,380],[-11300,-4050,600,420],
 [-893,-11228,560,620],[-3595,-8725,170,850],[-1700,-12300,500,300],
 // the home towns: a few side walls of shops and works, never a house
 [-7425,-2449,900,110,1],[7990,1707,680,80,1],[2051,2361,520,80,1],[-2770,-2200,460,80,1],[-3950,-380,440,80,1],[-1150,420,410,80,1],[-7580,-3920,460,80,1],[-7350,-480,420,80,1],[-5320,2680,400,80,1],[-3480,-4250,390,80,1],[-560,-4180,420,80,1],[-11850,-2150,450,80,1],
 [-1300,-15916,380,640],[-1900,-15300,420,220],[-11324,-9520,420,640],[-11900,-10500,300,200]];
let art76L=[];
function blind76(x,z,L,nx,nz,f,H,house){if(L<4.6||L>46||H<4.2)return false;let k=0;let hm=0;for(const a of AZ76)if((x-a[0])**2+(z-a[1])**2<a[2]*a[2]&&a[3]>k){k=a[3];hm=a[4]}if(!k||hm&&(house||H>13))return false;let h=(Math.imul(Math.round(x*2),374761393)^Math.imul(Math.round(z*2),668265263))>>>0;h=Math.imul(h^h>>>13,1274126177)>>>0;h=(h^h>>>16)>>>0;const d=f?nx*f.nx+nz*f.nz:0;return h%1000<k&&d<.5&&!(d<-.5&&(house||h>>>10&1))}
