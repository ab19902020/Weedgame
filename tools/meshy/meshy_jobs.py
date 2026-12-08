#!/usr/bin/env python3
"""Paid Meshy generation for the game's models (v1.3.4), run by .github/workflows/meshy-jobs.yml.

Run it either in GitHub Actions with the Actions secret MESHY_API_KEY (what it makes is then committed back to the
branch the workflow ran on), or from a Claude Code session on the Weedgame cloud environment, where the network proxy
adds the saved Meshy key to every call to api.meshy.ai (so the variable only needs a placeholder) and you commit the
results yourself:

    MESHY_API_KEY=proxy-injected MESHY_NO_PUSH=1 python3 tools/meshy/meshy_jobs.py tools/meshy/jobs

Every *.json in the jobs folder is a list of jobs ({"jobs": [...]}, run in file then list order). A job:
    id        unique name; also the ledger key, so a job is paid for once however many times the workflow runs
    kind      "multi-image-to-3d" | "image-to-3d" | "text-to-3d" (preview, then refine) | "retexture" |
              "animation" (v1.3.7: one clip from Meshy's animation library put on a rigged character: rig_task_id, the
              rigging task, which Meshy keeps for three days, and action_id, from GET v1/animations/library; only run
              once the job says "approved": true; saved as <out>.glb, to be added to the character with
              tools/characters/add-meshy-clip.mjs)
    images    (image kinds) repo paths of the reference images, sent as data URIs
    prompt    (text-to-3d) the model prompt; (retexture) the style prompt
    params    passed through to the create call (ai_model, topology, target_polycount, symmetry_mode, enable_pbr...)
    refine    (text-to-3d) extra params for the refine call (enable_pbr, texture_prompt...)
    drop_on_error  params to leave out and try once more if Meshy turns the create call down (HTTP 400/422)
    pause_after_preview  (text-to-3d) stop once the untextured preview is made, saving it as <out>_preview.glb to look
              at, and only pay for the refine once the job also says "approved": true
    out       repo path stem for the results: <out>.glb, <out>.json (what was asked for, the task ids) and
              <out>_thumb.png
A job file with "check": true only reports the credit balance and what the other jobs would cost.

tools/meshy/ledger.json keeps every task id, its state and what it cost. It is committed (and pushed) the moment a task
is created, so a run that is cancelled or times out leaves the task to be picked up by the next run, never paid for
twice. Failed tasks stay failed: give the job a new id to try again.
"""
import base64, json, os, pathlib, subprocess, sys, time, urllib.error, urllib.parse, urllib.request

API = 'https://api.meshy.ai/openapi/'
KEY = os.environ.get('MESHY_API_KEY', '')
ROOT = pathlib.Path(__file__).resolve().parents[2]
LEDGER = ROOT / 'tools/meshy/ledger.json'
# credits a task costs on Meshy-6 (docs.meshy.ai pricing; the balance before and after is logged too)
COST = {'text-to-3d': 20, 'refine': 10, 'image-to-3d': 30, 'multi-image-to-3d': 30, 'retexture': 10, 'animation': 3}
ROUTE = {'text-to-3d': 'v2/text-to-3d', 'refine': 'v2/text-to-3d', 'image-to-3d': 'v1/image-to-3d',
         'multi-image-to-3d': 'v1/multi-image-to-3d', 'retexture': 'v1/retexture', 'animation': 'v1/animations'}
BUDGET_S = float(os.environ.get('MESHY_BUDGET_S', 85 * 60))   # leave the workflow's own timeout some room
T0 = time.monotonic()


class ApiError(Exception):
    def __init__(self, code, msg): super().__init__(f'HTTP {code}: {msg}'); self.code = code; self.msg = msg


