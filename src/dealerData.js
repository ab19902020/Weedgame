// (v1.3.4) The car dealerships' data: the three kinds of dealer, where each one is (its seed: the plot itself is
// surveyed by tools/world/place_dealers.mjs into dealerSites.js), and what each kind sells at what price. Plain data,
// no imports: the plot tool reads it in Node.
//
// Prices are what a UK buyer would pay in 2026 for the car as listed (its age and mileage): main-dealer prices for
// nearly new and approved used cars, collectors' money for the classics, a few hundred quid for an old banger on a
// back-street lot. The Ferrari F40 is £250,000 as asked.

// the kinds of dealer: the lot's size (x along the road, d front to back, metres), how many cars stand on it, how
// often its stock changes (game days), and how you pay
export const DEALER_TIERS = {
  prestige: {
    name: 'Prestige & performance', short: 'Prestige', blip: '#d8b25a',
    hx: 18, d: 32, restockDays: 4, pay: 'bank',
    blurb: 'Supercars, hypercars and the finest luxury cars, prepared to concours standard',
  },
  motors: {
    name: 'Approved used cars', short: 'Motors', blip: '#3d8bff',
    hx: 20, d: 28, restockDays: 3, pay: 'bank',
    blurb: 'Quality approved used cars, every one HPI-checked with 12 months’ MOT and warranty',
  },
  lot: {
    name: 'Cheap cars, cash only', short: 'Bangers', blip: '#d9772b',
    hx: 14, d: 20, restockDays: 2, pay: 'cash',
    blurb: 'Cheap runarounds, no questions asked. Cash only. Sold as seen',
  },
};

// each dealer: id (tier-area), its name, the district it serves (the plot stays in these districts), and a seed point
// near where the tool looks for its plot
export const DEALER_SEEDS = [
  { id: 'prestige-reading', tier: 'prestige', name: 'Kingsmead Prestige', area: 'Reading', x: -8000, z: 600, home: ['Green Park', 'Green Park Village', 'Kennet Island', 'Whitley', 'Reading town centre', 'Coley Park'] },
  { id: 'prestige-bracknell', tier: 'prestige', name: 'Ascot Road Supercars', area: 'Bracknell', x: 6600, z: 1400, home: ['Bracknell town centre', 'Temple Park', 'Amen Corner', 'Binfield', 'Newell Green', 'Bullbrook'] },
  { id: 'prestige-winnersh', tier: 'prestige', name: 'Triangle Prestige', area: 'Winnersh', x: -1300, z: 900, home: ['Winnersh', 'Sindlesham', 'Wokingham', 'Emmbrook', 'Lower Earley'] },
  { id: 'prestige-twyford', tier: 'prestige', name: 'Thames Valley Classics', area: 'Twyford', x: -600, z: -4800, home: ['Twyford', 'Ruscombe', 'Charvil', 'Sonning', 'Hurst', 'Southbury Farm', 'Woodley'] },
  { id: 'motors-readingwest', tier: 'motors', name: 'Oxford Road Motors', area: 'Reading West', x: -8900, z: -2300, home: ['Reading West', 'Battle', 'Coley Park', 'Reading town centre', 'Spring Gardens'] },
  { id: 'motors-eastreading', tier: 'motors', name: 'Cemetery Junction Car Sales', area: 'East Reading', x: -5900, z: -2000, home: ['East Reading', 'Cemetery Junction', 'Earley', 'Reading town centre'] },
  { id: 'motors-woodley', tier: 'motors', name: 'Woodley Car Centre', area: 'Woodley', x: -2400, z: -1500, home: ['Woodley', 'Earley'] },
  { id: 'motors-wokingham', tier: 'motors', name: 'Wokingham Motor Company', area: 'Wokingham', x: 1800, z: 2600, home: ['Wokingham', 'Emmbrook', 'Barkham', 'Winnersh'] },
  { id: 'motors-bracknell', tier: 'motors', name: 'Bracknell Approved', area: 'Bracknell', x: 8300, z: 2900, home: ['Easthampstead', 'Bracknell town centre', 'Great Hollands', 'Hanworth', 'Birch Hill', 'Crown Wood', 'Bullbrook', 'Temple Park'] },
  { id: 'motors-lowerearley', tier: 'motors', name: 'Earley Motor House', area: 'Lower Earley', x: -3500, z: 900, home: ['Lower Earley', 'Earley', 'Shinfield', 'Sindlesham', 'Nores Hill'] },
  { id: 'lot-whitley', tier: 'lot', name: 'Cash 4 Cars', area: 'Whitley', x: -6900, z: 900, home: ['Whitley', 'Whitley Wood', 'Kennet Island', 'Green Park', 'Spring Gardens'] },
  { id: 'lot-caversham', tier: 'lot', name: 'Lucky’s Autos', area: 'Caversham', x: -7600, z: -3900, home: ['Caversham', 'Caversham Heights', 'Emmer Green', 'Reading town centre', 'Battle'] },
  { id: 'lot-woodley', tier: 'lot', name: 'Bargain Motors', area: 'Woodley', x: -2000, z: -2600, home: ['Woodley', 'Sonning', 'Earley'] },
  { id: 'lot-bracknell', tier: 'lot', name: 'Wheeler Dealer Cars', area: 'Bracknell', x: 7400, z: 1800, home: ['Bracknell town centre', 'Bullbrook', 'Temple Park', 'Amen Corner', 'Easthampstead', 'Hanworth'] },
  { id: 'lot-twyford', tier: 'lot', name: 'Cheap Wheels', area: 'Twyford', x: 100, z: -5100, home: ['Twyford', 'Ruscombe', 'Southbury Farm', 'Hurst', 'Charvil'] },
  { id: 'lot-shinfield', tier: 'lot', name: 'Spencers Car Spares & Sales', area: 'Shinfield', x: -6500, z: 2800, home: ['Shinfield', 'Three Mile Cross', 'Spencers Wood', 'Ryeish Green', 'Nores Hill', 'Grazeley'] },
];

