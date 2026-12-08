#!/bin/sh
# Render an SVG to a transparent PNG at a given width with headless Chrome.
# usage: brand/render.sh in.svg out.png WIDTH
set -e
SVG=$(cd "$(dirname "$1")" && pwd)/$(basename "$1")
read VW VH <<DIM
$(sed -n 's/.*viewBox="[^ ]* [^ ]* \([0-9.]*\) \([0-9.]*\)".*/\1 \2/p' "$SVG" | head -1)
DIM
W=$3; H=$(python3 -c "import math;print(math.ceil($W*$VH/$VW))")
TMP=$(mktemp -d); HTML=$TMP/r.html
printf '<html><body style="margin:0;background:transparent"><img src="file://%s" style="display:block;width:%spx;height:%spx"></body></html>' "$SVG" "$W" "$H" > "$HTML"
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless --disable-gpu --hide-scrollbars \
  --default-background-color=00000000 --force-device-scale-factor=1 --allow-file-access-from-files \
  --window-size="$W,$H" --screenshot="$2" "file://$HTML" >/dev/null 2>&1
rm -rf "$TMP"; echo "$2 ${W}x${H}"
