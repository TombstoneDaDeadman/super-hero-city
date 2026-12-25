# Sculpt an Ut-Gar from the measurements of his design sheet (design-utgar.png). Numbers are plain pixels of the sheet:
# front view x (axis 181), side view x (840 is z=0), height y (728 is the floor). Same skeleton as the heroes.
import numpy as np,sys
import sculpt as s
import sculpt_vigilante as g
from sculpt_vigilante import R,build,k,poly
from sculpt import ball,cap,su,ss
AX,ZZ,FL=181,840,728
V=lambda x,y,q:((AX-x)*k,(FL-y)*k,(ZZ-q)*k)
O=lambda o,y,q:(o*k,(FL-y)*k,(ZZ-q)*k)
def tube(p,rows,n=2.):return g.tube(p,[[y,cx-2,hw,f+8,b+8] for y,cx,hw,f,b in rows],n)
sym=lambda rows:[[y,AX,w,f,b] for y,w,f,b in rows]
def px(p):return AX-p[0]/k,FL-p[1]/k,ZZ-p[2]/k
def chain(p,P,r,e=.004):
    d=None
    for a,b,ra,rb in zip(P,P[1:],r,r[1:]):c=cap(p,a,b,ra*k,rb*k);d=c if d is None else su(d,c,e)
    return d
def spike(p,a,b,r):return cap(p,a,b,r*k,.4*k)
J=dict(sh=V(94,196,822),el=V(72,293,818),wr=V(54,372,842),hip=V(138,385,838),kn=V(126,532,842),an=V(121,668,821),hd=V(181,158,842))
# ---- trunk ----
TOR=[[150,24,872,806],[168,34,872,795],[182,54,877,784],[196,70,884,777],[214,75,892,774],[236,75,897,774],[256,71,896,778],[272,65,894,783],[290,60,894,787],[308,59,896,790],[325,61,897,789],[350,65,897,787],[380,66,890,790],[400,56,878,802]]
def torso(p):
    x,y,z=px(p);d=tube(p,sym(TOR),2.35)
    d=su(d,ball(p,O(35,229,882),R(36,25,20),-.12),.018);d=ss(d,cap(p,O(0,206,902),O(0,300,903),2.6*k,3.2*k),.012)                      # chest, the groove down the middle
    for yy,w in((274,17),(291,16.5),(308,15)):d=su(d,ball(p,O(15,yy,886),R(w,9.6,11)),.010)                                             # stomach
    for i in range(4):d=su(d,ball(p,O(50-1.5*i,262+i*13,874-i*2),R(9,5.4,15),.5),.010)                                                     # ribs and flanks
    d=su(d,ball(p,O(46,205,790),R(30,32,16)),.02);d=su(d,ball(p,O(49,246,790),R(20,42,13),.12),.02);d=ss(d,cap(p,O(0,180,771),O(0,320,781),4*k,5*k),.016)   # back
    d=su(d,cap(p,O(0,150,838),O(38,178,820),25*k,20*k),.03);d=su(d,cap(p,O(6,196,893),O(58,186,866),4*k,4*k),.012)
    return d
def straps(p):
    """crossed belts, breast piece and ring, the waist belt and the great buckle"""
    x,y,z=px(p);t=tube(p,sym(TOR),2.35);t=su(t,ball(p,O(35,229,882),R(36,25,20),-.12),.018);ax=np.abs(p[0])/k;f=z>842
    l=np.where(f,np.abs((y-262)-(ax-14)*.62),np.abs((y-243)-np.abs(ax-10)*np.where(y>243,.68,-.98)*np.where(y>243,1,1)))
    l=np.where(f,l,np.minimum(np.abs((y-250)-(ax-6)*.70),np.abs((236-y)-(ax-6)*1.02)));d=np.maximum(np.abs(t-.005)-.0045,(l-6.5)*k*.8);d=np.maximum(d,np.where(f,(9-ax)*k,-1));d=np.maximum(d,(np.where(f,250,176)-y)*k)
    br=np.maximum(np.maximum(np.abs(t-.008)-.008,poly(AX-ax,y,[(181,214),(172,208),(163,206),(150,210),(156,219),(168,222),(173,240),(181,246),(190,240),(190,214)])*k),(850-z)*k);d=np.minimum(d,br)
    for c,q in((O(0,252,904),0),(O(0,243,768),0)):r=np.sqrt((np.sqrt((p[0]-c[0])**2+(p[1]-c[1])**2)-13.5*k)**2+(p[2]-c[2])**2)-2.7*k;d=np.minimum(d,r)
    w=tube(p,sym([[308,63,898,787],[322,65,900,785],[352,69,902,783],[366,70,901,783]]),2.45);b=np.maximum(w-.006,np.maximum(320-y,y-352)*k);b=su(b,np.maximum(w-.0105,np.minimum(np.abs(y-322),np.abs(y-350))*k-.004),.002)
    rag=np.maximum(np.abs(w-.004)-.006,np.maximum(310+3*np.sin(np.arctan2(p[0],p[2])*31)-y,y-322)*k);b=np.minimum(b,rag);d=np.minimum(d,b)
    h=poly(AX-ax,y,[(181,304),(145,331),(151,368),(181,389),(200,368),(200,320)]);fc=(z-(912-ax*.20-np.abs(y-346)*.05));bk=np.maximum(np.maximum(h,fc),893-ax*.2-z)*k
    rim=np.maximum(np.maximum(np.abs(h+2.2)-2.6,np.abs(fc)-2.6),-99)*k;return np.minimum(d,np.minimum(bk,rim))
