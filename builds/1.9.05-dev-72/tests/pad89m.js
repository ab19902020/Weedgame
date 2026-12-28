// Android hands a press on the DualShock's touchpad to the page as a mouse click: it has to open the map, and shut it again
const pd=__ev('pad89'),R={};Object.defineProperty(navigator,'userAgent',{value:'Mozilla/5.0 (Linux; Android 14) Mobile',configurable:true});PX.make({id:'Wireless Controller'});await PX.wait(100);pd.mouse();await PX.press(2,50);await PX.wait(80);
const c=document.querySelector('canvas'),ev=(t,o={})=>c.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,pointerId:9,pointerType:'mouse',clientX:300,clientY:200,...o})),map=()=>!document.getElementById('map').hidden;
let clicks=0;c.addEventListener('pointerdown',()=>clicks++);ev('pointerdown');await PX.wait(60);ev('pointerup');await PX.wait(80);R.map=map();R.clicks=clicks;await PX.press(1,60);await PX.wait(80);R.shut=!map();
ev('pointerdown',{pointerType:'touch'});ev('pointerup',{pointerType:'touch'});await PX.wait(80);R.finger=[clicks,map()];delete navigator.userAgent;return R;
