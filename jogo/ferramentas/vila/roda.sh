cd /tmp/claude-0/s/173199271649/scratchpad/vila
blender -b -P monta.py -- mob 80 2>&1 | grep -a "assado\|rror"
blender -b -P monta.py -- sondas 96 2>&1 | grep -a "assado\|rror"
blender -b -P monta.py -- mapa 64 2>&1 | grep -a "assado\|rror"
echo fim
