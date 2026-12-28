# from the map data: what every named shop in the four cities sells -> a small table in the tile builder
import json,base64,collections
S='/tmp/claude-0/s/402911906921/scratchpad/'
d=json.load(open(S+'room77/names.json'))
W=['pub','bar','coffee','burger','pizza','fish chips','curry','noodle','restaurant','sandwich','sweet','bakery','deli','butcher','greengrocer','convenience','news','wine','barber','hair salon','beauty','tattoo','vape','phone','music','book','gift','toy','gallery','pharmacy','optician','clinic','office','bank','lettings','hotel','theatre','jewel','clothes','shoe','tailor','charity','sport','gym','travel','furniture','antique','hardware','garage','bike','florist','launderette','pet','bet']
M={}
def m(w,s):
    for t in s.split():M[t]=w
m('pub','amenity=pub');m('bar','amenity=bar amenity=nightclub amenity=stripclub craft=brewery amenity=biergarten')
m('coffee','amenity=cafe shop=coffee shop=tea');m('bakery','shop=bakery shop=pastry');m('deli','shop=deli shop=cheese shop=farm');m('butcher','shop=butcher shop=seafood');m('greengrocer','shop=greengrocer shop=health_food')
m('sweet','amenity=ice_cream shop=confectionery shop=chocolate shop=ice_cream');m('convenience','shop=convenience shop=supermarket shop=variety_store shop=wholesale shop=general shop=department_store shop=mall amenity=marketplace shop=food');m('news','shop=newsagent shop=kiosk');m('wine','shop=alcohol shop=wine shop=beverages shop=tobacco')
m('hair salon','shop=hairdresser');m('beauty','shop=beauty shop=cosmetics shop=massage shop=perfumery shop=hairdresser_supply shop=nails shop=tanning leisure=tanning_salon');m('tattoo','shop=tattoo shop=piercing');m('vape','shop=e-cigarette shop=cannabis')
m('phone','shop=mobile_phone shop=electronics shop=computer shop=hifi shop=photo craft=electronics_repair shop=electrical shop=video_games shop=appliance shop=camera shop=printing');m('music','shop=music shop=musical_instrument amenity=studio');m('book','shop=books shop=stationery shop=copyshop amenity=library shop=printer_ink shop=comics');m('gift','shop=gift shop=party shop=erotic shop=craft shop=collector shop=anime');m('toy','shop=toys shop=games shop=model')
m('gallery','shop=art tourism=gallery tourism=museum shop=frame amenity=arts_centre');m('pharmacy','amenity=pharmacy shop=chemist healthcare=pharmacy shop=medical_supply');m('optician','shop=optician shop=hearing_aids healthcare=optometrist');m('clinic','amenity=dentist amenity=clinic amenity=doctors healthcare=clinic healthcare=dentist healthcare=doctor healthcare=yes healthcare=centre healthcare=alternative healthcare=physiotherapist healthcare=psychotherapist')
m('bank','amenity=bank amenity=bureau_de_change shop=money_lender');m('lettings','office=estate_agent shop=estate_agent amenity=student_accommodation office=property_management');m('hotel','tourism=hotel tourism=hostel tourism=guest_house tourism=apartment tourism=motel');m('theatre','amenity=theatre amenity=cinema amenity=events_venue amenity=music_venue amenity=conference_centre amenity=concert_hall leisure=escape_game leisure=bowling_alley')
m('jewel','shop=jewelry shop=watches shop=pawnbroker shop=gold_buyer');m('clothes','shop=clothes shop=boutique shop=fashion_accessories shop=bag shop=fashion shop=leather shop=wedding shop=lingerie');m('shoe','shop=shoes shop=shoe_repair craft=shoemaker');m('tailor','shop=tailor shop=fabric shop=sewing craft=tailor craft=dressmaker');m('charity','shop=charity shop=second_hand')
m('sport','shop=sports shop=outdoor');m('gym','leisure=fitness_centre leisure=sports_centre leisure=dance leisure=sports_hall amenity=dancing_school');m('travel','shop=travel_agency tourism=information shop=ticket');m('furniture','shop=furniture shop=interior_decoration shop=kitchen shop=houseware shop=flooring shop=carpet shop=lighting shop=bed shop=curtain shop=bathroom_furnishing shop=household_linen shop=fireplace shop=pottery');m('antique','shop=antiques');m('hardware','shop=doityourself shop=hardware shop=paint shop=trade shop=tiles shop=locksmith shop=glaziery craft=builder craft=carpenter craft=plumber shop=storage_rental shop=tool_hire')
m('garage','shop=car_repair shop=car shop=tyres shop=motorcycle amenity=car_wash amenity=fuel amenity=car_rental shop=car_parts');m('bike','shop=bicycle amenity=bicycle_rental');m('florist','shop=florist shop=garden_centre');m('launderette','shop=dry_cleaning shop=laundry');m('pet','shop=pet shop=pet_grooming amenity=veterinary');m('bet','shop=bookmaker amenity=casino leisure=adult_gaming_centre leisure=amusement_arcade amenity=gambling shop=lottery')
m('office','amenity=place_of_worship amenity=post_office amenity=post_depot amenity=community_centre amenity=social_facility amenity=kindergarten amenity=childcare amenity=school amenity=language_school amenity=college amenity=university amenity=courthouse amenity=police amenity=townhall amenity=hospital amenity=social_centre amenity=taxi shop=funeral_directors shop=telecommunication')
CU=[('fish chips','fish_and_chips'),('curry','indian pakistani bangladeshi curry nepalese sri_lankan'),('noodle','chinese japanese sushi thai asian vietnamese korean noodle ramen malaysian'),('pizza','pizza'),('sandwich','sandwich bagel salad breakfast bakery pasty'),('coffee','coffee_shop bubble_tea tea juice'),('sweet','ice_cream dessert donut cake crepe'),('burger','burger kebab chicken wings american turkish lebanese')]
def word(ts):
    c=collections.Counter()
    for t in ts:
        g=dict(t);cu=(g.get('cuisine')or'').replace(',',';').split(';');w=None;a=g.get('amenity')
        if a in('fast_food','restaurant','food_court'):
            w='burger' if a=='fast_food' else 'restaurant'
            for k,v in CU:
                if set(v.split())&set(cu):
                    if a=='fast_food' or k in('curry','noodle','fish chips'):w=k
                    break
        if not w:
            for k in('shop','amenity','craft','healthcare','leisure','tourism','office'):
                if k in g:
                    w=M.get(k+'='+g[k])
                    if w:break
        if not w and 'office' in g:w='office'
        if w:c[w]+=1
    return c.most_common(1)[0][0] if c else None