# ---- arms ----
def arm(p):
    d=tube(p,[[172,98,14,848,800],[190,93,25,862,786],[210,90,26.5,863,783],[232,86.5,24.5,856,782],[252,82,23.5,851,783],[272,77,24.5,850,784],[290,71.5,22,847,787],[306,68,22,848,792],[326,66,21,851,796],[346,61,17.5,853,806],[362,56,14.5,855,822],[378,53,13,857,830],[390,53,13.5,860,832]],2.05)
    d=su(d,ball(p,V(90,207,824),R(24,31,37),.10),.012);d=su(d,ball(p,V(84,255,840),R(17,30,15),.22),.010);d=su(d,ball(p,V(76,256,797),R(17,32,16),.22),.010);d=su(d,ball(p,V(66,302,826),R(17,23,20),.2),.012);return d
def hand(p):
    d=ball(p,V(51,399,856),R(13,22,23),.10)
    for z0,l in((839,.92),(852,1.0),(865,1.0),(877,.88)):
        a=V(45,415,z0);b=V(40,415+20*l,z0+2);c=V(47,415+34*l,z0+3);t=V(69,415+45*l,z0+3);d=su(d,chain(p,[a,b,c],(6.6,5.9,5.0),.005),.007);d=su(d,ball(p,b,R(6.6,6.4,6.4)),.004);d=su(d,cap(p,c,t,5*k,.5*k),.004)
    d=su(d,chain(p,[V(60,388,868),V(73,403,880),V(79,418,883)],(8.5,7,5.6)),.010);return su(d,cap(p,V(79,418,883),V(77,436,880),5.4*k,.5*k),.004)
def gaunt(p):
    x,y,z=px(p);b=tube(p,[[300,68,23.5,850,791],[326,66,22.5,853,795],[346,62,20,855,804],[366,57,17,858,820],[380,54,16,860,828]],2.1)
    w=np.maximum(np.abs(b-.002)-.0045,np.maximum(324-y,y-374)*k)+.0016*np.sin((y+(x-60)*.3)*.62);st=np.maximum(np.abs(b-.007)-.004,(np.abs(y-332-(x-60)*.10)-5)*k);w=np.minimum(w,st)
    sh=b-.010-.010*np.clip(1-np.abs(z-(822+(y-330)*.42))/26,0,1)
    m=poly(z,y,[(793,304),(806,318),(810,276),(828,312),(836,290),(848,336),(866,372),(858,400),(832,394),(812,360),(800,340)]);pl=np.maximum(np.maximum(np.maximum(sh,-(sh+.013)),m*k*.9),(x-(62+(y-300)*-.06))*k)
    e=np.maximum(np.maximum(np.abs(sh)-.0045,(np.abs(m+2.)-2.2)*k),(x-60)*k);d=np.minimum(w,np.minimum(pl,e))
    for a,q,r in((V(43,318,806),V(35,276,808),7),(V(38,334,818),V(23,296,822),6.5),(V(37,350,829),V(20,322,838),6),(V(50,322,840),V(44,288,838),6)):d=su(d,spike(p,a,q,r),.004)
    return d
