# BMQuest Rush — Bahasa Melayu Tahun 6, Unit 1

Original arcade vocabulary runner for primary students.

- 40 seconds per run. Tap the game / Jump button or press Space / Up to jump; movement is automatic.
- Three parallax zones with gradual speed increases. Collect crystals and leap over obstacles.
- Consecutive successful jumps earn combo rewards. Every three consecutive cleared obstacles activate FEVER: double crystal collection for three seconds.
- Four optional Malay vocabulary bonuses per run, with two Chinese choices. Correct answer +5 crystals; wrong or timed-out answers never block the run.
- 48-word vocabulary bank. Next run rotates to the next four words; review at the end.
- Progress and best score are saved only on the player's device. No account or student data upload.

Publish main root on GitHub Pages. Uses Canvas, locally embedded sprites and no external runtime or CDN. index.html, runner.css, runner.js, arcade-assets.js, words.js.
CC0 art by Kenney and Luis Zuno (ansimuz); see ASSET-CREDITS.md.

V4.1 performance update: precomposed parallax layers and animation frames, throttled score updates, transform-only progress meters, reduced particle count on touch devices, and adaptive resolution/frame-rate mode if sustained rendering is slow. The original 60 Hz simulation, 40-second run, vocabulary bank, combo and scoring rules are unchanged.
