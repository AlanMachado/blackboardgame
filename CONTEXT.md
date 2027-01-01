# Guitar Simulator

A browser-based simulator that shows a beginner how an electric guitar works: its notes, scales, chords, picking and effects.

## Language

### People

**Player**:
The single person using the simulator, assumed to have never played a guitar.
_Avoid_: User, student, musician

### Instrument

**Virtual Guitar**:
The on-screen six-string electric guitar that the Player explores and plays.
_Avoid_: Guitar model, instrument

**Real Guitar**:
A physical electric guitar the Player connects to the computer through an audio interface.
_Avoid_: Input, external guitar

**Fretboard**:
The part of the Virtual Guitar where strings cross frets, with 22 frets.
_Avoid_: Neck, board

**Position**:
One string at one fret, counting the open string as fret 0. Different Positions can sound the same Note.
_Avoid_: Cell, spot, box

**Region**:
A named part of the Virtual Guitar the view can be framed on, such as frets 5 to 9.
_Avoid_: Zone, area, section

**Menu**:
A bar of controls hidden at an edge of the screen until the mouse, a finger or the keyboard reaches it. The upper one has every control except zoom and Regions, which are in the lower one.
_Avoid_: Toolbar, header, drawer

**Tuning**:
The Note each open string sounds. Found by listening to the six open strings of a Real Guitar, and Standard Tuning again once that guitar is disconnected.
_Avoid_: Tune, setup

**Standard Tuning**:
The open strings from lowest to highest: E A D G B E.
_Avoid_: Default tuning

### Theory

**Note**:
A pitch in a specific octave, such as E4.
_Avoid_: Tone, key

**Note Naming**:
The way Notes are labelled for the Player: letters (C, D, E) or solfège (Do, Re, Mi). Chosen independently of the display language.
_Avoid_: Notation

**Scale**:
A named interval pattern applied to a root, shown as every matching Position on the Fretboard.
_Avoid_: Mode, key

**Root**:
The Note name a Scale or chord is built from, coloured differently from its other Notes.
_Avoid_: Tonic, key note

**Open Chord**:
A major or minor chord shape that includes at least one open string. Each Tuning has its own, named by how they sound.
_Avoid_: Basic chord

### Playing

**Picking**:
Sounding strings, one at a time or several together, by any means.
_Avoid_: Plucking, dedilhado

**Strum**:
One sweep across several strings, sounding each in turn.
_Avoid_: Drag, batida

**Detected Note**:
The single Note recognised from the Real Guitar, shown at every Position that can sound it because the string played is unknown.
_Avoid_: Played note, input note

**Monitoring**:
Hearing the Real Guitar through the Pedal. Off until the Player turns it on.
_Avoid_: Passthrough, playback

**Fingerpicking Pattern**:
A repeatable order of strings played by named picking-hand fingers, demonstrated by the simulator.
_Avoid_: Arpeggio, picking

### Practice

**Exercise**:
A short order of Positions, each with its finger and pick direction, that trains the Player's hands.
_Avoid_: Lesson, drill, challenge

**Metronome**:
The steady click an Exercise is played along with, one Note on each beat.
_Avoid_: Beat, clock

**Own Pace**:
Playing an Exercise while the simulator waits for each Note, on the Virtual Guitar or the Real Guitar.
_Avoid_: Free mode, turn

### Challenges

**Challenge**:
A scored game on the Fretboard. The first one is Find the Note, where the Player plays the Note asked for.
_Avoid_: Quiz, test, exercise

**Round**:
One minute of a Challenge, from the first question to the points.
_Avoid_: Match, game, turn

**Level**:
How much of the Fretboard a Round asks about: open strings, frets 1 to 5, or all of it.
_Avoid_: Difficulty, stage

**Streak**:
Right answers in a row, each worth more than the one before, up to a limit.
_Avoid_: Combo, sequence

**Record**:
The most points the Player ever made in one Round of a Level, kept in the browser.
_Avoid_: High score, best

### Effects

**Pedal**:
The simulated effects unit that shapes the guitar's sound, with one Preset active at a time.
_Avoid_: Pedalboard, amp

**Preset**:
A ready-made Pedal sound whose controls the Player can adjust.
_Avoid_: Effect, patch
