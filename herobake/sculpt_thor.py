# Sculpt Thor from the measurements of the design sheet. Plain sheet pixels, as in sculpt_vigilante.py:
# front view x (axis 179), side view x (848 is z=0), height y.
import numpy as np,sys
import sculpt as s
import sculpt_vigilante as g
from sculpt_vigilante import FX,FY,FZ,V,R,tube,box,poly,build,k
from sculpt import ball,cap,su,ss
O=lambda o,y,q:V(179-o,y,q)          # o: pixels sideways from the middle
sym=lambda rows:[[y,179,w,f,b] for y,w,f,b in rows]
def px(p):return 179-p[0]/k,728-p[1]/k,848-p[2]/k
# ---- trunk: quilted tunic, wide belt between two rolls of fur ----
TOR=[[136,20,866,816],[148,36,868,800],[160,52,874,788],[175,63,883,781],[195,69,893,777],[215,72,900,776],[235,73,904,777],[255,73,905,781],[275,71,904,787],[292,68,902,791],[330,67,902,793],[365,72,900,790],[390,76,897,790],[410,60,888,800]]
def torso(p):
    x,y,z=px(p);d=tube(p,sym(TOR),2.35);d=su(d,ball(p,O(34,220,884),R(34,27,20)),.03);d=su(d,ball(p,O(38,210,796),R(34,40,21)),.03);d=su(d,tube(p,sym([[104,24,872,822],[125,25,872,818],[150,34,876,808]]),2.1),.02)
    dip=np.clip((z-860)/40,0,1)*np.clip(1-np.abs(x-179)/62,0,1)                     # the belt hangs lower in front
    b=np.maximum(d-.0085,np.maximum((300-y),(y-(349+12*dip)))*k);d=su(d,b,.004)
    w=.0016*np.sin(np.arctan2(p[0],-p[2]+.0)*70+y*.4)
    for yy,r in((299,.0165),(354+9*dip,.0165)):q=d+.0;e=np.sqrt(np.maximum(q-.004,0)**2+((y-yy)*k)**2)-r;d=su(d,np.maximum(e+w,-(q+.03)),.005)
    return d
def disc(p):
    q=ball(p,V(179,329,905),R(27,27,6.5));rim=np.sqrt((np.sqrt((p[0])**2+(p[1]-FY(329))**2)-24.2*k)**2+(p[2]-FZ(909.5))**2)-.0072;d=su(q,rim,.002)
    for a,b,q,r in((126,327,896.5,10.5),(124,191,888,16.5)):d=np.minimum(d,ball(p,V(a,b,q),R(r,r,5),.25 if b>300 else .55,'y'))
    return d
# ---- arms: bare between shoulder armour and bracers ----
def arm(p):
    u=tube(p,[[165,99,16,846,800],[180,95,24,852,790],[205,92,25.5,853,785],[225,88,23.5,850,783],[245,83.5,22.5,849,783],[262,80,24,850,786],[278,73.5,24.5,847,789],[292,69,24.5,844,792],[306,66,23.5,846,794]],2.05)
    u=su(u,ball(p,V(90,262,838),R(15,27,15),.25),.014);u=su(u,ball(p,V(78,262,801),R(16,30,17),.25),.014);u=su(u,ball(p,V(56,292,815),R(12,17,14)),.014)
    b=tube(p,[[299,65,28.5,849,794],[320,63,27.5,853,795],[340,60.5,24.5,857,801],[360,57.5,21,861,812],[380,55.5,18.5,863,823],[396,55,16.5,865,829]],2.3);x,y,z=px(p);b=su(b,np.sqrt(np.maximum(b,0)**2+((y-301+(x-64)*-.22)*k)**2)-.0062,.003);b=b+.0011*np.sin(y*1.05+x*.22)*(x>66)
    pl=np.maximum(np.maximum(b-.0068,(poly(z,y,[(812,303),(846,301),(853,322),(863,374),(852,382),(828,385),(800,322)]))*k),(x-60+(y-300)*.10)*k);b=su(b,pl,.0015);return u,b
def handf(p):
    c=np.array(V(58,388,848)).reshape((3,)+(1,)*(p.ndim-1));q=(p-c)/1.10+c;return s.handf(q)*1.10
