# the zombie screens' own look: look65.css, look65.js (after look64, which it builds on)
A='app.js'
F['hud.css']+='\n'+src('look65.css')
before(A,'function report64(el){',src('look65.js'))
rep(A,"  sub.before(hero)\n","  sub.before(hero)\n  try64(tally65,hero,parseInt(match[1]||match[2]))\n")
rep(A,"  el.querySelector('.swNew')?.classList.add('stamp64')\n","  el.querySelector('.swNew')?.classList.add('stamp64')\n  const hero=el.querySelector('.swReport>strong');try64(tally65,hero,parseInt(hero?.textContent.match(/^WAVE (\\d+)/i)?.[1]))\n")
