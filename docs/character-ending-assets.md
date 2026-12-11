# Ending sprites and soft-pink Mugung

Built-in imagegen edits, saved non-destructively in `public/assets/character/`:

- `mugung-body-idle-v15.png`
- `mugung-body-left-v15.png`
- `mugung-body-right-v15.png`
- `mugung-headfirst-v15.png`
- `mugung-seated-cry-v1.png`
- `mujin-seated-cry-v1.png`

Original game sprites are retained. Mugung was first lightened, then adjusted
back toward cherry-blossom pink following user review (the ivory variants are
not referenced by the game). Ending sprites preserve transparency and show the
selected character seated with tears. Summary chooses one of 12 encouragements
deterministically per run, without consuming simulation RNG or changing scores.

Final Mugung color prompt (applied separately to each pose):

Precise color edit only. Make the exposed plush face, torso, arms, hands, legs
and feet a SOFT CHERRY-BLOSSOM LIGHT PINK, visibly pink but much lighter than the
vivid hair: target midtone #f6cddd, highlights #ffe4ef, soft shadows #eab7ce.
NOT ivory, NOT beige, NOT skin peach, NOT white. Preserve the bright pink
hibiscus petal hair and yellow stamens, rosy cheek circles, all facial details,
exact pose/anatomy/framing and texture. No new objects, no words, no cropping.
Preserve actual transparent background.

Mujin ending prompt:

Edit target: this exact compass-hood mascot Mujin. Create a single transparent
game-over sprite. Preserve same orange-peach pointed hood with exact compass
emblem, cream/ivory plush body and face, blush cheeks, brown eyes and soft 3D
plush texture. Change pose and expression ONLY: seated slumped on ground, short
legs forward, feet visible, small arms resting beside knees, head slightly bowed.
Cute crying face with watery eyes, two small blue teardrops and tiny downturned
mouth; tender, endearing. No basket, no props, no words, no floor, no cast shadow.
Front view entire hood and feet fully visible, centered with modest transparent
padding, square image. Actual alpha transparency.

Weather now uses at most 64 snow / 46 pollen particles, with stronger wind,
larger flakes and higher opacity. Cyber overlays after 2032 add side holograms,
edge scanning and small data particles without occupying the center corridor.
Ground movement adds short-lived dust/wind trails, capped at 48; jumping and
reduced-motion mode skip emission. No particle effect affects collisions.
