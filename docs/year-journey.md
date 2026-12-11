# Annual journey

2026 starts at 0 points. Arrival thresholds: 2027 at 1500, 2028 at 4000,
2029 at 8000, 2030 at 14000, 2031 at 18000, 2032 at 22000.
Every additional 8000 points advances one more year. Lives, score and collected
letters persist. A year transition pulls the background upward over 0.85 seconds and shows
a centered arrival notification for 1.9 seconds. It does not stop play, reset falling
items, move the player, cancel effects or open a keyword board/countdown.
The game ends only when lives are exhausted. Rendering and tempo are bounded
even when the year continues indefinitely.
Reduced-motion settings use an immediate switch. Every year after 2032 still
uses the same 2035 image, without unnecessary image transitions.

Falling objects use one-at-a-time steady feeding (about 0.25–0.375 seconds per
attempt, depending on year). Blocked safe-arrival slots retry after 0.08 seconds.
The current feed frequency is 20% lower than the preceding 1.3× boosted feed.
Year difficulty values meet exactly using a smooth interpolation curve, with
no extra jump at the year boundary. Falling-speed variation is narrower and
hazards rise from 24% to 39% in the probability factor by 2032, then cap at 50%.
Wide movement patterns are introduced by a gradually increasing probability.
Pickup-only collision grace extends 10 logical pixels beyond the existing
bulb/body contact bounds, without widening hazard damage. Narrow hazard misses
and last-moment walking escapes emit one compact 0.75-second 회피 성공! message.
Later fall-speed targets and wide-route probability were eased further; the
current pickup supply frequency remains unchanged.
The pending arrival queue and hazard separation remain bounded. Rendering uses
the fractional frame remainder for smooth movement without changing simulation.
The persistent score card sits below the journey/keyword area at the center.
Weather follows the background season: 2027 uses small white windblown snow;
2026, 2028 and 2029 use faint pink/gold pollen. These backgrounds do not also
draw the old rain streaks. Weather particles stay behind pickups, are capped
at 32 per frame, and are skipped with reduced motion.

Backgrounds: 2026 retains courtyard-ci-v13.png. 2027–2032 use the matching
depth-retouched PNG in public/assets/background/depth (2030 uses 30_background.png).
Original user-provided images remain unchanged in the parent background folder.
Every year from 2033 onward uses depth/35_background.png without further replacement.
No previous background blending, sunset tint or generated future building is
applied over these images. Moving spotlights remain from 2030; falling stars
replace rain from 2032; animated drones and lasers remain from 2033.
Reduced-motion settings disable falling backgrounds, trails and moving lighting.
Backgrounds stay sharp at their original color saturation, with no blur or zoom.
Depth comes from the retouched perspective. A light 6–8% overlay separates
gameplay, and background effects use 55% opacity. Filters restore before gameplay.

Previous asset (retained, no longer used): public/assets/hq-beyond-2032.png, created using built-in image generation
in edit mode with hq-cyber-2032-v12.png as reference. Prompt: transform the
headquarters into futuristic curved glass buildings and hovering terraces;
retain the exact central bronze CI sculpture and courtyard composition;
dark blue open sky, cyan/violet lighting, no rain, text, characters or drones.
Drones and lasers are animated in canvas behind gameplay items.

Selection sharpness: original selection artwork is 1024×1536; removed the
second misaligned full-image shade overlay, enabled high-quality image sampling,
and allowed up to 3× device pixel ratio with a small selection zoom margin.
