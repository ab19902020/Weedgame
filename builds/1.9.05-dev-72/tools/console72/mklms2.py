import re
s=open('lms_raw.js',encoding='utf8').read()
def rep(a,b,n=1):
    global s
    c=s.count(a)
    assert c==n or n==0 and c>0,(c,a[:90]); s=s.replace(a,b)
i=s.index('const Renderer = {'); j=s.index('const initGame = (')
R=s[i:j]
k=R.index('drawItemBox:')
D=R[k:]
D=re.sub(r"ctx\.shadowBlur = \d+; ?",'',D); D=re.sub(r"ctx\.shadowColor = [^;]+; ?",'',D)
R=R[:k]+D
s=s[:i]+R+s[j:]
rep("bGrad.addColorStop(1, getRgba(p.body, 0.5));","bGrad.addColorStop(1, shade(p.body, .62));")
rep("Sfx.init(); Sfx.playUI(); Sfx.updateFuseSound(0); keys.current = {}; actionPrimaryBtn.current = false; actionSecondaryBtn.current = false; touchDpad.current = {x:0, y:0};","Sfx.updateFuseSound(0);")
rep("lastTimeRef.current = 0; G.stop = 0; setView('playing');","G.stop = 0;")
a=s.index("const cRes = Math.min(RES"); b=s.index('\n',a); s=s[:a]+s[b+1:]
rep(", currentRes: cRes,",", time: 0, clock: 0,")
rep("`BOT ${i+1}`","G.names[i % G.names.length]")
rep("`P${i+1}`, team, i)","G.humans > 1 ? `P${i+1}` : 'YOU', team, i)")
# the clock counts seconds, not pictures
rep("if (s.frame % 60 === 0 && s.timer > 0) {","s.time += dt; s.clock += dt;\n    if (s.clock >= 1000) { s.clock -= 1000; if (s.timer > 0) {")
rep("s.fallingBlocks.push({ c: tile.c, r: tile.r, y: -400, timer: 30 }); s.hurryUpIndex++;\n        }\n    }","s.fallingBlocks.push({ c: tile.c, r: tile.r, y: -400, timer: 30 }); s.hurryUpIndex++; if (s.hurryUpIndex === 1) G.hurry();\n        }\n    } }")
rep("[[0,0],[1,0],[0,1],[1,1]].forEach(d => { const idx = (br+d.r)*s.cols + (bc+d.c); if (s.board[idx] === 2) { s.board[idx] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(bc+d.c, br+d.r, s.theme.id); Sfx.playDrop(); } });",
    "[[0,0],[1,0],[0,1],[1,1]].forEach(([dc,dr]) => { const idx = (br+dr)*s.cols + (bc+dc); if (s.board[idx] === 2) { s.board[idx] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(bc+dc, br+dr, s.theme.id); Sfx.playDrop(); } });")
rep("if (s.board[nr * s.cols + nc] === 1) break; expandExplosion(nc, nr, 500, false, false); if (s.board[nr * s.cols + nc] === 2) break;","const was = s.board[nr * s.cols + nc]; if (was === 1) break; expandExplosion(nc, nr, 500, false, false); if (was === 2) break;")
# hands on the controls
a=s.index("const gpData = getGamepadData();"); b=s.index('\n',a); s=s[:a]+s[b+1:]
a=s.index("const gp = gpData[p.humanIdx];"); b=s.index("if (p.skullTimer > 0 && Math.floor(p.skullTimer / 1000) % 2 === 0)",a)
s=s[:a]+"const o = G.os.in.get(p.humanIdx); kx = o.x; ky = o.y; if (Math.abs(kx) > Math.abs(ky) * 2.2) ky = 0; else if (Math.abs(ky) > Math.abs(kx) * 2.2) kx = 0; reqBomb = !!o.hit[0]; reqAction = !!(o.hit[1] || o.hit[2]);\n        "+s[b:]
rep("if (kx !== 0 && ky !== 0 && (!gp || !gp.connected)) { kx *= 0.707; ky *= 0.707; }","")
a=s.index("if (p.humanIdx === 0) { keys.current"); b=s.index('\n',a); s=s[:a]+s[b+1:]
rep("if (reqBomb && (!p.lastBombReq || Date.now() - p.lastBombReq > 200)) { handleBombDrop(p); p.lastBombReq = Date.now(); }","if (reqBomb) handleBombDrop(p);")
rep("if (reqAction && (!p.lastSecReq || Date.now() - p.lastSecReq > 250)) { handleSecondaryAction(p); p.lastSecReq = Date.now(); }","if (reqAction) handleSecondaryAction(p);")
rep("lastBombReq: Date.now() + 500, lastSecReq: Date.now() + 500, botAggro: isBot ? 0.4 + Math.random() * 0.6 : 0,","botAggro: isBot ? (0.4 + Math.random() * 0.6) * G.skill.aggro : 0, ko: 0,")
rep("(isBot ? 4.2 * mode.botSpeed : 4.8)","(isBot ? 4.2 * mode.botSpeed * G.skill.speed : 4.8)")
rep("bot.botTimer = 60 + Math.random() * 60;","bot.botTimer = (60 + Math.random() * 60) * G.skill.think;")
# who sent whom home
rep("const processDeath = (p) => {\n      const s = G.s;","const processDeath = (p, by) => {\n      const s = G.s; if (s.winner) return;")
rep("else { processDeath(p); G.stop = 80; }","else { processDeath(p, e.owner); G.stop = 80; }")
rep("if (p.lives <= 0) { p.alive = false;","if (by && by !== p.id) { const k = s.players.find(q => q.id === by); if (k) k.ko++; }\n      if (p.lives <= 0) { p.alive = false; G.out(p, by);")
rep("Sfx.playPowerup(effect.id, audioIntensity);","Sfx.playPowerup(effect.id, audioIntensity); if (!p.isBot) G.got(effect.id, p);")
rep("ctx.save(); ctx.translate(cx, drawY); ctx.scale(Math.abs(Math.sin(time*2.5 + cx)), 1);","ctx.save(); ctx.translate(cx, drawY); ctx.scale(.82 + .18 * Math.sin(time*2.5 + cx), 1);")
rep("ctx.fillStyle = '#111'; ctx.font = 'bold 16px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(type.icon, 0, 1);","ctx.fillStyle = '#111'; ctx.font = 'bold 18px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(type.icon, 0, 1); ctx.textBaseline='alphabetic';")
rep("ctx.fillStyle = '#FFF'; ctx.font = '8px RG,sans-serif'; ctx.textAlign='center';","ctx.fillStyle = '#FFF'; ctx.font = 'italic 800 13px RG,sans-serif'; ctx.textAlign='center';")
# the old block pictures are not needed: the arena has its own
i=s.index('  drawFloor: (ctx'); j=s.index('  drawItemBox:'); s=s[:i]+s[j:]
rep("const MAP_THEMES = { CLASSIC: { id: 'CLASSIC', name: 'CLASSIC' }, NIGHT: { id: 'NIGHT', name: 'NEON' }, RETRO: { id: 'RETRO', name: 'RETRO' } };",
 "const MAP_THEMES = { CLASSIC: { id: 'CLASSIC', name: 'CLASSIC' }, NIGHT: { id: 'NIGHT', name: 'NEON' }, RETRO: { id: 'RETRO', name: 'RETRO' }, SILO: { id: 'SILO', name: 'THE SILO' }, BEACH: { id: 'BEACH', name: 'SEASIDE' } };")
open('lms_core.js','w',encoding='utf8').write(s)
print(len(s))
