P=$1; shift
while read -r key re x z r cls off a b; do echo "## $key"; ./ev.sh $P "await SP63.go($x,$z);const a=SP63.find(/$re/i,$x,$z,$r,{cls:$cls,off:$off,n:3,in:${a:-.4},rd:${b:-.5}});return a[0]+'\n'+a[1].map(q=>JSON.stringify(q)).join('\n')"; done
