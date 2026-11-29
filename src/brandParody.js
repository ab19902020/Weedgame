// Real chain names → the game's own parody names. The single source of truth: the map's building and sign names
// (tile headers), the enterable sites and petrol stations (world/interiors.json), the fascias and their colours
// (brands.js, signs.js), the minimap, the atlas, the phone and every HUD line all see a name only after parody().
// The parodies play on the brand's name without its logo, colours or lettering; none is meant to be a real business.
// Rules: a pattern matches a whole word or phrase (never inside another word); `whole` rows only match the entire
// name (Coral, Vue, Three, Game: words that are also ordinary names); `cs` rows are case-sensitive (UPS, BT, ATS).
// Genuine local independents are left alone (docs/BRAND-PARODY.md lists the judgement calls).
// [real name as shown, pattern, parody, options]
export const PARODY = [
  // supermarkets and their small formats
  ['Tesco', "tesco", 'Teskers'],
  ["Sainsbury's", "sainsbury[’']?s?", "Spendsbury's"],
  ['Asda', 'asda', 'Bazda'],
  ['Aldi', 'aldi', 'Baldi'],
  ['Lidl', 'lidl', 'Middl'],
  ['Morrisons', 'morrisons', 'Borrisons'],
  ['Waitrose', 'waitrose', 'Waitwell'],
  ['Iceland', 'iceland', 'Frostbite Foods', { whole: true }],
  ['M&S Simply Food', 'm ?& ?s simply food', 'L&S Simply Fancy'],
  ['Marks & Spencer', 'marks (?:&|and) spencer', 'Larks & Spender'],
  ['M&S', 'm ?& ?s', 'L&S'],
  ['The Co-operative', 'the co-?operative(?= food| funeralcare|$)', 'The Coop-de-Ville'],
  ['Co-op Food', 'co-?op food', 'Coop-de-Ville Food', { whole: true }],
  ['Co-op', 'co-?op', 'Coop-de-Ville', { whole: true }],
  ['Budgens', 'budgens', 'Budgets'],
  ['One Stop', 'one stop', 'One Flop'],
  ['Best-one', 'best[- ]?one', 'Best-ish'],
  ['Premier (stores)', 'premier(?= -|$)', 'Premature Stores'],
  ['Mace', 'mace', 'Maze Stores', { whole: true }],
  ['Spar', 'spar', 'Spork'],
  ['Londis', 'londis', 'Londish'],
  ['Nisa', 'nisa', 'Nada'],
  ['Costcutter', 'costcutter', 'Costgutter'],
  ['Wild Bean Cafe', 'wild bean', 'Mild Bean'],
  // big stores
  ['John Lewis', 'john lewis', 'Jon Lawless'],
  ['Primark', 'primark', 'Cheapmark'],
  ['Pets at Home', 'pets at home', 'Pets at Large'],
  ['The Range', 'the range', 'The Rummage'],
  ['Wickes', 'wickes', 'Wonkes'],
  ['B&Q', 'b ?& ?q', 'Bodge & Queue'],
  ['IKEA', 'ikea', 'FLATPAKK'],
  ['Homebase', 'homebase', 'Homewreck'],
  ['Dunelm', 'dunelm', 'Duvelm'],
  ['Currys', 'currys', 'Kormas Electrical'],
  ['Halfords', 'halfords', 'Halfwheels'],
  ['Decathlon', 'decathlon', 'Triathlump'],
  ['Go Outdoors', 'go outdoors', 'Go Indoors'],
  ['Home Bargains', 'home bargains', 'Home Bargoons'],
  ['B&M', 'b ?& ?m', 'Bits & Meh'],
  ['Matalan', 'matalan', 'Matalot'],
  ['TK Maxx', 'tk maxx', 'Tat Maxx'],
  ['Argos', 'argos', 'Ergos'],
  ['Travis Perkins', 'travis perkins', 'Travesty Perkins'],
  ['Screwfix', 'screwfix', 'Screwloose'],
  ['Toolstation', 'toolstation', 'Foolstation'],
  ['Hobbycraft', 'hobbycraft', 'Hobbydaft'],
  ['Smyths', 'smyths', 'Smirks Toys'],
  // health and beauty, opticians
  ['Lloyds Pharmacy', 'lloyds ?pharmacy', 'Floyds Pharmacy'],
  ['Boots Opticians', 'boots opticians', 'Wellies Opticians'],
  ['Boots', 'boots', 'Wellies Chemist'],
  ['Superdrug', 'superdrug', 'Superdupe'],
  ['Specsavers', 'specsavers', 'Specslavers'],
  ['Vision Express', 'vision express', 'Squint Express'],
  ['Leightons', 'leightons', 'Sightons'],
  ['Holland & Barrett', 'holland (?:&|and) barrett', 'Hollow & Barrel'],
  ['Toni & Guy', 'toni (?:&|and) guy', 'Tony & Gal'],
  ['Rush Hair', 'rush hair', 'Rushed Hair'],
  ["L'Occitane", "l[’']occitane", "L'Occasional"],
  ['Lush', 'lush', 'Gush', { whole: true }],
  ['Bupa', 'bupa', 'Boopa'],
  // coffee, bakeries and fast food
  ['Costa', 'costa', 'Costalot'],
  ['Starbucks', 'starbucks', 'Sparebucks'],
  ['Greggs', 'greggs', 'Dreggs'],
  ['Caffè Nero', 'caff[eè] nero', 'Caffè Zero'],
  ['Coffee #1', 'coffee ?#1|coffee #1|coffee ?# ?1', 'Coffee #2'],
  ['Pret A Manger', 'pret a manger', 'Prat a Manger'],
  ['Black Sheep Coffee', 'black sheep coffee', 'Grey Goat Coffee'],
  ['Subway', 'subway', 'Subwhey'],
  ["McDonald's", "mc ?donald[’']?s", "McDiddly's"],
  ['KFC', 'kfc', 'Krunchy Fowl Co.'],
  ['Burger King', 'burger king', 'Burger Peasant'],
  ["Nando's", "nando[’']?s", "Nandon'ts"],
  ["Domino's", "domino[’']?s", 'Dominoze Pizza'],
  ['PizzaExpress', 'pizza ?express', 'Pizza Excess'],
  ['Pizza Hut', 'pizza hut', 'Pizza Hutch'],
  ["Papa John's", "papa john[’']?s", "Papa Jowl's"],
  ['Tops Pizza', 'tops pizza', 'Tips Pizza'],
  ['Fireaway', 'fireaway', 'Flareaway'],
  ['Popeyes', "popeye[’']?s", 'Poke-Eyes Chicken'],
  ["Wendy's", "wendy[’']?s", "Windy's"],
  ['Taco Bell', 'taco bell', 'Taco Smell'],
  ['Five Guys', 'five guys', 'Six Blokes'],
  ['Shake Shack', 'shake shack', 'Quake Shack'],
  ['Krispy Kreme', 'krispy kreme', 'Crispy Scream'],
  ['Cake Box', 'cake box', 'Cake Crate'],
  ["GAIL's", "gail[’']?s", "Gust's Bakery"],
  ["Wenzel's", "wenzel[’']?s", "Wurzel's Bakery"],
  ["Kaspa's", "kaspa[’']?s", "Gaspa's Desserts"],
  ['itsu', 'itsu', 'itsy'],
  ['Chopstix', 'chopstix', 'Chopstax'],
  ['Wagamama', 'wagamama', 'Waggamammy'],
  ['Zizzi', 'zizzi', 'Fizzi'],
  ['Prezzo', 'prezzo', 'Prezzy'],
  ['Bella Italia', 'bella italia', 'Bella Pastalia'],
  ['Tortilla', 'tortilla', 'Torta-Llama', { whole: true }],
  ['Miller & Carter', 'miller (?:&|and) carter', 'Filler & Carter'],
  ['Toby Carvery', 'toby carvery', 'Tubby Carvery'],
  ['JD Wetherspoon', 'j ?d wetherspoons?|wetherspoons?', 'JB Featherspoon'],
  ['Hotel Chocolat', 'hotel chocolat', 'Hostel Chocolat'],
  // the high street
  ['Card Factory', 'card factory', 'Card Fakery'],
  ['The Works', 'the works', 'The Wonks'],
  ['Peacocks', 'peacocks', 'Peahens'],
  ['Robert Dyas', 'robert dyas', 'Bobert Dyes'],
  ['Timpson', 'timpson', 'Jimpson'],
  ['WHSmith', 'w ?h ?smith', 'WH Smithereens'],
  ['Smiths News', 'smiths? news', 'Smithereens News'],
  ['Waterstones', 'waterstones', 'Waterstains'],
  ['Ryman', 'ryman', 'Pryman'],
  ['TUI', 'tui', 'Tooey Holidays'],
  ['The Entertainer', 'the entertainer', 'The Embarrasser'],
  ['Sports Direct', 'sports direct', 'Sports Indirect'],
  ['JD Sports', 'jd sports', 'JK Sports'],
  ['Foot Locker', 'foot locker', 'Foot Loafer'],
  ['Clarks', 'clarks', 'Clunks'],
  ['New Look', 'new look', 'Same Look'],
  ['Superdry', 'superdry', 'Superdamp'],
  ['River Island', 'river island', 'Creek Island'],
  ['Next', 'next(?= home)', 'Later'],
  ['Accessorize', 'accessori[sz]e', 'Excessorize'],
  ['High & Mighty', 'high (?:&|and) mighty', 'High & Flighty'],
  ['Bravissimo', 'bravissimo', 'Bravoissimo'],
  ['Mountain Warehouse', 'mountain warehouse', 'Molehill Warehouse'],
  ['Poundland', 'poundland', 'Poundish'],
  ['Evans Cycles', 'evans cycles', 'Heavens Cycles'],
  ['Game', 'game', 'Gaem', { whole: true }],
  ['CeX', 'cex', 'ReX Exchange', { whole: true }],
  ['Apple Store', 'apple store', 'Pear Store'],
  ['Davis Tate', 'davis tate', 'Mavis Tate'],
  // phones and media
  ['Vodafone', 'vodafone', 'Vodaphony'],
  ['Virgin Media', 'virgin media', 'Verging Media'],
  ['EE', 'EE', 'EH', { whole: true, cs: true }],
  ['O2', 'o2', 'CO2', { whole: true }],
  ['Three', 'three(?: uk|\\.)?', 'Four.', { whole: true }],
  ['BT', 'BT(?= )', 'BLT', { cs: true }],
  // charities (gentle)
  ['Oxfam', 'oxfam', 'OxHelp'],
  ['Sue Ryder', 'sue ryder', 'Sue Reader'],
  ['Age UK', 'age uk', 'Elders UK'],
  ['British Heart Foundation', 'british heart foundation|british heart', 'British Heartbeat Fund'],
  ['Cancer Research UK', 'cancer research(?: uk)?', 'Find-a-Cure UK'],
  // banks, building societies, bookmakers
  ['Nationwide', 'nationwide', 'Nationsnide', { whole: true }],
  ['NatWest', 'nat ?west', 'GnatWest'],
  ['Barclays', 'barclays', 'Barclaws'],
  ['Lloyds Bank', 'lloyds(?: bank)?', 'Boyds Bank'],
  ['HSBC', 'hsbc(?: uk)?', 'HSBS'],
  ['Santander', 'santander', "Santa'n'Deer"],
  ['Halifax', 'halifax', 'Halfax'],
  ['TSB', 'tsb', 'TBH Bank'],
  ['Metro Bank', 'metro bank', 'Retro Bank'],
  ['Leeds Building Society', 'leeds building society', 'Leaks Building Society'],
  ['Yorkshire Building Society', 'yorkshire building society', 'Porkshire Building Society'],
  ['Skipton Building Society', 'skipton building society', 'Skimpton Building Society'],
  ['Coral', 'coral', 'Choral Bets', { whole: true }],
  ['Ladbrokes', 'ladbrokes', 'Badbrokes'],
  ['William Hill', 'william hill', 'Wilful Hill'],
  ['Paddy Power', 'paddy power', 'Daddy Power'],
  ['Betfred', 'betfred', 'Betfret'],
  // petrol, motoring and car dealers (signs only: the cars themselves are a separate pass)
  ['Shell', 'shell(?=$|,)', 'Shill'],
  ['Esso', 'esso', 'Ozzo'],
  ['BP', 'bp', 'Big Pump'],
  ['Kwik Fit', 'kwik[- ]?fit', 'Quick Fib'],
  ['Euro Car Parts', 'euro car parts', 'Euro Car Bits'],
  ['National Tyres', 'national tyres', 'Notional Tyres'],
  ['Formula One Autocentres', 'formula one autocentres', 'Formula Fun Autocentres'],
  ['ATS Euromaster', 'ATS', 'TreadShed', { cs: true }],
  ['Ford (dealers)', 'ford(?= *$)', 'Fjord', { after: '(?:think|hartwell) ' }],
  ['Lexus', 'lexus', 'Luxus'],
  ['Tesla', 'tesla', 'Tezzla'],
  ['Hyundai', 'hyundai', 'Hyundry'],
  ['Volkswagen', 'volkswagen', 'Folkswagon'],
  ['Toyota', 'toyota', 'Toyolo'],
  ['Vauxhall', 'vauxhall', 'Voxhaul', { whole: true }],
  ['Audi', 'audi', 'Oddi'],
  ['SEAT', 'seat(?= -)', 'Settee'],
  ['Honda', 'honda', 'Hondo'],
  ['Kia', 'kia', 'Kaya Motors'],
  ['Mercedes-Benz', 'mercedes(?:[- ]benz)?', 'Merciless-Bunz'],
  ['Porsche', 'porsche', 'Poshe'],
  ['BMW', 'bmw', 'BWM'],
  ['Renault', 'renault', 'Renaught'],
  ['Volvo', 'volvo', 'Volvox'],
  ['Citroën', 'citro[eë]n', 'Citrine'],
  ['Avis Budget', 'avis budget', 'Avid Fudget'],
  ['Hertz', 'hertz', 'Hurtz'],
  ['Europcar', 'europcar', 'Eurocart'],
  // hotels, leisure, gyms, cinemas
  ['Premier Inn', 'premier inn', 'Premature Inn'],
  ['Travelodge', 'travelodge', 'Travelbodge'],
  ['Holiday Inn', 'holiday inn', 'Holiday Out'],
  ['DoubleTree by Hilton', 'doubletree by hilton', 'DoubleShrub by Stilton'],
  ['Hilton', 'hilton(?! skin)', 'Stilton'],
  ['PureGym', 'pure ?gym', 'PoorGym'],
  ['Anytime Fitness', 'anytime fitness', 'Sometime Fitness'],
  ['David Lloyd', 'david lloyd', 'David Floyd'],
  ['Nuffield Health', 'nuffield health', 'Nuffin Health'],
  ['Odeon', 'odeon', 'Odium'],
  ['Vue', 'vue', 'Phew Cinema', { whole: true }],
  ['Cineworld', 'cineworld', 'Cinewhirled'],
  // offices, logistics, utilities
  ['Oracle Corporation', 'oracle corporation', 'Oracular Corporation'],
  ['Microsoft', 'microsoft', 'Microsquish'],
  ['Cisco', 'cisco', 'Disco Systems'],
  ['Hewlett Packard', 'hewlett packard', 'Howlett Packrat'],
  ['Amazon', 'amazon', "Amazin'"],
  ['CenturyLink', 'century ?link', 'Centipedelink'],
  ['Keppel', 'keppel', 'Kettle'],
  ['Thames Water', 'thames water', 'Thames Wetter'],
  ['SSE', 'SSE', 'SSEh', { whole: true, cs: true }],
  ['Royal Mail', 'royal mail', 'Regal Mail'],
  ['DHL', 'DHL', 'DLH', { cs: true }],
  ['UPS', 'UPS', 'UPSet', { cs: true }],
];

