import json,subprocess,os,sys
from concurrent.futures import ThreadPoolExecutor
W='18_08 19_08 18_10 19_10 18_11 19_11 13_14 14_17 14_18 137_15 137_16 91_09 137_37 137_38 137_24 137_29 137_20 137_42 139_25 141_16 111_37 143_25 13_07 60_01 61_01 60_08 143_35 137_13 114_05 13_04 13_05 14_30 18_01 19_01 141_23 22_04 23_04 18_03 19_03 10_01 10_02 10_05 10_06 11_01 13_25 13_29 14_20 114_10 15_04 104_19 104_44 105_12 105_30 105_33 105_18 105_28 91_12 91_23 104_11 113_10 111_36 18_12 19_12 22_13 23_13 55_02 06_10 143_24 64_01 22_21 23_21 13_27 14_24 105_35 105_17 56_03 56_07 111_14 141_30 09_01 104_37 139_10 111_24 113_07 22_03 111_32 143_30 113_15 143_19 105_29 105_31 105_34 105_22 105_15 105_20 105_13 07_01 07_12 08_02 35_01 143_32 105_11 104_41 13_24 14_16 105_10 09_10 35_17 35_22 143_42 143_04 105_18 02_05 14_01 13_17 137_33'.split()
R={r['id'].split('-')[0]:r for r in map(json.loads,open('cmu.jsonl'))}
os.makedirs('cmu',exist_ok=True)
def g(k):
    r=R.get(k)
    if not r: return k+' missing'
    o=f'cmu/{k}.glb'
    if os.path.exists(o) and open(o,'rb').read(4)==b'glTF': return ''
    subprocess.run(['curl','-sSL','-m','60','-o',o,'https://huggingface.co/datasets/codepawl/cmu-mocap-glb/resolve/main/'+r['files']['skeleton']])
    return '' if open(o,'rb').read(4)==b'glTF' else k+' bad'
with ThreadPoolExecutor(3) as X: print([x for x in X.map(g,W) if x],len(os.listdir('cmu')))
