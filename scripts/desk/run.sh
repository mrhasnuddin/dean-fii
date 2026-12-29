#!/bin/sh
# Collects a fresh export (lab/desk-export.html) and bakes both layouts side by side (about 3 GB of GPU memory).
# Arguments go to render.py; with --layout, only that one. Then run encode.sh.
R=.img2threejs/renders; D=.cache/desk; mkdir -p "$D"
for l in wide tall; do [ -f "$R/desk-$l.png" ] && mv "$R/desk-$l.png" "$D/desk-$l.glb"; done
for s in front back; do [ -f "$R/desk-badge-$s.png" ] && mv "$R/desk-badge-$s.png" "$D/plate-badge-$s.png"; done
[ -f "$R/desk-scene.png" ] && mv "$R/desk-scene.png" "$D/desk-scene.json"
bake() {
  "${BLENDER:-/e/Blender/blender.exe}" -b --factory-startup --python-exit-code 1 -P scripts/desk/render.py -- "$@" 2>&1 |
    grep -E "RENDERED|MISSING|Error:|Traceback|File \"|line [0-9]"
}
case " $* " in
  *" --layout "*) bake "$@" ;;
  *) bake --layout wide "$@" & bake --layout tall "$@" & wait ;;
esac
