import pickle,json,shapely
A=pickle.load(open('ovt.pkl','rb'))
for c,k in(('liv','liverpool'),('man','manchester')):
    H={}
    for q,r in A:
        if q!=c or not r['height']: continue
        for s in r['sources']:
            if s['dataset']=='OpenStreetMap' and s.get('record_id'): 
                rid=s['record_id'].split('@')[0]
                if any(x['dataset'].startswith('Micro') and x.get('property') for x in r['sources']): H[rid]=[round(r['height'],1),round(shapely.from_wkb(r['geometry']).area*111000*66300)]
    print(k,len(H),list(H.items())[:3]);json.dump(H,open(k+'_heights.json','w'))
