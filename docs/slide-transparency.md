# Clean sliding cutouts

Built-in imagegen background-extraction edits saved as:

- `public/assets/character/mugung-headfirst-v16.png`
- `public/assets/character/mujin-headfirst-v16.png`

Old assets are preserved. Mugung v15 contained a translucent dark backdrop:
alpha at background points (300,400), (500,150), (1400,500), (500,950),
(1100,70) was 22,3,249,218,209. The replacement has alpha 0 at all five points.
The physical foreground at (1300,700) retains alpha 253. Mujin background sample
(76,512) also has alpha 0. Samples were read with Windows System.Drawing.
This fixes the dark rectangle/halo repeated by the existing slide trail.

Final prompt, used separately for both characters:

Use case: background-extraction. This is a game sprite needing a CLEAN tightly
masked character cutout. Remove ALL black background, dark translucent vignette,
colored aura/glow/bloom, ground reflection and cast shadow OUTSIDE the physical
character silhouette. Every pixel outside the character, including between limbs
and above/below it, must be fully transparent alpha=0. Keep ONLY solid physical
character with natural internal shading. Do NOT replace black with translucent
gray or checkerboard. Preserve exact headfirst sliding pose, original placement,
framing, proportions, face expression and colors (Mugung's body stays soft
cherry-blossom light pink; Mujin stays ivory with peach hood). Keep entire
stamens/hood and feet/arms inside frame. No new props or details. Output landscape
1536x1024 transparent PNG, sharp clean alpha edges with only a narrow 1px
antialiasing boundary, NO wide translucent edge halo. Preserve actual skin and
hair colors, no black matte contamination.
