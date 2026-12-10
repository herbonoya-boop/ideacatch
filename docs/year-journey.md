# Annual journey

2026 starts at 0 points. Arrival thresholds: 2027 at 1500, 2028 at 4000,
2029 at 8000, 2030 at 14000, 2031 at 18000, 2032 at 22000.
Every additional 8000 points advances one more year. Lives, score and collected
letters persist. A year transition changes the background immediately and shows
a centered arrival notification for 1.9 seconds. It does not stop play, reset falling
items, move the player, cancel effects or open a keyword board/countdown.
The game ends only when lives are exhausted. Rendering and tempo are bounded
even when the year continues indefinitely.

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
