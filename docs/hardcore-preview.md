# Hardcore preview

The intro offers a separate hardcore preview after assets finish loading.
Preview starts a fresh run at level 10 with 100 synthetic completed ideas,
640 difficulty-count bulbs, five lives, red star and magnet in inventory.
Score and keyword bonus start at zero. These setup achievements are examples,
not earned records. The live HUD and result views identify this as a preview.

Preview runs read existing practice rankings for display but never write a run
or update the practice best score. A subsequent normal start resets everything.
Normal play continues to start at 2026. Existing server replay schemas do not
accept a preview flag from a client as a legitimate official run.

The A/S labels are high-contrast dark keycaps with 16px bold white lettering.
Item text reserves room above the badge so it does not overlap the name.

Tests cover preview setup, zero free score/bonus, no ranking writes, and a clean
normal restart. A real mobile visual check remains outstanding.
