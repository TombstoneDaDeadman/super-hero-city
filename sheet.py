import sys
from PIL import Image
o,*f=sys.argv[1:];w,h=960,540
S=Image.new('RGB',(w*2,h*((len(f)+1)//2)))
for i,p in enumerate(f):S.paste(Image.open(p).convert('RGB').resize((w,h)),((i%2)*w,(i//2)*h))
S.save(o,quality=88)
