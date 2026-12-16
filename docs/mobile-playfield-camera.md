# Mobile playfield aspect correction

The control pad previously reserved vertical space while the entire logical
375x667 world was stretched into the remaining canvas. Character aspect
compensation protected individual sprites but left the background, bulbs and
overall game view compressed.

Gameplay/countdown now use a uniform scale derived from canvas width. Short
viewports crop spare sky/ground using a vertical camera offset, with the foot
line 35 logical units above the view bottom. Logical physics and lane positions
stay unchanged, as does horizontal canvas-tap coordinate mapping. Intro/results
keep their existing presentation. The frozen summary keeps the gameplay camera.

Control rows now range from 60 to 68 CSS pixels (previously 64-72), with a
10-pixel minimum bottom margin plus device safe-area support. The canvas fills
the entire shell, continuing the same ground edge behind translucent floating
direction buttons. Only the interactive camera reserves control space, measured
when mode/viewport changes. This keeps the foot/catch region above controls
without a visibly separate lower panel. Inventory icons retain opaque backing
for legibility. The life HUD remains above the pad.

Tests cover phone viewport sizes, visible catch/body position, and the actual
renderer transform using equal horizontal/vertical scales. Real handset visual
verification remains outstanding because browser automation was unavailable.
