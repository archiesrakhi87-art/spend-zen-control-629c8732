# Praneel & Prisha — 6th birthday video invitation (editable project)

Final video: `out/Praneel-Prisha-6th-Birthday-Invitation.mp4` (1080×1920, 35 s, 30 fps, H.264 + AAC).

## Edit & re-render
* **Wording / timing / photos** → `config.js` (every line of text is a separate layer; set `rsvp: ""` to hide it).
* **Look & motion** → `scene.js` (scenes), `art.js` (butterfly, car, flowers, rangoli), `index.html` (fonts, colours).
* **Preview stills:** `node render.mjs --preview 3,8,15,25,33`  → `preview/*.png`
* **Still card:** `node render.mjs --still`  → `out/Praneel-Prisha-Invitation-Card.png/.jpg`
* **Full render:** `node render.mjs`  → `out/*.mp4`
  Needs Node + Playwright (Chromium) and ffmpeg. Set `FFMPEG=/path/to/ffmpeg` and `PLAYWRIGHT_PATH=...` if they are not on PATH.
* **Music:** `media/music.mp3`; `make-audio.sh` builds the 35 s track (your audio from 00:00, last 3 bars looped to fill 35 s, fade in/out).

Scene cuts are snapped to the beat grid of the music (123 BPM): 4.8 s · 10.7 s · 20.9 s · 31.2 s.
Photos are only given gentle zoom/pan — faces are never redrawn or animated.
`clips/a`, `clips/b` are frames from your dance clip (Instagram watermark removed, cropped 478×685).
