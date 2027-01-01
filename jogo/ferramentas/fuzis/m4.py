# AR-15 curto (M4 de cano curto): frente e coronha medidas em foto de perfil; caixa, punho, carregador e peças móveis vêm do M16
from malha import *
import m16
from m16 import AL,ACO,PL,ORIGENS
g=lambda px,py,*r:((px-650)*.611-31.4,(163-py)*.611,*r);Z=lambda px:g(px,0)[0];Y=lambda py:g(0,py)[1]
MIRA=m16.MIRA
def coronha(dz=0,puxa=0):                                            # retrátil; puxa: quanto está aberta a mais
    q=lambda px,py,*r:(g(px,py)[0]+dz-puxa,Y(py),*r);z=lambda px:q(px,0)[0];c=Y(159.5)
    torno([(Z(296)-puxa+dz,14),(Z(330)+dz,14)],mat=ACO,y=c,seg=16);torno([(Z(308)+dz,14),(Z(309)+dz,16.4),(Z(324)+dz,16.4),(Z(326)+dz,15)],mat=ACO,y=c,seg=12)
    torno([(z(60),15.4),(z(64),16.4),(z(286),16.4),(z(288),17.4),(z(297),17.4),(z(298),16)],mat=PL,y=c,seg=18)
    ext([q(46,296),q(40,130),q(48,119,3),q(100,119,3),q(108,135),q(108,182),q(294,182),q(294,204),q(238,204),q(106,256)],13,mat=PL,b=1.6,furos=[[q(50,125,2),q(50,132,2),q(97,132,2),q(97,125,2)],[q(50,206,3),q(50,214,3),q(95,214,3),q(95,206,3)]])
    ext([q(108,282),q(118,287),q(170,247),q(236,246),q(238,212),q(196,206),q(160,214),q(108,256)],17,mat=PL,b=1.4);tubo((0,Y(200),z(194)),(0,Y(261),z(194)),5.2,mat=ACO,seg=10,chanfro=.8)
    ext([q(30,298,3),q(22,282,3),q(27,130),q(36,118,3),q(50,119),q(52,294)],33,mat='borracha',b=2)
def frente():
    yc=Y(155);torno([(-33,15),(Z(657),15)],mat=ACO,seg=16);torno([(Z(656),20),(Z(658),28),(Z(672),28),(Z(688),23)],mat=AL,y=yc,seg=20)
    P=[(Z(690),25)];n=11
    for i in range(n):q=lambda t:Z(692)+(Z(950)-Z(692))*(i+t)/n;P+=[(q(.06),26.2),(q(.66),26.2),(q(.76),24.6),(q(.94),24.6)]
    torno(P+[(Z(952),22)],mat=PL,y=yc-1,seg=20)
    for an,y0,y1 in((0,24,34.5),(math.pi,20,30.5),(math.pi/2,23,29),(-math.pi/2,23,29)):trilho(Z(690),Z(955),y0,y1,21,an)
    torno([(Z(954),21),(Z(962),21),(Z(966),16)],mat=ACO,y=yc,seg=18)
    torno([(Z(950),8.6),(Z(1060),8.6)],seg=14)
    fh=torno([(Z(1058),9.2),(Z(1066),9.2),(Z(1068),8),(Z(1072),8),(Z(1074),10.6),(Z(1086),10.6),(Z(1088),9.4),(Z(1092),9.4),(Z(1094),10.7),(Z(1148),10.7),(Z(1152),9.8)],seg=18);corta(fh,[((-4.6,4.6),(-4.6,4.6),(Z(1100),Z(1170)))]+[((-1.3,1.3),(0,16),(Z(1106),Z(1140)),math.radians(t)) for t in(0,60,120,-60,-120)])
    # massa de mira triangular
    mm=ext([g(960,150),g(966,136),g(1004,70),g(1012,54,3),g(1038,58,3),g(1043,70),g(1046,150)],13,b=.9,furos=[[g(984,132),g(1008,88),g(1018,82),g(1031,82),g(1032,132)]]);corta(mm,[((-4.2,4.2),(Y(80),90),(Z(1014),Z(1036)))])
    tubo((0,Y(84),Z(1025)),(0,MIRA-5,Z(1025)),2,seg=8);tubo((0,MIRA-6,Z(1025)),(0,MIRA,Z(1025)),1.05,.95,seg=8)
    for a,b in((964,984),(1024,1046)):torno([(Z(a),11.4),(Z(a)+1.6,12.4),(Z(b)-1.6,12.4),(Z(b),11.4)],seg=16)
    ext([g(966,148),g(1046,148),g(1046,136),g(966,136)],11);ext([g(1028,176),g(1046,176),g(1060,186),g(1060,196),g(1044,203),g(1028,203)],9);tubo((0,Y(176),Z(974)),(0,Y(198),Z(974)),4,seg=8)
def faz():
    m16.caixa();m16.punho();coronha();frente();m16.moveis();m16.pente()
    # a alça é de tirar: trilho por baixo e dois parafusos do lado esquerdo
    trilho(m16.a(190,0)[0],m16.a(856,0)[0],24.5,31.5)
    for u in(330,760):tubo((6,35.5,m16.a(u,0)[0]),(15.5,35.5,m16.a(u,0)[0]),6.6,mat=ACO,seg=12,chanfro=.8)
    # fita isolante: só na mão do bandido
    for a,b in((704,744),(890,930)):loft([((Z(a),35.4),(Z(a),-31.4),30.,2.9),((Z(b),35.6),(Z(b),-31.6),30.2,2.9)],no='fita',mat='isolante',seg=22)
    return junta({**ORIGENS,'fita':(0,0,Z(820))})
