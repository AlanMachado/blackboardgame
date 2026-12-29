# Guitar recordings

These 18 files are the Virtual Guitar's sound: single Notes of a Fender electric guitar, recorded directly, with no amplifier or effects (ADR 0001).

- **Source**: FreePats "Electric Guitar FSBS (direct)", version 2022-09-11, https://github.com/freepats/electric-guitar-FSBS-direct (commit `4c1d546`)
- **License**: [Creative Commons CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), a public domain dedication. No credit is required.
- **Original size**: about 577 MB cloned, with several takes of each Note, hard and soft.
- **Note coverage**: the original goes from C2 to C#6. Standard Tuning with 22 frets needs E2 to D6, so D6 is C#6 played one semitone faster. No Note is more than two semitones from a recording.
- **Size here**: 1.1 MB in total, all downloaded when the simulator opens.

`scripts/prepare-recordings.mjs` made them: it picks one hard take of each Note, trims it to at most five seconds, corrects its tuning, evens out the volume and saves it as 96 kbit/s mono MP3, a format Chrome, Edge and Safari can all play. File names use `s` for sharp, so `Cs4.mp3` is C#4.
