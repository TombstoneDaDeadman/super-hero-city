#!/bin/bash
# pictures of Atlas's opening: ./openshots.sh OUTDIR SIZE part:seconds ... ; the bot in openingbot.js plays up to each moment
o=$1;s=$2;shift 2;mkdir -p $o;j=();for a in "$@";do j+=("$o/${a//:/_}.jpg::until('${a%%:*}',${a##*:})");done
node ${TOOL:-shot.mjs} index.html $s @openingbot.js "${j[@]}" "::LOG.join('\n')+'\n'+stats()"
