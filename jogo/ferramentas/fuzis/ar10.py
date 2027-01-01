# AR-10 curto, 7,62: a caixa do M16 alargada e com o poço maior, guarda-mão quadrado com trilhos, mira de ponto
from malha import *
import m16,m4
from m16 import AL,ACO,PL,ORIGENS
MIRA=67.;ZA,ZB=m16.a(553,0)[0],m16.a(846,0)[0];F=1.27;DZ=(ZB-ZA)*(1-F)
def w(x,y,z):return x*1.1,y*1.07,z if z>ZB else ZB+(z-ZB)*F if z>ZA else z+DZ
def pente():                                                          # 20 cartuchos de 7,62, reto
    p0,p1=w(0,0,ZA)[2]+2.5,ZB-3;q=lambda t,y,k:((p0+(p1-p0)*t-.085*(-y-40),y-k*t),)
    S=[(q(0,-40,-8)[0],q(1,-40,-8)[0],12.2,9),(q(0,-88,-10)[0],q(1,-88,-10)[0],12.5,9),(q(0,-170,-10)[0],q(1,-170,-10)[0],12.5,9)]
    loft(S,no='magazine',mat='pente',seg=24)
    for a,b in((.10,.16),(.30,.36),(.52,.58),(.84,.89)):loft(frac(S[1:],a,b,1.,8),no='magazine',mat='pente',seg=8)
    loft([((S[2][0][0]-2,S[2][0][1]+5),(S[2][1][0]+2,S[2][1][1]+5),14,9),((S[2][0][0]-2.6,S[2][0][1]-5),(S[2][1][0]+1.4,S[2][1][1]-5),14,9)],no='magazine',mat=PL,seg=24);cartucho(p0+6,-31,66,6,'magazine',.4)
def faz():
    m16.caixa(False);m16.moveis();deforma(w);z0=w(0,0,m16.a(112,0)[0])[2]
    # punho e coronha sem alargar
    m16.punho();o=PARTES['corpo'][-1]
    for v in o.data.vertices:v.co.y-=DZ/1000;v.co.z-=.003
    m4.coronha(DZ,34);pente()
    ext([(z0+1,8),(z0+4,26),(-33,26),(-33,8)],21,mat=AL,b=1);trilho(z0+4,-33,25,34.5)
    # guarda-mão
    a,b=-22,222;torno([(-31,24),(-29,26.5),(-23,26.5),(-21,24)],mat=ACO,seg=18)
    loft([((a,20.5),(a,-20.5),20.5,6),((b,20.5),(b,-20.5),20.5,6)],mat=AL,seg=20)
    for an,h in((0,34.5),(math.pi,30),(math.pi/2,29),(-math.pi/2,29)):trilho(a,b,20,h,21,an)
    for an in(math.pi/2,-math.pi/2,math.pi):                         # capas de borracha nos trilhos
        vira(ext([(20,26),(22,33.5),(148,33.5),(150,26)],24,mat='borracha',b=1.4),an)
    for s in(45,135,225,315):
        for z in(165,185,205):vira(tubo((0,23,z),(0,26.2,z),4,mat='furo',seg=8),math.radians(s))
    # cano, bloco de gás e quebra-chamas
    torno([(b-4,9.6),(352,9.6),(353,9)],seg=16);torno([(b+3,13),(b+4,14),(b+24,14),(b+25,13)],seg=14);fh=torno([(352,11),(360,11),(361,9.6),(365,9.6),(366,11.6),(398,11.6),(400,10.8)],seg=18);corta(fh,[((-5,5),(-5,5),(369,420))]+[((-1.5,1.5),(0,16),(372,393),math.radians(t)) for t in(0,72,144,-72,-144)])
    # miras de ferro rebatidas e mira de ponto (o vidro e o ponto entram no jogo)
    for z in(z0+16,b-24):ext([(z-15,34),(z-13,41,2),(z+12,41,2),(z+17,34)],18,mat=AL,b=1);tubo((-11,38,z+10),(11,38,z+10),3,mat=ACO,seg=8)
    zc=-112;oco(zc-22,zc+22,16.2,13.2,y=MIRA,seg=24);ext([(zc-17,34),(zc-15,54),(zc+15,54),(zc+17,34)],15,mat=AL,b=1.2)
    for s in(1,-1):ext([(zc-16,33),(zc-16,42),(zc+16,42),(zc+16,33)],5,mat=AL,x=s*12,b=.8)
    tubo((0,MIRA+15,zc+3),(0,MIRA+21,zc+3),6,mat=AL,seg=12,chanfro=.8);tubo((-15,MIRA,zc+3),(-24,MIRA,zc+3),7.5,mat=AL,seg=14,chanfro=.9);tubo((-15,39,zc),(-20,39,zc),4.5,mat=ACO,seg=8)
    for z in(168,196):loft([((z,35.2),(z,-31),30,3.4),((z+18,35.4),(z+18,-31.2),30.2,3.4)],no='fita',mat='isolante',seg=22)
    R={k:w(*v) for k,v in ORIGENS.items()};R['magazine']=(0,-50,(w(0,0,ZA)[2]+ZB)/2);R['fita']=(0,0,190);return junta(R)
