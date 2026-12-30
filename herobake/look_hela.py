# quick clay render of Hela's pieces: python3 look_hela.py out.png [seat]
import numpy as np,cv2,sys
C=dict(body=(120,110,110),skirt=(110,70,50),drape=(90,60,45),head=(130,130,150),locks=(215,215,215),seat=(110,70,50));N=['seat'] if 'seat' in sys.argv else ['body','skirt','drape','head','locks'];M={n:np.load(f'/tmp/ref/he_{n}.npz') for n in N}
def shot(yaw,box,px):
    x0,y0,x1,y1=box;W=int((x1-x0)*px);H=int((y1-y0)*px);img=np.full((H,W,3),70,np.uint8);T=[]
    for n,m in M.items():
        v,nn,t=m['v'],m['n'],m['t'];s,co=np.sin(yaw),np.cos(yaw);f=lambda a:np.stack([-(a[:,0]*co-a[:,2]*s),a[:,1],-(a[:,0]*s+a[:,2]*co)],1);w=f(v);q=f(nn);tn=q[t].mean(1);l=np.clip(tn@np.array([-.45,.6,.66]),0,1)*.8+.2
        for a,z,e,b in zip(w[t][:,:,:2],w[t][:,:,2].mean(1),l,tn[:,2]):
            if b>-.2:T.append((z,a,[int(e*g) for g in C[n]]))
    T.sort(key=lambda a:a[0])
    for z,a,c in T:cv2.fillConvexPoly(img,np.round(np.stack([(a[:,0]-x0)*px,(y1-a[:,1])*px],1)*8).astype(np.int32),c,cv2.LINE_8,3)
    return img
if 'seat' in sys.argv:b=(-.8,.3,.8,1.3);o=[shot(a,b,480) for a in(0,-.7,-1.57)]
else:
    b=(-.5,-.02,.5,1.98);o=[shot(a,b,420) for a in(0,-.6,-1.57,3.14)];f=(-.24,1.36,.24,1.98);o=[np.hstack(o),np.hstack([cv2.resize(shot(a,f,1100),(560,840)) for a in(0,-.6,-1.57)])];h=840;o=[o[0],o[1]]
cv2.imwrite(sys.argv[1],np.hstack(o))
