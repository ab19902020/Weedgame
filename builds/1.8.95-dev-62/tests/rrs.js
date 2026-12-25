const R=GC.racing.race;return (R?' t '+R.t.toFixed(0)+' '+R.state:'no race')+'\n'+Object.entries(RRR).map(([k,v])=>k+': '+v).join('\n\n')
