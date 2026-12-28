blender -b -P monta.py -- mob 96 2>&1 | grep -a "assado\|rror"
blender -b -P monta.py -- sondas 128 2>&1 | grep -a "assado\|rror"
blender -b -P monta.py -- mapa 110 2>&1 | grep -a "assado\|rror"
