# uso: previa.sh sondas mapa mob (amostras). 'mob' por ultimo: malhas.npz precisa ser a que recebeu a luz
(blender -b -t 1 -P monta.py -- sondas $1 > l_s 2>&1 & blender -b -t 3 -P monta.py -- mapa $2 > l_m 2>&1; wait)
blender -b -P monta.py -- mob $3 > l_b 2>&1; echo feito > pronto
