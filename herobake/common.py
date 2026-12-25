# picture tools shared by the paint scripts
import cv2,numpy as np
def fill(img,m,er=2):
    """carry the hero's own colours outwards past his outline, so nothing of the backdrop shows on the sculpt"""
    m=cv2.erode(m,np.ones((3,3),np.uint8),iterations=er);from scipy.ndimage import distance_transform_edt as E
    i=E(m==0,return_distances=False,return_indices=True);o=img[i[0],i[1]];b=cv2.GaussianBlur(o,(0,0),2.2);return np.where((m>0)[...,None],o,b)
def up(a,k,it=14):
    """enlarge, then sharpen edges without halos (shock filter)"""
    a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).astype(np.float32);a=cv2.bilateralFilter(a,5,14,2.2)
    for _ in range(it):
        g=cv2.GaussianBlur(a,(0,0),1.6).mean(2);gx=cv2.Sobel(g,5,1,0)/8;gy=cv2.Sobel(g,5,0,1)/8;xx=cv2.Sobel(gx,5,1,0)/8;yy=cv2.Sobel(gy,5,0,1)/8;xy=cv2.Sobel(gx,5,0,1)/8
        eta=gx*gx*xx+2*gx*gy*xy+gy*gy*yy;s=np.sign(eta)*np.clip(np.sqrt(gx*gx+gy*gy)/3,0,1);di=cv2.dilate(a,np.ones((3,3)));er=cv2.erode(a,np.ones((3,3)));s=s[...,None];a=a+.32*(np.maximum(-s,0)*(di-a)-np.maximum(s,0)*(a-er))
    return np.clip(a,0,255).astype(np.uint8)
