const R={},g=GC,pd=__ev('pad89');await PX.press(1);await PX.wait(60);R.shut=!pd.top;
// change ✕ and ○ through the page's own code
pd.page();const s=pd.top.querySelector('[data-k=m0]');s.value="1";s.dispatchEvent(new Event("change"));R.map=pd.of()?.map?.slice(0,4);pd.top.shut();
PX.b(0,1);R.v=pd.read().buttons.map(b=>+b.pressed).join("");PX.b(0,0);delete pd.d.pads[pd.raw.id];pd.save();
// unknown pads
const t=(o,f)=>{PX.make(o);const p=PX.p;pd.read();f(p);const q=pd.read();return[pd.kind,q.buttons.map((b,i)=>b.pressed?i:-1).filter(i=>i>=0).join(),q.axes.map(v=>+v.toFixed(2)).join()]};
const ua=Object.getOwnPropertyDescriptor(Navigator.prototype,"userAgent");
R.xpad=t({id:"045e-028e-Microsoft X-Box 360 pad",mapping:"",n:11,axes:[0,0,-1,0,0,-1,0,0]},p=>{PX.b(3,1);p.axes[5]=1;p.axes[6]=-1;p.axes[3]=.5});
R.di=t({id:"USB Gamepad (Vendor: 0079 Product: 0006)",mapping:"",n:13,axes:[0,0,0,0,0,0,0,0,0,1.2857]},p=>{PX.b(1,1);p.axes[9]=.714286;p.axes[5]=-.8});
R.nin=t({id:"Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)"},p=>{PX.b(1,1)});R.words=pd.words("△ use, L2 aim, Share (View), ○ Circle (B)");
R.xb=t({id:"Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)"},p=>{PX.b(3,1)});R.words2=pd.words("△ use, L2 aim, Share (View), ○ Circle (B)");
// two pads: the one that is used counts
const A=PX.make();const B={...A,index:1,id:"Xbox Wireless Controller 2",buttons:A.buttons.map(b=>({...b})),axes:[0,0,0,0]};PX.L=[A,B];pd.read();PX.b(0,1,A);const k1=pd.read().index;PX.b(0,0,A);pd.read();PX.b(3,1,B);const k2=pd.read().index;PX.b(3,0,B);const k3=pd.read().index;PX.b(0,1,A);const k4=pd.read().index;PX.b(0,0,A);R.two=[k1,k2,k3,k4];
PX.make();pd.read();return R;
