#!/bin/bash
# Generate Blaze's core animation set on PixelLab (1 generation each, east only).
cd "$(dirname "$0")/.." || exit 1
CHAR=540e5c6d-38f3-438e-8390-9763d9e31239
NAME=blaze

run() {
  echo "=== $1 <- $2"
  node tools/pixellab.mjs animate "$CHAR" "$NAME" "$1" "$2" east || echo "!!! $1 failed"
}

run idle     fight-stance-idle-8-frames
run walk     walking-6-frames
run run      running-6-frames
run punch1   lead-jab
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