// what each kind sells: model, its name on the windscreen card, the year and mileage ranges, the price at the middle
// of those (each car's own price follows its year and miles, and is rounded the way a dealer would), and the paints it
// comes in. fixed: the price never moves. star: the lot's headline car (one at most, at the front). always: in stock every period
export const CATALOGUE = {
  prestige: [
    { model: 'hyperw16', name: 'W16 hypercar', spec: '8.0 W16 quad-turbo, 1,500 bhp', years: [2019, 2022], miles: [400, 4200], price: 2495000, paints: [0x1b4fd0, 0x0d0e10, 0x111a33, 0xe6e8ea, 0x8a1016], star: true },
    // (v1.7.19) a Formula car, road-registered: always in the showroom at every prestige dealer, £1.2m, the only way to
    // keep one (one stolen off the lot, or taken at the circuit, isn't yours to keep)
    { model: 'f1', name: 'Formula car (road-registered)', spec: '1.6 V6 turbo hybrid, 1,000 bhp, 800 kg', years: [2026, 2026], miles: [12, 180], price: 1200000, paints: [0xd40019, 0xff7a00, 0x13246b, 0x00584c, 0xf2c200, 0x28bbc4, 0x0d0e10], fixed: true, always: true },
    { model: 'lux_saloon', name: 'Long-wheelbase luxury saloon', spec: '6.75 V12, 563 bhp, coach doors', years: [2022, 2025], miles: [900, 11000], price: 389950, paints: [0x0d0e10, 0xe9e7e2, 0x1b2a44, 0x4a2430, 0x2d3034] },
    { model: 'lambo', name: 'Lambordini Kontash V12', spec: '5.2 V12, 455 bhp, scissor doors', years: [1986, 1990], miles: [6000, 24000], price: 285000, paints: [0xf2b705, 0xc8161d, 0xe9e9e6, 0x0d0e10, 0xff6a00] },
    { model: 'f40', name: 'Ferraro F44', spec: '2.9 twin-turbo V8, 471 bhp', years: [1988, 1991], miles: [9000, 31000], price: 250000, fixed: true, paints: [0xc8161d, 0xb1120f] },
    { model: 'lux_tourer', name: 'V12 grand tourer', spec: '5.2 twin-turbo V12, 690 bhp', years: [2023, 2025], miles: [600, 7000], price: 214950, paints: [0xc9ccd0, 0x0f3a24, 0x14234a, 0x0d0e10, 0x7a1d1d, 0xe9e7e2] },
    { model: 'gclass', name: 'Merzedes-GMA G6', spec: '4.0 V8 biturbo, 577 bhp', years: [2021, 2024], miles: [4000, 26000], price: 159950, paints: [0x0d0e10, 0xe6e6e2, 0x4a4e55, 0x2e3a2a] },
    { model: 'bentley', name: 'Bentlay Mulsonne Speed', spec: '6.75 V8 twin-turbo, 530 bhp', years: [2017, 2020], miles: [8000, 32000], price: 139950, paints: [0x0d0e10, 0x1b2a44, 0xe9e7e2, 0x3a3f45, 0x4a2430] },
    { model: 'audir8', name: 'Owdi R9 V10 Plus', spec: '5.2 V10, 612 bhp, four-wheel drive', years: [2020, 2023], miles: [3000, 19000], price: 124950, paints: [0xe9e9e6, 0x0d0e10, 0x4a4e55, 0x1b5fd6, 0xc8161d] },
    { model: 'rangerover', name: 'Range Roamer Signature', spec: '4.4 twin-turbo V8, 523 bhp', years: [2022, 2024], miles: [5000, 24000], price: 119950, paints: [0x23382c, 0x0d0e10, 0xe6e6e2, 0x3a3f45] },
    { model: 'porsche911', name: 'Porshay 191 Carrara S', spec: '3.0 flat-six twin-turbo, 443 bhp', years: [2020, 2023], miles: [4000, 22000], price: 104950, paints: [0xe9e9e6, 0x0d0e10, 0x6e7378, 0xc8161d, 0xf2b705, 0x1b4fd0] },
    { model: 'jaguargt2', name: 'Jagwire XKS GT2 (road-legal racer)', spec: '5.0 supercharged V8, 550 bhp', years: [2011, 2013], miles: [2000, 9000], price: 94950, paints: [0x0f3a24, 0x0d0e10, 0xe9e9e6] },
    { model: 'bmwm3', name: 'BMV M30 Competition', spec: '3.0 twin-turbo straight-six, 503 bhp', years: [2021, 2024], miles: [4000, 21000], price: 69950, paints: [0x2e7d32, 0x1b4fd0, 0x0d0e10, 0xe9e9e6, 0x6e7378] },
    { model: 'audittrs', name: 'Owdi TT-X', spec: '2.5 turbo five-cylinder, 394 bhp', years: [2020, 2023], miles: [6000, 26000], price: 49950, paints: [0xe9e9e6, 0x0d0e10, 0x4a4e55, 0xc8161d, 0x1b5fd6] },
  ],
  motors: [
    { model: 'bmwx3', name: 'BMV X30 Hybrid M-Line', spec: 'Plug-in hybrid, 288 bhp', years: [2021, 2023], miles: [12000, 34000], price: 32495, paints: [0xe9e9e6, 0x0d0e10, 0x2b3f63, 0x6e7378] },
    { model: 'mercedeseqc', name: 'Merzedes EQ-E 400 GMA Line', spec: 'Electric, 402 bhp, 255-mile range', years: [2020, 2022], miles: [14000, 38000], price: 28995, paints: [0xe9e9e6, 0x6e7378, 0x0d0e10, 0x2b3f63] },
    { model: 'pickup', name: 'Double-cab pickup', spec: '2.0 diesel, 4x4, 1-tonne payload', years: [2020, 2022], miles: [22000, 48000], price: 26995, paints: [0xe9e9e6, 0x6e7378, 0x0d0e10, 0xc8161d, 0x1b3a5c] },
    { model: 'offroad', name: 'Off-roader', spec: '2.0 turbo, 4x4, low range', years: [2019, 2022], miles: [21000, 52000], price: 24995, paints: [0x2e3a2a, 0xe9e9e6, 0x0d0e10, 0x6e7378, 0xb8a27a] },
    { model: 'volvos60', name: 'Volva S6 R-Line', spec: '2.0 mild hybrid, 247 bhp', years: [2020, 2022], miles: [15000, 39000], price: 23495, paints: [0x6e7378, 0xe9e9e6, 0x0d0e10, 0x1b2a44] },
    { model: 'suv2', name: 'Family SUV', spec: '2.0 turbo petrol, 201 bhp, 7 airbags', years: [2021, 2023], miles: [9000, 31000], price: 22995, paints: [0xe9e9e6, 0x6e7378, 0x1b4fd0, 0xc8161d, 0x0d0e10] },
    { model: 'sport2', name: 'Sports coupé', spec: '4.0 twin-turbo V8, 617 bhp, rear-wheel drive', years: [2019, 2022], miles: [11000, 34000], price: 21995, paints: [0xc8161d, 0xf2f2f2, 0x0d0e10, 0x1b4fd0, 0xff6a00] },
    { model: 'minivan', name: 'People carrier', spec: '2.0 diesel, 7 seats', years: [2019, 2022], miles: [24000, 52000], price: 19995, paints: [0x6e7378, 0xe9e9e6, 0x1b2a44, 0x7a1d1d] },
    { model: 'renegade', name: 'Jeap Rebel Limited', spec: '1.3 turbo, 168 bhp', years: [2020, 2023], miles: [9000, 33000], price: 18995, paints: [0xff6a00, 0xe9e9e6, 0x0d0e10, 0x2e3a2a, 0x1b4fd0] },
    { model: 'coupe2', name: 'Two-door coupé', spec: '2.0 turbo, 282 bhp, 6-speed manual', years: [2018, 2021], miles: [19000, 44000], price: 17495, paints: [0xc8161d, 0xe9e9e6, 0x0d0e10, 0x1b4fd0, 0x6e7378] },
    { model: 'wagon', name: 'Sports estate', spec: '2.0 diesel, 600-litre boot', years: [2019, 2021], miles: [26000, 54000], price: 16995, paints: [0x6e7378, 0x0d0e10, 0xe9e9e6, 0x1b2a44] },
    { model: 'sedan', name: 'Four-door saloon', spec: '2.0 turbo petrol, auto', years: [2019, 2022], miles: [21000, 47000], price: 14995, paints: [0xe9e9e6, 0x6e7378, 0x0d0e10, 0x7a1d1d, 0x1b2a44] },
    { model: 'hatch2', name: 'Small hatchback', spec: '1.0 turbo, 5 doors', years: [2020, 2023], miles: [8000, 29000], price: 12495, paints: [0xe9e9e6, 0xc8161d, 0x1b4fd0, 0x6e7378, 0xf2b705] },
    { model: 'compact', name: 'City car', spec: '1.0 turbo, £35 road tax', years: [2019, 2022], miles: [9000, 31000], price: 7995, paints: [0xe9e9e6, 0xc8161d, 0x00a6c7, 0xf2b705, 0x6e7378] },
  ],
  lot: [
    { model: 'vwt1', name: 'Split-screen camper (project)', spec: '1.6 air-cooled flat-four, no MOT', years: [1965, 1967], miles: [88000, 140000], price: 6950, paints: [0x8fb8a8, 0xb8452f, 0x46607a, 0xc9b48a], star: true },
    { model: 'suv2', name: 'SUV', spec: 'Diesel, FSH (most of it)', years: [2009, 2012], miles: [131000, 168000], price: 2650, paints: [0xa6a6a6, 0x29452f, 0x5e1a1a, 0x2a2c30] },
    { model: 'pickup', name: 'Pickup', spec: '2.5 diesel 4x4, tow bar, no VAT', years: [2005, 2008], miles: [168000, 214000], price: 2350, paints: [0xe0ddd2, 0x46607a, 0x9e3a32, 0xa6a6a6] },
    { model: 'offroad', name: '4x4', spec: '2.0 petrol, part-time 4WD', years: [2002, 2006], miles: [151000, 196000], price: 1850, paints: [0x29452f, 0xb8a27a, 0x5e1a1a, 0xa6a6a6] },
    { model: 'minivan', name: 'People carrier', spec: '1.9 diesel, 7 seats, one owner', years: [2007, 2010], miles: [149000, 181000], price: 1450, paints: [0x46607a, 0xa6a6a6, 0x5e1a1a, 0xb8a27a] },
    { model: 'wagon', name: 'Estate', spec: '1.8 petrol, roof bars', years: [2005, 2008], miles: [158000, 189000], price: 1250, paints: [0xa6a6a6, 0x29452f, 0x46607a, 0xe0ddd2] },
    { model: 'coupe2', name: 'Coupé', spec: '2.0 turbo, needs a clutch', years: [2004, 2007], miles: [127000, 158000], price: 1150, paints: [0x9e3a32, 0x2a2c30, 0xa6a6a6, 0xc9a43a] },
    { model: 'sedan', name: 'Saloon', spec: '2.0 petrol, long MOT', years: [2006, 2009], miles: [139000, 172000], price: 995, paints: [0xb8a27a, 0xa6a6a6, 0x5e1a1a, 0x29452f, 0xe0ddd2] },
    { model: 'hatch2', name: 'Hatchback', spec: '1.2 petrol, new tyres', years: [2007, 2010], miles: [118000, 149000], price: 850, paints: [0x9e3a32, 0xa6a6a6, 0x46607a, 0xc9b48a] },
    { model: 'compact', name: 'Runaround', spec: '1.0 petrol, cheap insurance', years: [2005, 2008], miles: [104000, 139000], price: 595, paints: [0xc9b48a, 0x9e3a32, 0xa6a6a6, 0x46607a, 0x8fb8a8] },
  ],
};

