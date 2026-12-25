# Sculpt Freya from the measurements of the design sheet. Plain sheet pixels, as in sculpt_thor.py:
# front view x (axis 179), side view x (848 is z=0), height y.
import numpy as np,sys
import sculpt as s
import sculpt_vigilante as g
from sculpt_vigilante import FX,FY,FZ,V,R,tube,box,poly,build,k
from sculpt import ball,cap,su,ss
from sculpt_thor import O,sym,px,saw,join
# ---- trunk: breastplate, corset, belts ----
TOR=[[140,17,862,822],[150,18,862,818],[158,26,864,812],[166,40,867,806],[178,53,871,800],[195,57,877,797],[215,57.5,884,796],[235,56.5,889,797],[255,53,890,801],[275,49.5,891,806],[292,47.5,892,810],[305,51,893,809],[320,54,894,806],[340,56,894,802],[360,60,893,799],[390,64,891,796],[410,54,884,802]]
def torso(p):
    x,y,z=px(p);o=np.abs(x-179);d=tube(p,sym(TOR),2.3)
    b=ball(p,O(27.5,226,881),R(28.5,31,24),.10);d=su(d,b,.012)                                     # one plate over both
    d=su(d,cap(p,O(0,196,881),O(0,262,896),.013,.010),.022);d=su(d,ball(p,O(34,206,803),R(27,34,15)),.03)
    e=np.where(z>843,np.interp(o,[0,8,20,36,56],[262,257,258,267,279]),np.interp(o,[0,20,40,56],[249,257,268,277]));d=su(d,np.maximum(d-.0042,(y-e)*k*.8),.002);d=su(d,np.maximum(np.sqrt(np.maximum(d-.002,0)**2+((y-e+1)*k*.8)**2)-.0052,-(d+.02)),.002)   # breastplate edge
    e=np.where(z>843,np.interp(o,[0,30,50],[282,292,297]),np.interp(o,[0,30,50],[284,291,296]));d=su(d,np.maximum(d-.0026,np.maximum((y-e)*k*.8,(255-y)*k)),.0015)
    nk=np.sqrt(np.maximum(d,0)**2+((y-np.where(z>843,np.interp(o,[0,22,36],[193,178,163]),152))*k*.72)**2)-.0062;d=su(d,np.maximum(nk,-(d+.02)),.002)            # collar edge
    t=(x-179);c=315-6*np.clip((z-843)/50,0,1)*np.clip(np.abs(t)/50,0,1)+8*np.clip((z-843)/50,0,1)
    d=su(d,np.maximum(d-.0085,(np.abs(y-c+3)-10.5)*k),.002)                                     # the wide belt
    c2=338+t*-.10-6*(z<843);d=su(d,np.maximum(d-.0065,(np.abs(y-c2)-6.5)*k),.002);w=333-t*.16;d=np.where(z>843,su(d,np.maximum(d-.0052,(np.abs(y-w)-5)*k),.002),d)
    fr=np.abs(poly(np.abs(x-180),y,[(-20,312),(9,312),(18,320),(9,331),(-20,331)]))*k;q=np.sqrt(fr**2+(p[2]-FZ(903.5))**2)-.0050;return su(d,np.where(z>880,q,1.),.0015)
# ---- arms: bare between the shoulder armour and the bracers ----
def arm(p):
    u=tube(p,[[172,112,14,846,806],[186,109,20,850,798],[205,105,20,848,797],[225,102,17.5,843,799],[245,100,17,840,800],[262,95.5,17,838,801],[278,90,16,836,803],[292,86,15.5,838,804],[306,83,15,842,805]],2.05)
    u=su(u,ball(p,V(103,196,824),R(20,26,24),.2),.014);u=su(u,ball(p,V(101,248,833),R(12,24,11),.2),.012);u=su(u,ball(p,V(93,240,806),R(12,26,12),.25),.012)
    x,y,z=px(p);b=tube(p,[[300,83,17,846,804],[315,80,18.5,848,805],[335,73.5,17.5,851,809],[355,67,15,856,818],[372,62.5,13,860,828],[386,60,12,863,836]],2.3);b=su(b,np.sqrt(np.maximum(b,0)**2+((y-303+(x-82)*-.2)*k)**2)-.0048,.003);b=b+.0010*np.sin(y*.95+x*.2)*(x>70)
    pl=np.maximum(np.maximum(b-.0062,poly(z,y,[(806,316),(821,293),(842,307),(848,322),(853,345),(862,372),(867,392),(840,398),(836,382),(828,374),(812,340)])*k),(x-(80-(y-300)*.20))*k)
    rim=np.maximum(np.maximum(b-.0092,(np.abs(y-377+(z-846)*.10)-4.5)*k),(x-64)*k);b=su(b,pl,.0015);b=su(b,np.where((z>826),rim,1.),.0015);st=np.maximum(u-.0028,(np.abs(y-(243+(x-100)*.35))-3)*k);return np.minimum(u,st),b
