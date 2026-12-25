# Cut the pictures of Thor's hammer out of its design sheet, and pack them into one module.
import cv2,numpy as np,base64
from common import fill,up
im=cv2.imread('design-hammer.png');H,W=im.shape[:2]
def pm(q):m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array(q,np.int32)],255);return m
def tile(q,b,k,er=1):x0,x1,y0,y1=b;return up(fill(im,pm(q),er)[y0:y1,x0:x1],k,8)
F=tile([(60,160),(92,130),(308,130),(342,160),(342,266),(306,294),(96,294),(60,267)],(54,346,124,300),5)           # the face with the runes
S=tile([(779,152),(797,131),(912,131),(930,150),(930,270),(908,294),(802,294),(779,270)],(772,936,124,300),5)       # the striking end
q=np.float32([(1041,294),(1255,294),(1262,398),(1032,398)]);T=cv2.warpPerspective(im,cv2.getPerspectiveTransform(q,np.float32([(0,0),(1080,0),(1080,740),(0,740)])),(1080,740),flags=cv2.INTER_CUBIC)   # the top, straightened
g=T.copy();g[:,320:800]=cv2.resize(T[:,:320][:,::-1],(480,740));e=np.abs(np.arange(1080)-800)/50.;g=np.where((e<1)[None,:,None],cv2.GaussianBlur(g,(31,1),0),g)   # stone where the round plate was
A=cv2.resize(up(im[308:388,1104:1190],5,8),(500,500))                                                                        # the round plate on top
G1=tile([(174,297),(228,297),(226,318),(221,322),(221,534),(227,540),(226,572),(216,580),(186,580),(174,572),(174,540),(180,534),(180,322),(176,318)],(170,232,296,584),5,2)
G2=tile([(827,297),(881,297),(880,318),(875,322),(875,534),(879,540),(879,572),(870,580),(842,580),(828,572),(829,540),(833,534),(833,322),(829,318)],(823,885,296,584),5,2)
hh=1440;pad=lambda a:cv2.copyMakeBorder(a,0,hh-a.shape[0],0,0,cv2.BORDER_REPLICATE);L=np.vstack([F,cv2.copyMakeBorder(cv2.resize(g,(810,560)),0,0,0,650,cv2.BORDER_REPLICATE)]);L[880:1380,860:1360]=A
at=np.hstack([pad(L),pad(S),G1,G2]);print('atlas',at.shape,F.shape,S.shape,G1.shape);cv2.imwrite('h_atlas.jpg',at,[1,90]);js='// Built by herobake/paint_hammer.py from the design sheet. Do not edit by hand.\nexport const pic="'+base64.b64encode(open('h_atlas.jpg','rb').read()).decode()+'";\nexport const size=['+f'{at.shape[1]},{at.shape[0]}];\n';open('../site/js/hammer-data.js','w').write(js);print(len(js)//1024,'KB')
