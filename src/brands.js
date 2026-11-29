import { parody } from './brandParody.js';
// Shop fascias from the names already on each building and POI sign, after brandParody.js has swapped every real
// chain's name for the game's parody. Each parody chain has its own colours, lettering and kind of sign (none of
// them the real chain's trade dress); independents get theirs by a hash of their name, so a shop always looks the same.
// The brand id is packed into the building code as id * 64 (a multiple of 32, so the
// class and the shop bit still decode). Shader bands:
//   1–24   large stores (deep glass, canopy)
//   25–70, 85–127  high-street units
//   71–84  banks and bookmakers (smaller windows)
//   128–143 independents
//   144–159 pubs
//   160–167 independent cafés, 168–175 independent takeaways and restaurants (named so: the window shows their room)

export const BRAND_N = 176;
const PAL = new Uint8Array(BRAND_N * 4);
const CHAINS = [];

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function put(id, hex) {
  const [r, g, b] = rgb(hex);
  PAL[id * 4] = r; PAL[id * 4 + 1] = g; PAL[id * 4 + 2] = b; PAL[id * 4 + 3] = 255;
}
const MATCH = [];
function reg(id, re, bg, fg, o = {}) {
  put(id, bg);
  const b = {
    id, re, bg, fg,
    canopy: id <= 24,
    bank: id >= 71 && id <= 84,
    pub: false,
    italic: !!o.italic, serif: !!o.serif || o.f === 'serif' || o.f === 'script', upper: !!o.upper,
    font: o.f || (o.serif ? 'serif' : 'sans'), sign: o.s || 'board', tag: o.tag || '',
    blade: o.blade ?? ((id >= 71 && id <= 84) || (id >= 36 && id <= 41)),
    weight: o.weight || 800,
    track: o.track || '0px',
    bar: o.bar || null,
    barColor: o.barColor || '#ffffff',
    mark: o.mark || null,
  };
  CHAINS.push(b);
  return b;
}