HC=np.array(V(58,388,848))
def handf(p):
    c=HC.reshape((3,)+(1,)*(p.ndim-1));to=np.array(V(61.5,388,851)).reshape(c.shape);q=(p-to)/.90+c;return s.handf(q)*.90
# ---- shoulder armour: a dome, and two rows of steel feathers below it ----
def plates(p):
    x,y,z=px(p);C=V(119,196,827);t=z-827;o=None
    e=ball(np.stack([p[0],FY(np.minimum(y,196)),p[2]]),C,R(45,49,40));ed=190+6*(t/38)**2;m=np.abs(e+.002)-.0036;rim=np.sqrt(np.maximum(np.abs(e)-.002,0)**2+((y-ed+1)*k*.9)**2)-.0052;m=su(m,rim,.002)
    m=np.maximum(np.maximum(m,(y-ed-1)*k*.85),(x-134)*k);iw=np.sqrt(np.maximum(np.abs(e)-.001,0)**2+((x-130)*k)**2)-.0055;m=su(m,np.maximum(iw,(y-ed)*k),.002);o=m
    an=np.arctan2(z-827,120-x)
    for r,base,dp,f,ph,inn,top in(((41,48,34),204,11,3.1,.1,118,186),((36.5,46,30.5),217,12,3.1,.6,114,196)):
        yy=np.minimum(y,196);e=ball(np.stack([p[0]+(y-196)*(y>196)*k*-.10,FY(yy),p[2]]),C,R(*r));q=np.mod(an*f+ph,1);lob=1-np.abs(2*q-1)**1.7;hem=base+dp*lob;bulge=.0030*lob;m=np.abs(e+.002-bulge)-.0030;m=np.maximum(np.maximum(m,(y-hem)*k*.62),np.maximum((top-y)*k,(x-inn)*k));o=np.minimum(o,m)
    for q in(870,790):o=np.minimum(o,ball(p,V(129.5,187,q),R(9,9,6)))
    return o
# ---- legs: trousers, knee plate, greave, boot ----
def leg(p):
    x,y,z=px(p);d=tube(p,[[372,143,28,886,808],[395,137,31,886,807],[420,130,30,885,808],[450,126,27.5,884,810],[480,126,24.5,883,813],[505,127,24,879,815],[525,126,24,876,814],[545,125,24.5,870,809],[562,124,25,862,803],[580,123.5,26,860,800],[600,122.5,24.5,857,800],[620,119.5,20,856,803],[640,117.5,17.5,856,805],[660,116.5,17,858,806],[685,115.5,17.5,860,805]],2.1)
    d=d+.0020*np.sin(y*.5+x*.09+np.sin(z*.08)*1.5)*np.clip((560-y)/8,0,1)*np.clip((y-470)/20,0,1)
    b=np.maximum(d-.0045,(561-y)*k);d=su(d,b,.002)
    for yy in(591,659):d=su(d,np.maximum(d-.0042,(np.abs(y-yy)-6)*k),.002)
    d=su(d,np.maximum(d-.0058,(np.abs(y-534)-5)*k),.002);d=su(d,np.maximum(d-.0040,(np.abs(y-451-(x-120)*.18)-6)*k),.002)
    kn=np.maximum(np.maximum(ball(p,V(124,537,852),R(25.5,34,30)),poly(x,y,[(104,515),(122,508),(149,531),(146,552),(117,567),(101,551),(101,526)])*k),(845-(z+np.abs(y-540)*.14))*k);kn=kn+(np.abs(x-122)*.10)*k;d=su(d,kn,.003)
    gr=np.maximum(np.maximum(d-.0100+np.minimum(np.abs(x-116)*.11,2.4)*k,poly(x,y,[(96,556),(117,573),(147,560),(150,590),(136,630),(134,680),(116,670),(95,679),(97,620),(92,590)])*k),poly(z,y,[(822,576),(840,559),(858,572),(890,572),(890,672),(850,672),(827,689),(820,680),(824,640),(818,600)])*k);return su(d,gr,.0015)
