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
