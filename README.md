# blackboardgame

Fretboard (a provisional name) is a guitar simulator that runs in the browser, for people who have never played. It is being built in stages; so far you can see the whole fretboard of a guitar, zoom into any part, and click a Position or drag across the strings to hear it, with or without Note names, and see a Scale from any Root or how to hold and Strum an Open Chord, watch Fingerpicking Patterns, train your hands with Exercises, find Notes against the clock in a Challenge, change the sound with the ten Presets of the Pedal, or connect a real guitar to see on the neck the Note it plays and hear it through the Pedal, in whatever Tuning it is, in Brazilian Portuguese or English and in light or dark mode.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer. The first time, install what the project uses:

```
npm install
```

Then start the simulator and open the address it prints:

```
npm run dev
```

## Run the tests

The browser tests need their own copy of Chromium, downloaded once:

```
npx playwright install chromium
```

Then this runs the type check, the unit tests and the browser tests:

```
npm test
```

## Learn more

- [CONTEXT.md](CONTEXT.md): what each term means
- [docs/adr](docs/adr): decisions and the reasons behind them
