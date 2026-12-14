# Collection-based difficulty

`ideaCaught` counts yellow/rainbow bulb catches (including magnets), not stars,
healing or crates. Years still advance through keyword completion; score still
ranks runs. Neither year changes nor puzzle score bonuses increase difficulty.

Speed = min(3, 1.5 * (1 + .03 * ideaCaught / 20)): each catch smoothly adds
0.15% of starting speed, or 3% per 20 catches. Spawn interval decreases gently
from 1.3 to .9, by .0003 per catch; hazard chance grows from .24 to .5, by .00015
per catch. Speed variation widens gradually, capped at 1.34. Pattern complexity
uses count / 120 rather than calendar year. Existing arrival spacing, safe lanes,
falling speed caps and transient red/blue modifiers remain.

Only missed yellow/rainbow bulbs cost 10 points and one life, resetting combo.
Missed stars, flowers and crates cause no penalty. Hazards cause damage on
collision only. Help documents these rules. Replay rules version: v22.
