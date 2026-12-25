#!/bin/bash
cd "$(dirname "$0")"; for r in ${@:-gp-london gp-bristol gp-manchester gp-liverpool}; do EVT=1200 ./ev.sh 9331 "return await RR('$r','porsche911',400)"; done; echo DONE
