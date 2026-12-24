# RoboCaution project page

This is a static GitHub Pages site. All videos, styles, scripts and fonts are local. There are no build steps or API keys.

## Preview and publish

Run the following command in the directory containing `index.html` and open [the local preview](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

To publish at `https://robocaution.github.io/`, use the root of the `main` branch in the `RoboCaution/robocaution.github.io` repository as the GitHub Pages source. Include the dotfile `.nojekyll`. The social card URL in `index.html` assumes that domain.

## Content

- `index.html` contains the overview, evaluation protocol, reference run and project links. The [benchmark](https://github.com/RoboCaution/RoboCaution) and its [scene specifications](https://github.com/RoboCaution/RoboCaution/tree/main/docs/scenes) are the sources for task definitions and limits.
- `rack-model.js` builds the cabinet, five fiber cables, drive carriers, gripper and surrounding racks as Three.js meshes. The center cable bends around the line joining its fixed plugs. All dimensions are in centimeters.
- `rack.js` renders the opening sequence in WebGL 2. Drag the marked cable left, then pull the drive toward you along the arrow. Drag elsewhere with a mouse to turn the camera. Scrolling moves the sequence forward or backward. The instruction button also works with the keyboard or a single tap. Choose **Watch full swap** after extraction for the complete simulation run. Browsers without WebGL 2 get a direct link to that recording.
- The opening illustrates two actions with scripted motion. Only the original simulator runs the physics and grading logic.
- `scenes.js` lists one filmed example for each published scene. `app.js` handles playback, the gallery and the measured clearance chart.
- `leaderboard.js` ranks the models and draws the per-scene table from `results.js`, which `tools/leaderboard.py` generates. The setup notes under the ranking in `index.html` are written by hand. Review them whenever the results change.
- The live panel chart shows the medium demonstration, seed 101, from 42 to 73 seconds. It samples the grader’s shaft clearance every 20 ms. The full 200 Hz log gives a minimum of 3.48956 mm at 58.94 s. This demonstration is separate from the five fixed benchmark seeds.
- The gallery uses 960 × 540 VP9 WebM files with 640 × 360 H.264 MP4 fallbacks. The complete runs are encoded at 4× speed with every fourth frame from the 30 fps sources. The speed selector scales playback relative to the simulation clock. Video downloads start on demand.

## Update the leaderboard

The input CSV has one row per scene, difficulty and model, with five seeds each. To add a model, give it a display name, developer and agent in `MODELS` at the top of the script. The script stops if a row is missing or its counts disagree.

```sh
python3 tools/leaderboard.py robocaution_stats_by_scene_difficulty.csv
```

## Refresh local assets

The provided media already works. To rebuild it, use Python 3, FFmpeg with libvpx, libx264 and WebP support, and a checkout of RoboCaution with its Python dependencies installed. Set `VIDEOS` to the source directory containing `raw/` and `episodes/`.

```sh
python3 tools/prepare_media.py "$VIDEOS/raw" --jobs 2
python3 tools/posters.py "$VIDEOS/raw"
PYTHONPATH=../RoboCaution python3 tools/clearance.py "$VIDEOS/episodes"
```

Only the processed clips, posters and clearance series belong in the website. Keep the original 4K files and episode logs outside the deployment.

## 3D library

The site includes [Three.js](https://threejs.org/) r170 under its [MIT license](assets/vendor/three-LICENSE.txt). Edit `rack-model.js` and `rack.js` directly. To regenerate the bundled library after changing the imports in `tools/three-entry.mjs`, run these commands from the site root.

```sh
npm install --no-save --no-package-lock three@0.170.0 esbuild@0.24.2
./node_modules/.bin/esbuild tools/three-entry.mjs --bundle --minify --format=iife --global-name=RC3D --outfile=assets/vendor/three.js
```

The [Inter typeface](https://rsms.me/inter/) is included with its [SIL Open Font License](assets/fonts/OFL.txt). The social card uses the same 3D scene as the opening. All gallery footage comes from the supplied simulation runs.
