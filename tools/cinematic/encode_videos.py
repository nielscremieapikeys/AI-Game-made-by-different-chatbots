#!/usr/bin/env python3
"""Encode and verify the original BAYSIDE Blender frame sequences.

The script uses only Python's standard library and local FFmpeg/ffprobe binaries.
It never downloads assets and refuses incomplete frame sequences.
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
from fractions import Fraction
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCENES = [
    ('island-arrival', '01-island-arrival'),
    ('city-traffic', '02-city-traffic'),
    ('beach-life', '03-beach-life'),
    ('rainy-downtown', '04-rainy-downtown'),
    ('night-traffic', '05-night-traffic'),
    ('sports-car', '06-sports-car'),
    ('coastal-highway', '07-coastal-highway'),
]
FPS = 24
FRAME_COUNT = 240
WIDTH = 1920
HEIGHT = 1080


def run(command):
    result = subprocess.run([str(item) for item in command], capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(f"Command failed ({result.returncode}): {' '.join(map(str, command))}\n{result.stderr}")
    return result.stdout


def probe(ffprobe, path):
    data = json.loads(run([
        ffprobe, '-v', 'error', '-show_streams', '-show_format', '-of', 'json', path,
    ]))
    stream = next((item for item in data['streams'] if item.get('codec_type') == 'video'), None)
    if stream is None:
        raise RuntimeError(f'No video stream in {path}')
    return {
        'codec': stream.get('codec_name'),
        'width': stream.get('width'),
        'height': stream.get('height'),
        'fps': stream.get('avg_frame_rate'),
        'pixel_format': stream.get('pix_fmt'),
        'duration_seconds': round(float(data['format']['duration']), 3),
        'container_frames': int(stream.get('nb_frames', 0)),
    }


def motion_hashes(ffmpeg, path):
    output = run([ffmpeg, '-v', 'error', '-i', path, '-f', 'framemd5', '-'])
    lines = [line for line in output.splitlines() if line and not line.startswith('#')]
    hashes = [line.rsplit(',', 1)[-1].strip() for line in lines]
    if len(hashes) != FRAME_COUNT:
        raise RuntimeError(f'Expected {FRAME_COUNT} decoded frames in {path}, got {len(hashes)}')
    longest_repeat = 1
    current_repeat = 1
    for previous, current in zip(hashes, hashes[1:]):
        if previous == current:
            current_repeat += 1
            longest_repeat = max(longest_repeat, current_repeat)
        else:
            current_repeat = 1
    unique = len(set(hashes))
    if unique < 200 or longest_repeat > 12:
        raise RuntimeError(f'Insufficient motion in {path}: {unique} unique frames, longest repeat {longest_repeat}')
    return {'decoded_frames': len(hashes), 'unique_frame_hashes': unique, 'longest_identical_run': longest_repeat}


def verify(ffmpeg, ffprobe, path, expected_codec):
    details = probe(ffprobe, path)
    if details['codec'] != expected_codec:
        raise RuntimeError(f"Wrong codec for {path}: {details['codec']} != {expected_codec}")
    if (details['width'], details['height']) != (WIDTH, HEIGHT):
        raise RuntimeError(f'Wrong dimensions for {path}: {details}')
    if Fraction(details['fps']) != FPS:
        raise RuntimeError(f'Wrong frame rate for {path}: {details["fps"]}')
    if abs(details['duration_seconds'] - FRAME_COUNT / FPS) > 0.1:
        raise RuntimeError(f'Wrong duration for {path}: {details["duration_seconds"]}')
    if details['pixel_format'] != 'yuv420p':
        raise RuntimeError(f'Wrong pixel format for {path}: {details["pixel_format"]}')
    run([ffmpeg, '-v', 'error', '-i', path, '-f', 'null', '-'])
    details.update(motion_hashes(ffmpeg, path))
    return details


def encode_scene(ffmpeg, ffprobe, frame_root, output_root, scene_id, prefix):
    frame_dir = frame_root / prefix
    expected = [frame_dir / f'frame_{frame:04d}.png' for frame in range(1, FRAME_COUNT + 1)]
    missing = [str(path) for path in expected if not path.is_file()]
    if missing:
        raise RuntimeError(f'{scene_id} has {len(missing)} missing frames; first missing: {missing[0]}')
    output_root.mkdir(parents=True, exist_ok=True)
    mp4 = output_root / f'{prefix}.mp4'
    webm = output_root / f'{prefix}.webm'
    poster = output_root / f'{prefix}.jpg'
    pattern = str(frame_dir / 'frame_%04d.png')
    run([
        ffmpeg, '-y', '-framerate', FPS, '-start_number', 1, '-i', pattern,
        '-frames:v', FRAME_COUNT, '-c:v', 'libx264', '-preset', 'fast', '-crf', '18',
        '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4,
    ])
    run([
        ffmpeg, '-y', '-framerate', FPS, '-start_number', 1, '-i', pattern,
        '-frames:v', FRAME_COUNT, '-c:v', 'libvpx-vp9', '-crf', '32', '-b:v', '0',
        '-deadline', 'good', '-cpu-used', '4', '-row-mt', '1', '-threads', 2,
        '-pix_fmt', 'yuv420p', '-an', webm,
    ])
    run([ffmpeg, '-y', '-ss', '5', '-i', mp4, '-frames:v', 1, '-q:v', '2', poster])
    report = {
        'scene_id': scene_id,
        'source': 'original procedural Blender render; no external assets',
        'mp4': verify(ffmpeg, ffprobe, mp4, 'h264'),
        'webm': verify(ffmpeg, ffprobe, webm, 'vp9'),
        'poster_fallback': poster.name,
    }
    print(json.dumps(report, indent=2), flush=True)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--frames', type=Path, default=Path(tempfile.gettempdir()) / 'bayside-original-frames-final-v1')
    parser.add_argument('--output', type=Path, default=ROOT / 'public' / 'assets' / 'cinematic')
    parser.add_argument('--report', type=Path, default=ROOT / 'docs' / 'cinematic' / 'media-report.json')
    parser.add_argument('--ffmpeg', default=shutil.which('ffmpeg') or 'ffmpeg')
    parser.add_argument('--ffprobe', default=shutil.which('ffprobe') or 'ffprobe')
    parser.add_argument('--scene', choices=[item[0] for item in SCENES])
    options = parser.parse_args()
    selected = [item for item in SCENES if options.scene is None or item[0] == options.scene]
    reports = []
    for scene_id, prefix in selected:
        reports.append(encode_scene(options.ffmpeg, options.ffprobe, options.frames, options.output, scene_id, prefix))
        options.report.parent.mkdir(parents=True, exist_ok=True)
        options.report.write_text(json.dumps({
            'generator': 'tools/cinematic/render_scenes.py',
            'external_assets_used': False,
            'specification': {'width': WIDTH, 'height': HEIGHT, 'fps': FPS, 'frames': FRAME_COUNT, 'seconds': FRAME_COUNT / FPS},
            'scenes': reports,
        }, indent=2) + '\n', encoding='utf-8')
    print(f'ENCODED_AND_VERIFIED {len(reports)} scene(s)', flush=True)


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        print(f'ENCODE_FAILED: {error}', file=sys.stderr)
        raise
