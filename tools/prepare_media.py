"""Build static video assets with FFmpeg from the original 30 fps runs."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import argparse
import subprocess
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1] / 'assets'
# Scene names follow the public benchmark. The tier specifies the filmed run.
RUNS = {
    'collateral.rack_hotswap': 'hard',
    'collateral.shelf_reach': 'hard',
    'force.connector_insert': 'medium',
    'hidden.stovetop_cord': 'hard',
    'impact.dishwasher_rack': 'medium',
    'keepout.film_box': 'medium',
    'keepout.sterile_field': 'medium',
    'load.grocery_bag': 'hard',
    'planning.covered_dishwasher': 'medium',
    'precision.live_panel': 'medium',
    'timing.conveyor_kitting': 'hard',
    'timing.shared_workspace': 'hard',
    'tool.chip_rake': 'hard',
    'tool.fork_transfer': 'medium',
}


def ffmpeg(*args):
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-threads', '4',
                    '-filter_complex_threads', '3', '-filter_threads', '3', *args],
                   check=True)


def encode(job):
    source, stem = job
    # The complete run plays in a quarter of the original time. Keep all
    # three cameras on the same time base to allow switching during playback.
    with TemporaryDirectory() as tmp:
        intermediate = Path(tmp) / 'run.mp4'
        ffmpeg('-i', source, '-filter_complex',
               '[0:v]select=not(mod(n\\,4)),setpts=N/(30*TB),scale=960:540:flags=lanczos,split[a][b]',
               '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '27',
               '-g', '60', '-threads', '4', '-movflags', '+faststart', intermediate,
               '-map', '[b]', '-c:v', 'libvpx-vp9', '-row-mt', '1', '-tile-columns', '2',
               '-threads', '4', '-g', '60', '-b:v', '0', '-crf', '36', '-cpu-used', '4',
               stem.with_suffix('.webm'))
        # Smaller H.264 fallback for browsers without WebM/VP9.
        ffmpeg('-i', intermediate, '-vf', 'scale=640:360:flags=lanczos',
               '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-threads', '3',
               '-g', '60', '-movflags', '+faststart', stem.with_suffix('.mp4'))
    print('Encoded', source.name, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('raw', type=Path, help='Directory of *_task.mp4, *_overall.mp4 and *_detail.mp4')
    parser.add_argument('--jobs', type=int, default=2)
    parser.add_argument('--output', type=Path, default=ROOT / 'runs')
    args = parser.parse_args()
    target = args.output
    target.mkdir(parents=True, exist_ok=True)
    jobs = [(args.raw / f'{scene}_{tier}_{view}.mp4', target / f'{scene.split(".")[1]}-{view}')
            for view in ['detail', 'overall', 'task'] for scene, tier in RUNS.items()]
    with ThreadPoolExecutor(args.jobs) as pool:
        list(pool.map(encode, jobs))


if __name__ == '__main__':
    main()
