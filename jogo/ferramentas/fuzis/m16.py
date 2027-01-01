# M16A2: medidas tiradas de foto de perfil (1006 mm de ponta a ponta). Cada parte é uma função: o M4 e o AR-10 aproveitam a caixa, o punho e as peças móveis
from malha import *
K=1.3014
g=lambda px,py:((px-666.5)*K,(335-py)*K)
a=lambda u,v,*r:(*g(470+u/5,275+v/5),*r)          # parte central da foto
f=lambda u,v,*r:(*g(770+u/5,275+v/5),*r)          # frente da foto
AL,ACO,PL,AP='aluminio','aco','polimero','pente'
MIRA=64.
def transporte():                              # alça de transporte com a mira
    ext([a(176,258),a(203,150),a(236,138),a(236,92),a(300,74),a(345,66),a(800,98,10),a(848,140,9),a(852,258)],13.5,mat=AL,b=1.2,furos=[[a(352,202,4),a(404,114,4),a(798,126,7),a(832,152,6),a(832,192,5),a(806,217,4),a(372,219,3)]])
    for s in(1,-1):ext([a(226,142),a(226,92),a(262,46,3),a(330,46,3),a(346,80),a(330,142)],3,mat=AL,x=s*9.6,b=.6)
    ext([a(226,150),a(226,112),a(334,112),a(334,150)],17,mat=AL)
    for k in range(3):tubo((0,a(0,188-k*12)[1],a(278,0)[0]),(0,a(0,180-k*12)[1],a(278,0)[0]),11.2,mat=ACO,seg=18,chanfro=.6)
    z=a(280,0)[0];tubo((-11,a(0,97)[1],z),(-19,a(0,97)[1],z),7.6,mat=ACO,seg=14,chanfro=.9)
    # alça de mira: disco com furo
    aro=torno([(z-1,6.2),(z+1,6.2)],mat=ACO,y=MIRA,seg=18);fu=torno([(z-3,3.9),(z+3,3.9)],no='_',y=MIRA,seg=16);PARTES.pop('_')
    m=aro.modifiers.new('b','BOOLEAN');m.object=fu;m.solver='EXACT';bpy.context.view_layer.objects.active=aro;bpy.ops.object.modifier_apply(modifier='b');bpy.data.objects.remove(fu)
    ext([(z-3,MIRA-6),(z+3,MIRA-6),(z+4,a(0,114)[1]),(z-4,a(0,114)[1])],11,mat=ACO)