# ---- shoulder armour ----
def plates(p):
    x,y,z=px(p);C=V(103,210,822);o=None;t=z-822
    for r,ed,inn in(((51,47,60),193-10*np.clip(1-(t/46)**2,0,1),x-143),((47,41,55),203-10*np.clip(1-(t/44)**2,0,1)+(80-x)*.10,x-112),((47,36,48),211-10*np.clip(1-(t/40)**2,0,1),x-92)):
        e=ball(p,C,R(*r),.12);m=np.abs(e)-.006;ri=np.sqrt(np.maximum(np.abs(e)-.002,0)**2+((y-ed+1.5)*k)**2)-.0068;m=su(m,ri,.002);m=np.maximum(m,(y-ed-1.5)*k*.85);m=np.maximum(m,inn*k*.8);o=m if o is None else np.minimum(o,m)
    for a,b,r in((V(74,184,822),V(52,149,820),11),(V(66,194,832),V(46,182,836),9),(V(66,192,806),V(47,178,796),9),(V(84,172,838),V(77,154,842),7),(V(98,164,830),V(93,150,832),6),(V(92,170,786),V(84,146,772),9),(V(88,168,858),V(82,150,872),8),(V(100,176,880),V(98,162,893),6)):o=su(o,spike(p,a,b,r),.006)
    q=ball(p,V(127,196,881),R(15,15,8),.28,'y');u=np.sqrt((p[0]-V(127,196,0)[0])**2+(p[1]-V(127,196,0)[1])**2)/k;return np.minimum(o,su(q+.0018*np.cos(u*1.25),q+.004,.001))
# ---- legs, bare feet with claws ----
def leg(p):
    d=tube(p,[[372,142,32,885,800],[395,137,36,888,799],[420,133,36,889,801],[450,129.5,31,888,806],[480,128,28,884,811],[505,127,25,879,814],[530,127,23,873,812],[550,126.5,24.5,864,803],[575,125.5,28.5,858,793],[592,126.5,28.5,854,791],[612,124,23.5,850,796],[632,121.5,18.5,846,800],[652,120.5,17.5,844,801],[676,120.5,18,846,797],[700,121,18,846,793],[716,121,18,848,793]],2.05)
    d=su(d,ball(p,V(127,528,861),R(18,20,15)),.010);d=su(d,ball(p,V(112,470,868),R(17,38,17),-.06),.014);d=su(d,ball(p,V(143,488,866),R(14,28,17),.1),.014);d=su(d,ball(p,V(112,580,806),R(15,30,15)),.012);d=su(d,ball(p,V(140,583,808),R(14,28,14)),.012);return d
def foot(p):
    d=ball(p,V(121,706,814),R(19,21,21));d=su(d,cap(p,V(120,672,826),V(108,706,860),17*k,13*k),.022);d=su(d,ball(p,V(104,713,868),R(29,13,24),0),.02)
    for x0,x1,z0,l in((124,122,872,1.12),(110,107,874,1.),(98,92,870,.95),(87,79,864,.86),(78,68,855,.74)):
        a=V(x0,714,z0);b=V(x1,716,z0+13*l);c=V(x1-(120-x1)*.08,727.5,z0+29*l);r=8.2 if x0>120 else 6.6;d=su(d,chain(p,[a,b],(r,r*.92)),.008);d=su(d,ball(p,b,R(r*1.02,r,r*1.05)),.003);d=su(d,cap(p,b,c,r*.80*k,.5*k),.003)
    return np.maximum(d,(y_(p)-728)*k)
y_=lambda p:FL-p[1]/k
def body(p):
    d=su(torso(p),arm(p),.018);d=su(d,leg(p),.02);d=su(d,hand(p),.006);d=su(d,foot(p),.012);d=np.minimum(d,gaunt(p));return np.minimum(d,straps(p))
# ---- torn skirt with three plates on each hip ----
KI=[[350,66,898,786],[372,70,900,783],[400,78,903,780],[430,86,905,778],[460,92,905,776],[500,98,904,775],[560,106,903,773],[612,110,902,772]]
def saw(a,f,q=0):t=np.mod(a*f+q,1);return np.abs(t-.35)/np.where(t<.35,.35,.65)
def cloth(p):
    x,y,z=px(p);d=tube(p,sym(KI),2.3);an=np.arctan2(p[0],-(p[2]+.0));o=np.abs(p[0])/k;fr=z>858;j=13*saw(an,8.7)+10*saw(an,19.3,.4)+6*saw(an,37,.2)
    hf=np.interp(o,[0,8,20,30,38,41,60,66,72,90],[606,588,566,548,540,404,398,470,540,560]);hb=np.interp(o,[0,10,30,60,90,110],[606,580,560,548,556,560]);he=np.where(fr,hf,hb)-j
    d=d+.0045*np.sin(an*31+np.sin(y*.03)*1.5)*np.clip((y-385)/60,0,1)+.0022*np.sin(an*67)*np.clip((y-420)/60,0,1);m=np.maximum(np.abs(d+.004)-.0036,(y-he)*k*.7)
    b=np.maximum(np.abs(d-.002)-.0036,np.maximum(y-np.interp(o,[0,14,34,52,70],[500,470,452,420,380])+j*.7,z-842)*k*.7);m=np.minimum(m,b)                             # the short cloth behind
    a=np.maximum(np.abs(d-.003)-.0036,np.maximum(poly(x,y,[(147,362),(215,362),(208,410),(196,440),(190,476),(181,432),(172,476),(166,440),(154,410)]),868-z)*k*.8);return np.maximum(np.minimum(m,a),(352-y)*k)