# ---- shoulder armour: three plates, one over the other ----
def plates(p):
    x,y,z=px(p);yy=np.minimum(y,205);q=np.stack([p[0],FY(yy),p[2]]);C=V(107,205,823);t=(z-823);o=None
    for r,ed,lim,inn in(((52,62,57),168+34*(t/57)**2,99,(y-(203-(x-96)*.95))),((51,57,48),200+17*(t/48)**2,47,x-93),((49.5,52,37.5),231+9*(t/34)**2,36,x-90)):
        e=ball(q,C,R(*r));m=np.abs(e+.002)-.0046;rim=np.sqrt(np.maximum(np.abs(e)-.001,0)**2+((y-ed+1.5)*k*.9)**2)-.0062;m=su(m,rim,.002);m=np.maximum(m,(y-ed-1.2)*k*.85);m=np.maximum(m,inn*k*.72);m=np.maximum(m,(x-131)*k);m=np.maximum(m,(np.abs(t)-lim)*k);o=m if o is None else np.minimum(o,m)
    return o
# ---- legs: cloth, knee plate, greave, boot ----
def leg(p):
    x,y,z=px(p);d=tube(p,[[372,143,30,888,800],[395,139,37,888,797],[420,136,37,887,796],[450,131,34,886,797],[480,127,31,884,800],[505,128,32.5,882,803],[525,127.5,30,878,806],[545,126.5,28,874,802],[562,125,27.5,869,797],[580,123,29,866,793],[600,122,28.5,862,791],[620,120.5,24.5,860,793],[640,119.5,21,859,797],[660,118.5,20.5,858,798],[685,118.5,20.5,858,796]],2.1)
    d=d+.0024*np.sin(y*.55+x*.09+np.sin(z*.08)*1.5)*np.clip((568-y)/8,0,1)*np.clip((y-470)/20,0,1)
    b=np.maximum(d-.006,(570-y)*k);b=b+.0014*np.sin(y*.42+z*.10)*(z<835);d=su(d,b,.003)
    for yy in(603,656):d=su(d,np.maximum(d-.0045,(np.abs(y-yy)-5)*k),.002)
    d=su(d,np.maximum(d-.0075,(np.abs(y-543-(z-830)*.08)-5)*k),.002)
    kn=np.maximum(np.maximum(ball(p,V(124,545,856),R(27.5,33,28.5)),poly(x,y,[(100,521),(121,514),(149,532),(149,560),(117,577),(97,560)])*k),(850-(z+np.abs(y-545)*.12))*k);rd=(np.abs(x-119)*.16)*k;d=su(d,kn+rd*.35,.003)
    gr=np.maximum(np.maximum(d-.0115+np.minimum(np.abs(x-113)*.10,2.4)*k,poly(x,y,[(94,559),(118,579),(150,565),(153,595),(143,640),(139,680),(117,666),(91,674),(90,600)])*k),(poly(z,y,[(832,565),(900,585),(900,672),(858,668),(822,688),(826,640),(821,600)]))*k);return su(d,gr,.0015)
def boot(p):
    q=p.copy();q[0]=(p[0]-FX(119.5))/1.10+FX(119.5);d=g.boot(q)*1.03;x,y,z=px(p);t=np.maximum(np.maximum(d-.0065,(np.abs(y-(683+(z-845)*.28)-3)-10)*k),(838-z)*k);return su(d,t,.002)
def body(p):
    u,b=arm(p);d=su(torso(p),u,.02);d=su(d,leg(p),.02);d=np.minimum(d,b);d=su(d,handf(p),.004);d=np.minimum(d,boot(p));return np.minimum(d,disc(p))