def caixa(alca=True):
    # caixa de cima
    up=loft([(a(u,246),a(u,352),14.5,3.4) for u in(106,862)],mat=AL,seg=24)
    corta(up,[((-30,-4),(a(0,337)[1],a(0,264)[1]),(a(503,0)[0],a(803,0)[0]))])
    torno([(a(74,0)[0],15),(a(106,0)[0],15)],mat=AL,y=a(0,305)[1],seg=18)
    if alca:transporte()
    # auxiliar de fechamento e defletor, lado direito
    tubo((-15,a(0,300)[1],a(112,0)[0]),(-10,a(0,296)[1],a(372,0)[0]),8.6,4.5,mat=AL,seg=12);tubo((-15.6,a(0,300)[1],a(98,0)[0]),(-15.4,a(0,300)[1],a(128,0)[0]),7.4,mat=ACO,seg=12,chanfro=.8)
    ext([a(405,262),a(428,236),a(492,236),a(500,262),a(500,312),a(470,318),a(408,300)],11,mat=AL,x=-17.5,b=2.4)
    # caixa de baixo
    ext([a(100,347),a(103,440),a(150,458,6),a(192,512),a(556,512),a(556,500),a(560,420),a(862,404),a(862,347)],22.5,mat=AL,b=.9)
    poco=ext([a(542,404),a(553,606),a(816,563),a(812,430),a(846,404)],28,mat=AL,b=1.3)
    for s in(1,-1):ext([a(502,384),a(842,384,2),a(842,404,2),a(502,404)],2.4,mat=AL,x=s*13.4,b=.7)
    ext([a(498,404),a(588,404),a(588,520),a(574,520),a(566,496,4),a(498,496)],3,mat=AL,x=-12.4,b=.7,furos=[[a(512,424),a(512,484),a(552,484),a(552,424)]])
    tubo((-10,a(0,446)[1],a(531,0)[0]),(-14.6,a(0,446)[1],a(531,0)[0]),4.6,mat=ACO,seg=12,chanfro=.6)
    fita([a(330,512),a(338,622),a(420,626),a(520,626),a(544,612),a(552,520)],3.4,12,mat=AL)
    for u,v,r in((205,402,4.4),(832,392,4.2),(394,463,2),(478,433,2)):tubo((-12.6 if u<830 else -15.4,a(0,v)[1],a(u,0)[0]),(12.6 if u<830 else 15.4,a(0,v)[1],a(u,0)[0]),r,mat=ACO,seg=10,chanfro=.5)
    # retém do ferrolho, lado esquerdo
    ext([a(486,352),a(530,346),a(532,388),a(516,420),a(496,420),a(500,388)],3,no='retem',mat=ACO,x=13.2)
    # seletor
    tubo((-12.3,a(0,443)[1],a(285,0)[0]),(-11,a(0,443)[1],a(285,0)[0]),4.2,mat=ACO,seg=12)
    tubo((11,a(0,443)[1],a(285,0)[0]),(14.6,a(0,443)[1],a(285,0)[0]),5.2,no='seletor',mat=ACO,seg=12,chanfro=.5);ext([a(272,432),a(278,420),a(360,432),a(366,443),a(360,456),a(278,466)],3,no='seletor',mat=ACO,x=14)
    # gatilho
    ext([a(384,490),a(432,490),a(428,520),a(412,545),a(405,575),a(412,612),a(398,610),a(386,578),a(388,535)],6.4,no='gatilho',mat=ACO,b=1.3)
def punho():
    loft([(a(188,508),a(322,508),13.5,4),(a(182,545),a(320,560),14,3),(a(146,600),a(312,604),15,2.7),(a(118,640),a(268,640),15.4,2.6),(a(88,686),a(262,690),15.4,2.6),(a(74,706),a(287,712),15.2,2.4),(a(58,728),a(240,738),15.4,2.6),(a(14,792),a(182,800),16,2.8),(a(0,826),a(174,842),16.8,3),(a(4,846),a(190,880),16.8,3.2)],mat=PL,seg=18)
def coronha():
    c=lambda x,t,b,w,e=3.:(g(x,t),g(x+(-2 if x<300 else 0),b),w,e)
    loft([c(492,332,366,13.5,2.6),c(470,331,374,15),c(420,331,390,16.5),c(340,331.4,414,18),c(292,332,426.5,19)],mat=PL,seg=20);loft([c(292,331.6,427,19.6,3.6),c(284,332,427,19.6,3.6),c(281,334,425,18.6,3.6)],mat='borracha',seg=20)