def tasset(p):
    x,y,z=px(p);d=tube(p,sym(KI),2.3);o=np.abs(p[0])/k;c=z-832;out=None
    for i,(y0,y1,w) in enumerate(((350,396,44),(376,424,43),(402,455,40))):
        e=y1-np.abs(c)*.32;q=d-.013+.0035*i;m=np.maximum(np.abs(q)-.0045,np.maximum(np.maximum(y-e,y0-y),np.maximum(np.abs(c)-w,34-o))*k*.8);ri=np.maximum(np.abs(q-.002)-.0062,np.maximum(np.abs(np.maximum(y-e,np.abs(c)-w)+2)-2.3,np.maximum(34-o,y0-y))*k*.8);m=np.minimum(m,ri);out=m if out is None else np.minimum(out,m)
    return out
# ---- head ----
SK=[[76,8,866,836],[80,17,880,826],[90,21,888,820],[102,23.5,893,817],[114,24.5,894,816],[126,25,893,818],[138,24,891,824],[150,21,889,836],[160,16.5,889,848],[168,9,886,858]]
def face(p):
    d=tube(p,sym(SK),2.2);d=su(d,cap(p,O(3,120,897),O(21,111,884),5.4*k,5*k),.008);d=ss(d,ball(p,O(13.5,124.5,897),R(8.5,4.8,6)),.006);d=su(d,ball(p,O(13.3,124.5,886.5),R(7.5,5.6,6)),.002)     # brow, sockets, eyes
    d=su(d,ball(p,O(18,134,881),R(10,8,12),.3),.012);d=su(d,cap(p,O(0,117,893),O(0,132,901),3.4*k,4.6*k),.007);d=su(d,ball(p,O(5,134,898),R(4,3.4,4.4)),.004)                                       # cheek, broad nose
    for a,b in((O(2,111,895),O(9,106,893)),(O(3,105,894),O(13,99,890))):d=su(d,cap(p,a,b,2*k,1.6*k),.004)
    d=su(d,ball(p,O(0,140,892),R(13,5,7)),.007);d=ss(d,ball(p,O(0,150,898),R(11.8,8.4,17)),.004);d=su(d,cap(p,O(0,160,893),O(9.5,157,888),3*k,2.8*k),.004)                                            # lips drawn back, the mouth
    return d
def teeth(p):
    d=None
    for u,l,r in((1.8,4.2,1.7),(4.8,4.4,1.6),(8.3,12.5,2.2),(11,4,1.5)):
        z=896-u*u*.05;a=cap(p,O(u,141.5,z),O(u*.98,141.5+l,z+.6),r*k,.35*k);b=cap(p,O(u*.94,158,z-1.2),O(u*.94,158-l*.62,z-.4),r*k*.9,.35*k);a=np.minimum(a,b);d=a if d is None else np.minimum(d,a)
    return d
def ear(p):e=chain(p,[O(23,128,856),O(33,118,848),O(44,109,838)],(6.5,5,.5));return ss(e,chain(p,[O(27,127,862),O(35,118,853),O(42,111,844)],(3.4,2.6,.4)),.002)
HP=[(20,97,866),(32,84,866),(46,66,857),(62,54,842),(77,52,824),(88,62,807),(92,82,796),(91,104,797),(91,122,807),(86,135,822),(76,135,836),(66,124,846),(59,111,846),(49,103,838),(41,106,829),(37,117,824),(36,134,823)]
HRr=[17,17.5,18,16.5,15.5,15,14.5,13.5,12.5,11.3,10,8.6,7.6,6.4,5,3.2,.6]
def horn(p):
    P=np.array([O(*q) for q in HP]);n=len(P);t=np.linspace(0,n-1,64);from_=np.arange(n);C=np.stack([g.PC(from_,P[:,i])(t) for i in range(3)],1);r=g.PC(from_,HRr)(t);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]/k
    best=None;u=None
    for a,b,ra,rb,l0,l1 in zip(C,C[1:],r,r[1:],L,L[1:]):
        d=b-a;h=np.clip(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/(d@d),0,1);e=np.sqrt((p[0]-a[0]-h*d[0])**2+(p[1]-a[1]-h*d[1])**2+(p[2]-a[2]-h*d[2])**2)-(ra+(rb-ra)*h)*k;l=l0+(l1-l0)*h
        if best is None:best,u=e,l
        else:u=np.where(e<best,l,u);best=np.minimum(best,e)
    s_=np.clip((205-u)/40,0,1);rid=np.abs(np.mod(u/13.5,1)-.5)*2;d=best+k*(2.6*rid**1.6-1.2)*s_*np.clip(u/14,0,1)+k*.5*np.sin(u*1.9)*s_                     # the rings of a ram's horn
    for a,b,q in((O(38,74,874),O(34,55,878),5),(O(30,88,882),O(24,72,888),4.6)):d=su(d,cap(p,a,b,q*k,.4*k),.006)
    return d
