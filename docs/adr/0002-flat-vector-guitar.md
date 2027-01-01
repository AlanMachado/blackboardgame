# Flat guitar drawing instead of a 3D model

The Virtual Guitar is a detailed two-dimensional front view drawn in SVG. Every Position is easy to read, click and test. A 3D model would look more impressive, but it makes strings and frets harder to target and read, which works against teaching a beginner. Moving to 3D later would mean rebuilding the drawing and its interaction.

It looks like a real guitar because its wood, pickguard and shadow are pictures. `scripts/paint_guitar.py` paints the body, headstock, pickguard and shadow from the same outlines as the drawing. The wood of the Fretboard comes from Alan's photographs of his own guitar: `scripts/fretboard_from_photos.py` lays them flat, moves every fret to where the drawing has it, and takes out the strings, frets and dots. Those, with every edge and all the metal, stay in SVG, so they are sharp at any zoom, while the wood grows softer. We chose this over showing a photograph as it is, because its strings and frets would blur when zoomed and could not ring or fade behind a mark. The photographs themselves are not in this repository, which is public.

The view is framed on the Fretboard, which fills the width of the screen, because that is what the Player uses. The headstock and the body run off both sides to show that the guitar goes on. They are still drawn whole, so the framing can change without drawing again.