const L = '\\p{L}\\p{N}';
const RULES = PARODY.map(([real, src, to, o = {}]) => {
  const core = o.after ? `(${o.after})(?:${src})` : `(?:${src})`;
  const re = o.whole ? new RegExp(`^${core}$`, o.cs ? 'u' : 'iu') : new RegExp(`(?<![${L}&])${core}(?![${L}])`, o.cs ? 'gu' : 'giu');
  return { real, re, to, after: !!o.after };
});
const CACHE = new Map();
// a name as the game shows it: every chain's name swapped for its parody (idempotent; '' and null pass through)
export function parody(name) {
  if (!name) return name;
  let s = String(name);
  const hit = CACHE.get(s); if (hit !== undefined) return hit;
  const raw = s;
  for (const r of RULES) {
    r.re.lastIndex = 0;
    if (!r.re.test(s)) continue;
    r.re.lastIndex = 0;
    s = s.replace(r.re, r.after ? (m, pre) => pre + r.to : r.to);
  }
  if (CACHE.size > 20000) CACHE.clear();
  CACHE.set(raw, s); CACHE.set(s, s);
  return s;
}
// the same, over a list (a tile header's names)
export function parodyList(list) { return Array.isArray(list) ? list.map(parody) : list; }
// a site or petrol station record from world/interiors.json, renamed in place
export function parodySite(s) {
  if (!s) return s;
  for (const k of ['name', 'brand', 'shop', 'title']) if (typeof s[k] === 'string') s[k] = parody(s[k]);
  return s;
}