def frente():
    # anel e guarda-mão com as nervuras
    yh=-2.;torno([(a(860,0)[0],19),(a(866,0)[0],25.5),(a(918,0)[0],27),(a(924,0)[0],26)],mat=AL,y=yh,seg=20)
    z0,z1=a(930,0)[0],f(556,0)[0];n=22;pr=[(z0,27)]
    for i in range(n):
        q=lambda t:z0+3+(z1-z0-6)*(i+t)/n;r=30.6-4.2*i/n;pr+=[(q(.04),r),(q(.62),r),(q(.70),r-1.5),(q(.96),r-1.5)]
    pr.append((z1,25));torno(pr,mat=PL,y=yh,seg=20)
    torno([(z1,25.4),(z1+5,25.4),(z1+7,19)],mat=ACO,y=yh,seg=20)
    # cano e quebra-chamas
    torno([(z1-4,9.2),(f(770,0)[0],9.2),(f(774,0)[0],8.2),(f(1226,0)[0],8.2)],seg=16);qz=f(1228,0)[0];torno([(qz,9.4),(qz+5,9.4),(qz+6,8),(qz+8,8),(qz+9,10),(qz+12,10),(qz+13,8.4),(qz+15,8.4)],seg=16)
    qc=torno([(qz+14,10),(qz+16,10.8),(f(1402,0)[0],10.8),(f(1410,0)[0],10.2)],seg=20);corta(qc,[((-4.6,4.6),(-4.6,4.6),(qz+18,f(1430,0)[0]))]+[((-1.3,1.3),(0,16),(qz+19,f(1385,0)[0]),math.radians(t)) for t in(0,60,120,-60,-120)])
    # massa de mira
    mm=ext([f(588,262),f(600,204),f(684,92),f(694,44,4),f(748,44,4),f(750,110),f(766,262)],14,b=.9,furos=[[f(620,226),f(690,124),f(712,120),f(736,226)]]);corta(mm,[((-4.4,4.4),(f(0,92)[1],90),(f(660,0)[0],f(760,0)[0]))])
    tubo((0,f(0,100)[1],f(722,0)[0]),(0,MIRA-5,f(722,0)[0]),2,seg=8);tubo((0,MIRA-6,f(722,0)[0]),(0,MIRA,f(722,0)[0]),1.05,.95,seg=8)
    for u0,u1 in((588,636),(726,768)):torno([(f(u0,0)[0],11.6),(f(u0+4,0)[0],12.6),(f(u1-4,0)[0],12.6),(f(u1,0)[0],11.6)],seg=16)
    ext([f(590,262),f(766,262),f(766,232),f(592,232)],11);ext([f(736,330),f(770,330),f(774,350),f(800,350),f(796,384),f(764,378),f(760,394),f(738,392)],9)
def moveis():
    # ferrolho, tampa e alavanca
    torno([(a(450,0)[0],11.6),(a(640,0)[0],11.6),(a(648,0)[0],10.4),(a(800,0)[0],10.4)],no='ferrolho',mat='cromado',y=a(0,300)[1],seg=18);tubo((-9,a(0,300)[1],a(700,0)[0]),(-11.4,a(0,300)[1],a(700,0)[0]),3,no='ferrolho',mat=ACO,seg=8)
    yt=a(0,338)[1];tp=ext([a(503,337),a(503,266),a(803,266),a(803,337)],1.6,no='tampa',mat=ACO,x=-15.2,b=.35);ext([a(626,318),a(626,284),a(678,284),a(678,318)],2.4,no='tampa',mat=ACO,x=-16)
    tubo((-15,yt,a(500,0)[0]),(-15,yt,a(812,0)[0]),1.5,mat=ACO,seg=8)
    ext([a(132,252),a(132,212,3),a(158,200,3),a(178,206),a(178,252)],40,no='alavanca',mat=AL,b=1.6);ext([a(150,256),a(150,236),a(420,246),a(420,256)],12,no='alavanca',mat=AL);ext([a(138,250),a(132,206),a(176,206),a(200,228),a(200,250)],8,no='alavanca',mat=ACO,x=17)
def pente():                                   # 30 cartuchos
    S=[(a(553,440),a(800,404),10.6,9),(a(554,606),a(800,566),10.8,9),(a(564,716),a(806,686),11,9),(a(590,856),a(830,820),11,9),(a(628,1000),a(866,944),11,9)]
    loft(S,no='magazine',mat=AP,seg=24);P=S[1:]
    for t0,t1 in((.10,.17),(.42,.46),(.70,.75),(.80,.85)):loft(frac(P,t0,t1,.9),no='magazine',mat=AP,seg=8)
    loft([(a(626,994),a(868,936),12.2,9),(a(632,1020),a(874,962),12.2,9)],no='magazine',mat=AP,seg=24);cartucho(a(575,0)[0],a(0,408)[1],56,4.8,'magazine')
YT=a(0,338)[1]
ORIGENS={'gatilho':(0,*a(410,470)[::-1]),'magazine':(0,*a(680,500)[::-1]),'tampa':(-15,YT,a(650,0)[0]),'seletor':(13,*a(285,443)[::-1]),'retem':(13,*a(514,384)[::-1]),'ferrolho':(0,*a(560,300)[::-1]),'alavanca':(0,*a(160,232)[::-1])}
def faz():caixa();punho();coronha();frente();moveis();pente();return junta(ORIGENS)
