#!/bin/bash
cd "$(dirname "$0")"; for h in 13 22 13 22; do EVT=900 ./ev.sh 9321 "return await IBLT($h,14)"; done; EVT=900 ./ev.sh 9321 "window.NOSUB=0;GC.ibl.update(0,true);await DEV.queue.onSubmittedWorkDone();return 'forced '+await IBLR()+JSON.stringify(PIPE)"; echo DONE
