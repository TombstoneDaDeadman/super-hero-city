#!/bin/bash
# Pictures of the everyday people in the game: ./peopleshots.sh OUTDIR [names]   (SIZE=1920x1080)
. ./jobs.sh; O=$1; shift; want=" $* "; a=()
S='const S=(t,n,f)=>{G.now(t);document.querySelector("#start").hidden=true;G.begin();f(G);for(let i=0;i<n;i++)G.sim(.05)};const free=(p,l,fov=60)=>{const c=G.cam;c.fov=fov;c.updateProjectionMatrix();c.position.set(...p);c.lookAt(...l);G.K.fig.visible=false;G.Pe.stepPeople(.0001,0,{...G.pl,x:p[0],z:p[2]},c.position,{},c);G.draw();c.fov=60;c.updateProjectionMatrix()};'
# p: somebody facing the empty side, with the most company within 5 m; the camera stands d metres in front of the face, o to the side
P='const pick=(k,far,ok=()=>1)=>{const F=G.Pe.folk.filter(p=>p.on&&!p.under&&Math.hypot(p.x-G.pl.x,p.z-G.pl.z)<far);return F.filter(ok).map(p=>{const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw);return[p,F.filter(q=>q!==p&&(q.x-p.x)*fx+(q.z-p.z)*fz<.6&&Math.hypot(q.x-p.x,q.z-p.z)<7).length-3*F.filter(q=>{const t=(q.x-p.x)*fx+(q.z-p.z)*fz;return q!==p&&t>.6&&t<3.6&&Math.abs((q.x-p.x)*fz-(q.z-p.z)*fx)<.9}).length]}).sort((a,b)=>b[1]-a[1])[k][0]};const front=(p,d,o,h,l,fov)=>{const fx=Math.sin(p.yaw),fz=-Math.cos(p.yaw);free([p.x+fx*d-fz*o,p.y+h,p.z+fz*d+fx*o],[p.x-fz*o*.2,p.y+l,p.z+fx*o*.2],fov)};'
v(){ [ "$want" = "  " ] || [[ "$want" == *" $1 "* ]] || return; a+=("$O/$1.jpg::(()=>{$S$P$2;return JSON.stringify(G.info())})()"); }
v(){ [ "$want" = "  " ] || [[ "$want" == *" $1 "* ]] || return; a+=("$O/$1.jpg::(async()=>{$S$P$2;return JSON.stringify(G.info())})()"); }
st='G.drop(G.P.ax(5)-12.6,G.P.S[13].z+13,null,0.05)'
v street1 "S(0,40,G=>{$st});front(pick(0,45,p=>p.a>.3),3.2,.5,1.6,1.05)"
v street2 "S(0,40,G=>{G.drop(G.P.ax(2)+12.6,G.P.S[14].z+30,null,2.7)});front(pick(1,45,p=>p.a>.3),3.0,-.6,1.6,1.1)"
v portrait1 "S(0,40,G=>{$st});front(pick(1,45),1.5,.25,1.62,1.5,40)"
v portrait2 "S(0,40,G=>{G.drop(14,G.P.PARK.z0+225,null,0)});front(pick(0,60,p=>p.wear.f&&!p.sit),1.4,.3,1.58,1.46,40)"
v park1 "S(0,40,G=>{G.drop(14,G.P.PARK.z0+225,null,0)});front(pick(0,60,p=>p.gr&&!p.sit),4.2,1.6,1.6,.95)"
v park2 "S(0,40,G=>{G.drop(-60,G.P.PARK.z0+300,null,0)});front(pick(0,70,p=>p.sit),3.6,1.2,1.4,.6)"
v pier "S(0,60,G=>{G.drop(-660,300,null,-1.57)});front(pick(0,50,p=>p.a>.3),4.0,-.8,1.6,1.1)"
v evening "S(1,40,G=>{$st});front(pick(0,45,p=>p.a>.3),3.2,.5,1.6,1.05)"
A='await G.getAsgard();G.now(0);document.querySelector("#start").hidden=true;G.begin();G.pickHero("vigil");G.toAsgard(0,"courts");for(let i=0;i<20;i++)G.sim(.05);const at=(x,z,cx,cy,cz,lx,ly,lz,fov=60)=>{G.pl.x=G.As.OX+cx;G.pl.z=cz;for(let i=0;i<4;i++)G.sim(.05);G.pl.x=G.As.OX+cx;G.pl.z=cz+2;const c=G.cam;c.position.set(G.As.OX+cx,cy,cz);G.As.X.look?.();c.fov=fov;c.updateProjectionMatrix();c.lookAt(G.As.OX+lx,ly,lz);G.K.fig.visible=false;G.draw();c.fov=60;c.updateProjectionMatrix()};'
v asgard1 "$A at(0,0,-3.6,3.7,-67.6,-5,3.0,-70.5)"
v asgard2 "$A at(0,0,2.2,3.7,-93.6,5,2.9,-97.6)"
v asgard3 "$A at(0,0,-8.2,3.6,-46.6,-9.6,3.1,-50,50)"
v asgard4 "$A at(0,0,0,4.4,-106,0,3,-126)"
node shot.mjs index.html ${SIZE:-1280x720} "${a[@]}" 2>&1 | grep -v "404\|KHR"
