#!/bin/bash
# montar.sh <quadros> <pasta_fontes> <python com bpy/numpy> <saida.mp4>
set -e; cd "$(dirname "$0")"; F=$1; T=$(mktemp -d)
node overlay.js "$F" "$T/o" "$2"; "$3" audio.py "$T/a.wav"
ffmpeg -v error -y -framerate 24 -i "$F/%04d.png" -framerate 24 -i "$T/o/%04d.png" -i "$T/a.wav" \
 -filter_complex "[0]scale=1920:1080:flags=lanczos,unsharp=5:5:0.5,noise=alls=4:allf=t[a];[a][1]overlay,format=yuv420p[v]" \
 -map "[v]" -map 2 -c:v libx264 -crf 17 -preset slow -c:a aac -b:a 192k -movflags +faststart -t 5 "$4"
