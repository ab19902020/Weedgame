import sys,os;sys.path.insert(0,'/home/user/Weedgame/tools/audio');import fish_vo as F;from lines import *;from concurrent.futures import ThreadPoolExecutor
J=[(f'{c[:3]}_{k}','['+T+(', shouting' if '!' in t and k in('ten','on','boss','r1','r2','r3') else '')+'] '+t,CITY[c][0]) for c in L for k,t in L[c].items()]+[('ann_'+k,'[deep, slow, sinister public address announcer] '+t if k[0]=='p' else '[calm, polite, flat public address announcement] '+t,AV if k[0]!='p' else 'd33bd87d47a04c2eada3c5438047e32d') for k,t in A.items()]
def go(j):
    o=f'raw/{j[0]}.mp3';return j[0],os.path.exists(o) or F.tts(j[1],j[2],o)
with ThreadPoolExecutor(6) as ex:R=list(ex.map(go,J))
print(len(R),'failed',[a for a,b in R if not b])
