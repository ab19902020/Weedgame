// a pretend gamepad: PAD.tap(button), PAD.b[button]=1
window.PAD={b:Array(18).fill(0),ax:[0,0,0,0],async tap(i,ms=120){this.b[i]=1;await W8(ms);this.b[i]=0;await W8(120)}};
navigator.getGamepads=()=>[{connected:true,mapping:"standard",index:0,id:"pretend",axes:PAD.ax,buttons:PAD.b.map(v=>({pressed:!!v,value:v})),vibrationActuator:null}];
