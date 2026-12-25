import sys;from PIL import Image
d=sys.argv[1].split(',');n=sys.argv[2].split(',');W=int(sys.argv[3]) if len(sys.argv)>3 else 1000;H=W*9//16
f=[f'shots/{a}/{x}.jpg' for x in n for a in d];s=Image.new('RGB',(W*2,H*((len(f)+1)//2)))
for i,x in enumerate(f): s.paste(Image.open(x).resize((W,H)),((i%2)*W,i//2*H))
s.save('/tmp/s.jpg',quality=88)
