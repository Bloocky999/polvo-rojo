#!/bin/bash
# prueba.sh escena ancho alto muestras
B=/home/claude/work/bl/bin/python; $B $1.py /tmp/$1 $2 $3 $4 2>&1 | grep -E "^(escena|sol|luces)|Error|line"; $B revela.py $1 /tmp/$1 /tmp/$1
