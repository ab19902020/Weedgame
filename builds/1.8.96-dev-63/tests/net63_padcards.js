// every new card with a pretend controller: which button is marked, does left/right move the mark, does X press it. Presses are recorded and stopped, nothing is started
window.ev=window.__ev;window.PT||=setInterval(()=>GC.controller.poll(.016),16);
window.wait||=ms=>new Promise(r=>setTimeout(r,ms));const g=GC,out=[];window.REC=[];window.TRAP??=(addEventListener('click',e=>{const b=e.target.closest?.('button');if(b&&window.TRAPON){REC.push(b.textContent.trim().slice(0,24));e.stopImmediatePropagation();e.preventDefault()}},true),1);
for(const [n,bg,show,hide] of window.CARDS){let r=n.padEnd(15);try{window.TRAPON=false;await new Function('return(async()=>{'+show+'})()')();await W8(2200);window.TRAPON=true;REC.length=0;const press=async i=>{const k=REC.length;await PAD.tap(i);await W8(60);return REC.slice(k).join('+')||'-'};
 r+='X:'+await press(0);await PAD.tap(15);r+=' | right,X:'+await press(0);await PAD.tap(14);r+=' | left,X:'+await press(0);await PAD.tap(13);r+=' | down,X:'+await press(0);window.TRAPON=false}catch(e){r+='ERR '+e.message}window.TRAPON=false;if(hide)try{await new Function('return(async()=>{'+hide+'})()')()}catch{}await W8(250);out.push(r)}
return out.join('\n')
