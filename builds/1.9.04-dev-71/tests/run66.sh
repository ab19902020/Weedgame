#!/bin/bash
# run66.sh PORT file "prefix js" : starts a test in the page and returns at once; res66.sh PORT waits for the result
cd "$(dirname "$0")"; ./ev.sh $(($1+1)) "window.RES=null;(async()=>{$3
$(cat $2)
})().then(r=>window.RES=r??'nothing',e=>window.RES='ERR '+e.stack);return 1"
