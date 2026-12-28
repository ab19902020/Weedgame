#!/usr/bin/env python3
"""The street loses its head when the dead walk (1.9.00): screams, and what the filmers, preachers, looters, brave ones and calm
ones shout. python3 street_panic88.py WORKDIR OUT_WWW   (WORKDIR/scr holds the scream takes, WORKDIR/scr/cuts.json what to cut)"""
import sys, os, json, subprocess
from concurrent.futures import ThreadPoolExecutor
R = '/home/user/Weedgame/tools/audio'; sys.path[:0] = [R, R + '/scripts']
import fish_vo as F, street_cities as C
V = next(v for v in vars(C).values() if isinstance(v, dict) and 'bristol' in v and 'm' in v['bristol'])
AC = {'': 'southern English accent', 'london': 'thick Cockney accent', 'bristol': 'strong Bristol West Country accent', 'liverpool': 'strong Scouse Liverpool accent', 'manchester': 'strong Manchester accent'}
TAG = {'pn_film': 'thrilled and terrified, talking to a phone camera, breathless', 'pn_preach': 'street preacher, booming, ecstatic, shouting', 'pn_mad': 'cracked up, laughing hysterically, manic',
       'pn_wits': 'urgent but calm, taking charge, shouting', 'pn_hero': 'furious, brave, fighting, shouting', 'pn_loot': 'sneaky, gleeful, out of breath', 'pn_run': 'screaming in blind panic, running, out of breath'}
L = {'pn_film': [('', "Are you getting this? Tell me you're getting this!"), ('london', "This is going to break the internet, bruv!"), ('manchester', "Smash that like button! Oh my God, he's eatin' him!"), ('liverpool', "Live from town, everyone's gettin' eaten, la!"),
                 ('', "Hi guys, so, um, my street is full of zombies."), ('bristol', "Look at the state of him! That's goin' online, that is!"), ('london', "No filter! That is his actual face!"), ('liverpool', "Me battery's on two percent! Typical!")],
 'pn_preach': [('', "Repent! I told you! I told all of you!"), ('london', "The end is nigh! It's here, look! It's nigh right there!"), ('manchester', "Forty years I've stood here sayin' this! Forty years!"), ('bristol', "They're risin' up! Take me with you!"),
                 ('', "It is written! It is all written!"), ('liverpool', "I said it on the ferry! I said it on the bus! Nobody listened!")],
 'pn_mad': [('', "It's fine! Everything's fine! This is fine!"), ('london', "I ain't got to go to work! I ain't got to go to work!"), ('manchester', "Best day of me life, this! Woo!"), ('liverpool', "Conga, everybody! Come on, conga!"),
                 ('', "I've left the oven on! I've left the oven on!"), ('bristol', "Dance with me, you gert rotten thing!"), ('london', "Diet's cancelled! Everything's cancelled!"), ('manchester', "I'm not payin' that parkin' fine now, am I!")],
 'pn_wits': [('', "Don't run at them! Round the side, quickly!"), ('london', "In here! Get in here, all of you! Now!"), ('manchester', "Heads down, keep quiet, follow me!"), ('liverpool', "Walk, don't run! This way, lad! This way!"), ('bristol', "Doors locked, lights off! Come on!"),
                 ('', "Stay calm. Get inside, and bolt the door!"), ('london', "Leave the bags! Get in the motor!"), ('manchester', "Everyone inside! Mind the step!"), ('liverpool', "Get in, get in, I'm drivin'!"), ('bristol', "Hold my hand and don't look back, my love!")],
 'pn_hero': [('', "Come on then! Is that all you've got?"), ('london', "Have some of that, you ugly mug!"), ('manchester', "Get off our street!"), ('liverpool', "You picked on the wrong Scouser, lad!"), ('bristol', "I'll knock your head clean off, I will!"),
                 ('', "Get away from her!"), ('london', "Not on my doorstep, sunshine!"), ('liverpool', "I've had bigger than you for breakfast!"), ('manchester', "I do kickboxin', love! Come here!")],
 'pn_loot': [('', "Nobody's going to miss one telly!"), ('london', "It's a closing down sale, innit!"), ('liverpool', "Everythin' must go, lad! Everythin' must go!"), ('manchester', "I'm only borrowin' it!"),
                 ('', "I've always wanted one of these!"), ('bristol', "Finders keepers, mind!")],
 'pn_run': [('', "Oh God, oh God, oh God, oh God!"), ('', "Where do I go? Where do I go?"), ('', "Get out of the way! Move! Move!"), ('', "Not the face! Not the face!"), ('london', "Mum! Mum! Mummy!"), ('manchester', "I don't wanna die in Primark socks!".replace('Primark', 'cheap')), ('liverpool', "Taxi! Taxi! Stop! Taxi!"), ('bristol', "I'm goin' in the river! I'm goin' in!"),
                 ('', "Somebody do something! Anybody!"), ('', "Which way? Which way are they?"), ('', "Wait for me! Kevin! Wait for me!"), ('', "I can't look! I can't look!"), ('london', "Me shoe! I've lost me shoe!"), ('manchester', "Why are you standin' there? Run, you muppet!"), ('liverpool', "They've got our Shaz! They've got our Shaz!"), ('bristol', "Help! Somebody help us!")]}
