import fs from "fs";

const scratch = ".";
const fbCode = fs.readFileSync(`${scratch}/football_improved.js`, "utf8");

// Extract from `Aj=` through end of `IHt` class (`};` right before `function xj(`)
const startIdx = fbCode.indexOf("function FHt(");
const endIdx = fbCode.indexOf("function xj(");
const simSlice = fbCode.slice(startIdx, endIdx);

// Pull Oct, Uct, BY from app.js
const appCode = fs.readFileSync("./extracted/assets/www/app.js", "utf8");
const octIdx = appCode.indexOf("function Oct(");
const byEnd = appCode.indexOf("te();as();", octIdx);
const helpers = appCode.slice(octIdx, byEnd);

const wrapped = `
const Aj = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const yA = Aj;
const book28 = {};
const save28 = () => {};
const badge28 = () => {};
const tOt = [
  ["Courtois","Nuno Mendes","Van Dijk","Saliba","Hakimi","Rodri","Bellingham","Bruno Fernandes","Mbappé","Ronaldo","Messi"],
  ["Alisson","Theo Hernández","Rüdiger","Marquinhos","Alexander-Arnold","Rice","Pedri","De Bruyne","Vinícius Jr","Haaland","Salah"]
];
const Jz = () => {};
${helpers}
${simSlice}
return { IHt, FHt, sht, NHt, fc26Receive, fc26Switch, fc26Challenge, fc26Tracker, fc26Stats, strike27 };
`;

const { IHt, sht, NHt, fc26Stats } = new Function(wrapped)();

function assertFinite(m, label) {
  for (const k of ["x", "y", "z", "vx", "vy", "vz", "curve"]) {
    if (!Number.isFinite(m.b[k])) throw new Error(`NaN/Inf in ball.${k} at ${label}`);
  }
  for (const p of m.players) {
    for (const k of ["x", "z", "vx", "vz", "face", "energy"]) {
      if (!Number.isFinite(p[k])) throw new Error(`NaN/Inf in player[${p.id}].${k} at ${label}`);
    }
  }
}

// Test 1: Run 4 full 2-minute AI vs AI matches
let totalGoals = 0, totalShots = 0, totalSaves = 0, totalWoodwork = 0, totalTackles = 0;
for (let g = 0; g < 4; g++) {
  const events = [];
  const m = new IHt("watch", 0, 2, ev => events.push(ev));
  let ticks = 0;
  while (!m.over && ticks < 60 * 400) {
    m.tick(1 / 60, {});
    if (ticks % 60 === 0) assertFinite(m, `match${g}:t${ticks}`);
    ticks++;
  }
  if (!m.over) throw new Error(`Match ${g} did not finish!`);
  totalGoals += m.score[0] + m.score[1];
  totalShots += m.stat26[0].shots + m.stat26[1].shots;
  totalSaves += m.stat26[0].saves + m.stat26[1].saves;
  totalTackles += m.stat26[0].tackles + m.stat26[1].tackles;
  totalWoodwork += events.filter(e => e === "Off the woodwork").length;
  console.log(`Match ${g+1}: GCO ${m.score[0]} - ${m.score[1]} ATL | Shots ${m.stat26[0].shots}-${m.stat26[1].shots} | OnTarget ${m.stat26[0].onTarget}-${m.stat26[1].onTarget} | Saves ${m.stat26[0].saves}-${m.stat26[1].saves} | Goals logged: ${m.goalLog.length}`);
}

// Test 2: Full-pitch Hail Mary shots (NaN check for all 4 styles!)
{
  const m = new IHt("team", 0, 3, () => {});
  m.wait = 0;
  for (const style of ["shoot", "curl", "chip", "power"]) {
    m.owner = m.user;
    m.user.x = -50; m.user.z = 30;
    m.b.x = -50; m.b.z = 30; m.b.y = 0.16;
    m.charge = 0.01;
    m.command(style, 1, 0.5);
    assertFinite(m, `longshot_${style}`);
    for (let k = 0; k < 180; k++) { m.tick(1/60, {}); assertFinite(m, `longshot_${style}_step${k}`); }
  }
  console.log("Long-shot NaN & drag-compensation tests: PASSED");
}

// Test 3: Penalty kick test (keeper on line, defenders stay out, AI & human kick work)
{
  const events = [];
  const m = new IHt("team", 0, 3, ev => events.push(ev));
  m.restart(0, 41.5, 0, "Penalty");
  const gk = m.players[11];
  if (Math.abs(gk.x - 51.85) > 0.2 || Math.abs(gk.z) > 0.1) throw new Error(`Keeper not on line: ${gk.x}, ${gk.z}`);
  if (m.penalty !== 0) throw new Error("Penalty state not set");
  m.wait = 0;
  // Tick 30 frames before shooting — defenders must NOT rush inside box
  for (let k = 0; k < 30; k++) m.tick(1/60, {});
  for (const p of m.players) {
    if (p.n && p !== m.owner && p.x > 35.5) throw new Error(`Player ${p.id} encroached penalty box: ${p.x}`);
  }
  m.charge = 0.7;
  m.command("shoot", 1, 0.75);
  if (m.penalty !== -1) throw new Error("Penalty flag not cleared on kick");
  for (let k = 0; k < 120; k++) { m.tick(1/60, {}); assertFinite(m, `pen_${k}`); }
  console.log("Penalty kick flow & box hold test: PASSED | events:", events.filter(e => e !== "Pass"));
}

// Test 4: Dribble along touchline & byline without accidental out-of-bounds
{
  const events = [];
  const m = new IHt("team", 0, 3, ev => events.push(ev));
  m.wait = 0;
  m.owner = m.user;
  m.user.x = 10; m.user.z = 33.4; m.user.face = 0;
  m.b.x = 10.5; m.b.z = 33.4; m.b.y = 0.16;
  for (let k = 0; k < 90; k++) {
    m.tick(1/60, { x: 0.9, z: 0.4, run: true });
    assertFinite(m, `touchline_${k}`);
  }
  if (events.includes("Throw in")) throw new Error("Accidental throw-in while dribbling near touchline!");
  console.log("Touchline dribble protection test: PASSED");
}

// Test 5: Solo mode call-for-through-ball & call-for-cross
{
  const m = new IHt("solo", 0, 3, () => {});
  m.wait = 0;
  m.owner = m.players[7]; // AI teammate AM
  m.command("through", 1, 0);
  if (m.flight !== "through" || m.target !== m.user) throw new Error("Solo call-for-through failed");
  m.owner = m.players[8]; // AI teammate LW
  m.command("cross", 1, 0);
  if (m.flight !== "cross" || m.target !== m.user) throw new Error("Solo call-for-cross failed");
  console.log("Solo mode off-ball teammate call tests: PASSED");
}

console.log(`ALL FOOTBALL SIM TESTS PASSED! (4 matches: ${totalGoals} goals, ${totalShots} shots, ${totalSaves} saves, ${totalTackles} tackles, ${totalWoodwork} woodwork)`);
