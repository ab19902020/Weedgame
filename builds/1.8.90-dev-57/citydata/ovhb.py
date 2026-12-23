import pickle,json,shapely
A=pickle.load(open('ovtb.pkl','rb'))
for c,k in(('lon','london'),('bri','bristol')):
    H={}
    for q,r in A:
        if q!=c or not r['height']: continue
        for s in r['sources']:
            if s['dataset']=='OpenStreetMap' and s.get('record_id'): 
                rid=s['record_id'].split('@')[0]
                if any(x['dataset'].startswith('Micro') and x.get('property') for x in r['sources']): H[rid]=[round(r['height'],1),round(shapely.from_wkb(r['geometry']).area*111000*69200)]
    print(k,len(H),list(H.items())[:3]);json.dump(H,open(k+'_heights.json','w'))
