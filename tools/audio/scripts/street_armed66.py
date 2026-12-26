#!/usr/bin/env python3
"""People who picked up a dead officer's gun in the outbreak (1.8.97): python3 street_armed66.py WORKDIR OUT_WWW
makes audio/barks/*.opus and adds the lines to data/vo/barks.json, audio/barks/index.json and lipsync.json."""
import sys, os, json, subprocess
from concurrent.futures import ThreadPoolExecutor
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.dirname(H)]
import fish_vo as F, street_cities as C
V = next(v for v in vars(C).values() if isinstance(v, dict) and 'bristol' in v and 'm' in v['bristol'])
ACC = {'': '[southern English accent, frightened but brave, shouting]', 'london': '[thick Cockney accent, frightened but brave, shouting]', 'bristol': '[strong Bristol West Country accent, frightened but brave, shouting]',
       'liverpool': '[strong Scouse Liverpool accent, frightened but brave, shouting]', 'manchester': '[strong Manchester accent, frightened but brave, shouting]'}
L = {  # the first half are men's lines, the second half women's
 '': ["I've got his gun! Get behind me!", "Stay back! I will shoot!", "I've never fired one of these!", "Come on then, you ugly thing!", "He won't be needing this any more!",
      "Right. Nobody else dies today!", "Get away from my family!", "Is the safety on? Is it on?", "Back! Get back!", "I'm so sorry, officer. I need this."],
 'london': ["Got a shooter now, ain't I? Come on!", "Get behind me, darling, I'm tooled up!", "Stay down, you mug!", "Cheers, officer. I'll borrow that.",
            "Don't you come near me! I'll do it!", "How d'you work this bleedin' thing?", "Right, who wants some?", "That's for my Terry!"],
 'liverpool': ["I've got the bizzy's gun, lad! Stay with me!", "Come 'ead then! Come 'ead!", "Get back, ya divvy, or I'll shoot!", "Me hands are shakin', la!",
               "Don't youse worry, I've got it!", "Get away from her! Get away!", "Sorry, love, I need this more than you.", "One more step, I swear down!"],
 'manchester': ["I've got a gun, our kid! Stand behind me!", "You picked the wrong street, pal!", "Stay down! Just stay down!", "It kicks like a mule, this!",
                "Get back! I'm not messin'!", "Right then, let's be havin' ya!", "I've only seen this on telly!", "Not my street! Not today!"],
 'bristol': ["I got his gun! Stick with me, mind!", "Get on out of it, you gert horror!", "Stay back, or I'll have you!", "Never held one of these, me!",
             "Leave 'em alone! Go on, get!", "Where's the trigger to?", "I'm sorry, my love. I needs it.", "That's how we does it down here!"],
}
W, OUT = sys.argv[1:3]; os.makedirs(W, exist_ok=True); od = f'{OUT}/audio/barks'; J = []
for city, T in L.items():
    n = {'m': 1, 'f': 0}
    for i, t in enumerate(T):
        sx = 'm' if i < len(T) // 2 else 'f'; v = V[city][sx]; k = n[sx] % len(v); n[sx] += 1
        J.append({'id': f"{(city or 'rdg')[:3]}_gunzed_{sx}66{i + 1:02d}", 'cat': 'gun_zed', 'sex': sx, 'text': t, 'voice': v[k], **({'city': city} if city else {})})
def one(l):
    raw = f"{W}/{l['id']}.mp3"; o = f"{od}/{l['id']}.opus"
    if not os.path.exists(raw) and not F.tts(ACC[l.get('city', '')] + ' ' + l['text'], l['voice'], raw): return l['id']
    trim = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse'
    ff = lambda *a: subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', *a], check=True, timeout=15)
    try: ff('-i', raw, '-af', trim + ',loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '32k', o)
    except subprocess.TimeoutExpired:
        w = raw[:-4] + '.wav'; ff('-i', raw, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '1', w); ff('-i', w, '-c:a', 'libopus', '-b:a', '32k', o); os.remove(w)
    l['lip'] = F.lipsync(o)
with ThreadPoolExecutor(6) as ex: bad = [b for b in ex.map(one, J) if b]
good = [l for l in J if l['id'] not in bad]; ids = {l['id'] for l in good}
p = f'{OUT}/data/vo/barks.json'; b = json.load(open(p)); b['lines'] = [x for x in b['lines'] if x['id'] not in ids] + [{k: v for k, v in l.items() if k != 'lip'} for l in good]
json.dump(b, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
p = f'{od}/index.json'; x = json.load(open(p)); json.dump(sorted(set(x) | ids), open(p, 'w'))
p = f'{od}/lipsync.json'; x = json.load(open(p)); x.update({l['id']: l['lip'] for l in good}); json.dump(x, open(p, 'w'), separators=(',', ':'))
print(len(J), 'lines, failed', bad, sum(os.path.getsize(f"{od}/{i}.opus") for i in ids) // 1024, 'KB')
