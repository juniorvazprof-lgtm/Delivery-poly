from planta import PEND
# nome: (triangulos alvo, textura no atlas). So junto das paredes e em cima das cargas: o caminho e o do projeto
T={'hanging_industrial_lamp':(420,128),'barrel_03':(420,256),'Barrel_01':(420,256),'cardboard_box_01':(200,256),'power_box_01':(500,128),'utility_box_01':(420,256),'hand_truck':(700,256),'old_tyre':(300,256),'cement_bag':(160,256),'metal_tool_chest':(700,256),'portable_generator':(1100,256),'ladder_sectioned_01':(800,128),'wooden_crate_02':(420,256),'propane_tank':(420,256),'tool_cart':(1000,256)}
B1='barrel_03';B2='Barrel_01';CD='cardboard_box_01';PN='old_tyre';CM='cement_bag';CR='wooden_crate_02'
P=[('hanging_industrial_lamp',x,z,0,y+.45,1.5,None) for x,y,z in PEND]
def dois(n,X,Y,g,y=0,e=1.,c=None):                                             # coordenada da planta; repete girado 180 graus
    P.append((n,X-36,Y-30,g,y,e,c));P.append((n,36-X,30-Y,g+180,y,e,c))
dois(B1,12.75,10.75,0,0,1,'metal');dois(B2,13.45,10.7,40,0,1,'metal');dois(B1,12.7,11.5,80,0,1,'metal');dois(B2,30.05,10.75,10,0,1,'metal');dois(B1,41.95,10.75,0,0,1,'metal')
dois('metal_tool_chest',36.1,10.5,0,.19,1.1,'metal');dois('utility_box_01',33.2,10.55,0,0,1.2,'metal');dois('power_box_01',34.4,10.3,0,1.5,1.3,None);dois('power_box_01',16.5,10.3,0,1.5,1.3,None);dois('tool_cart',18.2,10.7,0,0,1,'metal');dois('ladder_sectioned_01',38.4,10.45,0,0,1.5,None)
dois('portable_generator',12.8,37.2,90,0,1.1,'metal');dois('hand_truck',12.7,39.,90,0,1,None);dois('propane_tank',12.55,21.2,0,0,1,None);dois('propane_tank',12.55,21.65,0,0,1,None);dois(CM,12.75,22.9,90,0,1.15,None);dois(CM,12.75,22.9,84,.2,1.15,None);dois(CM,12.72,22.92,93,.4,1.15,None)
dois(CD,31.9,10.6,10,.2,1.1,None);dois(CD,31.4,10.55,-8,.2,1.1,None);dois(CD,31.7,10.6,25,.56,1.1,None)
# em cima dos caixotes e fora, rentes aos muros
dois(CD,21.,29.7,12,1.18+.18,1.1,None);dois(CD,36.7,24.6,-20,1.18+.18,1.1,None);dois(CR,7.9,12.7,70,1.25,1.,None)
dois(B1,.6,8.4,0,0,1,'metal');dois(B2,.6,9.1,20,0,1,'metal');dois(B1,1.25,8.5,60,0,1,'metal');dois(PN,.65,47.4,0,.10,1.25,None);dois(PN,.65,47.4,40,.28,1.25,None);dois(PN,.68,47.38,80,.46,1.25,None);dois(B2,.55,18.4,0,0,1,'metal');dois(CR,.6,42.,0,0,1.1,'madeira');dois(CR,.62,42.,8,.48,1.1,'madeira')
dois(B1,33.4,58.9+.5,0,0,1,'metal');dois(B2,34.05,59.45,0,0,1,'metal')