def h24(s):
    h=2166136261;b=s.lower().encode('utf-16-le')
    for i in range(0,len(b),2):h=((h^(b[i]|b[i+1]<<8))*16777619)&0xffffffff
    return (h^(h>>24))&0xffffff
FN='''let TRM77=null;function trade77(n){if(!n)return'';if(!TRM77){TRM77=new Map;TRD77.split('.').forEach((q,i)=>{const b=atob(q);for(let k=0;k+2<b.length;k+=3)TRM77.set(b.charCodeAt(k)<<16|b.charCodeAt(k+1)<<8|b.charCodeAt(k+2),TRW77[i])})}
 const s=String(n).toLowerCase();let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return TRM77.get((h^h>>>24)&0xffffff)||''}
'''
T=collections.defaultdict(list);seen={};cl=0
for n,q in d.items():
    if q['none'] or not q.get('osm'):continue
    w=word(q['osm'])
    if not w:continue
    if w=='hair salon' and any(k in n.lower() for k in('barber','gents','fade','scissorh')):w='barber'
    k=h24(n)
    if k in seen and seen[k][1]!=w:cl+=1;print('clash',n,seen[k]);continue
    if k in seen:continue
    seen[k]=(n,w);T[w].append(k)
# names that do not come from a tagged shop but collide with one
al={h24(n):n for n in d};bad=[(n,seen[h24(n)]) for n in d if h24(n) in seen and seen[h24(n)][0].lower()!=n.lower()]
out='const TRW77='+json.dumps('|'.join(w for w in W))+".split('|'),TRD77='"+'.'.join(base64.b64encode(b''.join(k.to_bytes(3,'big') for k in sorted(T[w]))).decode() for w in W)+"';\n"
open(S+'dev56/src/trades77.js','w').write('// what the named shops of the four cities sell, from the map data (OpenStreetMap contributors, ODbL): a 24-bit number of each name, by trade. Made by tools/signs/mk.py\n'+out+FN)
print(len(seen),'names',len(out),'bytes; clashes',cl,'wrong hits',bad[:5],{w:len(T[w]) for w in W})
