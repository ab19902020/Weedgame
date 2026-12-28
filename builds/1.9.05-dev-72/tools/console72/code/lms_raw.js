const MAP_SIZES = {
  TINY: { cols: 11, rows: 9, name: 'DUEL (11x9)', max: 4 },
  SMALL: { cols: 15, rows: 11, name: 'ARENA (15x11)', max: 4 },
  MEDIUM: { cols: 19, rows: 13, name: 'STADIUM (19x13)', max: 6 },
  LARGE: { cols: 25, rows: 15, name: 'WARZONE (25x15)', max: 8 },
  HUGE: { cols: 31, rows: 19, name: 'MEGALOPOLIS', max: 8 }
};
const MAP_THEMES = { CLASSIC: { id: 'CLASSIC', name: 'CLASSIC' }, NIGHT: { id: 'NIGHT', name: 'NEON' }, RETRO: { id: 'RETRO', name: 'RETRO' } };
const POWERUPS = {
  BOMB: { id: 1, icon: '💣', color: '#111', bg: '#475569', text: 'BOMB UP' }, FIRE: { id: 2, icon: '🔥', color: '#FF0000', bg: '#FDE047', text: 'FIRE UP' },
  SPEED: { id: 3, icon: '🛼', color: '#0055FF', bg: '#7DD3FC', text: 'SPEED UP' }, KICK: { id: 4, icon: '🥾', color: '#8B4513', bg: '#FDBA74', text: 'KICK' },
  PUNCH: { id: 5, icon: '🥊', color: '#DC2626', bg: '#FCA5A5', text: 'PUNCH' }, MEGA: { id: 6, icon: '☢️', color: '#9333EA', bg: '#D8B4FE', text: 'MEGA BOMB' },
  DIRTY: { id: 7, icon: '☣️', color: '#16A34A', bg: '#86EFAC', text: 'DIRTY BOMB' }, SKULL: { id: 8, icon: '☠️', color: '#111', bg: '#94A3B8', text: 'CURSED' },
  SHIELD: { id: 9, icon: '🛡️', color: '#0891B2', bg: '#67E8F9', text: 'SHIELD' }, GHOST: { id: 10, icon: '👻', color: '#475569', bg: '#F1F5F9', text: 'GHOST' },
  GLOVE: { id: 11, icon: '🧤', color: '#FFF', bg: '#3B82F6', text: 'GLOVE' }, HEART: { id: 13, icon: '❤️', color: '#DB2777', bg: '#F9A8D4', text: '1-UP' },
  DINO: { id: 16, icon: '🦖', color: '#16A34A', bg: '#4ADE80', text: 'DINO MOUNT' }, MECH: { id: 17, icon: '🤖', color: '#64748B', bg: '#94A3B8', text: 'MECH SUIT' },
  HORSE: { id: 18, icon: '🐎', color: '#92400E', bg: '#F59E0B', text: 'HORSE MOUNT' }, DOLPHIN: { id: 19, icon: '🐬', color: '#0284C7', bg: '#7DD3FC', text: 'AQUA MOUNT' }
};
const GAME_MODES = {
  CLASSIC: { id: 'classic', name: 'CLASSIC', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.8 },
  TEAM_3V3: { id: 'team', name: 'TEAM BATTLE', isTeam: true, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.9 },
  BOSS: { id: 'boss', name: 'BOSS RAID', isTeam: true, timer: 300, suddenDeath: false, startLives: 3, botSpeed: 0.9 },
  CRAZY: { id: 'crazy', name: 'CRAZY MOUNTS', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 1.0 },
  HARDCORE: { id: 'hardcore', name: 'EXPERT', isTeam: false, timer: -1, suddenDeath: false, startLives: 1, botSpeed: 1.25 },
  CUSTOM: { id: 'custom', name: 'CUSTOM BATTLE', isTeam: false, timer: 180, suddenDeath: true, startLives: 1, botSpeed: 0.9 }
};
const HELMETS = [
  { id: 0, name: 'NONE' }, { id: 1, name: 'KNIGHT' }, { id: 2, name: 'NINJA' }, { id: 3, name: 'CROWN' }, 
  { id: 4, name: 'ASTRO' }, { id: 5, name: 'CYBER' }, { id: 6, name: 'WIZARD' }, { id: 7, name: 'SAMURAI' }, 
  { id: 8, name: 'SPARTAN' }, { id: 9, name: 'VIKING' }, { id: 10, name: 'NEKO' }, { id: 11, name: 'HALO' },
  { id: 12, name: 'PIRATE' }, { id: 13, name: 'ALIEN' }, { id: 14, name: 'PUMPKIN' }, { id: 15, name: 'HORNS' },
  { id: 16, name: 'DEMON' }, { id: 17, name: 'ANGEL' }, { id: 18, name: 'DIVER' }, { id: 19, name: 'PLAGUE' },
  { id: 20, name: 'MUSHROOM' }
];
const GLOVES = [
  { id: 0, name: 'STANDARD' }, { id: 1, name: 'BOXING' }, { id: 2, name: 'CLAWS' }, 
  { id: 3, name: 'ROBOTIC' }, { id: 4, name: 'WRAPS' }, { id: 5, name: 'SPIKED' },
  { id: 6, name: 'ENERGY' }, { id: 7, name: 'HOOKS' }, { id: 8, name: 'FLAMING' }, { id: 9, name: 'SHIELDED' }
];
const SHOES = [
  { id: 0, name: 'SNEAKERS' }, { id: 1, name: 'HEAVY BOOTS' }, { id: 2, name: 'HOVER JETS' }, 
  { id: 3, name: 'TABI' }, { id: 4, name: 'BEAST CLAWS' }, { id: 5, name: 'SPRINGS' },
  { id: 6, name: 'WHEELS' }, { id: 7, name: 'NINJA SOCKS' }, { id: 8, name: 'CLEATS' }, { id: 9, name: 'MAGNETIC' }
];
const CUSTOM_COLORS = [
  '#FFFFFF', '#FF0055', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6', '#111111', '#EC4899', 
  '#06B6D4', '#EAB308', '#F97316', '#64748B', '#84CC16', '#D946EF', '#14B8A6', '#6366F1'
];
const BOT_COLORS = [
  { body: '#333333', glove: '#00FF00', shoe: '#00FF00', visor: '#FF0000' }, { body: '#FF0000', glove: '#0055FF', shoe: '#0055FF', visor: '#FFFF00' },    
  { body: '#0000FF', glove: '#FFFF00', shoe: '#FFFF00', visor: '#FF00FF' }, { body: '#F59E0B', glove: '#8B5CF6', shoe: '#8B5CF6', visor: '#10B981' },     
  { body: '#8B5CF6', glove: '#F59E0B', shoe: '#F59E0B', visor: '#FFFFFF' }, { body: '#10B981', glove: '#EC4899', shoe: '#EC4899', visor: '#FDE047' },
  { body: '#06B6D4', glove: '#EAB308', shoe: '#EAB308', visor: '#FF0055' }
];
const getRgba = (hex, alpha) => {
  let h = hex.replace('#', ''); if(h.length === 3) h = [...h].map(c => c+c).join('');
  return `rgba(${parseInt(h.substring(0,2),16)},${parseInt(h.substring(2,4),16)},${parseInt(h.substring(4,6),16)},${alpha})`;
};
const GameJuice = {
  particles: [], shockwaves: [], shakeIntensity: 0,
  triggerShake: (intensity) => { GameJuice.shakeIntensity = Math.max(GameJuice.shakeIntensity, intensity); },
  emitDebris: (c, r, themeId) => {
    if (GameJuice.particles.length > 500) return; const isRetro = themeId === 'RETRO';
    for(let i=0; i<10; i++) GameJuice.particles.push({ x: c*TILE_SIZE+TILE_SIZE/2, y: r*TILE_SIZE+TILE_SIZE/2, vx: (Math.random() - 0.5) * 16, vy: (Math.random() - 0.5) * 16 - 6, vz: 4 + Math.random()*8, life: 1.0, maxLife: 0.4 + Math.random()*0.5, color: isRetro ? '#E11D48' : ['#E68A45', '#C27A3E', '#A45D23'][Math.floor(Math.random()*3)], type: 'wood', size: 4 + Math.random()*5, rot: Math.random()*Math.PI*2, rotV: (Math.random()-0.5)*0.8 });
  },
  emitDust: (x, y, color='rgba(255,255,255,0.4)') => {
    if (GameJuice.particles.length > 500 || Math.random() > 0.4) return; 
    GameJuice.particles.push({ x, y: y+10, vx: (Math.random()-0.5)*2, vy: -Math.random()*2, vz: 0, life: 1.0, maxLife: 0.2 + Math.random()*0.2, color, type: 'dust', size: 2+Math.random()*3 });
  },
  emitSmoke: (x, y, color='#444') => {
     if (GameJuice.particles.length > 500) return;
     for(let i=0; i<2; i++) GameJuice.particles.push({ x: x + (Math.random()-0.5)*15, y: y + (Math.random()-0.5)*15, vx: (Math.random()-0.5)*3, vy: -5 - Math.random()*10, vz: 0, life: 1.0, maxLife: 0.3 + Math.random()*0.3, color, type: 'smoke', size: 6 + Math.random()*6 });
  },
  emitSparks: (x, y, color) => {
     if (GameJuice.particles.length > 500) return;
     for(let i=0; i<10; i++) GameJuice.particles.push({ x, y, vx: (Math.random()-0.5)*20, vy: (Math.random()-0.5)*20, vz: 5 + Math.random()*8, life: 1.0, maxLife: 0.3 + Math.random()*0.3, color, type: 'spark', size: 2 + Math.random()*3 });
  },
  emitText: (x, y, text, color='#FFD700') => { GameJuice.particles.push({ x, y, vx: 0, vy: -30, vz: 0, life: 1.5, maxLife: 1.5, text, type: 'text', color }); },
  emitShockwave: (x, y, color) => { GameJuice.shockwaves.push({ x, y, radius: 10, maxRadius: TILE_SIZE * 1.5, life: 1.0, color }); },
  update: (dt) => {
    if (GameJuice.shakeIntensity > 0) GameJuice.shakeIntensity *= 0.85;
    for (let i = GameJuice.shockwaves.length - 1; i >= 0; i--) { let sw = GameJuice.shockwaves[i]; sw.life -= (dt/400); sw.radius += 100 * (dt/1000); if (sw.life <= 0) GameJuice.shockwaves.splice(i, 1); }
    for (let i = GameJuice.particles.length - 1; i >= 0; i--) {
      let p = GameJuice.particles[i]; p.life -= (dt/1000);
      if (p.life <= 0) { GameJuice.particles.splice(i, 1); continue; }
      p.x += p.vx * (dt/16); p.y += p.vy * (dt/16);
      if (p.type === 'wood' || p.type === 'spark') {
          if (p.vz !== undefined) { p.y -= p.vz * (dt/16); p.vz -= 1.2 * (dt/16); if (p.vz < 0 && p.y > p.y + p.vz) { p.vz *= -0.5; p.vx *= 0.7; p.vy *= 0.7; } }
          if (p.type === 'wood') p.rot += p.rotV;
          if (p.type === 'spark') { p.vx *= 0.90; p.vy *= 0.90; }
      } else if (p.type === 'smoke' || p.type === 'dust') { p.size += 15 * (dt/1000); p.vx *= 0.95; p.vy *= 0.95; }
    }
  }
};
const BotAI = {
  getWalkable: (c, r, s, bot, ignoreBombC, ignoreBombR) => {
    if (c < 0 || c >= s.cols || r < 0 || r >= s.rows) return false;
    if (s.board[r*s.cols + c] === 1) return false;
    if (!bot.isGhost && s.board[r*s.cols + c] === 2) return false;
    if (s.bombs.some(b => b.c === c && b.r === r && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy && !(c === ignoreBombC && r === ignoreBombR))) return false;
    if (s.boss && s.boss.active) { const bc = Math.floor(s.boss.x/TILE_SIZE); const br = Math.floor(s.boss.y/TILE_SIZE); if (c >= bc && c <= bc+1 && r >= br && r <= br+1) return false; }
    return true;
  },
  buildDangerMap: (s, additionalBombs = []) => {
    let map = Array(s.cols * s.rows).fill(0); 
    const allBombs = [...s.bombs.filter(b=>!b.carriedBy && !b.isFlying), ...additionalBombs];
    s.explosions.forEach(e => { if(e.c >= 0 && e.c < s.cols && e.r >= 0 && e.r < s.rows) map[e.r*s.cols + e.c] = 2; });
    if (s.boss && s.boss.active && s.boss.state === 'charge_laser') {
        for(let c=0; c<s.cols; c++) map[Math.floor(s.boss.y/TILE_SIZE) * s.cols + c] = 2;
        for(let r=0; r<s.rows; r++) map[r * s.cols + Math.floor(s.boss.x/TILE_SIZE)] = 2;
    }
    allBombs.forEach(b => {
        const threatLevel = b.timer < 800 ? 2 : 1; 
        if(b.c >= 0 && b.c < s.cols && b.r >= 0 && b.r < s.rows) map[b.r*s.cols + b.c] = Math.max(map[b.r*s.cols + b.c], threatLevel); 
        if (b.isDirty || b.isMega) {
            const rRad = b.isDirty ? Math.min(6, 3 + Math.floor(b.range / 2)) : Math.min(4, b.range); 
            for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) {
               const nc = b.c+c, nr = b.r+r; if(nc>0 && nc<s.cols-1 && nr>0 && nr<s.rows-1 && s.board[nr*s.cols + nc] !== 1) map[nr*s.cols + nc] = Math.max(map[nr*s.cols + nc], threatLevel);
            }
        } else {
            [{x:1,y:0},{x:-1,y:0},{x:0,y:1},{x:0,y:-1}].forEach(d => {
                for(let i=1; i<=b.range; i++) {
                   let nc = b.c + d.x*i, nr = b.r + d.y*i;
                   if(nc<=0 || nc>=s.cols-1 || nr<=0 || nr>=s.rows-1 || s.board[nr*s.cols + nc] === 1) break; 
                   map[nr*s.cols + nc] = Math.max(map[nr*s.cols + nc], threatLevel); if(s.board[nr*s.cols + nc] === 2) break; 
                }
            });
        }
    });
    return map;
  },
  bfsFindPath: (startC, startR, targetCond, dangerMap, s, bot, maxDepth = 40, ignoreDanger = false) => {
    if (targetCond(startC, startR)) return []; 
    let queue = [{c: startC, r: startR, path: []}]; let visited = new Set([`${startC},${startR}`]);
    const dirs = [[0,-1],[0,1],[-1,0],[1,0]].sort(() => Math.random() - 0.5);
    while (queue.length > 0) {
      let curr = queue.shift(); if (curr.path.length >= maxDepth) continue;
      for (const [dc, dr] of dirs) {
        const nc = curr.c + dc; const nr = curr.r + dr;
        if (BotAI.getWalkable(nc, nr, s, bot, startC, startR) && !visited.has(`${nc},${nr}`)) {
          if (!ignoreDanger && dangerMap[nr * s.cols + nc] > 0) continue;
          if (ignoreDanger && dangerMap[nr * s.cols + nc] === 2) continue; 
          visited.add(`${nc},${nr}`); const newPath = [...curr.path, {c: nc, r: nr}];
          if (targetCond(nc, nr)) return newPath; queue.push({c: nc, r: nr, path: newPath});
        }
      }
    }
    return null; 
  },
  isSafeToDropBombAt: (myC, myR, bot, s) => {
      const activeCount = s.bombs.filter(b => b.owner === bot.id && !b.exploded).length;
      const testBomb = { c: myC, r: myR, range: bot.range, isDirty: bot.hasDirty && activeCount===0, isMega: bot.hasMega && activeCount===0 && !bot.hasDirty, dx: 0, dy: 0, timer: 3000 };
      const futureDangerMap = BotAI.buildDangerMap(s, [testBomb]);
      if (s.mode.isTeam) {
          const teammates = s.players.filter(p => p.team === bot.team && p.id !== bot.id && p.alive);
          for (let tm of teammates) { const tmC = Math.floor(tm.x/TILE_SIZE); const tmR = Math.floor(tm.y/TILE_SIZE); if (futureDangerMap[tmR*s.cols + tmC] > 0) return false; }
      }
      let queue = [{c: myC, r: myR, dist: 0}]; let visited = new Set([`${myC},${myR}`]);
      const dirs = [[0,-1],[0,1],[-1,0],[1,0]];
      while (queue.length > 0) {
          let {c, r, dist} = queue.shift();
          if (futureDangerMap[r * s.cols + c] === 0) return true; 
          if (dist > 6) continue; 
          for (const [dc, dr] of dirs) {
              const nc = c + dc; const nr = r + dr;
              if (BotAI.getWalkable(nc, nr, s, bot, myC, myR) && !visited.has(`${nc},${nr}`)) {
                  if (futureDangerMap[nr * s.cols + nc] !== 2) { visited.add(`${nc},${nr}`); queue.push({c: nc, r: nr, dist: dist + 1}); }
              }
          }
      }
      return false; 
  },
  isSafeToDropBomb: (bot, s) => BotAI.isSafeToDropBombAt(Math.floor(bot.x/TILE_SIZE), Math.floor(bot.y/TILE_SIZE), bot, s)
};
const Renderer = {
  drawFloor: (ctx, cols, rows, theme) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * TILE_SIZE; const y = r * TILE_SIZE;
        if (theme.id === 'CLASSIC') {
            ctx.fillStyle = ((r + c) % 2 === 0) ? '#4ADE80' : '#22C55E'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
            if ((r + c) % 2 !== 0) { ctx.fillStyle = '#166534'; ctx.globalAlpha = 0.4; ctx.beginPath(); ctx.moveTo(x+10, y+38); ctx.lineTo(x+14, y+30); ctx.lineTo(x+18, y+38); ctx.fill(); ctx.globalAlpha = 1.0; }
        } else if (theme.id === 'NIGHT') {
            ctx.fillStyle = '#020617'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE); ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 1; ctx.strokeRect(x, y, TILE_SIZE, TILE_SIZE);
        } else if (theme.id === 'RETRO') {
            ctx.fillStyle = '#000000'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        }
      }
    }
  },
  drawHardBlock: (ctx, x, y, isBoundary, theme) => {
    if (theme.id === 'CLASSIC') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; ctx.fillRect(x + 4, y + 6, TILE_SIZE, TILE_SIZE);
        const grad = ctx.createLinearGradient(x, y, x+TILE_SIZE, y+TILE_SIZE);
        grad.addColorStop(0, '#CBD5E1'); grad.addColorStop(1, '#475569');
        ctx.fillStyle = grad; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#F1F5F9'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x+TILE_SIZE, y); ctx.lineTo(x+40, y+8); ctx.lineTo(x+8, y+8); ctx.fill();
        ctx.fillStyle = '#334155'; ctx.beginPath(); ctx.moveTo(x, y+TILE_SIZE); ctx.lineTo(x+TILE_SIZE, y+TILE_SIZE); ctx.lineTo(x+40, y+40); ctx.lineTo(x+8, y+40); ctx.fill();
        ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y+TILE_SIZE); ctx.lineTo(x+8, y+40); ctx.lineTo(x+8, y+8); ctx.fill();
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.moveTo(x+TILE_SIZE, y); ctx.lineTo(x+TILE_SIZE, y+TILE_SIZE); ctx.lineTo(x+40, y+40); ctx.lineTo(x+40, y+8); ctx.fill();
        ctx.fillStyle = '#94A3B8'; ctx.fillRect(x+8, y+8, 32, 32);
    } else if (theme.id === 'NIGHT') {
        ctx.fillStyle = '#09090B'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#06B6D4'; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = '#06B6D4'; ctx.strokeRect(x+2, y+2, TILE_SIZE-4, TILE_SIZE-4); ctx.shadowBlur = 0;
    } else if (theme.id === 'RETRO') {
        ctx.fillStyle = '#BDBDBD'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x, y, TILE_SIZE, 4); ctx.fillRect(x, y, 4, TILE_SIZE);
        ctx.fillStyle = '#757575'; ctx.fillRect(x, y+TILE_SIZE-4, TILE_SIZE, 4); ctx.fillRect(x+TILE_SIZE-4, y, 4, TILE_SIZE);
    }
  },
  drawSoftBlock: (ctx, x, y, theme) => {
    if (theme.id === 'CLASSIC') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'; ctx.fillRect(x + 4, y + 6, TILE_SIZE, TILE_SIZE);
        const grad = ctx.createLinearGradient(x, y, x, y+TILE_SIZE);
        grad.addColorStop(0, '#D97706'); grad.addColorStop(1, '#92400E');
        ctx.fillStyle = grad; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.lineWidth = 4; ctx.strokeStyle = '#78350F'; ctx.strokeRect(x+2, y+2, 44, 44);
        ctx.strokeStyle = '#92400E'; ctx.beginPath(); ctx.moveTo(x+4, y+4); ctx.lineTo(x+44, y+44); ctx.moveTo(x+44, y+4); ctx.lineTo(x+4, y+44); ctx.stroke();
    } else if (theme.id === 'NIGHT') {
        ctx.fillStyle = '#18181B'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#D946EF'; ctx.lineWidth = 2; ctx.shadowBlur = 15; ctx.shadowColor = '#D946EF'; ctx.strokeRect(x+4, y+4, TILE_SIZE-8, TILE_SIZE-8);
        ctx.beginPath(); ctx.moveTo(x+4, y+4); ctx.lineTo(x+TILE_SIZE-4, y+TILE_SIZE-4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x+TILE_SIZE-4, y+4); ctx.lineTo(x+4, y+TILE_SIZE-4); ctx.stroke(); ctx.shadowBlur = 0;
    } else if (theme.id === 'RETRO') {
        ctx.fillStyle = '#D82800'; ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE); ctx.fillStyle = '#FC9838'; ctx.fillRect(x, y, TILE_SIZE, 2);
        ctx.fillStyle = '#000000'; ctx.fillRect(x+TILE_SIZE-2, y, 2, TILE_SIZE); ctx.fillRect(x, y+TILE_SIZE-2, TILE_SIZE, 2);
        ctx.fillRect(x, y+16, TILE_SIZE, 2); ctx.fillRect(x, y+32, TILE_SIZE, 2); ctx.fillRect(x+16, y, 2, 16); ctx.fillRect(x+32, y+16, 2, 16); ctx.fillRect(x+16, y+32, 2, 16);
    }
  },
  drawItemBox: (ctx, type, cx, cy, z, frame) => {
    const time = Date.now() / 1000; const hover = Math.sin(time * 3 + cx) * 5; const drawY = cy - z + hover;
    ctx.fillStyle = `rgba(0,0,0,${Math.max(0.1, 0.4 - (z || 0)/100)})`; ctx.beginPath(); ctx.ellipse(cx, cy+18, 14, 5, 0, 0, Math.PI*2); ctx.fill();
    const glow = ctx.createRadialGradient(cx, cy+10, 0, cx, cy+10, 25); glow.addColorStop(0, getRgba(type.bg, 0.5)); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(cx-25, cy-15, 50, 50);
    ctx.save(); ctx.translate(cx, drawY); ctx.scale(Math.abs(Math.sin(time*2.5 + cx)), 1); 
    ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI); ctx.fill(); 
    const gemGrad = ctx.createRadialGradient(-5, -5, 0, 0, 0, 14); gemGrad.addColorStop(0, '#FFF'); gemGrad.addColorStop(1, type.bg);
    ctx.fillStyle = gemGrad; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = '#111'; ctx.font = 'bold 16px Arial'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(type.icon, 0, 1);
    ctx.restore();
  },
  drawGlove: (ctx, type, color, x, y, isRight) => {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      if (type === 1) { // Boxing
          ctx.beginPath(); ctx.roundRect(-7, -7, 14, 14, 4); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.fillRect(isRight ? -4 : 2, -4, 2, 8);
      } else if (type === 2) { // Claws
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0';
          ctx.beginPath(); ctx.moveTo(isRight?5:-5, -3); ctx.lineTo(isRight?12:-12, -4); ctx.lineTo(isRight?4:-4, 0); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(isRight?5:-5, 3); ctx.lineTo(isRight?12:-12, 4); ctx.lineTo(isRight?4:-4, 0); ctx.fill(); ctx.stroke();
      } else if (type === 3) { // Robot
          ctx.fillStyle = '#94A3B8'; ctx.fillRect(-6, -5, 12, 10); ctx.strokeRect(-6, -5, 12, 10);
          ctx.fillStyle = color; ctx.fillRect(-4, -3, 8, 6);
      } else if (type === 4) { // Wraps
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(6, 2); ctx.moveTo(-6, 2); ctx.lineTo(6, -2); ctx.stroke();
      } else if (type === 5) { // Spiked
          ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.fillRect(-2, -8, 4, 4); ctx.fillRect(-2, 4, 4, 4); ctx.fillRect(isRight?4:-8, -2, 4, 4);
      } else if (type === 6) { // Energy
          ctx.fillStyle = '#06B6D4'; ctx.shadowBlur = 10; ctx.shadowColor = '#06B6D4';
          ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
          ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill();
      } else if (type === 7) { // Hooks
          ctx.fillStyle = '#475569'; ctx.fillRect(-4, -4, 8, 8); ctx.strokeRect(-4, -4, 8, 8);
          ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(isRight?8:-8, -12, 0, -16); ctx.stroke(); ctx.lineWidth = 1.5;
      } else if (type === 8) { // Flaming
          ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(0, -10); ctx.lineTo(4, 0); ctx.fill();
          ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(isRight?6:-6, -8); ctx.lineTo(2, 0); ctx.fill();
      } else if (type === 9) { // Shielded
          ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(-6, -6, 12, 12, 3); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, 0, 3, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      } else { // Standard
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
  },
  drawShoe: (ctx, type, color, x, y, isRight) => {
      ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5;
      if (type === 1) { // Heavy Boots
          ctx.beginPath(); ctx.roundRect(-6, -4, 12, 10, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#333'; ctx.fillRect(-7, 4, 14, 3);
      } else if (type === 2) { // Hover Jets
          ctx.beginPath(); ctx.ellipse(0, 0, 7, 5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#06B6D4'; ctx.beginPath(); ctx.ellipse(0, 4, 4, 2, 0, 0, Math.PI*2); ctx.fill();
          ctx.shadowBlur = 5; ctx.shadowColor = '#06B6D4'; ctx.fillRect(-2, 4, 4, 4);
      } else if (type === 3) { // Tabi
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.fillRect(isRight?-1:-1, 2, 2, 4);
      } else if (type === 4) { // Beast Claws
          ctx.beginPath(); ctx.ellipse(0, 0, 6, 4, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.moveTo(-4, 3); ctx.lineTo(-4, 8); ctx.lineTo(-2, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, 9); ctx.lineTo(2, 4); ctx.fill(); ctx.beginPath(); ctx.moveTo(4, 3); ctx.lineTo(4, 8); ctx.lineTo(2, 4); ctx.fill();
      } else if (type === 5) { // Springs
          ctx.beginPath(); ctx.arc(0, -2, 5, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#94A3B8'; ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(4, 4); ctx.lineTo(-4, 6); ctx.lineTo(4, 8); ctx.stroke();
      } else if (type === 6) { // Wheels
          ctx.beginPath(); ctx.roundRect(-6, -2, 12, 6, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-3, 6, 3, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(3, 6, 3, 0, Math.PI*2); ctx.fill();
      } else if (type === 7) { // Ninja Socks
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(0, 1, 5, 6, Math.PI/2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = '#FFF'; ctx.beginPath(); ctx.moveTo(isRight?2:-2, -4); ctx.lineTo(isRight?2:-2, 6); ctx.stroke();
      } else if (type === 8) { // Cleats
          ctx.beginPath(); ctx.ellipse(0, 1, 6, 5, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0'; ctx.beginPath(); ctx.moveTo(-4, 6); ctx.lineTo(-3, 9); ctx.lineTo(-2, 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(2, 6); ctx.lineTo(3, 9); ctx.lineTo(4, 6); ctx.fill();
      } else if (type === 9) { // Magnetic
          ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.roundRect(-7, -2, 14, 8, 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-7, 6, 4, 3); ctx.fillRect(3, 6, 4, 3); ctx.strokeRect(-7, 6, 4, 3); ctx.strokeRect(3, 6, 4, 3);
      } else { // Sneakers
          ctx.beginPath(); ctx.ellipse(0, 1, 5, 6, Math.PI/2, 0, Math.PI*2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#FFF'; ctx.fillRect(isRight?3:-5, -2, 2, 6);
      }
      ctx.restore();
  },
  drawPlayer: (ctx, p, frame) => {
    if (!p.alive) return;
    ctx.save();
    if (p.iFrames > 0) { if (Math.floor(Date.now() / 150) % 2 === 0) ctx.globalAlpha = 0.3; } 
    else if (p.isGhost) { ctx.globalAlpha = 0.6; }
    const bounce = p.moving && p.mount !== 19 ? Math.abs(Math.sin(frame * 0.3)) * 6 : 0;
    const waddle = p.moving && p.mount !== 19 ? Math.sin(frame * 0.3) * 0.1 : 0;
    const drawY = p.y - bounce - (p.z || 0);
    if (p.isDiving > 0) {
        ctx.fillStyle = '#0284C7'; 
        ctx.beginPath(); ctx.moveTo(p.x, p.y + 10); ctx.quadraticCurveTo(p.x - 10, p.y + 15, p.x - 15, p.y); 
        ctx.quadraticCurveTo(p.x, p.y - 25, p.x + 15, p.y); ctx.quadraticCurveTo(p.x + 10, p.y + 15, p.x, p.y + 10); ctx.fill();
        GameJuice.emitDust(p.x, p.y, 'rgba(125, 211, 252, 0.6)'); 
        ctx.restore(); return; 
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; 
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, p.mount ? 22 : 14, p.mount ? 12 : 7, 0, 0, Math.PI*2); ctx.fill();
    ctx.translate(p.x, drawY); ctx.rotate(waddle);
    if (p.mount) {
        if (p.mount === 16) { 
            const dGrad = ctx.createLinearGradient(0, -10, 0, 15); dGrad.addColorStop(0, '#4ADE80'); dGrad.addColorStop(1, '#14532D');
            ctx.fillStyle = dGrad; ctx.beginPath(); ctx.roundRect(-14, -5, 28, 22, 8); ctx.fill(); 
            ctx.fillStyle = '#FDE047'; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-10, -6); ctx.lineTo(-6, 0); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(10, -6); ctx.lineTo(14, 0); ctx.fill();
            ctx.fillStyle = '#22C55E'; ctx.beginPath(); ctx.roundRect(6, -18, 16, 18, 6); ctx.fill();
            ctx.fillStyle = '#DC2626'; ctx.fillRect(16, -12, 4, 2); ctx.fillStyle = '#FFF'; ctx.fillRect(18, -4, 4, 4); 
            ctx.fillStyle = dGrad; ctx.beginPath(); ctx.moveTo(-12, 10); ctx.lineTo(-28, 15); ctx.lineTo(-12, 18); ctx.fill();
            ctx.fillStyle = '#064E3B'; ctx.fillRect(-8, 15, 6, 12); ctx.fillRect(6, 15, 6, 12); 
        } else if (p.mount === 17) { 
            const mGrad = ctx.createLinearGradient(0, -10, 0, 20); mGrad.addColorStop(0, '#94A3B8'); mGrad.addColorStop(1, '#475569');
            ctx.fillStyle = mGrad; ctx.beginPath(); ctx.roundRect(-22, -10, 44, 28, 4); ctx.fill(); ctx.fillStyle = '#1E293B'; ctx.fillRect(-12, 0, 24, 10); 
            ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.roundRect(-30, -10, 10, 16, 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(20, -10, 10, 16, 2); ctx.fill();
            ctx.fillStyle = '#334155'; ctx.fillRect(-14, 18, 10, 12); ctx.fillRect(4, 18, 10, 12); 
            ctx.shadowBlur = 10; ctx.shadowColor = '#0EA5E9'; ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -5, 6, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 0;
        } else if (p.mount === 18) {
            const hGrad = ctx.createLinearGradient(0, -5, 0, 11); hGrad.addColorStop(0, '#B45309'); hGrad.addColorStop(1, '#78350F');
            ctx.fillStyle = hGrad; ctx.beginPath(); ctx.roundRect(-16, -5, 32, 16, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(8, -20, 12, 20, 4); ctx.fill(); 
            ctx.fillStyle = '#000'; ctx.fillRect(16, -16, 3, 3); ctx.fillStyle = '#111'; ctx.fillRect(4, -20, 4, 16); 
            ctx.fillStyle = '#451A03'; ctx.fillRect(-12, 11, 4, 14); ctx.fillRect(8, 11, 4, 14); ctx.fillStyle = '#F59E0B'; ctx.fillRect(-8, -6, 16, 4); 
        } else if (p.mount === 19) {
            const aquaGrad = ctx.createLinearGradient(0, -10, 0, 10); aquaGrad.addColorStop(0, '#38BDF8'); aquaGrad.addColorStop(1, '#0369A1');
            ctx.fillStyle = aquaGrad; ctx.beginPath(); ctx.ellipse(0, 5, 22, 14, 0, 0, Math.PI*2); ctx.fill(); 
            ctx.beginPath(); ctx.moveTo(-20, 5); ctx.lineTo(-35, -5); ctx.lineTo(-30, 15); ctx.fill(); 
            ctx.fillStyle = '#0284C7'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(-8, -18); ctx.lineTo(8, -5); ctx.fill(); 
            ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.ellipse(0, 12, 18, 6, 0, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(12, 0, 3, 3); 
        }
        ctx.translate(0, -22); ctx.scale(0.65, 0.65); 
    }
    const isUp = p.dir === 'up'; const isDown = p.dir === 'down'; const isSide = p.dir === 'left' || p.dir === 'right';
    if (p.helmet === 11) {
       ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -38, 14, 4, 0, Math.PI, Math.PI*2); ctx.stroke();
    }
    if (p.hasShield) {
        ctx.strokeStyle = 'rgba(0, 255, 255, 0.8)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -6, 26, 0, Math.PI*2); ctx.stroke();
    }
    ctx.lineWidth = 1.5; ctx.strokeStyle = '#111'; ctx.lineJoin = 'round';
    const bGrad = ctx.createLinearGradient(0, -20, 0, 10);
    bGrad.addColorStop(0, p.body); bGrad.addColorStop(1, getRgba(p.body, 0.5));
    ctx.fillStyle = bGrad; const bw = isSide ? 22 : 30; 
    const legWalk = isSide ? Math.sin(frame * 0.4) * 8 : 0;
    if (isDown || isUp) {
        Renderer.drawShoe(ctx, p.shoe, p.limb, -8, 16 + (p.moving?Math.abs(Math.sin(frame*0.4))*4:0), false);
        Renderer.drawShoe(ctx, p.shoe, p.limb, 8, 16 + (p.moving?Math.abs(Math.cos(frame*0.4))*4:0), true);
    } else {
        Renderer.drawShoe(ctx, p.shoe, p.limb, -4 + legWalk, 16, false);
        Renderer.drawShoe(ctx, p.shoe, p.limb, 4 - legWalk, 16, true);
    }
    ctx.shadowBlur = 10; ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.beginPath(); ctx.roundRect(-bw/2, -10, bw, 24, 6); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0;
    const armSwing = p.moving ? Math.sin(frame * 0.4) * 10 : 0;
    if (isDown || isUp) {
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, -16, 6 + armSwing, false);
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, 16, 6 - armSwing, true);
    } else {
        Renderer.drawGlove(ctx, p.glove, p.gloveColor || p.limb, p.dir==='left'?-14:14, 6, isSide);
    }
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, -18, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    if (!isUp) {
        const visorWidth = isSide ? 14 : 20; const vxOffset = isSide ? (p.dir === 'left' ? -12 : -2) : -10;
        ctx.fillStyle = '#111'; ctx.beginPath(); ctx.roundRect(vxOffset, -24, visorWidth, 6, 2); ctx.fill();
        ctx.shadowBlur = 10; ctx.shadowColor = p.visor || '#00FFFF'; ctx.fillStyle = p.visor || '#00FFFF';
        ctx.beginPath(); ctx.roundRect(vxOffset + 2, -22, visorWidth - 4, 2, 1); ctx.fill(); ctx.shadowBlur = 0; 
    }
    if (p.helmet === 1) { // Knight
        ctx.fillStyle = '#94A3B8'; ctx.beginPath(); ctx.arc(0, -20, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillRect(-17, -20, 34, 14); ctx.strokeRect(-17, -20, 34, 14); ctx.fillStyle = '#111'; ctx.fillRect(-8, -16, 16, 4); 
    } else if (p.helmet === 2) { // Ninja
        ctx.fillStyle = p.body; ctx.beginPath(); ctx.arc(0, -18, 16.5, 0, Math.PI*2); ctx.fill(); 
        ctx.fillStyle = '#FFE4C4'; ctx.fillRect(-10, -26, 20, 10); ctx.fillStyle = '#111'; ctx.fillRect(-6, -24, 4, 4); ctx.fillRect(2, -24, 4, 4); 
        ctx.fillStyle = '#DC2626'; ctx.fillRect(-16, -20, 32, 4);
    } else if (p.helmet === 3) { // Crown
        ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.moveTo(-14, -26); ctx.lineTo(-18, -40); ctx.lineTo(-8, -32); ctx.lineTo(0, -42); ctx.lineTo(8, -32); ctx.lineTo(18, -40); ctx.lineTo(14, -26); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(0, -32, 3, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 4) { // Astro
        ctx.fillStyle = 'rgba(255, 255, 255, 0.4)'; ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -18, 20, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 5) { // Cyber
        ctx.fillStyle = '#1E293B'; ctx.beginPath(); ctx.arc(0, -22, 17, Math.PI, 0); ctx.fill(); ctx.fillStyle = p.visor; ctx.fillRect(-17, -22, 34, 8); 
    } else if (p.helmet === 6) { // Wizard
        ctx.fillStyle = '#312E81'; ctx.beginPath(); ctx.moveTo(-16, -24); ctx.lineTo(16, -24); ctx.lineTo(0, -50); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(0, -24, 24, 6, 0, 0, Math.PI*2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#FBBF24'; ctx.fillRect(-4, -28, 8, 6);
    } else if (p.helmet === 7) { // Samurai
        ctx.fillStyle = '#111827'; ctx.beginPath(); ctx.arc(0, -20, 18, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#DC2626'; ctx.fillRect(-22, -22, 44, 4); ctx.fillStyle = '#FBBF24'; ctx.beginPath(); ctx.arc(0, -32, 10, 0, Math.PI, true); ctx.fill();
    } else if (p.helmet === 8) { // Spartan
        ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(0, -18, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillRect(-4, -24, 8, 12); ctx.strokeRect(-4, -24, 8, 12); ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.moveTo(-10, -36); ctx.lineTo(10, -36); ctx.lineTo(14, -24); ctx.lineTo(-14, -24); ctx.fill();
    } else if (p.helmet === 9) { // Viking
        ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(0, -18, 17, Math.PI, 0); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F3F4F6'; ctx.beginPath(); ctx.moveTo(-14, -24); ctx.quadraticCurveTo(-24, -35, -28, -30); ctx.quadraticCurveTo(-20, -16, -14, -18); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(14, -24); ctx.quadraticCurveTo(24, -35, 28, -30); ctx.quadraticCurveTo(20, -16, 14, -18); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 10) { // Neko
        ctx.fillStyle = p.body; ctx.beginPath(); ctx.moveTo(-12, -26); ctx.lineTo(-18, -42); ctx.lineTo(-4, -32); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(12, -26); ctx.lineTo(18, -42); ctx.lineTo(4, -32); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#F472B6'; ctx.beginPath(); ctx.moveTo(-12, -28); ctx.lineTo(-15, -36); ctx.lineTo(-7, -31); ctx.fill(); ctx.beginPath(); ctx.moveTo(12, -28); ctx.lineTo(15, -36); ctx.lineTo(7, -31); ctx.fill();
    } else if (p.helmet === 11) { // Halo Front
        ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -38, 14, 4, 0, 0, Math.PI); ctx.stroke();
    } else if (p.helmet === 12) { // Pirate
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-20, -22); ctx.lineTo(20, -22); ctx.lineTo(10, -40); ctx.lineTo(-10, -40); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#FFF'; ctx.font = '10px Arial'; ctx.fillText('☠', 0, -26);
    } else if (p.helmet === 13) { // Alien
       ctx.fillStyle = '#84CC16'; ctx.beginPath(); ctx.arc(0, -18, 16.5, 0, Math.PI*2); ctx.fill(); 
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.ellipse(-6, -20, 4, 6, -Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.ellipse(6, -20, 4, 6, Math.PI/6, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 14) { // Pumpkin
       ctx.fillStyle = '#EA580C'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-8, -24); ctx.lineTo(-2, -20); ctx.lineTo(-8, -16); ctx.fill(); ctx.beginPath(); ctx.moveTo(8, -24); ctx.lineTo(2, -20); ctx.lineTo(8, -16); ctx.fill();
       ctx.fillStyle = '#166534'; ctx.fillRect(-2, -40, 4, 6);
    } else if (p.helmet === 15) { // Horns
       ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.moveTo(-10, -26); ctx.quadraticCurveTo(-20, -35, -15, -45); ctx.quadraticCurveTo(-5, -35, -6, -26); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.moveTo(10, -26); ctx.quadraticCurveTo(20, -35, 15, -45); ctx.quadraticCurveTo(5, -35, 6, -26); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 16) { // Demon
       ctx.fillStyle = '#7F1D1D'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#000'; ctx.fillRect(-8, -24, 16, 6);
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-10, -28); ctx.quadraticCurveTo(-25, -45, -15, -55); ctx.quadraticCurveTo(-5, -45, -6, -28); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.moveTo(10, -28); ctx.quadraticCurveTo(25, -45, 15, -55); ctx.quadraticCurveTo(5, -45, 6, -28); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 17) { // Angel
       ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, -18, 16, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.strokeStyle = '#FDE047'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, -42, 12, 3, 0, 0, Math.PI*2); ctx.stroke(); ctx.lineWidth = 1.5;
       ctx.fillStyle = '#E0F2FE'; ctx.beginPath(); ctx.ellipse(-20, -18, 10, 5, -Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.beginPath(); ctx.ellipse(20, -18, 10, 5, Math.PI/6, 0, Math.PI*2); ctx.fill(); ctx.stroke();
    } else if (p.helmet === 18) { // Diver
       ctx.fillStyle = '#B45309'; ctx.beginPath(); ctx.arc(0, -18, 19, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#78350F'; ctx.fillRect(-20, -18, 40, 10);
       ctx.fillStyle = '#38BDF8'; ctx.beginPath(); ctx.arc(0, -22, 8, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.strokeStyle = '#FCD34D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -22, 8, 0, Math.PI*2); ctx.stroke(); ctx.lineWidth = 1.5;
    } else if (p.helmet === 19) { // Plague
       ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(0, -18, 17, 0, Math.PI*2); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(-6, -20); ctx.lineTo(6, -20); ctx.lineTo(0, 10); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#DC2626'; ctx.beginPath(); ctx.arc(-8, -22, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(8, -22, 4, 0, Math.PI*2); ctx.fill();
    } else if (p.helmet === 20) { // Mushroom
       ctx.fillStyle = '#EF4444'; ctx.beginPath(); ctx.arc(0, -22, 22, Math.PI, 0); ctx.fill(); ctx.stroke();
       ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(0, -32, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(-12, -26, 4, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(12, -26, 4, 0, Math.PI*2); ctx.fill();
       ctx.fillStyle = '#FCA5A5'; ctx.fillRect(-22, -22, 44, 4);
    }
    ctx.rotate(-waddle); 
    if (p.skullTimer > 0) { ctx.fillStyle='#A0A'; ctx.font='bold 20px Arial'; ctx.fillText('☠', -25, -25); }
    if (p.hasDirty) { ctx.fillStyle='#10B981'; ctx.font='bold 16px Arial'; ctx.fillText('☣', 25, -25); }
    else if (p.hasMega) { ctx.fillStyle='#D946EF'; ctx.font='bold 16px Arial'; ctx.fillText('☢', 25, -25); }
    ctx.fillStyle = '#FFF'; ctx.font = '8px RG,sans-serif'; ctx.textAlign='center';
    ctx.lineWidth = 3; ctx.strokeStyle = '#000'; 
    const textY = p.mount ? -90 : -52;
    ctx.strokeText(p.name, 0, textY); ctx.fillText(p.name, 0, textY);
    if (!p.isBot) {
       ctx.fillStyle = p.humanIdx === 0 ? '#38BDF8' : p.humanIdx === 1 ? '#EF4444' : p.humanIdx === 2 ? '#4ADE80' : '#FACC15';
       ctx.beginPath(); ctx.moveTo(-4, textY - 8); ctx.lineTo(4, textY - 8); ctx.lineTo(0, textY - 3); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  },
  drawBoss: (ctx, boss, frame) => {
     if (!boss || !boss.active) return;
     ctx.save();
     const bounce = Math.abs(Math.sin(frame * 0.1)) * 4; ctx.translate(boss.x, boss.y - bounce);
     ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.ellipse(0, 40 + bounce, 45, 15, 0, 0, Math.PI*2); ctx.fill();
     const bGrad = ctx.createLinearGradient(0, -40, 0, 40); bGrad.addColorStop(0, '#475569'); bGrad.addColorStop(1, '#0F172A');
     ctx.fillStyle = bGrad; ctx.beginPath(); ctx.roundRect(-40, -40, 80, 80, 16); ctx.fill();
     ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.stroke(); ctx.fillStyle = '#334155'; ctx.fillRect(-30, -30, 60, 20);
     const eyeColor = boss.state === 'charge_laser' ? '#FFF' : '#EF4444'; const eyeGlow = boss.state === 'charge_laser' ? '#38BDF8' : '#DC2626';
     ctx.shadowBlur = 20; ctx.shadowColor = eyeGlow; ctx.fillStyle = eyeColor; ctx.beginPath(); ctx.roundRect(-20, 0, 40, 15, 4); ctx.fill(); ctx.shadowBlur = 0;
     if (boss.state === 'charge_laser') { ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 7, 20 + Math.random()*15, 0, Math.PI*2); ctx.stroke(); }
     const hpRatio = boss.hp / boss.maxHp; ctx.fillStyle = '#000'; ctx.fillRect(-40, -60, 80, 10);
     ctx.fillStyle = hpRatio > 0.5 ? '#10B981' : (hpRatio > 0.2 ? '#F59E0B' : '#EF4444'); ctx.fillRect(-38, -58, 76 * hpRatio, 6);
     ctx.restore();
  },
  drawBomb: (ctx, b) => {
      const isCritical = b.timer < 500 && !b.isFlying;
      const pulseSpeed = isCritical ? 20 : (b.timer < 1500 ? 50 : 150);
      const scale = 1 + Math.sin(Date.now() / pulseSpeed) * (isCritical ? 0.2 : 0.1);
      const bx = Math.round(b.px); const by = Math.round(b.py) - (b.z || 0); 
      if (!b.carriedBy) { ctx.fillStyle = `rgba(0,0,0,${Math.max(0.1, 0.4 - (b.z || 0)/100)})`; ctx.beginPath(); ctx.ellipse(bx, Math.round(b.py) + 14, 16, 5, 0, 0, Math.PI*2); ctx.fill(); }
      const timeMs = Date.now();
      let shellColor = b.isDirty ? '#064E3B' : (b.isMega ? '#4A044E' : '#1E293B'); let highColor = b.isDirty ? '#10B981' : (b.isMega ? '#D946EF' : '#475569');
      if (isCritical && Math.floor(timeMs / 50) % 2 === 0) { shellColor = '#EF4444'; highColor = '#FCA5A5'; }
      if (isCritical && Math.floor(timeMs / 25) % 2 === 0) { shellColor = '#FFF'; highColor = '#FFF'; }
      const grad = ctx.createRadialGradient(bx-5, by-5, 0, bx, by, 20); grad.addColorStop(0, highColor); grad.addColorStop(1, shellColor);
      ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(bx, by, 20 * scale, 0, Math.PI*2); ctx.fill(); ctx.lineWidth=2; ctx.strokeStyle= '#000'; ctx.stroke();
      if (b.isDirty) { ctx.fillStyle = '#10B981'; ctx.font='bold 20px Arial'; ctx.textAlign='center'; ctx.fillText('☣', bx, by+6); }
      else if (b.isMega) { ctx.fillStyle = '#D946EF'; ctx.font='bold 20px Arial'; ctx.textAlign='center'; ctx.fillText('☢', bx, by+6); }
      else { 
         ctx.fillStyle = '#FFF'; ctx.beginPath(); ctx.arc(bx-6, by-6, 6 * scale, 0, Math.PI*2); ctx.fill(); 
         ctx.strokeStyle = '#F59E0B'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx, by-18); ctx.quadraticCurveTo(bx+8, by-28, bx+14, by-22); ctx.stroke();
         const isSparking = Math.floor(timeMs / 50) % 2 === 0; ctx.fillStyle = isSparking ? '#FFF' : '#EF4444'; ctx.beginPath(); ctx.arc(bx+14, by-22, 5+Math.random()*4, 0, Math.PI*2); ctx.fill(); 
      }
  }
};
const initGame = (mode, mapKey, themeKey) => {
    try {
        Sfx.init(); Sfx.playUI(); Sfx.updateFuseSound(0); keys.current = {}; actionPrimaryBtn.current = false; actionSecondaryBtn.current = false; touchDpad.current = {x:0, y:0};
        const mapDef = MAP_SIZES[mapKey];
        const cols = mapDef.cols; const rows = mapDef.rows; const theme = MAP_THEMES[themeKey];
        GameJuice.particles = []; GameJuice.shockwaves = []; GameJuice.shakeIntensity = 0;
        let board = new Array(rows * cols).fill(0);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (r === 0 || r === rows - 1 || c === 0 || c === cols - 1 || (r % 2 === 0 && c % 2 === 0)) board[r * cols + c] = 1;
        const startPos = [ {c:1,r:1}, {c:cols-2,r:rows-2}, {c:1,r:rows-2}, {c:cols-2,r:1}, {c:Math.floor(cols/2),r:1}, {c:Math.floor(cols/2),r:rows-2}, {c:1,r:Math.floor(rows/2)}, {c:cols-2,r:Math.floor(rows/2)} ];
        const safeZones = []; startPos.forEach(pos => safeZones.push([pos.c, pos.r], [pos.c+1, pos.r], [pos.c-1, pos.r], [pos.c, pos.r+1], [pos.c, pos.r-1]));
        for (let r = 1; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
            if (board[r * cols + c] === 1) continue;
            if (!safeZones.some(z => z[0] === c && z[1] === r) && Math.random() < 0.85) board[r * cols + c] = 2; 
        }
        const crateIndices = []; for(let i=0; i<board.length; i++) if (board[i] === 2) crateIndices.push(i);
        crateIndices.sort(() => Math.random() - 0.5);
        const hiddenItems = {}; const pool = []; const add = (pu, qty) => { if(mode.id !== 'custom' || G.drops[pu.id]) { for(let i=0; i<qty; i++) pool.push(pu); } }
        if (mode.id === 'mayhem') {
            add(POWERUPS.MEGA, 5); add(POWERUPS.DIRTY, 5); add(POWERUPS.GHOST, 5); add(POWERUPS.GLOVE, 5); add(POWERUPS.DINO, 6); add(POWERUPS.HORSE, 6); add(POWERUPS.MECH, 6); add(POWERUPS.DOLPHIN, 6);
        } else if (mode.id === 'crazy') {
            add(POWERUPS.BOMB, 10); add(POWERUPS.FIRE, 10); add(POWERUPS.SPEED, 10); add(POWERUPS.DINO, 5); add(POWERUPS.MECH, 5); add(POWERUPS.HORSE, 5); add(POWERUPS.DOLPHIN, 5); add(POWERUPS.MEGA, 3);
        } else if (mode.id === 'sniper') {
            add(POWERUPS.BOMB, 2); add(POWERUPS.SPEED, 10); add(POWERUPS.KICK, 5); add(POWERUPS.SHIELD, 3); add(POWERUPS.HORSE, 2);
        } else {
            add(POWERUPS.BOMB, 16); add(POWERUPS.FIRE, 14); add(POWERUPS.SPEED, 10);
            add(POWERUPS.KICK, 2); add(POWERUPS.PUNCH, 1); add(POWERUPS.GLOVE, 2); 
            add(POWERUPS.MEGA, 2); add(POWERUPS.DIRTY, 2); add(POWERUPS.SHIELD, 2);
            add(POWERUPS.GHOST, 1); add(POWERUPS.SKULL, 3); add(POWERUPS.HEART, 1); 
            add(POWERUPS.DINO, 3); add(POWERUPS.MECH, 2); add(POWERUPS.HORSE, 2); add(POWERUPS.DOLPHIN, 2);
        }
        pool.sort(() => Math.random() - 0.5); pool.forEach(item => { if (crateIndices.length > 0) hiddenItems[crateIndices.pop()] = item; });
        let spiral = []; let top = 1, bottom = rows-2, left = 1, right = cols-2;
        while (top <= bottom && left <= right) {
            for (let c = left; c <= right; c++) spiral.push({c, r: top}); top++;
            for (let r = top; r <= bottom; r++) spiral.push({c: right, r}); right--;
            if (top <= bottom) { for (let c = right; c >= left; c--) spiral.push({c, r: bottom}); bottom--; }
            if (left <= right) { for (let r = bottom; r >= top; r--) spiral.push({c: left, r}); left++; }
        }
        const createPlayer = (id, isBot, idx, name, team, humanIdx = -1) => {
          let bColor = G.cust.body; let lColor = G.cust.limb; let vColor = G.cust.visor;
          let pHelmet = G.cust.helmet; let pGlove = G.cust.glove; let pShoe = G.cust.shoe; let gColor = G.cust.gloveColor;
          if (mode.isTeam) {
              if (team === 1) { bColor = '#3B82F6'; lColor = '#93C5FD'; } else { bColor = '#EF4444'; lColor = '#FCA5A5'; pHelmet = 3; }
          } else if (isBot) {
              const pColor = BOT_COLORS[idx % BOT_COLORS.length];
              bColor = pColor.body; lColor = pColor.shoe; vColor = pColor.visor; gColor = pColor.glove;
              pHelmet = HELMETS[Math.floor(Math.random()*HELMETS.length)].id; pGlove = GLOVES[Math.floor(Math.random()*GLOVES.length)].id; pShoe = SHOES[Math.floor(Math.random()*SHOES.length)].id;
          }
          const sPos = startPos[idx] || { c: 1 + Math.floor(Math.random()*(cols-2)), r: 1 + Math.floor(Math.random()*(rows-2)) };
          return {
            id, isBot, humanIdx, colorIdx: idx, alive: true, lives: mode.startLives, iFrames: 0,
            x: sPos.c*TILE_SIZE+TILE_SIZE/2, y: sPos.r*TILE_SIZE+TILE_SIZE/2, z: 0, vz: 0, isDiving: 0, team, 
            helmet: pHelmet, body: bColor, limb: lColor, visor: vColor, glove: pGlove, shoe: pShoe, gloveColor: gColor,
            speed: mode.id === 'sniper' ? 6.0 : (isBot ? 4.2 * mode.botSpeed : 4.8), maxBombs: 1, range: mode.id === 'sniper' ? 15 : 1, mount: null,
            hasDirty: false, hasMega: false, hasKick: false, hasPunch: false, hasGlove: false, hasShield: false, isGhost: false,
            carriedBombId: null, skullTimer: 0, moving: false, dir: 'down', name, target: null, 
            lastBombReq: Date.now() + 500, lastSecReq: Date.now() + 500, botAggro: isBot ? 0.4 + Math.random() * 0.6 : 0, botTimer: isBot ? Math.random() * 100 : 0,
            botPersonality: isBot ? ['aggressive','tactical','erratic'][Math.floor(Math.random()*3)] : null
          };
        };
        const players = [];
        let pIndex = 0;
        for (let i = 0; i < G.humans; i++) {
            const team = mode.id === 'boss' ? 1 : (mode.isTeam ? (i%2)+1 : null);
            players.push(createPlayer(`p${i+1}`, false, pIndex, `P${i+1}`, team, i));
            pIndex++;
        }
        for (let i = 0; i < G.bots; i++) {
            const team = mode.id === 'boss' ? 1 : (mode.isTeam ? (pIndex%2)+1 : null);
            players.push(createPlayer(`b${i+1}`, true, pIndex, `BOT ${i+1}`, team));
            pIndex++;
        }
        let boss = null;
        if (mode.id === 'boss') boss = { active: true, x: (cols/2)*TILE_SIZE, y: (rows/2)*TILE_SIZE, vx: 0, vy: 0, hp: 50, maxHp: 50, state: 'chase', stateTimer: 0, speed: 2.0, targetId: null };
        const cRes = Math.min(RES, Math.floor(MAX_CANVAS_DIMENSION / Math.max(cols * TILE_SIZE, rows * TILE_SIZE)));
        G.s = {
          mode, cols, rows, width: cols * TILE_SIZE, height: rows * TILE_SIZE, theme, currentRes: cRes,
          board, players, bombs: [], explosions: [], powerups: [], hiddenItems, dropCounts: {},
          timer: mode.timer, winner: null, winTimer: 0, frame: 0, freezeTimer: 0, hurryUpSpiral: spiral, hurryUpIndex: 0, fallingBlocks: [], lastBombCount: 0, bgNeedsRedraw: true, boss
        };
        lastTimeRef.current = 0; G.stop = 0; setView('playing');
    } catch(e) { console.error("Init Error:", e); }
  };
  const processDeath = (p) => {
      const s = G.s;
      if (p.mount) { p.mount = null; p.iFrames = 2000; p.hasPunch = false; p.hasKick = false; p.isDiving = 0; p.z = 0; GameJuice.emitText(p.x, p.y, "MOUNT DESTROYED!", "#F00"); Sfx.playShieldBreak(); return; }
      p.lives--; Sfx.playDeath(); if (!p.isBot) G.buzz([200, 100, 200]); 
      if (p.carriedBombId) { const b = s.bombs.find(bomb => bomb.id === p.carriedBombId); if (b) { b.carriedBy = null; b.z = 0; } p.carriedBombId = null; }
      const scatter = [];
      if (p.maxBombs > 1) scatter.push(POWERUPS.BOMB); if (p.range > 1 && s.mode.id !== 'sniper') scatter.push(POWERUPS.FIRE);
      if (p.speed > 5.0) scatter.push(POWERUPS.SPEED); if (p.hasMega) scatter.push(POWERUPS.MEGA); if (p.hasDirty) scatter.push(POWERUPS.DIRTY);
      scatter.slice(0, 10).forEach(type => {
          const angle = Math.random() * Math.PI * 2; const spd = 3 + Math.random() * 5;
          s.powerups.push({ id: `pu_${Math.random()}`, c: Math.floor(p.x/TILE_SIZE), r: Math.floor(p.y/TILE_SIZE), type, px: p.x, py: p.y, z: 20 + Math.random()*20, vx: Math.cos(angle)*spd, vy: Math.sin(angle)*spd, vz: 8 + Math.random()*6, isFlying: true });
      });
      if (p.lives <= 0) { p.alive = false; GameJuice.emitSparks(p.x, p.y, '#F00'); GameJuice.emitSmoke(p.x, p.y); GameJuice.emitText(p.x, p.y, "ELIMINATED!", "#F00"); } 
      else {
          p.x = Math.max(TILE_SIZE*1.5, Math.min(s.width-TILE_SIZE*1.5, p.x)); p.y = Math.max(TILE_SIZE*1.5, Math.min(s.height-TILE_SIZE*1.5, p.y));
          p.iFrames = 2000; p.z = 0; p.isDiving = 0; p.maxBombs = Math.max(1, p.maxBombs - 1); p.range = s.mode.id === 'sniper' ? 15 : Math.max(1, p.range - 1);
          p.speed = Math.max(p.isBot ? (4.2 * s.mode.botSpeed) : 4.8, p.speed - 0.6); p.hasMega = false; p.hasDirty = false; p.isGhost = false; p.hasShield = false; GameJuice.emitText(p.x, p.y, "RESPAWNED!", "#FFF");
      }
  };
  const triggerExplosion = (bomb) => {
    if (bomb.exploded) return; bomb.exploded = true; 
    const s = G.s; Sfx.playExplosion(bomb.isDirty, bomb.isMega, bomb.range);
    if (s.players[0].alive) { G.buzz(bomb.isDirty ? [80, 50, 80] : (bomb.isMega ? [100, 50, 100] : 50)); }
    GameJuice.triggerShake(bomb.isDirty ? 35 : (bomb.isMega ? 20 : 8));
    if (bomb.carriedBy) { const carrier = s.players.find(p => p.id === bomb.carriedBy); if (carrier) carrier.carriedBombId = null; }
    const isWalkableOrSoft = (c, r) => c > 0 && c < s.cols-1 && r > 0 && r < s.rows-1 && s.board[r * s.cols + c] !== 1;
    const expandExplosion = (c, r, timer, isDirty, isMega) => {
        if (!isWalkableOrSoft(c, r)) return;
        if (s.boss && s.boss.active) {
            const bc = Math.floor(s.boss.x/TILE_SIZE); const br = Math.floor(s.boss.y/TILE_SIZE);
            if (c >= bc-1 && c <= bc+1 && r >= br-1 && r <= br+1) { s.boss.hp -= (isMega ? 5 : (isDirty ? 3 : 1)); GameJuice.emitSparks(s.boss.x, s.boss.y, '#FFF'); if (s.boss.hp <= 0) s.boss.active = false; }
        }
        s.explosions.push({ c, r, timer, maxTimer: timer, isDirty, isMega, owner: bomb.owner });
        const puIndex = s.powerups.findIndex(p => p.c === c && p.r === r && !p.isFlying);
        if (puIndex !== -1) { s.powerups.splice(puIndex, 1); GameJuice.emitSparks(c*TILE_SIZE+TILE_SIZE/2, r*TILE_SIZE+TILE_SIZE/2, '#FFF'); }
        if (s.board[r * s.cols + c] === 2) { 
            s.board[r * s.cols + c] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(c, r, s.theme.id); GameJuice.emitSmoke(c*TILE_SIZE+TILE_SIZE/2, r*TILE_SIZE+TILE_SIZE/2, '#8B4513');
            const dropType = s.hiddenItems[r * s.cols + c];
            if (dropType) { s.powerups.push({ id:`pu_${Math.random()}`, c, r, type: dropType, px: c*TILE_SIZE+TILE_SIZE/2, py: r*TILE_SIZE+TILE_SIZE/2, z:0, isFlying:false }); delete s.hiddenItems[r * s.cols + c]; }
        }
        const hitBomb = s.bombs.find(b => b.c === c && b.r === r && !b.isFlying && !b.carriedBy); if (hitBomb && !hitBomb.exploded) triggerExplosion(hitBomb); 
    };
    GameJuice.emitShockwave(bomb.px, bomb.py, bomb.isDirty ? '#10B981' : (bomb.isMega ? '#D946EF' : '#F59E0B'));
    if (bomb.isDirty) { const rRad = Math.min(6, 3 + Math.floor(bomb.range / 2)); for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) expandExplosion(bomb.c+c, bomb.r+r, 1200, true, false); } 
    else if (bomb.isMega) { const rRad = Math.min(4, bomb.range); for(let r = -rRad; r <= rRad; r++) for(let c = -rRad; c <= rRad; c++) expandExplosion(bomb.c+c, bomb.r+r, 800, false, true); } 
    else {
        expandExplosion(bomb.c, bomb.r, 500, false, false); const dirs = [{x:1, y:0}, {x:-1, y:0}, {x:0, y:1}, {x:0, y:-1}];
        dirs.forEach(dir => { for (let i = 1; i <= bomb.range; i++) { const nc = bomb.c + dir.x * i; const nr = bomb.r + dir.y * i; if (s.board[nr * s.cols + nc] === 1) break; expandExplosion(nc, nr, 500, false, false); if (s.board[nr * s.cols + nc] === 2) break; } });
    }
  };
  const handleBombDrop = (p) => {
    const s = G.s;
    if (!p.alive || p.iFrames > 0 || p.carriedBombId || p.z > 0 || p.isDiving > 0) return;
    if (p.skullTimer > 0 && Math.random() < 0.3) return; 
    const activeBombsCount = s.bombs.filter(b => b.owner === p.id && !b.exploded).length; if (activeBombsCount >= p.maxBombs) return;
    const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
    if (s.bombs.some(b => b.c === myC && b.r === myR && !b.isFlying && !b.carriedBy)) return; 
    const isFirstBomb = activeBombsCount === 0; const isDirty = p.hasDirty && isFirstBomb; const isMega = p.hasMega && isFirstBomb && !isDirty;
    s.bombs.push({ id: `b_${Math.random()}`, c: myC, r: myR, px: myC*TILE_SIZE + TILE_SIZE/2, py: myR*TILE_SIZE + TILE_SIZE/2, range: p.range, owner: p.id, timer: 3000, dx: 0, dy: 0, isDirty: isDirty, isMega: isMega, isFlying: false, carriedBy: null, z: 0, ignoredBy: [p.id], exploded: false });
    Sfx.playDrop(); if (!p.isBot) G.buzz(30); 
  };
  const handleSecondaryAction = (p) => {
      const s = G.s;
      if (!p.alive || p.iFrames > 0 || p.isDiving > 0 || p.z > 0) return;
      if (p.mount === 16) { 
          Sfx.playRoar(); if (!p.isBot) G.buzz(50); let dx = 0, dy = 0;
          if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
          const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
          for(let i=1; i<=3; i++) {
              const nc = myC + dx*i; const nr = myR + dy*i; if (nc<=0 || nc>=s.cols-1 || nr<=0 || nr>=s.rows-1 || s.board[nr*s.cols+nc] === 1) break;
              s.explosions.push({ c: nc, r: nr, timer: 400, maxTimer: 400, isDirty: false, isMega: false, owner: p.id });
              if (s.board[nr*s.cols+nc] === 2) {
                  s.board[nr*s.cols+nc] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(nc, nr, s.theme.id);
                  const dropType = s.hiddenItems[nr*s.cols+nc]; if(dropType) { s.powerups.push({ id:`pu_${Math.random()}`, c:nc, r:nr, type: dropType, px: nc*TILE_SIZE+TILE_SIZE/2, py: nr*TILE_SIZE+TILE_SIZE/2, z:0, isFlying:false }); delete s.hiddenItems[nr*s.cols+nc]; } break;
              }
          } return;
      } else if (p.mount === 18) { 
          Sfx.playNeigh(); if (!p.isBot) G.buzz(40); p.vz = 25; p.isFlying = true; p.flyDistance = 0; p.flyTargetDist = 6;
          let dx = 0, dy = 0; if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
          p.flyDx = dx; p.flyDy = dy; return;
      } else if (p.mount === 19) { 
          Sfx.playSplash(); if (!p.isBot) G.buzz(40); p.isDiving = 2500; GameJuice.emitText(p.x, p.y-20, "DIVE!", "#0284C7"); return;
      }
      if (p.carriedBombId) {
          const bomb = s.bombs.find(b => b.id === p.carriedBombId);
          if (bomb) {
              p.carriedBombId = null; bomb.carriedBy = null; bomb.isFlying = true; let dx = 0, dy = 0;
              if (p.dir === 'up') dy = -1; else if (p.dir === 'down') dy = 1; else if (p.dir === 'left') dx = -1; else if (p.dir === 'right') dx = 1;
              bomb.dx = dx; bomb.dy = dy; bomb.px = p.x; bomb.py = p.y; bomb.c = Math.floor(p.x/TILE_SIZE); bomb.r = Math.floor(p.y/TILE_SIZE); bomb.flyDistance = 0; bomb.flyTargetDist = 8; Sfx.playDrop(); if (!p.isBot) G.buzz(30);
          } return;
      }
      const myC = Math.floor(p.x / TILE_SIZE); const myR = Math.floor(p.y / TILE_SIZE);
      const bombUnderMe = s.bombs.find(b => b.c === myC && b.r === myR && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy);
      if (p.hasGlove && bombUnderMe) { bombUnderMe.carriedBy = p.id; p.carriedBombId = bombUnderMe.id; if (!p.isBot) G.buzz(20); return; }
      if (p.hasPunch || p.mount === 17) {
         let tc = myC, tr = myR; let dx = 0, dy = 0;
         if (p.dir === 'up') { tr--; dy = -1; } else if (p.dir === 'down') { tr++; dy = 1; } else if (p.dir === 'left') { tc--; dx = -1; } else if (p.dir === 'right') { tc++; dx = 1; }
         const bomb = s.bombs.find(b => b.c === tc && b.r === tr && b.dx === 0 && b.dy === 0 && !b.isFlying && !b.carriedBy);
         if (bomb) { bomb.dx = dx; bomb.dy = dy; bomb.isFlying = true; bomb.flyDistance = 0; bomb.flyTargetDist = 8; Sfx.playDrop(); if (!p.isBot) G.buzz(30); }
      }
  }
  const updateEntities = (dt) => {
    const s = G.s;
    if (s.frame % 60 === 0 && s.timer > 0) {
        s.timer--; const triggerTime = s.mode.id === 'blitz' ? 30 : 60; 
        if (s.mode.suddenDeath && s.timer <= triggerTime && s.timer % 2 === 0 && s.hurryUpIndex < s.hurryUpSpiral.length) {
            const tile = s.hurryUpSpiral[s.hurryUpIndex]; s.fallingBlocks.push({ c: tile.c, r: tile.r, y: -400, timer: 30 }); s.hurryUpIndex++;
        }
    }
    if (s.freezeTimer > 0) s.freezeTimer -= dt;
    s.players.forEach(p => { 
        if (p.iFrames > 0) p.iFrames -= dt; if (p.isDiving > 0) p.isDiving -= dt;
        if (p.z > 0 || p.isFlying) {
            const speed = 25 * (dt/16); p.x += p.flyDx * speed; p.y += p.flyDy * speed; p.flyDistance += speed;
            if (p.x < 0) p.x += s.cols * TILE_SIZE; if (p.x >= s.cols * TILE_SIZE) p.x -= s.cols * TILE_SIZE;
            if (p.y < 0) p.y += s.rows * TILE_SIZE; if (p.y >= s.rows * TILE_SIZE) p.y -= s.rows * TILE_SIZE;
            const distRatio = p.flyDistance / (p.flyTargetDist * TILE_SIZE); p.z = Math.sin(Math.PI * Math.min(1, distRatio)) * 50; 
            if (p.flyDistance >= p.flyTargetDist * TILE_SIZE) {
                let landC = Math.floor(p.x / TILE_SIZE); let landR = Math.floor(p.y / TILE_SIZE); landC = (landC + s.cols) % s.cols; landR = (landR + s.rows) % s.rows; let found = false;
                for (let rad = 0; rad < 3 && !found; rad++) {
                    for(let dr = -rad; dr <= rad; dr++) {
                        for(let dc = -rad; dc <= rad; dc++) { let c = landC + dc; let r = landR + dr; if (c>0 && c<s.cols-1 && r>0 && r<s.rows-1 && s.board[r*s.cols+c] === 0) { p.x = c*TILE_SIZE + TILE_SIZE/2; p.y = r*TILE_SIZE + TILE_SIZE/2; found = true; break; } }
                        if(found) break;
                    }
                }
                p.flyDx *= -1; p.flyDy *= -1; p.flyTargetDist = 1; p.flyDistance = 0; if (found) { p.isFlying = false; p.z = 0; Sfx.playDrop(); }
            }
        }
    });
    if (s.boss && s.boss.active) {
        let b = s.boss; b.stateTimer -= dt; const bc = Math.floor(b.x/TILE_SIZE); const br = Math.floor(b.y/TILE_SIZE);
        [[0,0],[1,0],[0,1],[1,1]].forEach(d => { const idx = (br+d.r)*s.cols + (bc+d.c); if (s.board[idx] === 2) { s.board[idx] = 0; s.bgNeedsRedraw = true; GameJuice.emitDebris(bc+d.c, br+d.r, s.theme.id); Sfx.playDrop(); } });
        if (b.state === 'chase') {
            if (!b.targetId || Math.random() < 0.05) { const alive = s.players.filter(p=>p.alive); if (alive.length > 0) b.targetId = alive[Math.floor(Math.random()*alive.length)].id; }
            const targetP = s.players.find(p=>p.id===b.targetId && p.alive);
            if (targetP) { const dx = targetP.x - b.x; const dy = targetP.y - b.y; const mag = Math.hypot(dx, dy); if (mag > 0) { const nx = b.x + (dx/mag)*b.speed*(dt/16); const ny = b.y + (dy/mag)*b.speed*(dt/16); const nC = Math.floor(nx/TILE_SIZE); const nR = Math.floor(ny/TILE_SIZE); if (s.board[nR*s.cols+nC] !== 1 && s.board[(nR+1)*s.cols+(nC+1)] !== 1) { b.x = nx; b.y = ny; } } }
            if (b.stateTimer <= 0) { b.state = 'charge_laser'; b.stateTimer = 2000; Sfx.playBossWarn(); GameJuice.triggerShake(5); }
        } else if (b.state === 'charge_laser') {
            if (b.stateTimer <= 0) {
                b.state = 'laser'; b.stateTimer = 500; Sfx.playExplosion(false, true, 15); GameJuice.triggerShake(20); G.buzz([100, 100, 100]);
                for(let c=1; c<s.cols-1; c++) { if (s.board[br*s.cols+c]!==1) s.explosions.push({c, r:br, timer:500, maxTimer:500, isDirty:false, isMega:true}); }
                for(let r=1; r<s.rows-1; r++) { if (s.board[r*s.cols+bc]!==1) s.explosions.push({c:bc, r, timer:500, maxTimer:500, isDirty:false, isMega:true}); }
            }
        } else if (b.state === 'laser') { if (b.stateTimer <= 0) { b.state = 'chase'; b.stateTimer = 5000 + Math.random()*3000; } }
        s.players.forEach(p => { if (p.alive && p.iFrames <= 0 && p.isDiving <= 0 && p.z <= 0 && Math.abs(p.x - b.x) < 40 && Math.abs(p.y - b.y) < 40) processDeath(p); });
    }
    s.powerups.forEach(pu => {
        if (pu.isFlying) {
            pu.px += pu.vx * (dt/16); pu.py += pu.vy * (dt/16); pu.z += pu.vz * (dt/16); pu.vz -= 0.8 * (dt/16); 
            if (pu.z <= 0) {
                pu.z = 0; pu.vz *= -0.5; pu.vx *= 0.6; pu.vy *= 0.6;
                if (Math.abs(pu.vz) < 1 && Math.abs(pu.vx) < 1 && Math.abs(pu.vy) < 1) {
                    pu.isFlying = false; let c = Math.max(1, Math.min(s.cols-2, Math.round(pu.px / TILE_SIZE))); let r = Math.max(1, Math.min(s.rows-2, Math.round(pu.py / TILE_SIZE))); let found = false;
                    for (let radius = 0; radius < 5 && !found; radius++) {
                        for (let dr = -radius; dr <= radius; dr++) {
                            for (let dc = -radius; dc <= radius; dc++) { let tc = c + dc; let tr = r + dr; if (tc > 0 && tc < s.cols-1 && tr > 0 && tr < s.rows-1) { if (s.board[tr * s.cols + tc] === 0) { c = tc; r = tr; found = true; break; } } }
                            if(found) break;
                        }
                    }
                    pu.c = c; pu.r = r; pu.px = c * TILE_SIZE + TILE_SIZE/2; pu.py = r * TILE_SIZE + TILE_SIZE/2;
                }
            }
        }
    });
    for (let i=s.fallingBlocks.length-1; i>=0; i--) {
        let b = s.fallingBlocks[i]; b.timer -= dt/16; b.y += 18;
        if (b.y >= 0) {
            s.board[b.r * s.cols + b.c] = 1; s.bgNeedsRedraw = true; GameJuice.emitDebris(b.c, b.r, s.theme.id); GameJuice.emitSmoke(b.c*TILE_SIZE+TILE_SIZE/2, b.r*TILE_SIZE+TILE_SIZE/2);
            Sfx.playDrop(); G.buzz(60); s.players.forEach(p => { if (p.alive && Math.floor(p.x/TILE_SIZE)===b.c && Math.floor(p.y/TILE_SIZE)===b.r) processDeath(p); });
            s.bombs.filter(bm=>bm.c===b.c && bm.r===b.r).forEach(bm => triggerExplosion(bm)); GameJuice.triggerShake(15); s.fallingBlocks.splice(i,1);
        }
    }
    for (let i = s.bombs.length - 1; i >= 0; i--) {
      const b = s.bombs[i]; 
      if (b.ignoredBy && b.ignoredBy.length > 0) {
          b.ignoredBy = b.ignoredBy.filter(pid => { const p = s.players.find(pl => pl.id === pid); if (!p || !p.alive) return false;
              const pLeft = p.x - 12; const pRight = p.x + 12; const pTop = p.y - 12; const pBottom = p.y + 12;
              const bLeft = b.c*TILE_SIZE; const bRight = bLeft+TILE_SIZE; const bTop = b.r*TILE_SIZE; const bBottom = bTop+TILE_SIZE; return !(pLeft >= bRight || pRight <= bLeft || pTop >= bBottom || pBottom <= bTop);
          });
      }
      if (b.carriedBy) { const carrier = s.players.find(p => p.id === b.carriedBy); if (carrier && carrier.alive) { b.px = carrier.x; b.py = carrier.y; b.z = 36; b.c = Math.floor(b.px / TILE_SIZE); b.r = Math.floor(b.py / TILE_SIZE); continue; } else { b.carriedBy = null; b.z = 0; } }
      b.timer -= dt;
      if (b.dx !== 0 || b.dy !== 0) {
          const speed = 18 * (dt/16);
          if (b.isFlying) {
              b.px += b.dx * speed; b.py += b.dy * speed; b.flyDistance += speed;
              if (b.px < 0) b.px += s.cols * TILE_SIZE; if (b.px >= s.cols * TILE_SIZE) b.px -= s.cols * TILE_SIZE;
              if (b.py < 0) b.py += s.rows * TILE_SIZE; if (b.py >= s.rows * TILE_SIZE) b.py -= s.rows * TILE_SIZE;
              const distRatio = b.flyDistance / (b.flyTargetDist * TILE_SIZE); b.z = Math.sin(Math.PI * Math.min(1, distRatio)) * 40; 
              if (b.flyDistance >= b.flyTargetDist * TILE_SIZE) {
                  let landC = Math.floor(b.px / TILE_SIZE); let landR = Math.floor(b.py / TILE_SIZE); landC = (landC + s.cols) % s.cols; landR = (landR + s.rows) % s.rows;
                  b.px = landC * TILE_SIZE + TILE_SIZE/2; b.py = landR * TILE_SIZE + TILE_SIZE/2; b.c = landC; b.r = landR;
                  const isWall = s.board[landR * s.cols + landC] !== 0; const hasBomb = s.bombs.some(ob => ob.id !== b.id && ob.c === landC && ob.r === landR && !ob.carriedBy);
                  if (isWall || hasBomb) { b.flyTargetDist = 1; b.flyDistance = 0; } else { b.isFlying = false; b.dx = 0; b.dy = 0; b.z = 0; }
              }
          } else {
              let nx = b.px + b.dx * speed; let ny = b.py + b.dy * speed; b.z = 0; const margin = 12; const left = nx - margin, right = nx + margin, top = ny - margin, bottom = ny + margin; let blocked = false;
              for (let r = Math.floor(top/TILE_SIZE); r <= Math.floor(bottom/TILE_SIZE); r++) {
                 for (let c = Math.floor(left/TILE_SIZE); c <= Math.floor(right/TILE_SIZE); c++) {
                     if (s.board[r * s.cols + c] !== 0) blocked = true;
                     if (s.bombs.some(ob => ob.id !== b.id && ob.c === c && ob.r === r && !ob.isFlying && !ob.carriedBy)) blocked = true;
                     if (s.players.some(p => p.alive && p.z <= 0 && Math.abs(p.x - nx)<30 && Math.abs(p.y - ny)<30 && Math.abs(p.x - b.px) >= 30)) blocked = true;
                 }
              }
              if (blocked) { b.dx = 0; b.dy = 0; b.px = b.c * TILE_SIZE + TILE_SIZE/2; b.py = b.r * TILE_SIZE + TILE_SIZE/2; } 
              else { b.px = nx; b.py = ny; b.c = Math.floor(b.px / TILE_SIZE); b.r = Math.floor(b.py / TILE_SIZE); }
          }
      }
      if (b.timer <= 0 && !b.exploded) triggerExplosion(b);
    }
    s.bombs = s.bombs.filter(b => !b.exploded);
    const activeBombsCount = s.bombs.filter(b => b.timer > 0 && !b.isFlying).length;
    if (activeBombsCount !== s.lastBombCount) { Sfx.updateFuseSound(activeBombsCount); s.lastBombCount = activeBombsCount; }
    for (let i = s.explosions.length - 1; i >= 0; i--) {
      const e = s.explosions[i]; e.timer -= dt;
      if (e.timer <= 0) { s.explosions.splice(i, 1); } 
      else {
          const ex = e.c * TILE_SIZE + TILE_SIZE/2; const ey = e.r * TILE_SIZE + TILE_SIZE/2;
          s.players.forEach(p => {
              if (!p.alive || p.iFrames > 0 || p.isDiving > 0 || p.z > 0) return; 
              if (Math.abs(p.x - ex) < TILE_SIZE * 0.65 && Math.abs(p.y - ey) < TILE_SIZE * 0.65) {
                  if (p.hasShield) { p.hasShield = false; p.iFrames = 1000; Sfx.playShieldBreak(); GameJuice.emitText(p.x, p.y, "SHIELD BROKEN!", "#00FFFF"); } 
                  else { processDeath(p); G.stop = 80; }
              }
          });
          if (Math.random() > 0.96) { GameJuice.emitSmoke(ex, ey, e.isDirty ? '#064E3B' : '#444'); }
      }
    }
  };
  const updateBots = (dt) => {
    const s = G.s; if (s.freezeTimer > 0) return; 
    const dangerMap = BotAI.buildDangerMap(s);
    s.players.filter(p => p.isBot && p.alive && p.iFrames <= 0 && p.z <= 0 && p.isDiving <= 0).forEach(bot => {
        if (bot.skullTimer > 0) { bot.skullTimer -= dt; if (Math.random() < 0.1) bot.dir = ['up','down','left','right'][Math.floor(Math.random()*4)]; }
        if (bot.mount && Math.random() < 0.02) { handleSecondaryAction(bot); return; }
        if (bot.carriedBombId) { handleSecondaryAction(bot); return; }
        const myC = Math.floor(bot.x / TILE_SIZE); const myR = Math.floor(bot.y / TILE_SIZE);
        const inDanger = dangerMap[myR * s.cols + myC] > 0;
        if (inDanger) {
             const escapePath = BotAI.bfsFindPath(myC, myR, (c,r) => dangerMap[r*s.cols+c] === 0, dangerMap, s, bot, 40, true);
             if (escapePath && escapePath.length > 0) { bot.target = escapePath[0]; movePlayerTowards(bot, bot.target.c, bot.target.r, dt); } 
             else { bot.target = null; bot.moving = false; } return;
        }
        bot.botTimer = (bot.botTimer || 0) - dt; 
        if (bot.botTimer > 0) { if (bot.target && dangerMap[bot.target.r * s.cols + bot.target.c] === 0) { movePlayerTowards(bot, bot.target.c, bot.target.r, dt); return; } else { bot.botTimer = 0; } }
        bot.botTimer = 60 + Math.random() * 60; 
        let aliveEnemies = s.players.filter(p => p.alive && p.id !== bot.id && (!s.mode.isTeam || p.team !== bot.team));
        if (bot.botPersonality === 'aggressive') aliveEnemies.sort((a,b) => Math.hypot(a.x-bot.x, a.y-bot.y) - Math.hypot(b.x-bot.x, b.y-bot.y));
        else if (bot.botPersonality === 'erratic') aliveEnemies.sort(() => Math.random() - 0.5);
        const enemyVeryNear = aliveEnemies.some(p => Math.abs(Math.floor(p.x/TILE_SIZE)-myC) + Math.abs(Math.floor(p.y/TILE_SIZE)-myR) <= 2);
        if (enemyVeryNear && Math.random() < 0.2 && bot.botPersonality !== 'aggressive') {
             const dirs = [{c:0,r:1},{c:0,r:-1},{c:1,r:0},{c:-1,r:0}].sort(() => Math.random() - 0.5);
             for(let d of dirs) { if (BotAI.getWalkable(myC+d.c, myR+d.r, s, bot, myC, myR) && dangerMap[(myR+d.r)*s.cols+(myC+d.c)] === 0) { bot.target = {c: myC+d.c, r: myR+d.r}; return; } }
        }
        const isAdjacentToSoft = [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = myC+dc, tR = myR+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; });
        const enemyInBlast = aliveEnemies.some(p => {
            const eC = Math.floor(p.x/TILE_SIZE); const eR = Math.floor(p.y/TILE_SIZE); if (myC !== eC && myR !== eR) return false; 
            const dist = Math.abs(myC - eC) + Math.abs(myR - eR); if (dist > bot.range) return false;
            const dx = Math.sign(eC - myC); const dy = Math.sign(eR - myR);
            for (let i = 1; i < dist; i++) { if (s.board[(myR + dy*i)*s.cols + (myC + dx*i)] !== 0) return false; } return true;
        });
        if (s.boss && s.boss.active && Math.random() < 0.5) {
             const bC = Math.floor(s.boss.x/TILE_SIZE); const bR = Math.floor(s.boss.y/TILE_SIZE);
             if (Math.abs(myC - bC) < 3 && Math.abs(myR - bR) < 3) { if (BotAI.isSafeToDropBomb(bot, s)) { handleBombDrop(bot); bot.target = null; bot.botTimer = 0; return; } }
        }
        if ((isAdjacentToSoft || enemyInBlast || (enemyVeryNear && Math.random() < 0.4)) && Math.random() < bot.botAggro) { if (BotAI.isSafeToDropBomb(bot, s)) { handleBombDrop(bot); bot.target = null; bot.botTimer = 0; return; } }
        let path = BotAI.bfsFindPath(myC, myR, (c,r) => {
            if (s.powerups.some(pu => pu.c === c && pu.r === r && !pu.isFlying)) return true;
            const hasLosToEnemy = aliveEnemies.some(p => {
                const eC = Math.floor(p.x/TILE_SIZE); const eR = Math.floor(p.y/TILE_SIZE); if (c !== eC && r !== eR) return false;
                const dist = Math.abs(c - eC) + Math.abs(r - eR); if (dist > bot.range) return false;
                const dx = Math.sign(eC - c); const dy = Math.sign(eR - r);
                for (let i = 1; i <= dist; i++) { const checkC = c + dx*i; const checkR = r + dy*i; if (checkC === eC && checkR === eR) return true; if (s.board[checkR*s.cols + checkC] !== 0) return false; } return true;
            });
            return hasLosToEnemy && BotAI.isSafeToDropBombAt(c, r, bot, s);
        }, dangerMap, s, bot, 60);
        if (!path) {
            path = BotAI.bfsFindPath(myC, myR, (c,r) => { const isAdj = [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = c+dc, tR = r+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; }); return isAdj && BotAI.isSafeToDropBombAt(c, r, bot, s); }, dangerMap, s, bot, 40);
            if (!path) path = BotAI.bfsFindPath(myC, myR, (c,r) => { return [[0,1],[0,-1],[1,0],[-1,0]].some(([dc,dr]) => { const tC = c+dc, tR = r+dr; return tC>0 && tC<s.cols && tR>0 && tR<s.rows && s.board[tR*s.cols+tC] === 2; }); }, dangerMap, s, bot, 30);
        }
        if (path && path.length > 0) { bot.target = path[0]; movePlayerTowards(bot, bot.target.c, bot.target.r, dt); } 
        else { bot.target = null; const targetX = myC * TILE_SIZE + TILE_SIZE/2; const targetY = myR * TILE_SIZE + TILE_SIZE/2;
            if (Math.abs(bot.x - targetX) > 1 || Math.abs(bot.y - targetY) > 1) { bot.moving = true; bot.x += (targetX - bot.x) * 0.3; bot.y += (targetY - bot.y) * 0.3; } else { bot.moving = false; bot.x = targetX; bot.y = targetY; } }
    });
  };
  const movePlayerTowards = (p, tc, tr, dt) => {
      if (p.z > 0 || p.isFlying) return;
      const targetX = tc * TILE_SIZE + TILE_SIZE/2; const targetY = tr * TILE_SIZE + TILE_SIZE/2;
      let dx = targetX - p.x; let dy = targetY - p.y;
      const speedMod = (p.skullTimer > 0 ? (Math.random() > 0.5 ? 0.4 : 1.6) : 1.0) * (p.isDiving > 0 ? 2.0 : 1.0);
      const moveAmt = (p.speed * speedMod) * (dt/16);
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) {
          p.moving = true;
          if (Math.abs(dx) > moveAmt) p.x += Math.sign(dx) * moveAmt; else p.x = targetX;
          if (Math.abs(dy) > moveAmt) p.y += Math.sign(dy) * moveAmt; else p.y = targetY;
          p.dir = Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up');
          if (p.isDiving <= 0) GameJuice.emitDust(p.x, p.y);
          if (p.hasKick || p.mount === 17) {
             const s = G.s; const myC = Math.floor(p.x/TILE_SIZE); const myR = Math.floor(p.y/TILE_SIZE);
             const hitBomb = s.bombs.find(b => b.c===myC && b.r===myR && b.dx===0 && b.dy===0 && !b.isFlying && !b.carriedBy && !b.ignoredBy?.includes(p.id));
             if (hitBomb) {
                 if (Math.abs(dx) > Math.abs(dy)) { hitBomb.dx = dx > 0 ? 1 : -1; hitBomb.dy = 0; } else { hitBomb.dy = dy > 0 ? 1 : -1; hitBomb.dx = 0; }
                 Sfx.playDrop(); if (!p.isBot) G.buzz(20);
             }
          }
      } else { p.moving = false; p.x = targetX; p.y = targetY; }
  };
  const handlePlayerInput = (dt) => {
    const s = G.s; 
    if (s.freezeTimer > 0) return;
    const gpData = getGamepadData();
    s.players.filter(p => !p.isBot && p.alive && !p.isFlying && p.z <= 0).forEach(p => {
        if (p.skullTimer > 0) p.skullTimer -= dt;
        let kx = 0, ky = 0; let reqBomb = false; let reqAction = false;
        const gp = gpData[p.humanIdx];
        if (gp && gp.connected) {
            kx = gp.gx; ky = gp.gy; reqBomb = gp.btnBomb; reqAction = gp.btnAction;
        }
        if (p.humanIdx === 0 && (!gp || Math.abs(kx)<0.1 && Math.abs(ky)<0.1 && !reqBomb && !reqAction)) {
            if (keys.current['w'] || keys.current['arrowup'] || touchDpad.current.y === -1) ky -= 1;
            if (keys.current['s'] || keys.current['arrowdown'] || touchDpad.current.y === 1) ky += 1;
            if (keys.current['a'] || keys.current['arrowleft'] || touchDpad.current.x === -1) kx -= 1;
            if (keys.current['d'] || keys.current['arrowright'] || touchDpad.current.x === 1) kx += 1;
            if (keys.current[' '] || actionPrimaryBtn.current) reqBomb = true;
            if (keys.current['q'] || actionSecondaryBtn.current) reqAction = true;
        }
        if (p.skullTimer > 0 && Math.floor(p.skullTimer / 1000) % 2 === 0) { kx = -kx; ky = -ky; }
        if (kx !== 0 && ky === 0) { const targetY = Math.floor(p.y / TILE_SIZE) * TILE_SIZE + TILE_SIZE/2; p.y += (targetY - p.y) * 0.2; }
        if (ky !== 0 && kx === 0) { const targetX = Math.floor(p.x / TILE_SIZE) * TILE_SIZE + TILE_SIZE/2; p.x += (targetX - p.x) * 0.2; }
        if (kx !== 0 && ky !== 0 && (!gp || !gp.connected)) { kx *= 0.707; ky *= 0.707; }
        const speedMod = (p.skullTimer > 0 ? 0.6 : 1.0) * (p.isDiving > 0 ? 2.0 : 1.0);
        const moveX = kx * (p.speed * speedMod) * (dt/16); const moveY = ky * (p.speed * speedMod) * (dt/16);
        p.moving = (Math.abs(kx) > 0.1 || Math.abs(ky) > 0.1);
        if (Math.abs(ky) > Math.abs(kx)) { p.dir = ky < 0 ? 'up' : 'down'; } else if (Math.abs(kx) > 0.1) { p.dir = kx < 0 ? 'left' : 'right'; }
        if (p.moving && p.isDiving <= 0) GameJuice.emitDust(p.x, p.y);
        const pSize = 24; let newX = p.x + moveX; let newY = p.y + moveY;
        const checkCollision = (nx, ny) => {
          const left = nx - pSize/2, right = nx + pSize/2, top = ny - pSize/2, bottom = ny + pSize/2;
          for (let r = Math.floor(top/TILE_SIZE); r <= Math.floor(bottom/TILE_SIZE); r++) {
            for (let c = Math.floor(left/TILE_SIZE); c <= Math.floor(right/TILE_SIZE); c++) {
              if (s.board[r * s.cols + c] === 1) return true;
              if (!p.isGhost && p.isDiving <= 0 && s.board[r * s.cols + c] === 2) return true;
              if (s.boss && s.boss.active) { const bC = Math.floor(s.boss.x/TILE_SIZE); const bR = Math.floor(s.boss.y/TILE_SIZE); if (c >= bC && c <= bC+1 && r >= bR && r <= bR+1) return true; }
              const solidBomb = s.bombs.find(ob => ob.c === c && ob.r === r && !ob.isFlying && !ob.carriedBy);
              if (solidBomb && p.isDiving <= 0) {
                 if (solidBomb.ignoredBy?.includes(p.id)) continue; 
                 if ((p.hasKick || p.mount === 17) && p.moving && solidBomb.dx===0 && solidBomb.dy===0) {
                    if (Math.abs(kx) > 0 && Math.abs(ny - solidBomb.py) < 15) { solidBomb.dx = kx > 0 ? 1 : -1; solidBomb.dy = 0; Sfx.playDrop(); G.buzz(20); }
                    else if (Math.abs(ky) > 0 && Math.abs(nx - solidBomb.px) < 15) { solidBomb.dy = ky > 0 ? 1 : -1; solidBomb.dx = 0; Sfx.playDrop(); G.buzz(20); }
                 } return true; 
              }
            }
          } return false;
        };
        const slideOff = 18; 
        if (moveX !== 0) {
          if (!checkCollision(newX, p.y)) p.x = newX;
          else if (!checkCollision(newX, p.y - slideOff)) p.y -= (p.speed*speedMod)*(dt/16);
          else if (!checkCollision(newX, p.y + slideOff)) p.y += (p.speed*speedMod)*(dt/16);
        }
        if (moveY !== 0) {
          if (!checkCollision(p.x, newY)) p.y = newY;
          else if (!checkCollision(p.x - slideOff, newY)) p.x -= (p.speed*speedMod)*(dt/16);
          else if (!checkCollision(p.x + slideOff, newY)) p.x += (p.speed*speedMod)*(dt/16);
        }
        p.x = Math.max(pSize/2, Math.min(s.width - pSize/2, p.x)); p.y = Math.max(pSize/2, Math.min(s.height - pSize/2, p.y));
        if (reqBomb && (!p.lastBombReq || Date.now() - p.lastBombReq > 200)) { handleBombDrop(p); p.lastBombReq = Date.now(); }
        if (reqAction && (!p.lastSecReq || Date.now() - p.lastSecReq > 250)) { handleSecondaryAction(p); p.lastSecReq = Date.now(); }
        if (p.humanIdx === 0) { keys.current[' '] = false; actionPrimaryBtn.current = false; keys.current.q = false; actionSecondaryBtn.current = false; }
    });
  };
  const handleItemCollection = () => {
     const s = G.s;
     s.players.forEach(p => {
         if(!p.alive || p.iFrames > 0 || p.z > 0) return;
         for (let i = s.powerups.length - 1; i >= 0; i--) {
            const pu = s.powerups[i];
            if (!pu.isFlying && Math.hypot(p.x - pu.px, p.y - pu.py) < 30) { 
                let effect = pu.type; if (effect.id === 15) effect = Object.values(POWERUPS)[Math.floor(Math.random()*16)];
                let audioIntensity = 1;
                switch(effect.id) {
                  case 1: p.maxBombs = Math.min(10, p.maxBombs + 1); audioIntensity = p.maxBombs; break;
                  case 2: p.range = Math.min(12, p.range + 1); audioIntensity = p.range; break;
                  case 3: p.speed = Math.min(9.0, p.speed + 0.6); audioIntensity = p.speed; break;
                  case 4: p.hasKick = true; break; case 5: p.hasPunch = true; break;
                  case 6: p.hasMega = true; p.hasDirty = false; break; case 7: p.hasDirty = true; p.hasMega = false; break;
                  case 8: p.skullTimer = 8000; break; case 9: p.hasShield = true; break; case 10: p.isGhost = true; break; case 11: p.hasGlove = true; break; 
                  case 12: p.range = 15; audioIntensity = 15; break; case 13: p.lives++; break;
                  case 14: s.players.forEach(op => { if(op.id !== p.id && (!s.mode.isTeam || op.team !== p.team)) op.freezeTimer = 4000; }); break;
                  case 16: p.mount = 16; break; case 17: p.mount = 17; p.hasPunch = true; p.hasKick = true; break; case 18: p.mount = 18; break; case 19: p.mount = 19; break; 
                }
                Sfx.playPowerup(effect.id, audioIntensity); if (!p.isBot) G.buzz(40);
                GameJuice.emitText(p.x, p.y-20, effect.text, effect.bg); s.powerups.splice(i, 1);
            }
         }
     });
  };
  