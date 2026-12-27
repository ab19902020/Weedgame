// the set-up: a pad nobody knows, with its buttons in a strange order
const R={},pd=__ev('pad89');const order=[5,2,9,0,1,3,4,6,7,8,10,11,12,13,14,15],RF=()=>new Promise(r=>requestAnimationFrame(r)),W=ms=>new Promise(r=>setTimeout(r,ms));
PX.make({id:"ZX-9 pad",mapping:"",n:16,axes:[0,0,0,0]});pd.read();pd.wizard();await W(450);
for(let i=0;i<16;i++){PX.b(order[i],1);await W(90);PX.b(order[i],0);await W(230)}
const ax=[2,3,0,1];for(let i=0;i<4;i++){PX.ax(ax[i],i===3?-1:1);await W(90);PX.ax(ax[i],0);await W(230)}
await W(100);R.open=!!document.getElementById("wiz89");R.map=pd.d.pads["ZX-9 pad"];pd.top?.shut();await W(50);pd.read();
const t=i=>{PX.b(i,1);const o=pd.read().buttons.map((b,j)=>b.pressed?j:-1).filter(j=>j>=0).join();PX.b(i,0);pd.read();return o};R.res=order.map(t).join(" ");PX.ax(2,1);PX.ax(1,-1);R.ax=[...pd.read().axes];PX.ax(2,0);PX.ax(1,0);delete pd.d.pads["ZX-9 pad"];pd.save();PX.make();pd.read();return R;
