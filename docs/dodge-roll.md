# One-lane dodge roll

PC: hold Down (or S) plus Left/Right. Both orders work; directional-first presses
within 120ms reuse the already selected destination so a chord cannot move two
lanes. Keyboard repeat cannot retrigger it. Rolls last 0.18s with a 0.55s cooldown
from activation, move one lane at speed 1020, and cannot start in the air or roll
outside the field. Ordinary movement cancels an active roll immediately while
retaining cooldown. Jump/slide behavior otherwise remains unchanged.

Only poop/trash collision damage is bypassed during the roll. Missed bulbs still
cost a life and score; pickup collection continues using swept body collision.
A successfully bypassed hazard emits the existing small dodge success popup once.
Rendering tucks legs and turns the selected mascot once with dust trails;
reduced motion retains the tucked pose without rotation.

The undeployed server replay foundation accepts a validated directional roll
action and uses rules version idea-catch-2026-12-14-v16.

## Mobile thumb pad and authored poses

Keyboard-style D-pad: jump/up is centered in the first row; left / down / right
fill the second row. All four targets are 56px high and span one of three equal
columns. The separate diagonal roll buttons were removed. Hold down and touch
left/right to roll; either key order works with independent pointer tracking.
Pointer release, cancellation, loss of capture, help, game over and blur clear
held states. Controls respect bottom safe-area padding. The game
canvas reserves 116px at the bottom, and flowers sit immediately above controls.
Summary retains the same canvas size so resizing cannot erase its frozen frame.
The down button dims during cooldown/in the air while still tracking releases.

Built-in imagegen output assets:
`public/assets/character/mugung-roll-v1.png` and
`public/assets/character/mujin-roll-v1.png`.
Both are clean transparent cutouts, checked at the corner and side (alpha 0).
The pose is mirrored left/right and rotates during a roll; the basket is hidden
for this short action. Original standing and sliding artwork is preserved.

Final prompt, used separately with each mascot reference:

Use case: identity-preserve game sprite pose edit. This exact mascot needs a
DISTINCT TUCKED DODGE-ROLL pose for a 2D game, not a standing pose. Draw the mascot
curled into a compact rounded ball: knees pulled up closely to chest, both short
arms hugging knees, little feet tucked in, head lowered slightly, three-quarter
side view facing RIGHT, face still visible with determined cute expression.
Preserve exact identity, hair or compass hood and emblem, plush 3D texture, colors
and facial features. Mugung body stays soft cherry-blossom LIGHT PINK, vivid pink
flower hair and yellow stamens; Mujin ivory body and peach compass hood. Natural
short limbs with no extra fingers. No basket, no floor, no shadow, no aura, no
vignette, no motion trails or background. Entire physical character silhouette
isolated with clean transparent alpha; all pixels outside physical silhouette
fully transparent. Centered square sprite with modest padding; no cropped
extremities. No words or props.
