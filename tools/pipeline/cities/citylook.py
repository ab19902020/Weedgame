"""Each city's own proportions of brick, stone, render and glass, for the buildings whose finish the map leaves out,
and the buildings modelled by hand (src/cityLandmarks.js), matched by the name the real map gives them.

Finish codes (building_finish.py): walls 1 red brick, 2 dark brick, 3 render, 4 pebbledash, 5 buff brick, 6 stone, 7 concrete, 8 metal; roof 1 slate << 5"""
HAND = {
    'liverpool': {},
    'manchester': {},
}
# real heights of the towers and landmarks (metres), where the open map has none or reads them low
TALL = {
    'liverpool': {'Royal Liver Building': 52, 'Cunard Building': 36, 'Port of Liverpool Building': 34, 'West Tower': 140, 'Beetham Tower': 90, 'Alexandra Tower': 88, 'The Lexington': 107, 'The Plaza': 65,
                  'Unity Residential': 86, 'Unity Commercial': 64, 'One Park West': 56, 'The Capital': 52, 'Hilton Liverpool City Centre': 42, 'The Queen Elizabeth II Law Courts': 45, 'The Shankly Hotel': 30, 'Municipal Buildings': 26,
                  'Royal Liverpool University Hospital': 48, 'Oriel Chambers': 21, 'Tower Building': 34, 'Martins Bank Building': 42, 'India Buildings': 45, 'Hotel Indigo': 24, 'Innside': 47, 'Graeme House': 30, 'Strand Plaza': 34, 'Beetham Plaza': 26,
                  'One Derby Square': 24, "St George's Hall": 28, 'The Capital Building': 52, 'Titanic Hotel': 30, 'Tobacco Warehouse': 38, 'Radisson RED': 26, 'Britannia Adelphi Hotel': 32, 'Lewis\'s Building': 32, 'Albion House': 32},
    'manchester': {'Beetham Tower': 169, 'South Tower': 201, 'West Tower': 180, 'East Tower': 158, 'North Tower': 122, 'CIS Tower': 118, 'City Tower': 107, 'Arndale House': 90, 'Arndale Tower': 90, 'AXIS Tower': 93, 'Axis Tower': 93, 'Viadux': 136,
                   'Manchester Central Library': 27, 'Midland Hotel': 34, 'The Midland': 34, "One St Peter's Square": 62, "Two St Peter's Square": 54, 'Kimpton Clocktower Hotel': 36, 'Manchester Town Hall': 30, 'Manchester Cathedral': 18, 'The Royal Exchange': 32,
                   '101 Barbirolli Square': 30, '100 Barbirolli Square': 30, 'The Britannia Hotel': 34, 'Sunlight House': 42, 'Albert Hall': 22, 'Manchester Opera House': 20, 'Angel Gardens': 107, 'Colliers Yard': 159, 'Anaconda Cut': 131, 'The Edge': 44},
}
def pick(r, table):
    for p, v in table:
        if r < p: return v
        r -= p
    return table[-1][1]
def look(city, rec, t, h32, C):
    r = (h32(rec['oid'] + 'wall') % 1000) / 1000.0; f = rec['finish']; lv = rec['lv']; k = rec['cls']; old = k in (6, 7, 3) and lv <= 7
    if not f & 31:
        if city == 'liverpool':      # Portland and red sandstone round the Exchange and the waterfront, red-brown brick warehouses, brick terraces
            cx, cz = rec['poly'].centroid.x, rec['poly'].centroid.y; e, n = C['anchor'][0] + (cx - C['at'][0]) * .999677, C['anchor'][1] - (cz - C['at'][1]) * .999677
            core = (e - 334200) ** 2 + (n - 390500) ** 2 < 520 ** 2
            tab = [(.66, 1), (.12, 2), (.12, 3), (.10, 5)] if k in (1, 2, 4, 5) else [(.55, 2), (.30, 1), (.15, 8)] if k == 8 else \
                [(.50, 6), (.24, 1), (.10, 2), (.10, 5), (.06, 7)] if core and old else [(.42, 1), (.16, 2), (.14, 5), (.12, 6), (.10, 3), (.06, 7)] if old else [(.35, 0), (.25, 8), (.2, 7), (.2, 5)]
        else:                        # Manchester: red brick nearly everywhere, soot-dark mills and warehouses, glass towers
            tab = [(.86, 1), (.08, 2), (.06, 3)] if k in (1, 2, 4, 5) else [(.46, 1), (.34, 2), (.20, 8)] if k == 8 else [(.52, 1), (.20, 2), (.12, 6), (.08, 5), (.08, 7)] if old else [(.55, 0), (.30, 8), (.15, 7)]
        f |= pick(r, tab)
    if not f >> 5 and k in (1, 2, 9) : f |= 1 << 5      # Welsh slate on nearly every old roof in both
    rec['finish'] = f
    q = HAND[city].get(t.get('name', '')) or HAND[city].get(rec['oid'])
    if q: rec['landmark'] = True; rec['hand'] = q
