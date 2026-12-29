# 'mob' por ultimo: a reducao de malha muda a cada execucao e malhas.npz precisa ser a mesma que recebeu a luz
blender -b -P monta.py -- sondas 96 2>&1 | grep -a "assado\|rror\|sondas"
blender -b -P monta.py -- mapa 64 2>&1 | grep -a "assado\|rror"
blender -b -P monta.py -- mob 80 2>&1 | grep -a "assado\|rror"