def boot(p):
    q=p.copy();a=FX(108);z0=FZ(850);q[0]=(p[0]-a)/.86+s.FOOT[0];q[2]=(p[2]-z0)/.84+FZ(848);q[1]=p[1]/.93;d=g.boot(q)*.85;x,y,z=px(p);t=np.maximum(np.maximum(d-.0050,(np.abs(y-(691-(850-z)*.0))-9+np.abs(z-850)*.35)*k),(836-z)*k);return su(d,t,.002)
def body(p):
    u,b=arm(p);d=su(torso(p),u,.018);d=su(d,leg(p),.02);d=np.minimum(d,b);d=su(d,handf(p),.004);return np.minimum(d,boot(p))
# ---- skirt: a red panel in front, a long cloth around the back, steel plates over the hips ----
KI=[[340,57,901,797],[352,63,902,794],[370,71,902,792],[390,78,902,790],[410,83,902,789],[440,88,901.5,787],[480,93,901,785],[560,95,901,783]]
def kilt(p):
    x,y,z=px(p);d=tube(p,sym(KI),2.35);an=np.arctan2(p[0],-(p[2]-FZ(843)));o=np.abs(x-179);j=4.5*saw(an,9.3)+4*saw(an,17.1,.4)-3
    hb=np.interp(o,[0,15,30,45,60,80,93],[550,540,532,517,506,491,481]);hf=np.interp(z,[843,860,875,890],[481,471,460,450]);he=np.where(z<843,hb,hf)-j
    c=d+.0036*np.sin(an*19+np.sin(an*7))*np.clip((y-370)/70,0,1);sh=np.abs(c+.003)-.0034;edge=np.where(z>843,(45+(y-365)*.20)-o,-9)
    out=np.maximum(np.maximum(sh,(y-he)*k*.8),edge*k*.9)                                                                                                    # around the sides and back
    pf=p.copy();hp=np.interp(o,[0,8,18,20,34],[533,522,506,500,494])-3.5*saw(x,.11)-2.5*saw(x,.23,.3);w=.0030*np.sin((x-179)*.42+np.sin(y*.02)*.6)*np.clip((y-360)/60,0,1);fr=np.maximum(np.maximum(np.abs(d-.0015+w)-.0034,(y-hp)*k*.8),np.maximum((o-34.5)*k,(860-z)*k));out=np.minimum(out,fr)
    T=[(845,328),(866,331),(880,343),(889,360),(888,376),(880,398),(873,420),(842,438),(808,413),(808,392),(803,372),(805,352),(822,334)];pz=poly(z,y,T);lam=.0030*((y>(392+np.abs(z-845)*-.10)).astype(float)+(y>(404-np.abs(z-845)*.18)).astype(float))
    ta=np.maximum(np.maximum(np.abs(d-.0125+lam)-.0036,pz*k),((46+np.abs(y-361)*np.where(y<361,.42,.62))-o)*k);rm=np.maximum(np.sqrt((np.minimum(np.abs(pz),np.abs(o-(46+np.abs(y-361)*np.where(y<361,.42,.62))))*k)**2+(d-.0135+lam)**2)-.0046,np.maximum(pz,((46+np.abs(y-361)*np.where(y<361,.42,.62))-o))*k-.002);ta=su(ta,rm,.0015);out=np.minimum(out,ta)
    bk=np.maximum(np.maximum(np.abs(d-.0070)-.0036,np.maximum((y-(346-o*.36))*k,(o-47)*k)),(z-820)*k);out=np.minimum(out,bk)                              # plate below the belt behind
    pk=np.maximum(np.maximum(np.abs(d-.0050)-.0030,np.maximum((y-(349-o*.45))*k,(o-22)*k)),(870-z)*k);out=np.minimum(out,pk);return np.maximum(out,(340-y+0*o)*k)
# ---- head ----
SK=[[44,8,862,836],[48,18,872,826],[55,24,882,819],[65,26.5,887.5,815],[76,27.2,889.5,813],[88,27.2,890,814],[99,26.6,888.5,816],[109,26,887.5,822],[118,24.4,888.6,832],[126,22,888.4,844],[133,18.2,886.8,853],[139,13.4,885.4,860],[145,6,880,867]]
def face(p):
    f=O;d=tube(p,sym(SK),2.2);d=su(d,ball(p,f(13.5,92.5,873.5),R(13,4.6,16),-.12),.010)                        # brow
    d=ss(d,ball(p,f(15,99.5,892.6),R(9,4.6,5.2)),.008);d=su(d,ball(p,f(14.8,99.4,878.4),R(8.6,6.1,8.4)),.0025)       # socket, eye
    d=su(d,ball(p,f(17.5,110,871),R(11,10,13)),.022);d=su(d,cap(p,f(0,95,889.5),f(0,113.5,893.4),.0040,.0064),.009);d=su(d,ball(p,f(0,115.6,894),R(4,3.4,3.8)),.006);d=su(d,ball(p,f(4.9,116.6,889.6),R(2.6,2.5,3.8)),.005)
    d=su(d,cap(p,f(0,124.6,891),f(7.5,126.2,887),.0044,.0022),.004);d=su(d,cap(p,f(0,129,890.4),f(6.5,128.4,887),.0052,.0028),.004);d=ss(d,cap(p,f(0,126.7,893.6),f(8,127,888.5),.0010,.0008),.0014);return su(d,ball(p,f(0,139,881),R(7,5.2,6.4)),.010)
