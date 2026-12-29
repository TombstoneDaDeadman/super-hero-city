# Gungnir: blade, guard and collar are taken from the back view of Odin's sheet, where nothing lies in front of them; the shaft from the front view.
import cv2,numpy as np,base64
from common import up,fill
im=cv2.imread('design-odin.png').astype(np.uint8);K=7
# the spear leans a little on the sheet: its middle is 772.4 at the tip (y 78) and 769.5 at y 348
y,x=np.mgrid[0:276*K,0:56*K].astype(np.float32);Y=y/K+74;X=x/K-28;a=cv2.remap(im,(772.4-(Y-78)*.01074+X).astype(np.float32),Y.astype(np.float32),cv2.INTER_CUBIC)
# outside the outline there is only sky: carry the spear's own colours outwards
yy=lambda v:(v-74)*K;m=np.zeros(a.shape[:2],np.uint8);O=[(80,.6),(134,8.6),(180,12.5),(221.5,15.6),(230,11),(241,8.6),(250,12),(264,21.5),(269,18.5),(262.5,13),(267,8),(272.5,6),(349,6)]
cv2.fillPoly(m,[np.array([[28*K+w*K,yy(v)]for v,w in O]+[[28*K-w*K,yy(v)]for v,w in O[::-1]],np.int32)],255);a=fill(a,m,2)
a=cv2.bilateralFilter(a,9,26,5);a=cv2.addWeighted(a,1.6,cv2.GaussianBlur(a,(0,0),4),-.6,0)
s=cv2.remap(im,*[q.astype(np.float32)for q in np.meshgrid(np.linspace(72.6,82.4,12*K),np.linspace(346,520,174*K))],cv2.INTER_CUBIC);s=cv2.bilateralFilter(s,9,26,5);s=cv2.addWeighted(s,1.5,cv2.GaussianBlur(s,(0,0),4),-.5,0)
H=max(a.shape[0],s.shape[0]);s=cv2.copyMakeBorder(s,0,H-s.shape[0],0,0,cv2.BORDER_REFLECT);at=np.hstack([a,s]);cv2.imwrite('g_atlas.jpg',at,[1,88])
js='// Built by herobake/paint_spear.py from the design sheet. Do not edit by hand.\nexport const pic="'+base64.b64encode(open('g_atlas.jpg','rb').read()).decode()+'";\nexport const size=['+f'{at.shape[1]},{at.shape[0]}];\n';open('../site/js/spear-data.js','w').write(js);print(at.shape,len(js)//1024,'KB')
