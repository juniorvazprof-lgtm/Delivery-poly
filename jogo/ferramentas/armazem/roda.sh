# grava a luz. 'mob' por ultimo: a reducao de malha muda a cada execucao e malhas.npz precisa ser a mesma que recebeu a luz
# roda na pasta de trabalho (ph, tx, oidnlib, out), com FER apontando para estes scripts
for p in "sondas 96" "mapa 64" "mob 80"; do blender -b -P $FER/monta.py -- $p 2>&1 | grep -a "assado\|rror"; done; echo fim
