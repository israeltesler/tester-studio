# Golden Break · שבירת זהב

A mobile-first, local pass-and-play eight-ball game. Stage 1 is fully offline:
two people share one device, with no accounts, currency, online services, or AI.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Verification

```bash
npm test
npm run lint
npm run build
```

The physics engine uses a deterministic 120 Hz fixed timestep and is implemented
inside this project. Phaser 3 handles rendering and pointer input only.

## Stage 1 notes

- Hebrew RTL is the default; English LTR is available from the lobby.
- Rules include open-table assignment, all requested fouls, ball in hand, called
  pocket for the 8 ball, win/loss conditions, turn retention, and concession.
- Every visual is drawn in-project with CSS, SVG, or Phaser primitives.
- Spin is intentionally omitted and remains an explicit Stage 1 TODO.
- Online play, accounts, shops, coins, friends, rankings, ads, administration,
  databases, and all Stage 2 features are intentionally absent.
