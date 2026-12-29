import sys
from PIL import Image
N=sys.argv[2:];im=Image.new('RGB',(1680,340*((len(N)+2)//3)))
for i,n in enumerate(N):
    a=Image.open(f'out/r_{n}.png').convert('RGB');a.thumbnail((558,338));im.paste(a,(i%3*560,i//3*340))
im.save(sys.argv[1])
