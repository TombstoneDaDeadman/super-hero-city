S='const S=(f,t=1,n=12)=>{G.now(t);document.querySelector("#start").hidden=true;f(G);for(let i=0;i<n;i++)G.sim(.05);G.draw();return [G.pl.x,G.pl.y,G.pl.z].map(v=>+v.toFixed(1)).join()+" rooms "+G.K.active.size+" "+JSON.stringify(G.info())};'
j(){ echo "$1::(()=>{$S return $2})()"; }