def call(method, path, body=None):
    # (a GET is tried again on a busy or failed answer; a POST only when Meshy said it was too busy to take it (429),
    # never after a timeout or a server error, which may have created the paid task all the same)
    req = urllib.request.Request(API + path, data=None if body is None else json.dumps(body).encode(), method=method,
                                 headers={'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)
        except urllib.error.HTTPError as e:
            msg = e.read().decode('utf8', 'replace')[:500]
            again = e.code == 429 or (method == 'GET' and e.code in (500, 502, 503, 504))
            if again and attempt < 3: time.sleep(15 * (attempt + 1)); continue
            raise ApiError(e.code, msg) from None
        except (urllib.error.URLError, TimeoutError) as e:
            if method == 'GET' and attempt < 3: time.sleep(15 * (attempt + 1)); continue
            raise ApiError(0, str(e)) from None


def balance():
    for p in ('v1/balance', 'v2/balance'):
        try: return call('GET', p).get('balance')
        except ApiError as e: print('balance', p, e)
    return None


def data_uri(rel):
    b = (ROOT / rel).read_bytes()
    mime = 'image/png' if rel.lower().endswith('.png') else 'image/jpeg'
    return f'data:{mime};base64,' + base64.b64encode(b).decode()


def download(url, dest):
    u = urllib.parse.urlsplit(url)
    if u.scheme != 'https' or not (u.hostname == 'meshy.ai' or u.hostname.endswith('.meshy.ai')):
        raise ValueError('unexpected asset host ' + str(u.hostname))
    dest.parent.mkdir(parents=True, exist_ok=True)
    tmp = dest.with_suffix(dest.suffix + '.part')
    with urllib.request.urlopen(url, timeout=300) as r, tmp.open('wb') as f:
        while True:
            b = r.read(1 << 20)
            if not b: break
            f.write(b)
    tmp.replace(dest)
    return dest.stat().st_size


def git(*a, check=True):
    return subprocess.run(['git', *a], cwd=ROOT, check=check)


def commit(msg, paths):
    """Commit the paths and push to the branch the workflow runs on (rebasing on anything pushed meanwhile)."""
    if os.environ.get('MESHY_NO_PUSH'): return
    git('add', '--', *[str(p) for p in paths])
    if git('diff', '--cached', '--quiet', check=False).returncode == 0: return
    git('commit', '-q', '-m', msg)
    branch = os.environ.get('GITHUB_REF_NAME') or subprocess.check_output(['git', 'rev-parse', '--abbrev-ref', 'HEAD'], cwd=ROOT, text=True).strip()
    for i in range(6):
        if git('push', '-q', 'origin', 'HEAD:' + branch, check=False).returncode == 0: return
        time.sleep(4 * (i + 1))
        git('pull', '-q', '--rebase', '--depth=200', 'origin', branch, check=False)
    raise RuntimeError('could not push ' + msg)


def load_jobs(folder):
    jobs, check = [], False
    for f in sorted(pathlib.Path(folder).glob('*.json')):
        spec = json.loads(f.read_text())
        check = check or bool(spec.get('check'))
        for j in spec.get('jobs', []): jobs.append(j)
    ids = [j['id'] for j in jobs]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup: raise SystemExit('duplicate job ids: ' + ', '.join(sorted(dup)))
    return jobs, check


def create(job, stage, prev=None):
    """Create a job's next task. Returns the task id."""
    p = dict(job.get('params') or {})
    if stage == 'text-to-3d':
        body = {'mode': 'preview', 'prompt': job['prompt'], **p}
        if job.get('art_style'): body['art_style'] = job['art_style']
    elif stage == 'refine':
        body = {'mode': 'refine', 'preview_task_id': prev, **(job.get('refine') or {})}
        if 'ai_model' in p and 'ai_model' not in body: body['ai_model'] = p['ai_model']
    elif stage == 'multi-image-to-3d':
        body = {'image_urls': [data_uri(i) for i in job['images']], **p}
    elif stage == 'image-to-3d':
        body = {'image_url': data_uri(job['images'][0]), **p}
    elif stage == 'retexture':
        body = {'input_task_id': job['input_task_id'], 'text_style_prompt': job['prompt'], **p} if job.get('input_task_id') else \
               {'model_url': job['model_url'], 'text_style_prompt': job['prompt'], **p}
    elif stage == 'animation':
        body = {'rig_task_id': job['rig_task_id'], 'action_id': int(job['action_id']), **p}
    else:
        raise SystemExit('unknown stage ' + stage)
    # (an optional field Meshy turns down is left out, one at a time in the order given, and the call made again: a
    # refused call costs nothing)
    drop = [k for k in job.get('drop_on_error', []) if k in body]
    while True:
        try:
            r = call('POST', ROUTE[stage], body); break
        except ApiError as e:
            if e.code not in (400, 422) or not drop: raise
            k = drop.pop(0)
            print(f'  {job["id"]}: {stage} refused ({e.msg[:240]}); trying again without {k}', flush=True)
            body.pop(k, None)
    tid = r.get('result') or r.get('id')
    if not tid: raise RuntimeError(f'no task id in {r}')
    return tid


def held(job):
    return job['kind'] == 'text-to-3d' and job.get('pause_after_preview') and not job.get('approved')


def save_preview(job, tid, entry, task=None):
    task = task or call('GET', ROUTE['text-to-3d'] + '/' + urllib.parse.quote(tid, safe=''))
    out = ROOT / job['out']; files = []
    glb = (task.get('model_urls') or {}).get('glb')
    if not glb: raise RuntimeError('no glb in the preview')
    f = out.parent / (out.name + '_preview.glb'); n = download(glb, f); files.append(f)
    if task.get('thumbnail_url'):
        try: f = out.parent / (out.name + '_preview.png'); download(task['thumbnail_url'], f); files.append(f)
        except Exception as err: print('  thumbnail', err)
    entry['previewed'] = True
    print(f'  {job["id"]}: preview model {n / 1e6:.1f} MB', flush=True)
    return files


def stages(job):
    return ['text-to-3d', 'refine'] if job['kind'] == 'text-to-3d' else [job['kind']]


def finish(job, task, entry):
    out = ROOT / job['out']
    files = []
    if job['kind'] == 'animation':
        glb = (task.get('result') or {}).get('animation_glb_url')
        if not glb: raise RuntimeError('no animation glb in the finished task')
        n = download(glb, out.with_suffix('.glb')); files.append(out.with_suffix('.glb'))
        print(f'  {job["id"]}: clip {n / 1e6:.1f} MB', flush=True)
        meta = {k: job[k] for k in ('id', 'kind', 'action_id', 'name', 'rig_task_id') if k in job}
        meta['tasks'] = [{'stage': t['stage'], 'id': t['id']} for t in entry['tasks']]
        meta['finished'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
        (out.parent / (out.name + '.json')).write_text(json.dumps(meta, indent=1) + '\n'); files.append(out.parent / (out.name + '.json'))
        return files
    glb = (task.get('model_urls') or {}).get('glb')
    if not glb: raise RuntimeError('no glb in the finished task')
    n = download(glb, out.with_suffix('.glb')); files.append(out.with_suffix('.glb'))
    print(f'  {job["id"]}: model {n / 1e6:.1f} MB', flush=True)
    if task.get('thumbnail_url'):
        try: download(task['thumbnail_url'], out.parent / (out.name + '_thumb.png')); files.append(out.parent / (out.name + '_thumb.png'))
        except Exception as e: print('  thumbnail', e)
    if job.get('save_textures'):
        for k, url in ((task.get('texture_urls') or [{}])[0] or {}).items():
            if isinstance(url, str) and url.startswith('https://'):
                try: f = out.parent / f'{out.name}_{k}.png'; download(url, f); files.append(f)
                except Exception as e: print('  texture', k, e)
    meta = {k: job[k] for k in ('id', 'kind', 'prompt', 'params', 'refine', 'images') if k in job}
    meta['tasks'] = [{'stage': t['stage'], 'id': t['id']} for t in entry['tasks']]
    meta['finished'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())
    (out.parent / (out.name + '.json')).write_text(json.dumps(meta, indent=1) + '\n'); files.append(out.parent / (out.name + '.json'))
    return files


def main():
    if not KEY:
        # (in GitHub Actions with no secret: say how to give it one, and stop without failing the run)
        print('No Meshy key: add it as the Actions secret MESHY_API_KEY (Settings > Secrets and variables > Actions), or run this '
              'from a Claude session on the Weedgame environment, where the proxy adds the saved key (MESHY_API_KEY=proxy-injected)')
        raise SystemExit(0 if os.environ.get('GITHUB_ACTIONS') else 1)
    jobs, check = load_jobs(sys.argv[1] if len(sys.argv) > 1 else ROOT / 'tools/meshy/jobs')
    ledger = json.loads(LEDGER.read_text()) if LEDGER.exists() else {}
    bal = balance()
    todo = [j for j in jobs if not ledger.get(j['id'], {}).get('done') and not ledger.get(j['id'], {}).get('failed')]
    need = sum(COST[s] for j in todo for s in stages(j) if not any(t['stage'] == s for t in ledger.get(j['id'], {}).get('tasks', [])))
    print(f'Meshy balance: {bal} credits; {len(todo)} job(s) to do, about {need} credits still to spend', flush=True)
    if check: return
    save = lambda: LEDGER.write_text(json.dumps(ledger, indent=1, sort_keys=True) + '\n')
    # start every job that hasn't got a task yet (in order, while the credits last); a job left between its stages by
    # an earlier run (a preview done but no refine yet, or a model made but not downloaded) carries on from there
    started, byid = [], {j['id']: j for j in jobs}
    for j in todo:
        e = ledger.setdefault(j['id'], {'tasks': []})
        if any(t.get('status') not in ('SUCCEEDED', 'FAILED', 'CANCELED') for t in e['tasks']): continue
        ok = [t for t in e['tasks'] if t.get('status') == 'SUCCEEDED']
        if len(ok) == len(stages(j)):
            task = call('GET', ROUTE[ok[-1]['stage']] + '/' + urllib.parse.quote(ok[-1]['id'], safe=''))
            files = finish(j, task, e); e['done'] = True; save(); commit(f'Meshy jobs: {j["id"]} done', [LEDGER, *files]); continue
        st = stages(j)[len(ok)]
        if st == 'animation' and j.get('supplied'): continue   # (v1.3.8: the owner made it themselves)
        if st == 'animation' and not j.get('approved'): print(f'  {j["id"]}: waiting for approval', flush=True); continue
        if st == 'refine' and held(j):
            if not e.get('previewed'):
                try: files = save_preview(j, ok[-1]['id'], e); save(); commit(f'Meshy jobs: {j["id"]} preview', [LEDGER, *files])
                except (ApiError, OSError, ValueError, RuntimeError) as err: print(f'  {j["id"]}: preview download failed {err}', flush=True)
            print(f'  {j["id"]}: preview ready, waiting for approval before the refine', flush=True); continue
        if bal is not None and bal < COST[st]: print(f'  {j["id"]}: not enough credits for {st} ({bal} left)', flush=True); continue
        try:
            tid = create(j, st, prev=ok[-1]['id'] if ok else None)
        except ApiError as err:
            print(f'  {j["id"]}: {st} could not be started: {err}', flush=True)
            if err.code in (400, 422): e['failed'] = str(err)[:300]; save()
            continue
        e['tasks'].append({'stage': st, 'id': tid, 'status': 'PENDING', 'cost': COST[st]})
        if bal is not None: bal -= COST[st]
        print(f'  {j["id"]}: {st} started ({tid})', flush=True); started.append(j['id']); save()
    if started: commit('Meshy jobs: started ' + ', '.join(started), [LEDGER])
    # follow every live task till it's done or the time is up
    last = {}
    while time.monotonic() - T0 < BUDGET_S:
        live = [(jid, t) for jid, e in ledger.items() if jid in byid and not e.get('done') for t in e['tasks'] if t.get('status') not in ('SUCCEEDED', 'FAILED', 'CANCELED')]
        if not live: break
        for jid, t in live:
            j, e = byid[jid], ledger[jid]
            try: task = call('GET', ROUTE[t['stage']] + '/' + urllib.parse.quote(t['id'], safe=''))
            except ApiError as err: print(f'  {jid}: poll failed {err}', flush=True); continue
            t['status'] = task.get('status', t['status']); prog = task.get('progress')
            if last.get(t['id']) != (t['status'], prog): print(f'  {jid}: {t["stage"]} {t["status"]} {prog}%', flush=True); last[t['id']] = (t['status'], prog)
            if t['status'] in ('FAILED', 'CANCELED'):
                e['failed'] = ((task.get('task_error') or {}).get('message') or t['status'])[:300]; save()
                commit(f'Meshy jobs: {jid} {t["status"].lower()}', [LEDGER])
            elif t['status'] == 'SUCCEEDED':
                nxt = stages(j)[len([x for x in e['tasks'] if x.get('status') == 'SUCCEEDED']):]
                save()
                try:
                    if nxt and nxt[0] == 'refine' and held(j):
                        files = save_preview(j, t['id'], e, task); save()
                        print(f'  {jid}: preview ready ({j["out"]}_preview.glb), waiting for approval before the refine', flush=True)
                        commit(f'Meshy jobs: {jid} preview', [LEDGER, *files])
                    elif nxt:
                        tid = create(j, nxt[0], prev=t['id'])
                        e['tasks'].append({'stage': nxt[0], 'id': tid, 'status': 'PENDING', 'cost': COST[nxt[0]]}); save()
                        print(f'  {jid}: {nxt[0]} started ({tid})', flush=True)
                        commit(f'Meshy jobs: {jid} {nxt[0]} started', [LEDGER])
                    else:
                        files = finish(j, task, e)
                        e['done'] = True; save()
                        commit(f'Meshy jobs: {jid} done', [LEDGER, *files])
                except (ApiError, OSError, ValueError, RuntimeError) as err:
                    print(f'  {jid}: {err} (the next run tries again)', flush=True)
        time.sleep(15)
    print('balance now:', balance(), flush=True)
    left = [jid for jid, e in ledger.items() if jid in byid and not e.get('done') and not e.get('failed')]
    if left: print('still running (the next run picks these up):', ', '.join(left), flush=True)


if __name__ == '__main__':
    main()
