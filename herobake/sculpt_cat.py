# Sculpt one of Freya's two great cats: a lynx-like forest cat, forward is -z, metres. It is drawn as golden light, so only its shape is kept.
import numpy as np,base64
from sculpt import ball,cap,su
from sculpt_vigilante import build
from scipy.ndimage import gaussian_filter1d
P=lambda *a:np.array(a,np.float64);A=lambda p,*a:np.array(a,np.float64).reshape((3,)+(1,)*(p.ndim-1))
def body(p):
    p=np.stack([p[0],np.where(p[1]<.48,p[1]*1.25,p[1]+.12),p[2]])                                                    # short strong legs
    b=lambda c,r:ball(p,c,r);C=lambda a,b_,r,s:cap(p,P(*a),P(*b_),r,s)
    d=ball(p,P(0,.80,-.30),P(.185,.235,.28));d=su(d,ball(p,P(0,.80,.05),P(.160,.185,.34)),.08);d=su(d,ball(p,P(0,.82,.38),P(.165,.205,.25)),.08);d=su(d,C((0,.93,-.46),(0,1.07,-.62),.150,.135),.07)          # chest, belly, rump, neck
    d=su(d,ball(p,P(0,.90,-.47),P(.135,.17,.12)),.06);d=su(d,C((0,.99,-.18),(0,.99,.40),.035,.045),.09)
    # shoulders and forelegs
    d=su(d,ball(p,P(.115,.78,-.36),P(.060,.17,.105)),.04);d=su(d,C((.125,.70,-.37),(.120,.42,-.33),.084,.066),.035);d=su(d,C((.120,.42,-.33),(.118,.11,-.38),.064,.052),.02);d=su(d,ball(p,P(.118,.045,-.425),P(.072,.050,.105)),.025)
    for x in(.092,.118,.144):d=su(d,ball(p,P(x,.030,-.500+abs(x-.118)*.7),P(.024,.034,.036)),.010)
    # haunches and hind legs with a high hock
    d=su(d,ball(p,P(.110,.74,.42),P(.072,.19,.155)),.045);d=su(d,C((.125,.62,.40),(.122,.44,.36),.105,.070),.035);d=su(d,C((.122,.45,.36),(.118,.30,.555),.068,.048),.025);d=su(d,C((.118,.30,.555),(.118,.09,.47),.047,.046),.018);d=su(d,ball(p,P(.118,.045,.42),P(.068,.050,.105)),.022)
    for x in(.094,.118,.142):d=su(d,ball(p,P(x,.030,.348+abs(x-.118)*.7),P(.024,.034,.036)),.010)
    # head
    h0=P(0,1.10,-.66).reshape((3,)+(1,)*(p.ndim-1));p0=p;p=(p-h0)/1.32+h0
    h=ball(p,P(0,1.13,-.70),P(.112,.108,.120));h=su(h,ball(p,P(0,1.090,-.800),P(.060,.052,.070)),.035);h=su(h,ball(p,P(.030,1.082,-.835),P(.030,.026,.030)),.012);h=su(h,ball(p,P(0,1.052,-.800),P(.040,.024,.052)),.012);h=su(h,C((0,1.150,-.790),(0,1.112,-.862),.026,.017),.020)
    h=su(h,ball(p,P(.055,1.158,-.775),P(.030,.015,.022)),.014);h=su(h,ball(p,P(.095,1.075,-.690),P(.050,.075,.040)),.03)                                # brow, whisker ruff
    e=C((.066,1.205,-.675),(.092,1.330,-.660),.046,.010);e=np.maximum(e,-ball(p,P(.076,1.245,-.712),P(.026,.056,.030)));h=su(h,e,.012);h=su(h,C((.092,1.325,-.660),(.100,1.405,-.650),.0085,.0045),.006)          # tufted ears
    h=-su(-h,ball(p,P(.047,1.142,-.803),P(.018,.011,.018)),.006)
    p=p0;d=su(d,h*1.32,.05)
    x,y,z=p;d=d+.0045*np.sin(z*46+np.sin(y*21)*1.5+np.abs(x)*30)*np.clip((z+.62)*6,0,1)*np.clip((y-.5)*4,0,1)*.6                              # fur in tufts
    q=[(0,.88,.56),(0,.86,.74),(0,.74,.92),(0,.64,1.10),(0,.66,1.28),(0,.76,1.42)];r=[.062,.062,.070,.078,.076,.036]
    for i in range(5):d=su(d,cap(p,P(*q[i]),P(*q[i+1]),r[i],r[i+1]),.025)
    return d
v,n,t=build(body,(-.27,-.02,-1.1),(.27,1.55,1.52),.009,8000);print(v.shape,t.shape)
x,y,z=v.T;S=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1))
leg=S(.64,.46,y)*S(.01,.05,np.abs(x))*(z<.75);k=np.where((z>.60)&(y>.40),3,np.where((y<.7)&(leg>0),np.where(z<0,1,2),0)).astype(np.float32)
k=np.where((z>.62),3,k);w=np.where(k==3,S(.56,1.42,z),leg)
q=lambda a,s:base64.b64encode(np.round(a*s).astype('<i2').tobytes()).decode()
js='// Built by herobake/sculpt_cat.py. Do not edit by hand.\nexport default{p:"'+q(v,16000)+'",n:"'+q(n,32000)+'",k:"'+q(np.stack([k,w*1000],1),1)+'",i:"'+base64.b64encode(t.astype('<u2').tobytes()).decode()+'"};\n';open('../site/js/cat-data.js','w').write(js);print(len(js)//1024,'KB')
import cv2
def view(R):
    a=v@R.T;m=n@R.T;im=np.zeros((420,640),np.float32);Z=np.full(im.shape,-9.)
    for f in t[np.argsort(a[t].mean(1)[:,2])]:
        c=a[f];s=np.clip(m[f].mean(0)@np.array([.4,.6,.7]),0.05,1);cv2.fillPoly(im,[np.int32(np.stack([c[:,0]*220+300,400-c[:,1]*220],1))],float(s))
    return im
c=np.array;cv2.imwrite('/tmp/t2.png',255.*np.hstack([view(c([[0,0,1],[0,1,0],[-1,0,0]])*[1,1,1.]),view(c([[-1,0,0],[0,1,0],[0,0,-1.]])),view(c([[-.7,0,.7],[0,1,0],[-.7,0,-.7]]))]))
