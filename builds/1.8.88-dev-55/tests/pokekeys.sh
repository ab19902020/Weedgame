#!/bin/bash
# recount walls standing in a lane on the tiles that had any
python3 -I poke.py; WORKER=$PWD/worker_log.js timeout 60 node cross.cjs $(cat out/pokekeys.txt); python3 -I -c "
import json
P=json.load(open('out/pokekeys.json')); print('still in a lane',len(P)); [print(p) for p in sorted(P,key=lambda p:-p[3])[:${1:-40}]]"
