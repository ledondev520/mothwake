# Mothwake

![A gold and copper moth above a moonlit lake](images/01-moonrise.png)

Mothwake is an offline HTML5 chain-reaction puzzle for the Ultimate AI Game Hackathon. Tap one flower, watch its pollen travel along the petals and use the gaps it leaves behind to wake the rest of the moonlit garden.

## Play now

**Online demo:** https://withkeya.com/play/mothwake/

To run this repository locally, serve the repository root and open the page in a modern browser.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/`. The game also opens directly from `index.html` in browsers that permit local-file storage.

## Screenshots

![First Light](images/01-moonrise.png)

![Daybreak](images/02-daybreak.png)

![Mid-chain pollen](images/03-pollen.png)

![Afterglow portrait layout](images/04-silk.png)

## How to play

- Choose **Play**, then tap a flower to spend one pearl.
- Amber petals fire up, down, left and right. Mint petals fire diagonally. Thorns block a ray.
- Open **Gardens** for twelve authored puzzles or **Endless** for a timed seeded run.
- Use **Undo**, **Retry** and **Hint** below the board. `Z`, `R` and `H` are keyboard shortcuts.
- `Escape` or `P` pauses, `M` mutes, and `Enter` or `Space` activates the focused control.

## Engineering

The build is plain HTML5 and JavaScript. Canvas 2D draws the procedural garden and moth. Web Audio synthesizes optional feedback after the first interaction. All runtime files are local, there is no account, package install, remote asset or live model call and there is no game engine dependency.

- `src/garden.js` contains deterministic board transitions, ray collisions, wave traces and authored maps.
- `src/session.js` manages game state, records, seeded Endless mode and storage fallback.
- `src/paint.js` and `src/bloom.js` draw the scenery, flowers and particles.
- `src/view.js` renders the responsive Canvas scene and named controls.
- `src/main.js` handles pointer, keyboard, focus and the animation loop.
- `src/audio.js` schedules the optional ambient and chain sounds.
- `src/browser_qa.js` provides a development-only `?qa=1` smoke check. Its resource policy accepts `file:`, `data:` and the current HTTP(S) origin while rejecting cross-origin resources.

## Tests

Node.js 20 or later is recommended.

```sh
node --test tests/*.test.cjs
```

The suite checks all twelve star targets, simultaneous hits, blocked rays, undo, pause, loss, restart, storage fallback, audio scheduling, 1,000 seeded Endless boards and the browser resource policy for both `file:` and same-origin HTTP(S) pages.

## AI disclosure

OpenAI Codex (GPT-6.3 Astra) assisted development on 27 December 2026. It helped with the wave rules, puzzle tuning, procedural Canvas art, synthesized Web Audio feedback, accessibility controls and deterministic tests. Mothwake makes no AI service call during play. No GTA character, map, music, code or other third-party game asset is used.

## License

MIT. See [LICENSE](LICENSE).
