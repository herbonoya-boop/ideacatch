# Mobile input and rendering follow-up

Direction buttons now use one pointer router. It tracks each finger, moves
between arrows without lifting, resolves small inter-button gaps to the nearest
cell, and releases on pointer up/cancel/lost capture, window blur or visibility
changes. Window release listeners also clean up if pointer capture fails.
Inventory buttons stay separate and never activate through directional dragging.
Keyboard and accessibility clicks remain supported.

Rows grow from 56px to 64-72px. The pad gains 10px on either side, uses 6px gaps,
and shares CSS sizing variables with reserved canvas space and the life HUD.
Each physical direction press is allowed to trigger even when another finger
was already holding that arrow. Down+direction multi-touch is preserved.

Coarse-pointer devices start at a lighter decoration setting, capped at 1.5 DPR;
sustained frame pressure can reduce this to 1.25. Item artwork is rasterized once
and reused, capped at 96 sprites (128x128 backing each). Letters and needed state
are part of cache keys; cache clears on adaptive quality changes. This reduces
per-frame gradients, shadow blurs and text painting without changing gameplay.

Tests cover sliding, gaps, multi-touch, capture failure, cancellation, adaptive
quality, sprite reuse/bounds and all previous game behavior. Device-specific FPS
and real handset touch behavior have not been measured in this environment.