// Units are matched before the big stores so "Teskers Express" does not become a superstore.
// Every row is a parody chain (brandParody.js renames the map's real names first): its own colours, lettering
// and sign, none of them the real chain's. font: sans | serif | slab | script | cond | round | black | mono;
// sign: board | raised | lightbox | neon | glass (signs.js paints and builds each).
const UNIT = [
  [/teskers express/, '#2E6E5E', '#FFF6D8', { f: 'round', s: 'lightbox', mark: 'basket' }],
  [/spendsburys local/, '#4B2E83', '#FFD9A0', { f: 'serif', italic: true, s: 'raised' }],
  [/bazda express|bazda living/, '#F2C230', '#1D3B2A', { f: 'black', italic: true, s: 'lightbox' }],
  [/borrisons daily/, '#1F5F8B', '#FFE9A8', { f: 'slab', s: 'board', bar: 'bottom', barColor: '#E8B23A' }],
  [/little waitwell/, '#5B3A29', '#F5E9D3', { f: 'serif', s: 'raised', track: '1px' }],
  [/simply fancy/, '#2F3B2C', '#E8D7A8', { f: 'script', s: 'board' }],
  [/funeralcare/, '#2C2F3A', '#E9E4D6', { f: 'serif', s: 'raised', track: '1.5px', upper: true, weight: 500 }],
  [/floyds pharmacy/, '#E9F3F1', '#1F6F5C', { f: 'round', s: 'lightbox', mark: 'cross' }],
  [/wellies opticians/, '#F4EEDC', '#2A4D7A', { f: 'serif', s: 'raised', weight: 600 }],
  [/\bwellies chemist\b/, '#2A4D7A', '#FFF4D6', { f: 'serif', s: 'lightbox', weight: 700, mark: 'cross' }],
  [/\bsuperdupe\b/, '#11A3A0', '#FFFFFF', { f: 'black', italic: true, s: 'lightbox' }],
  [/\bcostalot\b/, '#2D4A3E', '#F3E3C3', { f: 'script', s: 'raised', mark: 'bean' }],
  [/\bsparebucks\b/, '#3B1F2B', '#F7D774', { f: 'slab', upper: true, track: '2px', s: 'lightbox', mark: 'star' }],
  [/\bdreggs\b/, '#3A6EA5', '#FFF2CC', { f: 'round', s: 'board', bar: 'bottom', barColor: '#F2A541' }],
  [/caffe zero/, '#F2EDE4', '#7A2E2E', { f: 'serif', upper: true, track: '3px', weight: 500, s: 'raised' }],
  [/coffee ?# ?2/, '#D9C7A7', '#3A2618', { f: 'slab', s: 'board' }],
  [/prat a manger|\bprat\b/, '#24364A', '#F6EBD9', { f: 'serif', italic: true, s: 'board', mark: 'star' }],
  [/\bsubwhey\b/, '#2C2C2C', '#9BE15D', { f: 'cond', upper: true, weight: 900, s: 'neon' }],
  [/mcdiddlys/, '#1E7F8C', '#FFE14D', { f: 'round', s: 'lightbox', mark: 'smile' }],
  [/krunchy fowl/, '#1B1B1B', '#FF9E2C', { f: 'black', upper: true, s: 'neon', mark: 'drumstick' }],
  [/burger peasant/, '#6A2C91', '#FFD34E', { f: 'black', upper: true, s: 'lightbox', mark: 'fork' }],
  [/nandonts/, '#F1E3C8', '#B5341C', { f: 'script', s: 'raised' }],
  [/dominoze/, '#C8102E', '#FFFFFF', { f: 'cond', upper: true, weight: 900, s: 'lightbox', mark: 'flame' }],
  [/pizza excess/, '#F5F1E8', '#1E3A5F', { f: 'serif', weight: 500, track: '1px', s: 'raised' }],
  [/pizza hutch/, '#2F5D3A', '#FFE8B0', { f: 'slab', s: 'lightbox', mark: 'slice' }],
  [/specslavers/, '#F5D547', '#24323F', { f: 'black', s: 'lightbox' }],
  [/squint express/, '#23395B', '#FFFFFF', { f: 'cond', italic: true, s: 'lightbox' }],
  [/hollow and barrel/, '#E9DFC7', '#4E6B2F', { f: 'serif', s: 'board' }],
  [/card fakery/, '#7B3FA0', '#FFF1A8', { f: 'script', s: 'lightbox' }],
  [/\bthe wonks\b/, '#1E5AA8', '#FFFFFF', { f: 'black', s: 'board' }],
  [/\bpeahens\b/, '#3F5E5A', '#FFFFFF', { f: 'serif', italic: true, s: 'raised' }],
  [/bobert dyes/, '#7A1F2B', '#FFFFFF', { f: 'slab', s: 'board', bar: 'bottom', barColor: '#D9A441' }],
  [/\boxhelp\b/, '#2F6E8E', '#FFFFFF', { f: 'round', s: 'board' }],
  [/sue reader/, '#3D6B4F', '#FFFFFF', { f: 'serif', s: 'board' }],
  [/elders uk/, '#7A3E9D', '#FFFFFF', { f: 'round', s: 'board' }],
  [/british heartbeat/, '#2A2A6E', '#FF8FA3', { f: 'sans', s: 'board' }],
  [/find a cure/, '#F3F3F3', '#5A2A82', { f: 'black', s: 'board' }],
  [/helen and douglas|thames hospice/, '#6B2D5B', '#FFFFFF', { f: 'serif', weight: 600, s: 'board' }],
  [/\bjimpson\b/, '#3B3B3B', '#F2C14E', { f: 'slab', s: 'board' }],
  [/post office/, '#2B2B2B', '#F2D16B', { f: 'serif', upper: true, track: '1.5px', weight: 600, s: 'board' }],
  [/wh smithereens/, '#F2F0E6', '#1C3F75', { f: 'sans', weight: 800, s: 'raised' }],
  [/waterstains/, '#3B2F2A', '#EADBC0', { f: 'serif', s: 'board', track: '1px' }],
  [/\bsightons\b/, '#F0F4F8', '#21436B', { f: 'sans', s: 'raised' }],
  [/\bvodaphony\b/, '#5A2D82', '#FFFFFF', { f: 'round', s: 'lightbox' }],
  [/verging media/, '#1C1C2E', '#FF5FA2', { f: 'script', s: 'neon' }],
  [/^eh$/, '#FFDD00', '#2B2B2B', { f: 'black', upper: true, s: 'lightbox' }],
  [/premature inn/, '#0F5257', '#F7E7B4', { f: 'serif', italic: true, s: 'lightbox', mark: 'bed' }],
  [/\bspork\b/, '#C2410C', '#FFFFFF', { f: 'black', upper: true, s: 'lightbox', mark: 'fork' }],
  [/\blondish\b/, '#1F4E79', '#FFE066', { f: 'round', s: 'lightbox' }],
  [/\bnada\b/, '#2B7A3D', '#FFFFFF', { f: 'cond', upper: true, s: 'lightbox' }],
  [/costgutter/, '#3A3F8F', '#FFB703', { f: 'black', italic: true, s: 'lightbox' }],
  [/screwloose/, '#F28C28', '#1B1B1B', { f: 'cond', upper: true, weight: 900, s: 'board' }],
  [/foolstation/, '#2563A6', '#FFD23F', { f: 'black', s: 'board' }],
  [/quick fib/, '#1F1F1F', '#F5C400', { f: 'black', italic: true, upper: true, s: 'board' }],
  [/sports indirect/, '#C81D25', '#FFFFFF', { f: 'cond', upper: true, italic: true, s: 'lightbox' }],
  [/jk sports|^jk$/, '#F2F2F2', '#111111', { f: 'black', upper: true, s: 'lightbox' }],
  [/foot loafer/, '#7A5C3A', '#FFFFFF', { f: 'slab', upper: true, s: 'lightbox' }],
  [/\bclunks\b/, '#27463E', '#F3E9D2', { f: 'serif', s: 'raised' }],
  [/same look/, '#F4F4F4', '#C2185B', { f: 'sans', weight: 300, track: '3px', upper: true, s: 'raised' }],
  [/superdamp/, '#1D2B3A', '#7FD1F5', { f: 'cond', upper: true, s: 'lightbox' }],
  [/molehill warehouse/, '#5B4636', '#FFFFFF', { f: 'slab', s: 'board', bar: 'bottom', barColor: '#88B04B' }],
  [/poundish/, '#5E2B97', '#FFE14D', { f: 'black', s: 'lightbox' }],
  [/tat maxx/, '#1A6E3A', '#FFFFFF', { f: 'cond', upper: true, weight: 900, s: 'lightbox' }],
  [/\bergos\b/, '#20639B', '#FFFFFF', { f: 'round', italic: true, s: 'lightbox' }],
  [/hostel chocolat/, '#E9DCC4', '#4A2C1D', { f: 'script', s: 'raised' }],
  [/flareaway/, '#141414', '#FF5A36', { f: 'cond', upper: true, s: 'neon' }],
  [/crispy scream/, '#F7E1EA', '#7B2D8E', { f: 'script', s: 'lightbox' }],
  [/cake crate/, '#3B2A57', '#FFC2D6', { f: 'round', s: 'lightbox' }],
  [/gusts bakery|\bgusts\b/, '#ECE3D0', '#3E3A33', { f: 'serif', weight: 500, s: 'glass' }],
  [/wurzels/, '#3E5C2B', '#F7E2A5', { f: 'slab', s: 'board' }],
  [/gaspas/, '#101820', '#F2AA4C', { f: 'script', s: 'neon' }],
  [/quake shack/, '#2A2A2A', '#B5E655', { f: 'cond', upper: true, s: 'raised' }],
  [/grey goat coffee/, '#ECECEC', '#2C2C2C', { f: 'slab', upper: true, s: 'raised' }],
  [/\bitsy\b/, '#FDF6E3', '#D2691E', { f: 'sans', weight: 400, track: '3px', s: 'raised' }],
  [/tony and gal/, '#151515', '#E6E6E6', { f: 'sans', weight: 300, track: '2px', upper: true, s: 'raised' }],
  [/loccasional/, '#E9E0F4', '#5C3D7A', { f: 'serif', italic: true, s: 'glass' }],
  [/chopstax/, '#1E1E1E', '#FF3864', { f: 'black', s: 'neon' }],
  [/\bpryman\b/, '#2F2F2F', '#FFFFFF', { f: 'sans', weight: 700, s: 'board', bar: 'bottom', barColor: '#E2B007' }],
  [/tooey/, '#0B7A75', '#FFFFFF', { f: 'round', upper: true, s: 'lightbox' }],
  [/the embarrasser/, '#FFD000', '#5A189A', { f: 'black', italic: true, s: 'board' }],
  [/\bgush\b/, '#F5F0E6', '#222222', { f: 'mono', upper: true, s: 'raised' }],
  [/tubby carvery/, '#2C3E2D', '#F1D9A7', { f: 'serif', s: 'board', track: '1px' }],
  [/^shill$/, '#2B3A55', '#F5D90A', { f: 'black', s: 'lightbox', mark: 'drop' }],
  [/\bbig pump\b/, '#E9F0E1', '#C84B31', { f: 'black', upper: true, s: 'lightbox', mark: 'drop' }],
  [/coop de ville/, '#2E3A87', '#FFFFFF', { f: 'round', s: 'lightbox', mark: 'leaf' }],
];

const BIG = [
  [/\bwaitwell\b/, '#5B3A29', '#F5E9D3', { f: 'serif', track: '1px', s: 'raised' }],
  [/frostbite foods/, '#0E6BA8', '#FFFFFF', { f: 'round', italic: true, s: 'lightbox', mark: 'snow' }],
  [/\bteskers\b/, '#2E6E5E', '#FFF6D8', { f: 'round', s: 'lightbox', mark: 'basket' }],
  [/\bspendsburys\b/, '#4B2E83', '#FFD9A0', { f: 'serif', italic: true, s: 'raised' }],
  [/\bbazda\b/, '#F2C230', '#1D3B2A', { f: 'black', italic: true, s: 'lightbox' }],
  [/\bbaldi\b/, '#B23A48', '#FFFFFF', { f: 'black', upper: true, s: 'lightbox' }],
  [/\bmiddl\b/, '#FFE066', '#1E3A8A', { f: 'black', s: 'lightbox' }],
  [/\bborrisons\b/, '#1F5F8B', '#FFE9A8', { f: 'slab', s: 'raised' }],
  [/\bl and s\b|\blarks and spender\b/, '#2F3B2C', '#E8D7A8', { f: 'serif', track: '1px', s: 'raised' }],
  [/\bjon lawless\b/, '#EFEDE6', '#1A1A1A', { f: 'serif', weight: 500, track: '2px', upper: true, s: 'raised' }],
  [/\bcheapmark\b/, '#F2B5D4', '#2B1B3F', { f: 'black', s: 'lightbox' }],
  [/pets at large/, '#2F8F83', '#FFFFFF', { f: 'round', s: 'lightbox', mark: 'paw' }],
  [/\bthe rummage\b/, '#3D405B', '#F2CC8F', { f: 'slab', s: 'lightbox' }],
  [/\bwonkes\b/, '#1D3557', '#F1FAEE', { f: 'cond', upper: true, s: 'lightbox' }],
  [/\bbodge and queue\b/, '#2A9D8F', '#FFFFFF', { f: 'black', upper: true, s: 'lightbox' }],
  [/\bflatpakk\b/, '#E9C46A', '#264653', { f: 'black', upper: true, s: 'lightbox' }],
  [/\bhomewreck\b/, '#6D597A', '#FFFFFF', { f: 'round', s: 'lightbox' }],
  [/\bduvelm\b/, '#E8E1D5', '#3E5C76', { f: 'serif', s: 'raised' }],
  [/\bkormas\b/, '#3A0CA3', '#FFD60A', { f: 'black', s: 'lightbox' }],
  [/\bhalfwheels\b/, '#2B2D42', '#EF8354', { f: 'cond', italic: true, s: 'lightbox' }],
  [/\btriathlump\b/, '#00A6A6', '#FFFFFF', { f: 'black', italic: true, upper: true, s: 'lightbox' }],
  [/go indoors/, '#6A994E', '#FFFFFF', { f: 'slab', s: 'lightbox' }],
  [/home bargoons/, '#FFB703', '#023047', { f: 'black', s: 'lightbox' }],
  [/\bbits and meh\b/, '#264653', '#F4A261', { f: 'black', upper: true, s: 'lightbox' }],
];

const BANK = [
  [/\bnationsnide\b/, '#5C2751', '#FFFFFF', { f: 'sans', weight: 700, s: 'raised' }],
  [/gnatwest/, '#0B6E4F', '#FFFFFF', { f: 'sans', weight: 700, s: 'lightbox' }],
  [/\bbarclaws\b/, '#14213D', '#FCA311', { f: 'serif', weight: 700, s: 'raised' }],
  [/boyds bank|\bboyds\b/, '#1B263B', '#E0E1DD', { f: 'serif', weight: 600, s: 'raised', mark: 'key' }],
  [/\bhsbs\b/, '#2D3142', '#FFFFFF', { f: 'cond', upper: true, weight: 700, s: 'lightbox' }],
  [/santandeer/, '#1D7874', '#FFFFFF', { f: 'round', weight: 700, s: 'lightbox' }],
  [/\bhalfax\b/, '#F4D35E', '#083D77', { f: 'sans', weight: 800, s: 'lightbox' }],
  [/tbh bank|\btbh\b/, '#E76F51', '#FFFFFF', { f: 'round', s: 'lightbox' }],
  [/retro bank/, '#FFE8D6', '#6B705C', { f: 'slab', s: 'raised' }],
  [/leaks building society|porkshire building society|skimpton building society/, '#3C6E71', '#FFFFFF', { f: 'serif', weight: 600, s: 'raised' }],
  [/choral bets/, '#4A1942', '#FFD166', { f: 'cond', upper: true, s: 'lightbox' }],
  [/badbrokes/, '#0B3954', '#FF6663', { f: 'black', s: 'lightbox' }],
  [/wilful hill/, '#F0F3BD', '#05668D', { f: 'slab', s: 'lightbox' }],
  [/daddy power/, '#5F0F40', '#9EF01A', { f: 'black', upper: true, s: 'lightbox' }],
];
if (BIG.length > 24) throw new Error('too many large stores');
if (BANK.length > 14) throw new Error('too many banks');
if (UNIT.length > 89) throw new Error('too many high-street chains ' + UNIT.length);
const unitBrands = UNIT.map((row, i) => reg(i < 46 ? 25 + i : 85 + (i - 46), ...row));
const bigBrands = BIG.map((row, i) => reg(1 + i, ...row));
const bankBrands = BANK.map((row, i) => reg(71 + i, ...row));
MATCH.push(...unitBrands, ...bigBrands, ...bankBrands);

const INDIE = [
  ['#16324F', '#F4F0E6', 0], ['#1F3B2C', '#F4F1E4', 0], ['#6E2224', '#FBEFE0', 0], ['#2B1D14', '#F3E2B8', 0],
  ['#161616', '#F6F3EC', 0], ['#F4F0E6', '#1C1A17', 0], ['#0E4D6B', '#F3FBFF', 0], ['#6B1D3A', '#FFF6EE', 0],
  ['#C4552A', '#FFF8F2', 0], ['#243044', '#F0D78C', 1], ['#3E2A4A', '#F6F0FA', 0], ['#1B3A4B', '#E7F2C8', 0],
  ['#7A1F2B', '#FFF4E8', 0], ['#0F3D3E', '#F3EFE2', 0], ['#E7D7B1', '#2A2118', 1], ['#22262B', '#F2C14E', 0],
];
const PUB = [
  ['#1A120B', '#E7C98A'], ['#2C1210', '#F0D7A2'], ['#102016', '#E6D3A1'], ['#1B1A17', '#F3E6C4'],
  ['#3A2412', '#F6E7C1'], ['#14181C', '#E7D3A1'], ['#2A1A0C', '#F4E2B0'], ['#1A1F16', '#F0E2B8'],
  ['#F3E6C8', '#2A2118'], ['#E7D3A8', '#1A120B'], ['#241610', '#F0D090'], ['#0E1A16', '#E4D2A4'],
  ['#2B241C', '#F7F1E1'], ['#3D1C16', '#F3D7A5'], ['#1C140C', '#E8C56B'], ['#F7F1E4', '#1A120B'],
];
const CAFE = [['#2F4F3E', '#F4EFE2'], ['#F3EBDD', '#3B2A20'], ['#5A3A2A', '#F6E9D2'], ['#1E3A4C', '#F4F0E6'], ['#E9D8C0', '#2B2B2B'], ['#7A2E3A', '#FBF1E6'], ['#22302A', '#E9D9A8'], ['#B85C38', '#FFF7EE']];
const TAKEAWAY = [['#B71C1C', '#FFD54F'], ['#0D47A1', '#FFFFFF'], ['#1B5E20', '#FFEB3B'], ['#212121', '#FFC107'], ['#E65100', '#FFFFFF'], ['#880E4F', '#FFFFFF'], ['#F9A825', '#B71C1C'], ['#263238', '#80DEEA']];
INDIE.forEach((c, i) => put(128 + i, c[0]));
PUB.forEach((c, i) => put(144 + i, c[0]));
CAFE.forEach((c, i) => put(160 + i, c[0]));
TAKEAWAY.forEach((c, i) => put(168 + i, c[0]));
put(0, '#16324F');

export function paletteBytes() { return PAL; }

// a brand's style from its id (the sign painter's, signs.js: the tile worker may have chosen it by more than the name)
export function brandStyle(id, label) {
  const c = CHAINS.find(b => b.id === id); if (c) return { ...c, label };
  const base = { canopy: false, bank: false, pub: false, italic: false, upper: false, weight: 700, track: '0px', bar: null, barColor: '#ffffff', mark: null, label };
  if (id >= 128 && id < 144) { const [bg, fg, serif] = INDIE[id - 128]; return { ...base, id, bg, fg, serif: !!serif }; }
  if (id >= 144 && id < 160) { const [bg, fg] = PUB[id - 144]; return { ...base, id, bg, fg, pub: true, serif: true, weight: 600, track: '0.5px' }; }
  if (id >= 160 && id < 168) { const [bg, fg] = CAFE[id - 160]; return { ...base, id, bg, fg, eat: 'cafe', serif: true }; }
  if (id >= 168 && id < 176) { const [bg, fg] = TAKEAWAY[id - 168]; return { ...base, id, bg, fg, eat: 'takeaway', upper: true }; }
  return null;
}

export function normName(s) {
  return String(s || '').toLowerCase().replace(/['’`]/g, '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ').replace(/[^a-z0-9#+]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
// what pubs are called: "The ... Inn/Arms/Tavern", "The Royal Oak", "Fox and Hounds", "Cunning Fox"
const PUB_WORDS = 'oak|lion|horse|horses|swan|fox|hounds|crown|plough|head|chequers|bell|anchor|wheatsheaf|ship|cricketers|duck|hare|lamb|angel|falcon|eagle|boot|sun|moon|star|tuns|hand|castle|bull|stag|hart|feathers|greyhound|harrow|mitre|pheasant|grapes|wagon|coach|ram|bear|dragon|unicorn|griffin|pelican|kite|swallow|magpie|cock|hen|goose|plume|barley|hop|hops|mill|wharf|lock|bridge|boatman|ferry|railway|victoria|albert|george|duke|prince|queen|king|rose|thistle|elephant|tap';
const PUB_RE = new RegExp(`^the .*\\b(${PUB_WORDS})\\b|^[a-z]+ and [a-z]+$|^(old |red |white |black |royal |cunning |jolly |little |green |blue |grey |three |two |seven |rising |half |new |nags |kings |queens |saracens |bishops |rose and )?(${PUB_WORDS})$`);
function isPub(key) {
  if (/\b(inn|arms|tavern|pub|alehouse|ale house)\b/.test(key) || /^the [a-z0-9]+$/.test(key)) return true;
  const m = PUB_RE.exec(key); if (!m) return false;
  // "X and Y" only when one of them is a pub's word (Bull and Chequers, Fox and Hounds: not Smith and Sons)
  if (/^[a-z]+ and [a-z]+$/.test(key) && !/^the /.test(key)) return key.split(' and ').some(w => new RegExp(`^(${PUB_WORDS})$`).test(w));
  return true;
}
// an independent café, or a takeaway or restaurant, by its name: their windows show a café's or a takeaway's room
const CAFE_RE = /\b(cafe|caff|coffee|tea ?rooms?|tea shop|bakery|bakers|patisserie|deli|sandwich(es)?|brunch|espresso)\b/;
const TAKEAWAY_RE = /\b(takeaway|take away|chippy|chip shop|fish and chips|fish bar|fryer|kebabs?|pizza|pizzeria|chicken|grill|burgers?|curry|tandoori|indian|balti|spice|chinese|wok|noodles?|thai|sushi|oriental|dragon|lotus|bamboo|panda|canton|cantonese|peking|hong kong|szechuan|sichuan|mandarin|china|kowloon|bombay|delhi|bengal|raj|taj|nepal|gurkha|lahore|shawarma|falafel|doner|gyros|meze|turkish|diner|restaurant|bistro|brasserie|trattoria|ristorante|steakhouse|cantina|taverna)\b/;
function independent(raw, key) {
  const h = hash(key);
  if (isPub(key)) {
    const i = h % PUB.length, [bg, fg] = PUB[i];
    return { id: 144 + i, bg, fg, canopy: false, bank: false, pub: true, italic: false, serif: true, upper: false, weight: 600, track: '0.5px', bar: null, barColor: '#ffffff', mark: null, label: raw };
  }
  const eat = CAFE_RE.test(key) ? 'cafe' : TAKEAWAY_RE.test(key) ? 'takeaway' : null;
  if (eat) {
    const P = eat === 'cafe' ? CAFE : TAKEAWAY, i = h % P.length, [bg, fg] = P[i];
    return { id: (eat === 'cafe' ? 160 : 168) + i, bg, fg, canopy: false, bank: false, pub: false, eat, italic: false, serif: eat === 'cafe', upper: eat !== 'cafe', weight: 700, track: '0px', bar: null, barColor: '#ffffff', mark: null, label: raw };
  }
  const i = h % INDIE.length, [bg, fg, serif] = INDIE[i];
  return { id: 128 + i, bg, fg, canopy: false, bank: false, pub: false, italic: false, serif: !!serif, upper: false, weight: 700, track: '0px', bar: null, barColor: '#ffffff', mark: null, label: raw };
}

// an enterable site's brand (world/interiors.json): its kind decides, so a pub whose name doesn't sound like one, or a
// takeaway that isn't one of the chains, still gets the right fascia and the right room through its windows (the tile
// worker and interiorPlan.js both ask, and so agree)
const asEatery = (raw, key, eat) => { const P = eat === 'cafe' ? CAFE : TAKEAWAY, i = hash(key) % P.length, [bg, fg] = P[i];
  return { id: (eat === 'cafe' ? 160 : 168) + i, bg, fg, canopy: false, bank: false, pub: false, eat, italic: false, serif: eat === 'cafe', upper: eat !== 'cafe', weight: 700, track: '0px', bar: null, barColor: '#ffffff', mark: null, label: raw }; };
export function siteBrand(name, kind, food) {
  const b = fasciaBrand(name, true), raw = parody(String(name || '').trim()), key = normName(raw);
  if (kind === 'pub' && !b?.pub && key) { const i = hash(key) % PUB.length, [bg, fg] = PUB[i];
    return { id: 144 + i, bg, fg, canopy: false, bank: false, pub: true, italic: false, serif: true, upper: false, weight: 600, track: '0.5px', bar: null, barColor: '#ffffff', mark: null, label: raw }; }
  if (kind === 'food' && key && !(b && ((b.id >= 36 && b.id <= 49) || b.id >= 160))) return asEatery(raw, key, food === 'bakery' || food === 'coffee' ? 'cafe' : 'takeaway');
  return b;
}

const SKIP = /\b(church|mosque|chapel|temple|synagogue|school|university|college|hospital|library|museum|community centre|youth centre|surgery)\b/;
const GENERIC = /^(shop|store|retail|building|yes|unit|block [a-z0-9]+|main entrance|reception)$/;

// retail: the building is tagged as a shop, or it is a commercial class. Chain names match either way.
export function fasciaBrand(name, retail) {
  const raw = parody(String(name || '').trim());
  if (raw.length < 2) return null;
  const key = normName(raw);
  if (!key || GENERIC.test(key)) return null;
  for (const b of MATCH) if (b.re.test(key)) return { ...b, label: raw };
  if (!retail || SKIP.test(key)) return null;
  return independent(raw, key);
}

// How an independent's sign looks: lettering, kind of board, spacing and a line under the name, chosen by a hash of
// its name within what its trade usually has (a pub's signwritten board in gilt serif, a takeaway's lightbox or neon,
// a café's script on the glass), so the same shop always looks the same. Chains keep their own (the rows above).
const PICK = {
  pub: { f: ['serif', 'serif', 'serif', 'script', 'slab'], s: ['board', 'board', 'board', 'raised', 'glass'] },
  cafe: { f: ['script', 'serif', 'round', 'slab', 'script', 'sans'], s: ['board', 'glass', 'raised', 'board', 'glass'] },
  takeaway: { f: ['black', 'cond', 'round', 'script', 'black', 'slab'], s: ['neon', 'lightbox', 'lightbox', 'neon', 'board'] },
  indie: { f: ['sans', 'serif', 'slab', 'script', 'cond', 'round', 'black', 'serif', 'mono'], s: ['board', 'raised', 'lightbox', 'board', 'glass', 'raised'] },
};
const TAG = [
  [/barber/, 'Gents · Fades · Hot towel shaves'], [/hair|salon|beauty|nails|brows|lash/, 'Hair · Nails · Beauty'],
  [/estate|letting|homes|property/, 'Sales · Lettings · Management'], [/florist|flowers/, 'Fresh flowers daily'],
  [/butcher/, 'Family butchers'], [/vape/, 'E-liquids · Kits · Accessories'], [/phone|mobile/, 'Repairs · Unlocking · Accessories'],
  [/launderette|dry clean/, 'Service washes · Ironing'], [/off licen|wine/, 'Beers · Wines · Spirits'], [/tattoo/, 'Walk-ins welcome'],
  [/news/, 'Papers · Sweets · Lottery'], [/convenience|stores|mini ?market|supermarket/, 'Open 7 days · Late'],
  [/pizza|kebab|grill|chicken|burger/, 'Free delivery · Open late'], [/chinese|wok|noodle|peking|canton|oriental/, 'Chinese takeaway · Open 7 days'],
  [/indian|tandoori|curry|spice|balti|raj|taj|bengal/, 'Indian cuisine · Takeaway'], [/fish/, 'Traditional fish & chips'],
  [/cafe|coffee|tea|bakery|deli|sandwich/, 'Coffee · Cakes · Brunch'], [/optician|eye/, 'Eye tests · Frames · Lenses'],
  [/pet/, 'Food · Toys · Grooming'], [/charity|hospice/, 'Donations welcome'], [/hardware|diy/, 'Tools · Keys · Paint'],
];
export function dress(b) {
  if (!b || b.font) return b;
  const key = normName(b.label || ''), h = hash(key + '#look'), k = b.pub ? 'pub' : b.eat || 'indie', P = PICK[k];
  const font = P.f[h % P.f.length], sign = P.s[(h >>> 5) % P.s.length], r = (h >>> 11) % 100;
  const o = { ...b, font, sign, serif: font === 'serif' || font === 'script' };
  o.upper = font === 'script' ? false : k === 'takeaway' ? r < 70 : k === 'pub' ? r < 55 : r < 30;
  o.italic = font !== 'script' && (h >>> 17) % 7 === 0;
  o.track = o.upper ? ['0.5px', '1px', '2px', '3px'][(h >>> 19) % 4] : '0px';
  o.weight = font === 'black' ? 900 : font === 'serif' ? (r % 3 ? 600 : 700) : font === 'script' ? 700 : 800;
  if (k === 'pub') o.tag = ['FREE HOUSE', 'REAL ALES · FINE FOOD', 'ALES · CIDERS · SPIRITS', `EST. ${1720 + h % 180}`, 'FOOD SERVED DAILY', ''][(h >>> 7) % 6];
  else { const t = TAG.find(([re]) => re.test(key)); o.tag = t && r < 70 ? t[1] : ''; }
  if (k === 'takeaway' && o.tag && r < 45) o.tag = '0118 496 0' + String(h % 1000).padStart(3, '0');   // Ofcom's drama range
  o.blade = k === 'pub' ? false : k === 'cafe' ? r < 55 : k === 'takeaway' ? r < 35 : r < 22;
  return o;
}

// Where the wordmark sits, in metres above the building base.
// High-street units: 74%–97.5% of the ground-floor height (buildingMaterial).
// Supermarkets: a band in the top quarter of the retail front, just under the parapet.
export function signBox(brand, floorH) {
  const fh = Math.max(2.4, Math.min(9.2, +floorH || 3.2));
  if (brand && brand.canopy) {
    const dy = fh * 0.76;
    return { dy, h: fh * 0.16 };
  }
  return { dy: fh * 0.74, h: fh * 0.235 };
}