# ---- kilt: a torn skirt, quilted flaps at the sides, leather strips in front, an apron behind ----
KI=[[356,71,902,789],[372,77,904,786],[390,84,906,783],[410,88,907,781],[430,91.5,908,779],[450,94,908,777.5],[480,95,909,776],[535,95,909,775]]
HEM=([0,8,18,30,45,60,75,100],[531,520,507,497,487,480,481,481])
def saw(a,f,s_=0):t=np.mod(a*f+s_,1);return np.abs(t-.35)/np.where(t<.35,.35,.65)
def kilt(p):
    x,y,z=px(p);d=tube(p,sym(KI),2.35);an=np.arctan2(p[0],-(p[2]-FZ(843)));o=np.abs(x-179);he=np.interp(o,*HEM)-np.where(z<843,8*np.clip(1-o/40,0,1),0);he=he-(4+5*saw(an,9.3)+4*saw(an,17.1,.4))*np.abs(np.sin(an*3+1))**.3
    d=d+.0032*np.sin(an*34)*np.clip((y-440)/40,0,1);sh=np.maximum(np.abs(d+.0035)-.0037,(y-he)*k*.8)
    fl=np.maximum(np.abs(d-.0035)-.0045,np.maximum(y-(453+.02*(o-90)),(44+(y-365)*.24)-o)*k*.9);ed=np.maximum(np.abs(d-.004)-.0066,np.maximum(np.maximum(y-453.5,446-y)*k,((44+(y-365)*.24)-o)*k));out=np.minimum(sh,np.minimum(fl,ed))
    for c,e,w in((0,494,8),(18.5,481,7.2),(36,462,7.2)):
        t=np.maximum(np.maximum(np.abs(d-.0045)-.0032,(np.abs(np.abs(p[0]/k)-c)-w)*k),np.maximum((y-(e-np.abs(np.abs(p[0]/k)-c)*1.0)),843-z)*k*.8);out=np.minimum(out,t)
    a=np.maximum(np.abs(d-.0062)-.0038,np.maximum(np.where(z>843,poly(x,y,[(150,350),(208,350),(208,381),(179,400),(150,381)]),poly(x,y,[(139,350),(219,350),(219,384),(179,403),(139,384)]))*k,(350-y)*k));b=np.maximum(np.maximum(np.abs(d-.0035)-.0036,poly(x,y,[(144,350),(214,350),(218,470),(179,487),(140,470)])*k),(z-843)*k);out=np.minimum(out,np.minimum(a,b))
    st=np.maximum(np.maximum(np.abs(d-.0085)-.0035,(np.abs(y-(366+(o-42)*.62))-6.5)*k*.85),(40-o)*k);return np.maximum(np.minimum(out,st),(352-y)*k)
# ---- head ----
SK=[[41,8,860,834],[45,18,872,824],[52,25,883,817],[62,29.3,888.5,813],[74,30.6,889.3,811.5],[86,30.8,889.4,812],[97,30.3,888.3,814],[107,29.4,887.3,820],[116,27.6,887,830],[124,25.5,887,842],[131,22.5,886.8,852],[138,17.5,885,858],[145,8,880,865]]
def face(p):
    f=O;d=tube(p,sym(SK),2.25);d=su(d,ball(p,f(14,89.5,873),R(14.5,5.4,16.5),-.10),.012)                      # heavy brow
    d=ss(d,ball(p,f(15.3,96,892),R(9.5,4.6,5.4)),.009);d=su(d,ball(p,f(14.8,96,877.5),R(9,6.4,8.6)),.0025)          # socket, eye
    d=su(d,ball(p,f(18,107,871),R(13,11,13)),.022);d=su(d,cap(p,f(0,91,889),f(0,107.5,893.2),.0048,.0085),.010);d=su(d,ball(p,f(0,110.5,893.2),R(5,3.9,4)),.007);d=su(d,ball(p,f(6,111.8,889),R(3.2,2.9,4.2)),.006)  # cheek, nose
    d=su(d,cap(p,f(1,122.5,890),f(9,125.2,885.5),.0036,.0024),.005);d=su(d,cap(p,f(0,127.4,889.3),f(8,127,885.5),.0060,.0034),.005);return ss(d,cap(p,f(0,124.6,893),f(9,125.6,888),.0012,.0010),.0016)
def ear(p):
    e=ball(p,O(32.5,99.5,842),R(3,11.8,7.8),-.12,'x');e=su(e,ball(p,O(34,97,840),R(2.4,11.2,7.4),-.12,'x'),.002);q=ball(p,O(36.6,98,843),R(2.6,7.8,4.6),-.12,'x');return su(ss(e,q,.002),ball(p,O(34,101,848),R(1.9,3.4,2)),.002)
def braid(p,P,r,n,amp):
    """lobes left and right in turn along a path"""
    P=np.array(P,float);t=np.linspace(0,len(P)-1,n);C=np.stack([np.interp(t,range(len(P)),P[:,i]) for i in range(3)],1);d=None
    for i,(o,y,q) in enumerate(C):
        a=1 if i%2 else -1;f=1-.18*i/n;e=ball(p,O(o+a*amp*f,y,q),R(r*f*.98,r*f*1.05,r*f*.92),a*.62);d=e if d is None else su(d,e,.0016)
    return d
