# Annual journey

Years now advance by unique completed puzzle pieces, independently of score.
2026–2031 each release nine new keywords, arriving in 2032 with 54 pieces.
2032–2035 release 12, 12, 11, 11 more. Cohorts round-robin company groups and
cover all 100 keywords exactly once. Old unfinished ideas remain available.
After completing all 100 pieces, every additional 8000 points advances another
year indefinitely. Final practice leaderboard ordering remains total score.
Score thresholds in config are retained as difficulty interpolation anchors,
not year unlock requirements. Difficulty and music progress with puzzle goals.
Lives, score and collected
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
Weather: 2026/2029 pollen, 2027 windblown snow, 2028 sun rays,
2030/2031 rain, and 2032 onward falling stars. Weather stays behind pickups,
is capped at 48 particles, and is skipped with reduced motion.

Every catch shows a short ×N combo popup at its collection position instead of
the large milestone combo panel. This counter is distinct from red-star score
multipliers. Yellow/effect pickups award 10 base points; rainbow awards 50.
Combo tiers are ×1 at 1–9 catches, ×2 at 10–19, ×3 at 20–29 and ×4 at 30+.
Every pickup scores base × combo tier × active red-star multiplier. The local
catch popup shows both the combo count and actual combined score multiplier.
New keyword completion adds a fixed 100 points once, unaffected by multipliers.
Old milestone and duplicate-letter bonuses have been removed. Rainbow completion
therefore starts at 150 points, with multipliers applying only to its base 50.
Blue is no longer random. It is absent through 2028. From 2029, an upcoming
crossing of at least two lanes can insert a blue star on the previous safe lane
before advancing the route. Assistance is spaced by at least 16 other spawns,
does not replace rainbow cadence, and is skipped while another effect is active,
another blue is queued, or the support lane conflicts with a hazard.
Other non-rainbow slots remain 12% random red and otherwise yellow.

On game over, the scene freezes and a summary presents final score, maximum
combo, caught items and completed pieces. No automatic navigation occurs.
Separate buttons open the full puzzle or the scoreboard. Rendering the summary
never saves a second run or updates the ended simulation.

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
