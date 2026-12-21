# OBSIDIAN · The Last Run

[![Buy me a coffee](https://img.shields.io/badge/Buy%20me%20a%20coffee-Buy%20Me%20a%20Coffee-FFDD00?logo=buymeacoffee&logoColor=black)](https://buymeacoffee.com/auvryon)

Run as a panther through deserts and beneath the northern lights. Dodge obstacles and leap across 12 km to reach the sanctuary.

| Desert | Northern lights |
| --- | --- |
| ![Panther running in the desert](docs/capturas/aterrizaje-desierto.jpg) | ![Panther beneath the northern lights](docs/capturas/aurora.jpg) |

![The panther leaves footprints and kicks up snow when landing](docs/capturas/nieve.jpg)

Open **OBSIDIAN.html** in Chrome or Chromium with WebGL 2 and press **Play**. This is a standalone game that works offline. It needs no account, external service, paid component, or credits. Hardware graphics acceleration is recommended.

In **Settings → Scenery**, choose **Desert** or **Northern Lights**, including while paused. Your choice is saved in the browser. Changing scenery keeps your current position, obstacles, and checkpoints. In the snow, press F to break ice spikes, C to slide under icicles, and Space to jump over crevasses.

Reach the sanctuary alive at the end of the 12 km route. The panther starts running when you press Play. Hold S to slow down and stop. Press W, Shift, or a gear key to start again. The distance indicator warns you about upcoming obstacles. For jumps, wait for the “Jump now!” prompt. Run through turquoise crystals to restore health. The game saves your latest checkpoint when you reach a new region. Starting a new campaign replaces the previous one. Checkpoints restore health when you continue. Saves may differ between browsers or copies of the HTML file.

| Key | Action |
| --- | --- |
| A, D or ←, → | Move sideways |
| W, S or ↑, ↓ | Accelerate or brake to a stop |
| 1, 2, 3 | Walk, trot, or gallop |
| S + A or D | Drift while braking above 11 m/s |
| Shift | Sprint while stamina lasts |
| Space | Jump |
| C or Ctrl | Slide under an overhead obstacle |
| Q, E | Quick dodge |
| F | Break spikes before hitting the barrier |
| Esc | Pause or resume |
| R | Restart from the pause or results screen |
| M | Toggle sound |
| Backquote | Show graphics and collision diagnostics |

In menus, use ↑ and ↓ to move through options. Use ← and → to change an option. Press Enter or Space to confirm, and Esc to go back. You can type a seed into the number field. For less camera movement, enable **Reduce camera motion** and turn off **Intense effects**. At Low graphics quality, or when Chrome detects software rendering, blur and heat distortion are disabled automatically.

Choose difficulty and seed in Settings before starting. Endless mode unlocks after a win. Touch controls are partial. A keyboard and landscape orientation are recommended.

## Development

The game is also provided as readable source files. To rebuild the standalone HTML, install Node.js and run:

```sh
npm ci
npm run build
```

The build uses Three.js r170, bundled into the HTML for offline play. See [Third-party notices](THIRD_PARTY_NOTICES.md) for the license.

## License

The game source is released under the MIT License. See [LICENSE](LICENSE). The textures were created for this project.
