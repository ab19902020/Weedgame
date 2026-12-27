const R={},g=GC,me=g.brothers.me,pd=__ev('pad89'),T=()=>document.getElementById("toast")?.textContent,L=()=>[...document.querySelectorAll("#list89 .grid89 button")].map(b=>b.textContent);
R.me=me.vehicle;await PX.wait(100);await PX.press(8,600);await PX.wait(80);R.carList=L();await PX.press(8,60);await PX.wait(60);R.shareShuts=!pd.top;
// settings page: names, swap, one changed button
pd.page();await PX.wait(100);R.focus=document.activeElement?.dataset?.k;await PX.press(15);await PX.wait(50);R.names=pd.d.names;R.body1=document.body.className;await PX.press(15);await PX.wait(50);R.names2=pd.d.names;R.cls=document.body.className;await PX.press(14);await PX.press(14);R.names3=pd.d.names;
await PX.press(13);await PX.wait(40);R.f2=document.activeElement?.dataset?.k;await PX.press(15);await PX.wait(50);R.stk=pd.of()?.stk;await PX.press(14);await PX.wait(50);R.stk0=pd.of()?.stk;
return R;