// a small deterministic random (the stock is the same for everyone on the same game day)
export function rng(seed) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// a listing's price from the catalogue's middle price, its age and miles within the ranges given, and a little
// haggling room either way, rounded as each kind of dealer prices: prestige £x,950 (over £1m, £x5,000), motors
// £x,x95, the lot £x50 / £x95
export function priceFor(tier, item, year, miles, r) {
  if (item.fixed) return item.price;
  const [y0, y1] = item.years, [m0, m1] = item.miles;
  const ya = y1 > y0 ? (year - (y0 + y1) / 2) / (y1 - y0) : 0;     // -0.5..0.5, newer is dearer
  const ma = m1 > m0 ? (miles - (m0 + m1) / 2) / (m1 - m0) : 0;   // -0.5..0.5, more miles is cheaper
  const classic = tier === 'prestige' && y1 < 2000;               // (a classic's value barely moves with its year)
  let p = item.price * (1 + ya * (classic ? 0.04 : tier === 'lot' ? 0.3 : 0.16) - ma * (tier === 'lot' ? 0.24 : 0.1) + (r() - 0.5) * 0.05);
  if (tier === 'prestige') return p >= 1e6 ? Math.round(p / 5000) * 5000 : Math.max(950, Math.round((p - 950) / 1000) * 1000 + 950);
  if (tier === 'motors') return Math.max(495, Math.round((p - 495) / 500) * 500 + 495);
  return Math.max(295, Math.round(p / 50) * 50 - (r() < 0.4 ? 5 : 0));
}
