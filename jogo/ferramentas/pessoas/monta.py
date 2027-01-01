# Veste cada um e guarda a cena fina (.blend). uso: blender -b -P monta.py -- <pasta dos corpos> <assets do ara3d-data> <saída.blend> <nome>
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from pecas import *;from materiais import novo
C,AS,OUT,nome=sys.argv[sys.argv.index('--')+1:][:4];limpa();TX=AS+'/textures/'
M={'pele':novo('pele',(0,0,0),.62,0,0,0,0,img=f'{C}/{nome}-pele.png',relevo=.0005),'olho':novo('olho',(0,0,0),.25,0,0,0,0,img=TX+'eyes_darkbrown.png'),
 'fita':novo('fita',(30,31,33),.9,900,.35,.3),'plastico':novo('plastico',(24,25,27),.5,0,.35,.25,.15),'borracha':novo('borracha',(18,18,19),.9,0,.2,.4),'metal':novo('metal',(150,150,150),.3,0,.2,.1),'polimero':novo('polimero',(30,31,32),.55,0,.5,.2),
 'visor':novo('visor',(74,82,88),.1,0,0,.25,.1),'lente':novo('lente',(16,18,20),.12,0,0,.12,.1),'couro':novo('couro',(26,25,25),.5,0,.4,.14,.15,relevo=.0009),'ouro':novo('ouro',(212,160,62),.25,0,0,0,.1),'preto':novo('preto',(34,35,38),.9,700,.35,.4,.3,seed=2)}
g=Gente(f'{C}/{nome}.npz',M);J=g.j;esc=np.load(f'{C}/{nome}-couro.npy')
def farda(cam,cal,gola=True,manga=True):
    c=g.calca(cal,J[13,1]+.125,.013,.022,.10,.10,presa=True,joelho=.008);s=g.camisa(cam,comprida=manga,manga=.95,folga=(.012,.018),cauda=.02,cresce=.085,rig=.12,nome='gandola',gola=.004)
    if gola:g.golinha(s,cam,.034,.006,1)
    bol=[]                                                                     # bolsos da coxa
    for a,b,L in((11,12,1),(14,15,-1)):d=J[a]-J[b];d/=np.linalg.norm(d);q=pesos(c);A=Perfil([co(c.data)[q[:,a]>.6]],J[b],.05,.34,eixo=d,frente=(L,0,-.1),ny=12,lisa=2,raio=.17);bol+=[moldada(A,chapa(redondo(.15,.17,.012),.016,.006),0,.17,.001,curva=1),moldada(A,chapa(redondo(.155,.05,.008),.006,.002),0,.245,.014,curva=1)];q=q
    o=g.mole('bolsoP',bol,cal);return s,c
def botas(mat='couro',alto=.0):
    g.calcado(mat,'bota');g.cano(mat,J[13,1]+.155+alto,.012);la=[]             # cano alto e cadarço
    for a,b in((12,13),(15,16)):
        c=J[b]+[0,.085,0];A=Perfil([co(g.P[-1].data)[abs(co(g.P[-1].data)[:,0]-J[b,0])<.09]],[J[b,0],0,J[b,2]-.01],J[13,1]-.02,J[13,1]+.15+alto,ny=8,raio=.12,lisa=1)
        for k in range(7):y=J[13,1]-.005+k*.021;la.append(tubo([A(s_,y+e,.003) for s_,e in((-.026,0),(-.013,.006),(0,.010),(.013,.004),(.026,0))],.0028,5))
    g.mole('cadarco',la,'fita')
if nome=='operador':
    M['f']=novo('farda',(44,46,50),.9,800,.4,.45,.3);M['k']=novo('colete',(29,30,32),.9,700,.45,.35,.25,seed=4);M['cap']=novo('capacete',(30,31,33),.6,0,.55,.3,.3,relevo=.0005);M['bala']=novo('balaclava',(22,23,25),.95,900,.25,.1)
    s,c=farda('f','f');botas();g.capuz('bala',.005);g.colete('k',s);g.cinto('k',(s,c));g.coldre('k',c);g.joelheira('k',c);g.capacete('cap',oculos=1)
elif nome=='choque':
    M['f']=novo('farda',(0,0,0),.9,800,.35,.45,.25,img=f'{C}/camu-urbana.png',esc=3.);M['k']=novo('colete',(40,43,48),.9,700,.45,.4,.25,seed=4);M['cap']=novo('capacete',(46,49,54),.6,0,.55,.35,.3,relevo=.0005);M['bala']=novo('balaclava',(24,25,27),.95,900,.25,.1)
    s,c=farda('f','f');botas();g.capuz('bala',.005);g.colete('k',s,w=.31,h=.36,virilha=1,ombro=1);g.cinto('k',(s,c));g.coldre('k',c);g.joelheira('k',c);g.capacete('cap',viseira=1)
elif nome=='boina':
    M['f']=novo('farda',(40,42,46),.9,800,.45,.5,.3);M['k']=novo('colete',(27,28,30),.9,700,.45,.35,.25,seed=4);M['b']=novo('boina',(24,25,28),.95,0,.25,.0,.3,relevo=.0006)
    s,c=farda('f','f',manga=False);botas();g.colete('k',s,w=.29,h=.33);g.cinto('k',(s,c));g.coldre('k',c);g.boina('b')
