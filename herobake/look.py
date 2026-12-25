# quick clay render for checking the sculpt: orthographic, z-buffered points per triangle with cv2
import numpy as np,cv2,sys
m=np.load('/tmp/ref/mesh.npz')
def shot(yaw,box,px):
    x0,y0,x1,y1=box;W=int((x1-x0)*px);H=int((y1-y0)*px);img=np.full((H,W,3),110,np.uint8);T=[]
    for k,c in(('b',(70,70,190)),('h',(90,120,170)),('r',(40,40,40))):
        v,n,t=m[k+'v'],m[k+'n'],m[k+'t'];s,co=np.sin(yaw),np.cos(yaw);f=lambda a:np.stack([-(a[:,0]*co-a[:,2]*s),a[:,1],-(a[:,0]*s+a[:,2]*co)],1);w=f(v);nn=f(n);tn=nn[t].mean(1);l=np.clip(tn@np.array([-.45,.6,.66]),0,1)*.75+.25;ok=tn[:,2]>-.15
        for a,z,q,o in zip(w[t][:,:,:2],w[t][:,:,2].mean(1),l,ok):o and T.append((z,a,[int(e*q) for e in c]))
    T.sort(key=lambda a:a[0])
    for z,a,c in T:cv2.fillConvexPoly(img,np.round(np.stack([(a[:,0]-x0)*px,(y1-a[:,1])*px],1)*8).astype(np.int32),c,cv2.LINE_8,3)
    return img
b=(-.5,-.02,.5,1.98);o=[shot(0,b,480),shot(-np.pi/2,(-.35,-.02,.35,1.98),480),shot(np.pi,b,480),shot(-.6,b,480)]
cv2.imwrite('/tmp/ref/clay.png',np.hstack(o));f=(-.16,1.5,.16,1.98);cv2.imwrite('/tmp/ref/clayface.png',np.hstack([shot(0,f,1500),shot(-np.pi/2,f,1500),shot(-.6,f,1500)]))
