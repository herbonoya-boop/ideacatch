# Mobile rendering

The flower life HUD is a direct child of the game HUD, centered 85 CSS pixels
above its bottom where the FEVER status previously appeared. The duplicate
FEVER strip is hidden; red score multiplier and pickup feedback remain.

Canvas backing resolution is capped at 2× device scale and roughly 1.8M pixels.
Small gameplay character textures are resized once at load to at most 512px
on their long edge with high-quality ImageBitmap resizing; title/selection art
is excluded and unsupported browsers retain original images.

Character drawing corrects horizontal scale by `(viewportHeight / 667) /
(viewportWidth / 375)` so independent canvas axis scaling cannot distort the
sprite's physical proportions. Catch-time unequal X/Y pulsing was removed.
Hit geometry, movement and fixed-step simulation remain unchanged.

DOM HUD writes are skipped when score/lives/progress/collected items and active
multiplier are unchanged. Background music playback rate is written only when
its value changes. No claim of on-device profiling is made; automated coverage
checks common portrait/landscape dimensions, aspect preservation and pixel caps.
