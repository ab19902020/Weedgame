window.PASSLOG=[];const o=[];for(let i=0;i<(window.PN||4);i++){PASSLOG.length=0;MY(1/60,true);o.push('--- '+i+'\n'+PASSLOG.join('\n'))}window.PASSLOG=null;return o.join('\n')