def beard(p):
    d=tube(p,sym([[118,24,884,850],[126,28.5,890,848],[135,28,895,850],[145,24.5,898.5,854],[155,22,901,860],[163,18.5,903,868],[172,11,904,880],[178,6,903,888]]),2.1)
    d=su(d,cap(p,O(3,118,891),O(17,129,884),.0145,.0105),.008);d=su(d,cap(p,O(17,128,884),O(21,140,882),.0110,.0085),.008)          # moustache
    d=ss(d,ball(p,O(0,126.4,894.5),R(9.8,4.1,7)),.005);d=su(d,ball(p,O(24.5,118,862),R(8.8,22,17)),.014)
    x,y,z=px(p);an=np.arctan2(p[0],-(p[2]-FZ(868)));d=d+.0013*np.sin(an*26+np.sin(y*.17)*1.6+y*.05)+.0007*np.sin(an*61+y*.11)
    b=braid(p,[(0,163,900),(0,180,904),(0,195,907)],10.8,7,4.6);b=su(b,cap(p,O(0,197,908),O(0,207,910),.0215,.0215),.001);tu=tube(p,sym([[205,6.5,914,903],[213,9.5,919,901],[222,10.4,920,900],[232,8,918,902],[241,4,914,905],[248,1,911,908]]));b=np.minimum(b,tu+.0009*np.sin(p[0]/k*2.2));d=su(d,b,.005)
    c=braid(p,[(26,143,882),(27.5,163,888),(27.5,188,894)],6.9,9,3.2);c=np.minimum(c,cap(p,O(27.3,188,895),O(27.3,195,896.5),.0145,.0145));q=p.copy();q[0]=p[0]-27.3*k;c=np.minimum(c,tube(q,sym([[195,5,901,892],[203,7.6,905.5,889],[211,7,906,891],[218,4,903,895],[225,1,900,898]]))+.0008*np.sin(p[0]/k*2.4));return su(d,c,.003)
def locks(p):
    d=None
    for P,r in(([(33,100,836),(40,116,838),(47,130,842),(49,144,850),(44,157,866),(41,174,874)],(4,6.5,7.5,7,5.5,1.2)),([(34,104,828),(43,122,828),(52,138,830),(55,150,828)],(4,7,6.5,1.5)),([(32,108,840),(37,124,848),(40,140,858),(38,150,868)],(3,5.5,5,1.3))):
        for a,b,ra,rb in zip(P,P[1:],r,r[1:]):e=cap(p,O(*a),O(*b),ra*k,rb*k);d=e if d is None else su(d,e,.005)
    x,y,z=px(p);return d+.0009*np.sin(x*2.1+z*1.4+np.sin(y*.12)*2)
HR=[[38.6,6,862,840],[41,16,874,828],[45,23,883,820],[50,28,888.5,814.5],[56,30.6,891.5,811],[62,31.6,892.5,808.5],[68,31,891,807],[74,25,880,807],[80,10,840,808]]
def hair(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);x,y,z=px(p);d=tube(a,sym(HR),2.2);lo=np.interp(z,[806,815,830,850,865,880,893],[80,72,65,61.5,62,65,67.5]);d=np.maximum(d,(y-lo)*k*.8);d=d+.0013*np.sin(p[0]/k*(1.15+.5*np.clip((850-z)/40,0,1))+np.sin(z*.06))*np.clip((z-800)/12,0,1)+.0006*np.sin(p[0]/k*3.1)
    return su(d,ball(p,O(0,69,808),R(9.5,7.5,8)),.006)
def head(p):
    d=su(face(p),ear(p),.004);d=su(d,tube(p,sym([[108,23,858,820],[130,24,864,818],[150,27,870,812],[168,30,870,808]]),2.05),.012);d=np.minimum(su(d,beard(p),.004),locks(p));return su(d,hair(p),.002)
def join(L):
    n=np.cumsum([0]+[len(q[0]) for q in L]);return np.concatenate([q[0] for q in L]).astype(np.float32),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+o for q,o in zip(L,n)])
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.44,-.01,-.26),(.44,1.70,.22),.0050,26000)
    if w=='kilt':m=build(kilt,(-.30,.5,-.20),(.30,1.06,.23),.0032,10000)
    if w=='plates':
        a=build(lambda p:plates(p),(.10,1.32,-.10),(.36,1.64,.24),.0029,4000,False);W=np.array([-1,1,1.]);m=join([a,(a[0]*W,a[1]*W,a[2][:,::-1])])
    if w=='head':m=build(head,(-.18,1.30,-.23),(.18,1.93,.14),.0019,24000)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/th_{w}.npz',v=m[0],n=m[1],t=m[2])
