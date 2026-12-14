# Rendering performance

- Game backgrounds rasterize at the current canvas size once, then reuse that
  raster. At most two rasters remain for year transitions; resizing regenerates
  them lazily. Background composition and framing are unchanged.
- Replace canvas opacity filters on late-year effects with direct alpha values.
- Cull queued items outside the viewport before creating gradients or trails.
- Reuse inventory icon DOM while the stored item is unchanged, even as score,
  life or movement HUD state changes. Disabled/healing readiness still updates.
- After 1.2 seconds of sustained frame pressure below 45 FPS, lower device-pixel
  ratio to at most 1.25 and halve secondary weather/star/spotlight decoration.
  Reduce catch sparks/glows and disable bulb blur shadows in this mode. Quality
  does not oscillate back and forth during the same renderer session.
- No simulation frequency, input cadence, scoring, spawn or difficulty changes.

Unit tests verify background raster reuse/limits, stable adaptive quality, DOM
reuse, and overlay state restoration. Actual device FPS has not been profiled;
performance improvements still need observation on the affected mobile device.
