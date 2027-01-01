# Flat guitar drawing instead of a 3D model

The Virtual Guitar is a detailed two-dimensional front view drawn in SVG. Every Position is easy to read, click and test. A 3D model would look more impressive, but it makes strings and frets harder to target and read, which works against teaching a beginner. Moving to 3D later would mean rebuilding the drawing and its interaction.

It looks like a real guitar because its wood, pickguard and shadow are pictures, painted by `scripts/paint_guitar.py` from the same outlines as the drawing. Edges, metal and strings stay in SVG, so they are sharp at any zoom, while the wood grows softer. We chose this over a photograph, which would blur when zoomed, would need a licence, and would have to match the measurements that place every Position.

The view is framed on the Fretboard, which fills the width of the screen, because that is what the Player uses. The headstock and the body run off both sides to show that the guitar goes on. They are still drawn whole, so the framing can change without drawing again.
