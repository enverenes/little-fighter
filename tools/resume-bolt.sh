#!/bin/bash
cd "$(dirname "$0")/.." || exit 1
CHAR=2a850de0-9a5e-452c-8974-84b03b4a5b68
NAME=bolt
run() { echo "=== $1 <- $2"; node tools/pixellab.mjs animate "$CHAR" "$NAME" "$1" "$2" east || echo "!!! $1 failed"; }
run dashatk  hurricane-kick
run hurt     taking-punch
run fall     falling-back-death
run getup    getting-up
run defend   "v3:blocking guard stance, both arms raised in front of the face, standing still, slight breathing"
echo "=== batch done"
