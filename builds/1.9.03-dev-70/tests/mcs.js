AR.F=TR.F=[];TR.S=1;TR.scale(1);await TR.hour(14);const L=[];for(let i=0;i<60;i++)L.push([-819.5-3.35*i,46-.02*i,-16506.9+2.09*i]);await TR.go(L[0][0],L[0][2],5000);window.RES="here";
for(const [n,k,h] of [["a",0,5],["b",12,5],["c",25,9],["d",40,5]]){const p=L[k],q=L[k+6];TR.cam=()=>({e:[p[0],p[1]+h,p[2]],a:[q[0],q[1]-1,q[2]],fov:62});for(let i=0;i<6;i++){TR.frame(1/30);await PF.wait(50)}await TR.pic(n,2)}
TR.cam=null;return"ok"
