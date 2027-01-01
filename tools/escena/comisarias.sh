#!/bin/bash
# Las tres salas a tamaño final: comisarias.sh carpeta
for u in swat gsg9 geo; do /home/claude/work/bl/bin/python comisaria.py $u $1/c_$u 1920 1080 64 2>&1 | grep -E "Error|hecha|line"; done; echo FIN
