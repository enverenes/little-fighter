Kade's production effects now use two built-in imagegen sprite sheets:
- wings.png: 12 wing poses, registered to his shoulders; downstroke begins at tick 42.
- power-aura.png: eight sparse feather-energy frames around every powered body state.
The exact generation prompts are wings-prompt.txt and power-aura-prompt.txt.
src/kade-effect-sprites.ts imports both onto native pixel canvases with a six-colour
palette, binary alpha and nearest-neighbour drawing. Buff lifetime remains 720 ticks.
Old ascension.png is retained as an unused reference. Procedural Kade burst ribbons
and repeated lightning marks have been removed from production.
