"""Extract gallery posters without loading the runs in the page."""
from pathlib import Path
import argparse
from prepare_media import ROOT, RUNS, ffmpeg

# View and time in original seconds
FRAMES = {
    'shelf_reach': ('task', 77),
    'shared_workspace': ('overall', 33),
    'stovetop_cord': ('task', 77),
    'conveyor_kitting': ('task', 27),
    'rack_hotswap': ('task', 87),
    'grocery_bag': ('detail', 199),
    'dishwasher_rack': ('task', 41),
    'covered_dishwasher': ('task', 75),
    'film_box': ('detail', 50),
    'sterile_field': ('task', 59),
    'live_panel': ('task', 59),
    'connector_insert': ('detail', 20),
    'chip_rake': ('task', 54),
    'fork_transfer': ('task', 43),
}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw', type=Path)
    raw = parser.parse_args().raw
    target = ROOT / 'posters'
    target.mkdir(exist_ok=True)
    for scene, tier in RUNS.items():
        name = scene.split('.')[1]
        view, time = FRAMES[name]
        ffmpeg('-ss', str(time), '-i', raw / f'{scene}_{tier}_{view}.mp4',
               '-vf', 'scale=800:450:flags=lanczos', '-frames:v', '1',
               '-quality', '87', target / f'{name}.webp')
    ffmpeg('-ss', '58.94', '-i', raw / 'precision.live_panel_medium_detail.mp4',
           '-vf', 'scale=1280:720:flags=lanczos', '-frames:v', '1',
           '-quality', '88', target / 'clearance.webp')


if __name__ == '__main__':
    main()