elif nome=='batedor':
    M['f']=novo('farda',(0,0,0),.9,800,.3,.4,.2,img=f'{C}/camu-mata.png',esc=3.2);M['k']=novo('colete',(126,104,74),.9,700,.4,.35,.3,seed=4);M['fc']=novo('fitac',(112,94,68),.9,900,.3,.3);M['sh']=novo('lenco',(0,0,0),.95,0,.3,.1,.2,img=f'{C}/lenco.png',esc=9.);M['fita']=M['fc']
    s,c=farda('f','f');botas();g.capuz('sh',.011,dobra=.16,baixo=-.055,lisa=14,abre=(.058,.021));g.colete('k',s,w=.27,h=.31);g.cinto('k',(s,c));g.coldre('k',c);g.joelheira('k',c,'k');g.oculos(alto=True)
elif nome=='descamisado':
    M['f']=novo('bermuda',(42,54,84),.85,500,.3,.35,.25,listra=None);M['s']=novo('sola',(232,232,228),.8,0,.1,.5,.2);M['t']=novo('tira',(30,62,140),.6,0,.2,.3,.1);M['bolsa']=novo('bolsa',(28,28,30),.8,600,.4,.3)
    c=g.calca('f',J[12,1]-.035,.010,.040,.11,.06,cos=-.012,nome='bermuda');g.mole('cordao',[tubo([[.012,g.cin-.022,0],[.02,g.cin-.06,0],[.016,g.cin-.11,0]]+np.array([0,0,co(c.data)[abs(co(c.data)[:,1]-g.cin+.04)<.02][:,2].max()+.003]),.002,5),tubo([[-.012,g.cin-.022,0],[-.018,g.cin-.07,0],[-.022,g.cin-.12,0]]+np.array([0,0,co(c.data)[abs(co(c.data)[:,1]-g.cin+.04)<.02][:,2].max()+.003]),.002,5)],'s')
    g.chinelo('s','t');g.cabelo('pele',.004,esc);g.corrente('ouro',queda=.12,ping=1);g.faixa('preto',None,J[1,1]-.06,J[3,1]-.02,.028,(.05,J[1,1]+.06,(.17,.12,.045)))
elif nome=='capuz':
    M['f']=novo('bermuda',(30,31,34),.85,500,.3,.4,.3);M['c']=novo('camisa',(96,34,38),.85,600,.3,.2,.3);M['p']=novo('pano',(36,37,40),.95,900,.35,.1,.3);M['k']=novo('colete',(78,76,54),.9,700,.45,.4,.3,seed=4);M['t']=novo('tenis',(0,0,0),.7,0,.2,.25,.2,img=f'{C}/tenis-preto.png',sola=(196,194,188));M['m']=novo('meia',(176,176,172),.95,0,.1,.5);M['polimero']=novo('pente',(70,44,28),.45,0,.5,.2)
    c=g.calca('f',J[12,1]-.05,.010,.038,.11,.06,nome='bermuda');s=g.camisa('c',.80,(.012,.030),.075,.07,colide=(c,));g.golinha(s,'preto');g.cano('m',J[13,1]+.07,.004,'meia',.05);g.calcado('t','tenis');g.capuz('p',.010,dobra=.13,baixo=-.045,lisa=12)
    bandoleira=g.tronco(s);g.colete_rua(s,'k')
elif nome=='bone':
    M['f']=novo('bermuda',(58,60,64),.8,500,.3,.35,.25);M['c']=novo('camisa',(196,194,187),.85,600,.25,.25,.15,listra=[(J[2,1]+.02,J[2,1]+.075,(28,92,60)),(J[2,1]-.035,J[2,1]+.02,(214,172,46))]);M['g']=novo('golac',(28,92,60),.9,600,.2,.1);M['bolsa']=novo('bolsa',(52,40,32),.7,600,.4,.3);M['b']=novo('bone',(26,28,34),.9,800,.35,.15,.2);M['s']=novo('sola',(30,30,32),.8,0,.2,.5,.2);M['m']=novo('meia',(184,184,180),.95,0,.1,.4)
    c=g.calca('f',J[12,1]-.045,.010,.038,.11,.06,nome='bermuda');s=g.camisa('c',.85,(.012,.030),.085,.07,colide=(c,));g.golinha(s,'g');g.meiape('m');g.chinelo('s','s',.008);g.bone('b');g.corrente('ouro',s,queda=.10);g.faixa('preto',s,J[1,1]+.07,J[3,1]-.02,.03,(-.05,J[1,1]+.10,(.20,.14,.06)))
elif nome=='regata':
    M['f']=novo('calca',(60,74,98),.9,700,.6,.45,.3);M['c']=novo('regata',(184,180,172),.9,500,.2,.3,.25);M['t']=novo('tenis',(0,0,0),.7,0,.2,.25,.2,img=f'{C}/tenis-branco.png',sola=(200,198,192));M['h']=novo('cabelo',(20,16,15),.95,0,.35,0,.2);M['mo']=novo('mochila',(44,48,42),.9,700,.4,.35,.3)
    t=g.calcado('t','tenis');c=g.calca('f',J[13,1]+.05,.012,.022,.07,.2,cos=-.03,colide=(t,));s=g.camisa('c',cava=.018,folga=(.008,.026),cauda=.085,cresce=.05,colide=(c,),nome='regata',gola=.026);g.cabelo('h',.007,esc,cacho=95,topo=.020);g.corrente('metal',s,queda=.13);g.mochila(s,'mo')
for o in g.P:o['peca']=1
bpy.ops.wm.save_as_mainfile(filepath=OUT);print('PRONTO',nome,len(g.P),sum(len(o.data.polygons) for o in g.P))
