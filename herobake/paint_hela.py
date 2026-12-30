# Hela's face, from Triune's throne picture (realm-reference/niflheim/hela-on-the-throne.png, cut out as design-hela-throne.png), laid on the bones of sculpt_hela.py:
# 62 by 88 pixels of the sheet (x -31..31, y 62..150), ten points to a pixel; what the hair covers there is filled with skin.
import cv2,numpy as np
a=cv2.imread('design-hela-throne.png').astype(np.float32)          # 115 x 140 of the picture; eyes at y 487/7, mouth 678/7
S=10;W,H=62*S,88*S;gx,gy=np.meshgrid((np.arange(W)+.5)/S-31,(np.arange(H)+.5)/S+62)
sy=np.interp(gy,[62,78,84,95,117,127.5,142,150],np.array([250,360,430,487,612,678,800,850])/7);sx=388/7+gx*np.interp(gy,[62,95,127,150],[7.2,7.6,7.6,7.6])/7
im=cv2.remap(a,sx.astype(np.float32),sy.astype(np.float32),cv2.INTER_CUBIC)
# the face: an oval, cut by the hair on both sides
o=lambda y:np.interp(y,[72,78,82,88,95,105,118,130,137,140],[.01,9,14.5,19.5,22,22.4,19.6,14,7.5,.01]);m=((np.abs(gx)<o(gy))&(gy>73)&(gy<139)).astype(np.float32)
g=im.max(2)-im.min(2);m=cv2.GaussianBlur(m,(0,0),S*.5);skin=np.array([158,163,190],np.float32)*.93
lum=cv2.GaussianBlur(im,(0,0),S*7).mean(2,keepdims=True);im=im*np.clip(150/np.maximum(lum,60),.8,1.35)**.55
out=im*m[...,None]+skin*(1-m[...,None]);d=cv2.GaussianBlur(out,(0,0),1.6);out=np.clip(out+(out-d)*.9,0,255);cv2.imwrite('hl_face.jpg',out,[1,90]);print(out.shape)
