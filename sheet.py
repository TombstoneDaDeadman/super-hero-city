import sys;from PIL import Image,ImageDraw
d=sys.argv[1];n=sys.argv[2].split(',');C=int(sys.argv[3]) if len(sys.argv)>3 else 3;W=int(sys.argv[4]) if len(sys.argv)>4 else 660;H=W*9//16
s=Image.new('RGB',(W*C,H*((len(n)+C-1)//C)));g=ImageDraw.Draw(s)
for i,x in enumerate(n):
    s.paste(Image.open(f'{d}/{x}.jpg').resize((W,H)),((i%C)*W,i//C*H));g.text(((i%C)*W+6,i//C*H+4),x,fill='yellow')
s.save('/tmp/s.jpg',quality=88)
