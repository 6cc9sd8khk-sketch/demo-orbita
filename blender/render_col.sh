#!/bin/bash
# финальные рендеры карточек коллекции (Cycles, ~2 мин на кадр на 2 ядрах)
cd "$(dirname "$0")"
for c in "obsidian steel black" "adriatic steel bracelet" "olive bronze cognac" "opal rose cognac"; do
  set -- $c
  FMT=WEBP ENVROT=230 blender -b -P watch.py -- render r-$1 $1 $2 $3 card 1000 64 2>&1 | grep -E "RENDER OK|Traceback|Error:"
  cp out/r-$1.webp ../img/
done
echo ALL DONE
