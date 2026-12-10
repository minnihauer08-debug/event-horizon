# Event Horizon

**Your Obsidian vault as star streams orbiting a ray-traced black hole.**

Event Horizon is a graph view for [Obsidian](https://obsidian.md). Every note is a star. Every folder is a stream of stars with its own nebula. Your most connected note sits at the centre as a black hole. The black hole is drawn on the GPU with real light paths: the shadow, the photon ring, the lensed disk and the jets.

![Event Horizon, Interstellar scene](images/hero.jpg)

## Download

**Easiest way (2 minutes):** install the **BRAT** plugin in Obsidian, then add `minnihauer08-debug/event-horizon`. BRAT keeps it updated for you.

Or download the files yourself from the [latest release](https://github.com/minnihauer08-debug/event-horizon/releases/latest) and put them in `.obsidian/plugins/event-horizon/`.

Step-by-step instructions are under [Installation](#installation).

**Logo:** [download the Event Horizon logo (SVG)](images/logo.svg)

## Features

- **Ray-traced black hole.** Light paths around a non-spinning (Schwarzschild) black hole give the shadow, the photon ring and the far side of the disk bent over the top. A spiral galaxy in the background is lensed into arcs.
- **Relativistic jets.** Two jets shoot out along the axis. The jet coming toward you is brighter (Doppler beaming).
- **Your notes as star streams.** Each folder orbits as its own stream with a nebula in its colour. Links glow as threads between stars. You can also choose a sphere layout.
- **Cinematic intro.** A 24-second opening where the disk ignites, the jets switch on and your notes fly in. You can skip it, turn it off or replay it.
- **Scenes and tour.** One click to Interstellar, From above, Close-up, Jets or Whole galaxy. Tour moves between them on its own.
- **Search and note info.** Search any note and fly to it. The info panel shows links, backlinks, words, headings, tags, dates and neighbours. It also has a button to open the note.
- **Legend and stats.** Click a stream in the legend to highlight it. The stats show notes, links, tags and streams.
- **Desktop and mobile.** Mouse and touch controls. If WebGL2 is missing, it falls back to a 2D version.
- **English and Danish.** Follows Obsidian's language, or choose in the settings.

| From above | Whole galaxy |
| --- | --- |
| ![From above](images/from-above.jpg) | ![Whole galaxy](images/whole-galaxy.jpg) |

| Note info | Mobile |
| --- | --- |
| ![Note info panel](images/note-info.jpg) | ![Mobile](images/mobile.jpg) |

## Installation

### From Community plugins (after approval)

1. Open **Settings → Community plugins** and turn off Restricted mode.
2. Select **Browse**, search for **Event Horizon** and select **Install**.
3. Select **Enable**.

### With BRAT (before approval)

1. Install and enable the **BRAT** plugin from Community plugins.
2. Open the command palette and run **BRAT: Add a beta plugin for testing**.
3. Paste `minnihauer08-debug/event-horizon` and select **Add plugin**.
4. Enable **Event Horizon** in **Settings → Community plugins**.

### Manual

1. Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/minnihauer08-debug/event-horizon/releases/latest).
2. Make a folder called `event-horizon` in `<your vault>/.obsidian/plugins/`.
3. Put the three files in that folder.
4. Restart Obsidian and enable **Event Horizon** in **Settings → Community plugins**.

## How to use

Open it with the sparkles icon in the left ribbon, or run **Event Horizon: Open view** from the command palette.

| Mouse | Touch | What it does |
| --- | --- | --- |
| Drag | Drag with one finger | Fly around the black hole |
| Scroll | Pinch with two fingers | Zoom |
| Click a star | Tap a star | Focus the note and show its info |
| Double-click a star | Double-tap a star | Open the note |
| Click or Esc during the intro | Tap during the intro | Skip the intro |
| Search box + Enter | Search box + Enter | Fly to a note |

## Settings

| Setting | What it does |
| --- | --- |
| Intro on open | Play the intro every time the view opens |
| Sound | Sound for the intro and the gravitational waves |
| Shooting stars | How many shooting stars there are (0 turns them off) |
| Camera orbits by itself | The camera glides slowly when you are not touching anything |
| Jets | Turn the jets on or off |
| Note layout | Star streams (folders) or sphere |
| Info panel | Show the panel for the note under the mouse |
| Quality | Auto, Low, Medium or High. Auto lowers the resolution by itself if your device struggles |
| Language | Auto, English or Dansk |
| Greeting | Text typed out after the intro |

## Performance

Ray tracing runs on the GPU. With **Quality: Auto**, the plugin measures the frame time and lowers the resolution when frames get slow. It raises it again when there is room. On a slow laptop, choose **Low**. On a strong GPU, choose **High**.

## Physics and approximations

Event Horizon tries to be honest about what is physics and what is art.

**Physics:**
- The shadow, photon ring and lensed disk come from light paths around a Schwarzschild black hole.
- The background galaxy is lensed with the correct bending angles.
- The jets move at about 78% of the speed of light. Their brightness follows the Doppler factor, so the jet toward you is brighter.

**Approximations (cinematic):**
- The jets are traced as straight light rays. Only the part behind the hole is bent, with a simple formula.
- The shape, filaments and knots of the jets are artistic.
- Real jets are thousands of light-years long. Here they are 120 M long, and the size of the galaxy is a design choice.
- The star streams are a map of your folders, not real orbits.
- The 2D fallback shows the black hole from one fixed angle, and its jets do not move.

## Privacy

Event Horizon works fully offline. It reads your notes on your device to count links, words and headings. It sends nothing anywhere and makes no network requests.

## License

[MIT](LICENSE)
