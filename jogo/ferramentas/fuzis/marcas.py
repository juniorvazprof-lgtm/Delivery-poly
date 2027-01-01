# gravações no metal (lado esquerdo): números inventados, sem marca de fabricante. vermelho = gravado, verde = gravado e pintado
import sys
from PIL import Image,ImageDraw,ImageFont
D=sys.argv[1];W,H=2400,960;F=lambda t:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',t)
def px(z,y):return ((-z+50)/300*W,H-(y+90)/120*H)      # z, y em mm
def faz(n,T):
    i=Image.new('RGB',(W,H));d=ImageDraw.Draw(i)
    for z,y,t,tam,c in T:d.text(px(z,y),t,font=F(tam),fill=(0,255,0) if c else (255,0,0),anchor='mm')
    i.save(f'{D}/marcas-{n}.png')
faz('m16',[(-88,-40,'CAL 5,56 MM',30,0),(-88,-47,'Nº 0482917',34,0),(-88,-54,'PROVA DE CAMPO',20,0),(-168,-28,'SEMI',17,1),(-196,-33,'TRAVA',17,1),(-176,-51,'AUTO',17,1)])
faz('m4',[(-88,-40,'CAL 5,56 MM',30,0),(-88,-47,'Nº 1170356',34,0),(-168,-28,'SEMI',17,1),(-196,-33,'TRAVA',17,1),(-176,-51,'AUTO',17,1)])
faz('ar10',[(-88,-42,'CAL 7,62 MM',32,0),(-88,-50,'Nº 30641',34,0),(-190,-30,'SEMI',17,1),(-218,-35,'TRAVA',17,1)])
faz('fal',[(-120,2,'CAL 7,62 MM   Nº 208914',26,0),(-60,-36,'F. AUT. LEVE',22,0),(-153,-22,'S',20,1),(-153,-41,'R',20,1)])
faz('pistola9',[(48,2,'9 MM',13,0),(25,2,'K73518',13,0)])
faz('ak47',[(-52,15,'КБ 5821',40,0),(-52,8,'1958',30,0),(-176,-24,'5821',26,0)])