def groove(p,a=1.):
    x,y,z=px(p);an=np.arctan2(p[0],-(p[2]-.02));return a*(.0022*np.sin(an*41+np.sin(y*.09)*2.2+y*.03)+.0013*np.sin(an*83+np.sin(y*.13+1)*2)+.0016*np.sin(y*.16+an*7))
def hair(p):
    a=p;x,y,z=px(p);o=np.abs(p[0])/k;d=tube(a,sym([[67,9,872,836],[72,18,882,824],[82,23,889,812],[95,26,889,803],[112,29,868,796],[132,35,856,783],[155,42,848,770],[178,45,836,762],[196,39,820,758],[212,22,798,754],[222,8,782,756]]),2.1)
    lo=np.interp(z,[850,862,874,884,892],[230,116,100,92,86])+np.where(z>862,-7*np.clip(1-o/9,0,1),0);d=np.maximum(d,(y-lo)*k*.7)
    for P,r in(([O(24,108,858),O(31,132,862),O(35,156,868),O(37,180,878),O(33,200,886),O(30,212,890)],(6,9,9.5,8,5,.6)),([O(26,112,850),O(39,136,854),O(47,152,856),O(56,166,852)],(6,8,7,.6)),([O(28,120,840),O(44,146,836),O(54,164,830)],(6,8,.6)),([O(24,126,866),O(28,150,872),O(26,172,884),O(25,186,888)],(5,6.5,5,.6)),([O(20,190,776),O(27,214,762),O(24,232,756)],(9,7,.6)),([O(4,196,770),O(9,222,756),O(6,240,750)],(9,7,.6)),([O(36,176,776),O(44,200,764),O(46,216,756)],(9,7,.6))):d=su(d,chain(p,P,r,.008),.008)
    return d+groove(p)
def beard(p):
    d=ball(p,O(0,166,886),R(13,9,8));d=su(d,cap(p,O(0,166,887),O(0,183,892),10*k,1*k),.006)
    for a,b,r in((O(7,164,887),O(8,178,891),6),(O(14,160,884),O(17,174,886),6),(O(20,140,878),O(29,150,878),7),(O(20,150,877),O(27,162,878),7),(O(21,132,874),O(33,138,870),6)):d=su(d,cap(p,a,b,r*k,.5*k),.005)
    x,y,z=px(p);return d+.0011*np.sin(p[0]/k*1.7+np.sin(y*.2))
def neck(p):return tube(p,sym([[140,20,868,822],[160,24,870,810],[180,28,876,800],[190,29,878,798]]),2.1)
def mouth(p):return ball(p,O(0,150,880),R(12,9,9))
def head(p):
    d=su(face(p),ear(p),.005);d=su(d,neck(p),.012);d=su(d,horn(p),.006);d=np.minimum(d,teeth(p));d=su(d,beard(p),.004);return su(d,hair(p),.002)
def join(L):
    n=np.cumsum([0]+[len(q[0]) for q in L]);return np.concatenate([q[0] for q in L]).astype(np.float32),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+o for q,o in zip(L,n)])
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.46,-.01,-.30),(.46,1.62,.24),.0050,46000)
    if w=='kilt':m=join([build(cloth,(-.36,.28,-.22),(.36,1.06,.24),.0042,14000),build(tasset,(-.32,.70,-.20),(.32,1.06,.24),.0036,9000)])
    if w=='plates':
        a=build(plates,(.08,1.38,-.17),(.40,1.62,.22),.0034,9000,False);W=np.array([-1,1,1.]);m=join([a,(a[0]*W,a[1]*W,a[2][:,::-1])])
    if w=='head':m=build(head,(-.42,1.32,-.20),(.42,1.90,.27),.0029,44000)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/u_{w}.npz',v=m[0],n=m[1],t=m[2])
