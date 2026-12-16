# Two-slot inventory

Pool: red star, magnet, one-second timer, blue star (2029+), full-heal rainbow flower (2030+). Eligible rewards have equal probability. Crates begin after 6 seconds, then at least 9 seconds apart, even with full storage (previously 12/18 seconds, now twice the scheduled supply). Only one crate falls at once; missing it has no penalty. Safe-lane conflicts retry after one second.

Fill the first empty slot. When full, discard slot 1, shift slot 2 into slot 1, and put the new item in slot 2. Using an item leaves that slot empty without compacting. Touch either slot or press A/S for left/right. These keys no longer move or roll the character.

Red/blue activate existing two-second effects without free catch points. Rainbow flowers restore all missing lives, capped at five, and remain stored if lives are full. World rainbow flowers remain limited to one per year from 2030 when damaged; crate rewards are independent of that world-spawn limit.

Magnets immediately collect visible yellow/rainbow bulbs using normal scoring, combo, and keyword completion, then continue collecting newly visible bulbs for 0.76 seconds (twice the previous 0.38-second visual effect). Hazards, stars, other pickups and offscreen bulbs remain. A bounded 0.76-second pull animation is skipped with reduced motion. Timers stop falling and spawning for one second while movement remains active. An active timer cannot consume another timer. Red/blue expiry clocks continue.

Inventory persists across years and resets per run. Seeded replay validates slot-only actions under rules v25; clients cannot select reward types. This foundation is not a connected official ranking service.
