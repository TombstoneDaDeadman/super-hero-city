#!/bin/bash
# all four parts of openingtest.js side by side, about a minute: ./openingtest.sh [all body skip leave drop]
o=$(mktemp -d);for c in ${@:-all body skip leave drop};do while [ $(jobs -rp|wc -l) -ge 2 ];do wait -n;done;timeout 600 node shot.mjs index.html 160x90 "::self.CASE='$c'" @openingbot.js @openingtest.js >$o/$c 2>&1 & done;wait;for f in $o/*;do echo "== $(basename $f)";grep -v "404\|KHR\|started\|^ [a-z]* [0-9]* ms" $f|cut -c1-1500;done
