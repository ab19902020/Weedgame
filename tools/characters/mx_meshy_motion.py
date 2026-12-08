"""Optional paid Meshy v2 generation. Exactly 12 named reference motions, on the
confirmed Cal rig. Does not modify the game, re-rig Cal, or log credentials/URLs.
See https://docs.meshy.ai/en/api/v2/text-to-motion and /v2/animation.
The runtime IK remains necessary for exact seat, grips and footpegs.
"""
import json, os, pathlib, time, urllib.request, urllib.parse, urllib.error
BASE = 'https://api.meshy.ai/openapi/v2/'
KEY = os.environ.get('MESHY_API_KEY', '')
RIG = os.environ.get('MESHY_CAL_RIG_ID', '').strip()
OUT = pathlib.Path('mx-meshy-output')
CLIPS = [
 ('idle', 'Stationary motocross rider seated astride an imaginary dirt bike, left foot down for balance, hands fixed on handlebars, eyes forward, subtle breathing.', 3),
 ('ride', 'Seated dirt bike rider, knees bent around motorcycle seat, both feet on fixed pegs, hands gripping fixed handlebars, elbows slightly bent, subtle bumps, steady posture.', 3),
 ('accelerate', 'A motocross rider shifting hips slightly forward, crouching over handlebars during hard acceleration, feet planted on pegs, both hands stay at handlebar spacing.', 2),
 ('brake', 'A dirt bike rider braking hard, hips shift rearward, elbows brace, knees flex, feet remain on motorcycle pegs, hands fixed to bars.', 2),
 ('left', 'Motocross rider cornering left, leftward weight shift, bike imagined beneath rider, upper body counterbalances, hands on bars and both feet on pegs.', 2.5),
 ('right', 'Motocross rider cornering right, rightward weight shift, bike imagined beneath rider, upper body counterbalances, hands on bars and both feet on pegs.', 2.5),
 ('stand', 'Enduro rider rising from the saddle onto both motorcycle footpegs, knees flexed, chest forward and elbows out, gripping fixed handlebars.', 2.5),
 ('takeoff', 'Motocross rider approaching a tabletop jump, standing on footpegs with knees and elbows compressing then extending, both hands stay on bars.', 2),
 ('air', 'Motocross rider airborne on an imaginary dirt bike, balanced standing on pegs, hips centered, knees flexed, arms holding bars, stabilizing before landing.', 2),
 ('land', 'Motocross rider lands a jump, knees and elbows flex deeply to absorb impact and then recover to neutral standing riding position, hands and feet fixed.', 2),
 ('crash', 'Motocross rider loses balance and separates from an imaginary bike, falls sideways onto dirt, protects head with arms and rolls to a stop, no injury detail.', 3),
 ('recover', 'Fallen dirt bike rider rises from the ground to one knee and then stands, stabilizing carefully before approaching the motorcycle.', 3),
]
def api(path, data=None):
    req=urllib.request.Request(BASE+path, data=None if data is None else json.dumps(data).encode(), headers={'Authorization':'Bearer '+KEY,'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=45) as res: return json.load(res)
    except urllib.error.HTTPError as e:
        raise RuntimeError(f'Meshy request failed: HTTP {e.code}') from None
def get_task(task_id):
    return api('tasks/'+urllib.parse.quote(task_id,safe=''))
def wait(task_id):
    until=time.monotonic()+240
    while time.monotonic()<until:
        t=get_task(task_id)
        if t.get('status')=='SUCCEEDED': return t
        if t.get('status') in ('FAILED','CANCELED'): raise RuntimeError('Meshy task '+t['status'])
        time.sleep(5)
    raise TimeoutError('Meshy task not complete; check account before retrying paid work')
def download(url,path):
    p=urllib.parse.urlsplit(url)
    if p.scheme!='https' or p.hostname!='assets.meshy.ai': raise ValueError('Unexpected asset host')
    with urllib.request.urlopen(url,timeout=90) as response, path.open('wb') as f:
        while True:
            b=response.read(1<<20)
            if not b: break
            f.write(b)
def main():
    if not KEY or not RIG: raise SystemExit('Set the GitHub secret and confirm the Cal rig task ID')
    rig=get_task(RIG)
    if rig.get('status')!='SUCCEEDED' or rig.get('type')!='rig': raise SystemExit('Confirmed rig is unavailable or not a successful rigging task')
    if rig.get('expires_at',0) and rig['expires_at'] < time.time()*1000: raise SystemExit('Cal rig task has expired; use existing game rig and local retargeting instead')
    if api('balance').get('balance',0)<156: raise SystemExit('Insufficient credits for the planned 12 prime motions and retargets; no tasks submitted')
    OUT.mkdir(exist_ok=True)
    ledger={}
    for name,prompt,duration in CLIPS:
        print('Generating',name,flush=True)
        motion=api('text-to-motion',{'prompt':prompt,'mode':'prime','duration':duration})['id']
        ledger[name]={'motion_task':motion}
        (OUT/'task-ledger.json').write_text(json.dumps(ledger,indent=2))
        wait(motion)
        animation=api('animations',{'rig_task_id':RIG,'motion_task_id':motion})['id']
        ledger[name]['animation_task']=animation
        (OUT/'task-ledger.json').write_text(json.dumps(ledger,indent=2))
        task=wait(animation)
        download(task['output']['animation_glb_url'],OUT/(name+'.glb'))
        ledger[name]['complete']=True
        (OUT/'task-ledger.json').write_text(json.dumps(ledger,indent=2))
if __name__=='__main__': main()
