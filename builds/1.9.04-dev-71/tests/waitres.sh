#!/bin/bash
# waitres.sh SHEET: waits until the running photo script is done, then makes the sheet
for i in $(seq 1 90); do n=$(./ev.sh 9341 "return JSON.stringify([TR.F.length,window.RES,AR.err])"); case $n in *,null,*|ERR*) ;; *) break;; esac; sleep 6; done
echo "$n" | cut -c1-1200; ./sheet6.sh $1 0 0 1600 900
