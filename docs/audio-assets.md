# Audio

`public/assets/sound/background.mp3` is the user-provided background track.
Sound defaults on and the intro attempts playback at volume 0.16. If autoplay
is blocked, first pointer/keyboard interaction unlocks playback; explicit mute
is always respected. The intro loops at 1×. In-game completed tracks restart at
1.2×, 1.5×, 1.7× and 2×, then remain at 2×, preserving pitch. Playback pauses
when hidden/muted and stops at game over until a new run or return to intro.
New runs reset speed and playback position. The old synthesized
music is a load/playback failure fallback and never doubles a playing file.

Ordinary bulb pickups use a synthesized water-bubble pop: a short 1500→820→420Hz
sine sweep plus a tiny transient. Rainbow arpeggio, speed-up siren, poop crackle
and garbage boing remain distinct. No external effect recordings are loaded.
