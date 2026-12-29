import cv2,glob,numpy as np,sys
f=sorted(sum((glob.glob(x) for x in sys.argv[2:]),[]));w=int(480);I=[]
for x in f:
    a=cv2.resize(cv2.imread(x),(w,270),interpolation=cv2.INTER_AREA);cv2.putText(a,x.split('/')[-1][:-4],(6,16),0,.45,(255,255,255),1);I.append(a)
I+=[I[0]*0]*(-len(I)%4);cv2.imwrite(sys.argv[1],np.vstack([np.hstack(I[i:i+4]) for i in range(0,len(I),4)]))
