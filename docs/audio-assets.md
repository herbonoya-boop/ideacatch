# Audio

`public/assets/sound/background.mp3` is the user-provided background track.
It loops at volume 0.16 after the sound button is enabled. Playback starts only
after a user gesture, pauses when hidden/muted, and gently increases playback
rate with year progress (capped at 1.16×, preserving pitch). The old synthesized
music is a load/playback failure fallback and never doubles a playing file.

Ordinary bulb pickups use a synthesized water-bubble pop: a short 1500→820→420Hz
sine sweep plus a tiny transient. Rainbow arpeggio, speed-up siren, poop crackle
and garbage boing remain distinct. No external effect recordings are loaded.
