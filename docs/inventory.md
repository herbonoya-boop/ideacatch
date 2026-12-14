# Recovery flower and two-slot inventory

Rainbow flower (`fullPetal`) is a canvas-native five-color flower with a plus
center. From 2030 (level 4), when damaged, at most one is successfully spawned
per year. It restores lives to the cap of five immediately, without score/combo
changes. Full-life years do not waste the opportunity; a missed flower is not
reissued in the same year. Misses have no penalty.

A canvas-native mystery crate begins after 12s and is eligible again at least
18s after a successful spawn. It uses the existing safe-lane picker, is limited
to one falling crate and skips spawning while both storage slots are filled.
Each caught crate stores one random reward in the first empty slot:
flower +1, red speed/score effect, blue slowdown (2029+ only), or rainbow keyword.
Overflow never damages lives or score. Full-heal flowers are not crate rewards,
so the annual full-recovery limit cannot be bypassed through boxes.

Two slots occupy the empty upper-left/upper-right D-pad cells alongside jump.
Tap a filled slot or press numeric 1/2. A heal remains stored when lives are full;
red/blue activate their two-second effects without granting a free catch/combo;
rainbow collects the current unfinished keyword (or the next available one) with
the usual score/complete bonus and confetti. Used slots empty immediately.
Items carry across year transitions and reset on a new game. Ended runs cannot
use items. Inventory randomness uses the seeded game RNG; the undeployed replay
foundation validates slot-based use actions under rules version v20.