W, OUT = sys.argv[1:3]; os.makedirs(W, exist_ok=True); od = f'{OUT}/audio/barks'; J = []; n = {}
for cat, T in L.items():
    for i, (city, t) in enumerate(T):
        for sx in (('m', 'f') if cat != 'pn_run' else ('m',) if i < 8 else ('f',)):
            if cat != 'pn_run' and sx != ('m' if (i % 2 == 0) != (cat in ('pn_wits',)) else 'f') and cat not in ('pn_wits', 'pn_film'): continue
            c = city or ['london', 'bristol', 'manchester', 'liverpool'][i % 4]; v = V[c][sx]; k = n.get((c, sx), 0); n[c, sx] = k + 1
            J.append({'id': f'{cat}_{sx}{i + 1:02d}', 'cat': cat, 'sex': sx, 'text': t, 'voice': v[k % len(v)], 'tag': f'[{AC[city]}, {TAG[cat]}]', **({'city': city} if city and cat == 'pn_run' else {})})
ff = lambda *a: subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', *a], check=True, timeout=20)
def one(l):
    raw = f"{W}/{l['id']}.mp3"; o = f"{od}/{l['id']}.opus"
    if not os.path.exists(raw) and not F.tts(l['tag'] + ' ' + l['text'], l['voice'], raw): return l['id']
    w = raw[:-4] + '.wav'
    try:
        ff('-i', raw, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse', '-ar', '48000', '-ac', '1', '-t', '9', w)
        ff('-i', w, '-af', 'loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '30k', o); os.remove(w); l['lip'] = F.lipsync(o)
    except Exception as e: return l['id'] + str(e)[-90:]
with ThreadPoolExecutor(6) as ex: bad = [b for b in ex.map(one, J) if b]
S = []
if os.path.exists(f'{W}/scr/cuts.json'):
    for i, (f, a, b) in enumerate(json.load(open(f'{W}/scr/cuts.json'))):
        sx = f[0]; l = {'id': f'pn_scream_{sx}{i + 1:02d}', 'cat': 'pn_scream', 'sex': sx, 'text': f'(scream {i + 1})', 'voice': 'scream'}; o = f"{od}/{l['id']}.opus"; d = b - a
        ff('-ss', str(a), '-i', f'{W}/scr/{f}.mp3', '-t', str(d), '-af', f'highpass=f=140,afade=t=in:d=0.03,afade=t=out:st={d - .14:.2f}:d=0.14,loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '48000', '-ac', '1', '-c:a', 'libopus', '-b:a', '36k', o); l['lip'] = F.lipsync(o); S.append(l)
good = [l for l in J if not any(b.startswith(l['id']) for b in bad)] + S; ids = {l['id'] for l in good}
p = f'{OUT}/data/vo/barks.json'; b = json.load(open(p)); b['lines'] = [x for x in b['lines'] if x['id'] not in ids] + [{k: v for k, v in l.items() if k not in ('lip', 'tag')} for l in good]
json.dump(b, open(p, 'w'), ensure_ascii=False, separators=(',', ':'))
p = f'{od}/index.json'; x = json.load(open(p)); json.dump(sorted(set(x) | ids), open(p, 'w'))
p = f'{od}/lipsync.json'; x = json.load(open(p)); x.update({l['id']: l['lip'] for l in good}); json.dump(x, open(p, 'w'), separators=(',', ':'))
print(len(J), 'lines', len(S), 'screams, failed', bad, sum(os.path.getsize(f"{od}/{i}.opus") for i in ids) // 1024, 'KB')