def ear(p):
    e=ball(p,O(28.2,101.5,842),R(2.8,10.8,7),-.12,'x');e=su(e,ball(p,O(29.4,99.5,840.5),R(2.2,10.2,6.6),-.12,'x'),.002);return su(ss(e,ball(p,O(31.6,100.5,843.5),R(2.4,7,4.2),-.12,'x'),.002),ball(p,O(29.6,103,848),R(1.8,3,2)),.002)
HR=[[41.5,9,862,840],[44,17,875,829],[49,26,885,819],[57,33,891,812],[66,35.5,892.5,808.5],[76,36,892,807],[86,35.5,886,807],[96,33.5,870,809],[108,32,858,811],[125,31,852,811],[145,28,846,812]]
def hair(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);x,y,z=px(p);o=np.abs(p[0])/k;d=tube(a,sym(HR),2.15);lo=np.interp(z,[806,838,846,852,862,872,884,892],[150,150,92,91,90,84,74,70]);lo=np.where((z<838),150,lo)-np.where(z>870,(o/26)**2*-9,0);lo=np.where((z>870)&(o>22),np.maximum(lo,88),lo)
    d=np.maximum(d,(y-lo)*k*.75);n=np.sin(o*(.62+.5*np.clip((850-z)/40,0,1))+np.sin(z*.07)*1.4+y*.03);d=d+.0016*n+.0008*np.sin(o*2.7+z*.2)
    for q,r in((80,2.9),(87.5,2.6)):b=np.maximum(np.sqrt(np.maximum(np.abs(d),0)**2+((y-q-(z-830)*-.02+2.2*np.sin(z*.55))*k)**2)-r*k,(z-866)*k);d=su(d,b,.004)          # the braids that hold it back
    return su(d,ball(p,O(0,79,807),R(9,7,7)),.006)
def locks(p):
    d=None
    for P,r in(([(30,88,858),(33.5,108,857),(37,130,858),(39,150,862),(37,170,872),(39,186,884),(35,199,888)],(3,5.5,7,8,7.5,5,1)),([(31,92,850),(37,112,849),(43,134,848),(46,152,852),(44,172,864),(46,184,874)],(3,5.5,6.5,6.5,5,1)),([(30,86,862),(29.5,104,864),(28,122,864),(29,142,865),(31,160,872),(27,176,884),(28,190,889)],(1.5,3,4,5,5.5,3.8,.8)),([(33,100,836),(41,122,834),(49,138,834),(51,150,838),(47,165,846)],(4,4,3,2.6,1))):
        for a,b,ra,rb in zip(P,P[1:],r,r[1:]):e=cap(p,O(*a),O(*b),ra*k,rb*k);d=e if d is None else su(d,e,.011)
    x,y,z=px(p);o=np.abs(p[0]/k);return d+.0012*np.sin(o*1.5+z*.8+np.sin(y*.10)*1.8)+.0006*np.sin(o*3.4+z*2.1+np.sin(y*.13)*2)
def neck(p):return tube(p,sym([[110,18,858,824],[128,17.5,862,822],[145,17.5,861,820],[160,20,864,814],[176,28,868,808]]),2.05)
def head(p):
    d=su(face(p),ear(p),.004);d=su(d,neck(p),.010);d=np.minimum(d,locks(p));return np.minimum(d,hair(p))
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.44,-.01,-.26),(.44,1.64,.22),.0050,28000)
    if w=='kilt':m=build(kilt,(-.31,.46,-.20),(.31,1.10,.23),.0032,13000)
    if w=='plates':a=build(lambda p:plates(p),(.10,1.35,-.10),(.33,1.63,.18),.0027,6000,False);W=np.array([-1,1,1.]);m=join([a,(a[0]*W,a[1]*W,a[2][:,::-1])])
    if w=='head':m=build(head,(-.18,1.42,-.23),(.18,1.93,.14),.0019,26000)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/fr_{w}.npz',v=m[0],n=m[1],t=m[2])
