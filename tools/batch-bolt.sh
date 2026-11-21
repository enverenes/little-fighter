#!/bin/bash
# Generate Bolt's core animation set on PixelLab, one template per game state.
# Each call costs 1 generation (east direction only). Continues past failures;
# anything that fails can be re-pulled later with `pixellab.mjs pull`.
cd "$(dirname "$0")/.." || exit 1
CHAR=2a850de0-9a5e-452c-8974-84b03b4a5b68
NAME=bolt

run() {
  echo "=== $1 <- $2"
  node tools/pixellab.mjs animate "$CHAR" "$NAME" "$1" "$2" east || echo "!!! $1 failed"
}

run walk     walking-6-frames
run punch2   cross-punch
run runatk   roundhouse-kick
run jump     jumping-1
run jumpatk  flying-kick
run special  fireball
run uppercut surprise-uppercut
run dashatk  hurricane-kick
run hurt     taking-punch
run fall     falling-back-death
run getup    getting-up
run defend   "v3:blocking guard stance, both arms raised in front of the face, standing still, slight breathing"

echo "=== batch done"
node tools/pixellab.mjs balance
