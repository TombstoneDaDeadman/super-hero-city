#!/bin/bash
# fixed camera spots for before and after pictures: ./views.sh outdir [names]
. ./jobs.sh; S=${S/f(G);/G.begin();f(G);}; O=$1; shift; a=()
v(){ [ ${#want[@]} -eq 0 ] || [[ " ${want[*]} " == *" $1 "* ]] || return; a+=("$(j $O/$1.jpg "$2")"); }
want=("$@")
v street 'S(G=>{G.drop(G.P.ax(5)-12.6,G.P.S[13].z+13,null,0.05)},1,20)'
v noon 'S(G=>{G.drop(G.P.ax(3)-12.6,G.P.S[8].z+30,null,2.7)},0,20)'
v cars 'S(G=>{G.drop(G.P.ax(2)+8.6,G.P.S[16].z+40,null,.25);G.pl.pitch=-.12},0,20)'
v shop 'S(G=>{const b=G.doors.filter(b=>b.type=="cafe")[1];G.toDoor(b);G.pl.yaw+=.35},1,20)'
v home 'S(G=>{const b=G.doors.filter(b=>b.type=="home")[9];G.toDoor(b);G.pl.yaw-=.3},0,20)'
v air 'S(G=>{G.drop(60,-480,150,3.14);G.pl.fly=true;G.pl.pitch=-.12},2,4)'
v airnoon 'S(G=>{G.drop(-250,560,190,.6);G.pl.fly=true;G.pl.pitch=-.35},0,4)'
v night 'S(G=>{G.drop(G.P.ax(4)-3,G.P.S[14].z+30,null,0);G.pl.pitch=-.05},3,20)'
v carside 'S(G=>{const c=G.Pr.cars.find(c=>c.k==0&&c.taxi&&c.l.axis=="z"&&Math.abs(c.pos[2]-100)<250);G.drop(c.pos[0]+4.4,c.pos[2]-5.2*c.l.dir,null,0);G.pl.yaw=Math.atan2(-4.4,-(5.2*c.l.dir));G.pl.pitch=-.05;G.look1=c;},0,1)'
v suv 'S(G=>{const c=G.Pr.cars.find(c=>c.k==1&&!c.taxi&&c.l.axis=="z"&&Math.abs(c.pos[2]-200)<250);G.drop(c.pos[0]-3.6,c.pos[2]+6*c.l.dir,null,0);G.pl.yaw=Math.atan2(3.6,(6*c.l.dir));},1,1)'
v van 'S(G=>{const c=G.Pr.cars.find(c=>c.k==2&&c.l.axis=="z"&&Math.abs(c.pos[2]-200)<350);G.drop(c.pos[0]-4,c.pos[2]+7*c.l.dir,null,0);G.pl.yaw=Math.atan2(4,(7*c.l.dir));},0,1)'
v ads 'S(G=>{G.drop(-95,150,null,2.75);G.pl.pitch=.16},1,20)'
v adsn 'S(G=>{G.drop(-100,130,null,2.75);G.pl.pitch=.12},3,20)'
v high 'S(G=>{G.drop(150,250,70,-.5);G.pl.fly=true;G.pl.pitch=-.3},0,4)'
C='const free=(p,l)=>{G.cam.position.set(...p);G.cam.lookAt(...l);G.K.fig.visible=false;G.draw();};'
f(){ [[ " ${want[*]} " == *" $1 "* ]] || return; a+=("$O/$1.jpg::(()=>{$S $C S(G=>{$2},$4,$5);$3;return JSON.stringify(G.info())})()"); }
near='const c=G.Pr.cars.filter(c=>c.k==KK&&c.l.axis=="z"&&Math.abs(c.pos[0])<330).sort((a,b)=>Math.hypot(a.pos[0]-G.pl.x,a.pos[2]-G.pl.z)-Math.hypot(b.pos[0]-G.pl.x,b.pos[2]-G.pl.z))[0],q=c.pos,d=c.l.dir;'
f c0 'G.drop(170,87,null,0)' "${near/KK/0}free([q[0]+2.9,q[1]+1.35,q[2]+4.6*d],[q[0],q[1]+.6,q[2]+.3*d])" 0 20
f c1 'G.drop(-60,300,null,0)' "${near/KK/1}free([q[0]-3,q[1]+1.5,q[2]-4.8*d],[q[0],q[1]+.7,q[2]-.3*d])" 1 20
f c2 'G.drop(170,300,null,0)' "${near/KK/2}free([q[0]+4,q[1]+1.7,q[2]+6*d],[q[0],q[1]+1.1,q[2]+.3*d])" 0 20
f door1 'const b=G.doors.filter(b=>b.type=="home")[9];G.toDoor(b);G.B1=b' 'const b=G.B1;free([b.door[0]+1.2,b.y+1.7,b.door[1]+(b.dir==1?-4.6:4.6)],[b.door[0],b.y+1.5,b.door[1]])' 0 20
f door2 'const b=G.doors.filter(b=>b.type=="books"&&b.dir==0)[3];G.toDoor(b);const s=4.2;G.pl.z=b.door[1]+9;G.B1=b;' 'const b=G.B1;free([b.door[0]-2.5,b.y+1.8,b.door[1]+6],[b.door[0],b.y+1.7,b.door[1]])' 1 30
f tree 'G.drop(-73.6,-278,null,2.7)' 'free([-90,G.P.G(-90,-290)+1.7,-290],[-78,G.P.G(-90,-290)+5,-270])' 0 4
f diag 'G.drop(-60,130,null,2.6)' 'const D=G.P.DIAG;const z=G.P.S[11].z+20,t=(z-D.a[1])/D.d[1],x=D.a[0]+D.d[0]*t;free([x,G.P.G(x,z)+3,z],[x+D.d[0]*80,G.P.G(x,z)+16,z+D.d[1]*80])' 1 10
f shad 'G.drop(150,250,70,-.5);G.pl.fly=true' 'free([330,190,620],[40,20,250])' 0 4
f shadn 'G.drop(150,250,70,-.5);G.pl.fly=true' 'free([-330,210,-560],[60,20,-60])' 0 4
f diagn 'G.drop(-60,130,null,2.6)' 'const D=G.P.DIAG;const z=G.P.S[11].z+20,t=(z-D.a[1])/D.d[1],x=D.a[0]+D.d[0]*t;free([x+6,G.P.G(x,z)+2.2,z],[x+D.d[0]*80,G.P.G(x,z)+14,z+D.d[1]*80])' 3 10
f open 'const b=G.doors.filter(b=>b.type=="diner")[2];G.toDoor(b);const d=[[0,1],[0,-1],[1,0],[-1,0]][b.dir];G.pl.x=b.door[0]+d[0]*2;G.pl.z=b.door[1]+d[1]*2;G.B1=b;G.dd=d' 'const b=G.B1,d=G.dd;free([b.door[0]+d[0]*6+d[1]*2,b.y+1.7,b.door[1]+d[1]*6+d[0]*2],[b.door[0],b.y+1.4,b.door[1]])' 1 30
f flat 'const b=G.doors.filter(b=>b.type=="apts")[5];G.goUp(b,1)' '' 1 5
node shot.mjs index.html ${SIZE:-1280x720} "${a[@]}" 2>&1 | grep --line-buffered -v 404
