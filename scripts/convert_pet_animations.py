#!/usr/bin/env python3
"""Render Pocket Potions layered pet clips into transparent PNG frame sequences.

Requires Pillow. The input is the extracted app asset directory; only generated
PNG frames, the store illustrations, and a small animation manifest are written
to the clone.
"""

from __future__ import annotations

import argparse
import json
import math
import plistlib
import re
import shutil
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

from PIL import Image


PET_ASSETS: dict[str, dict[str, Any]] = {
    "blackstallion": {
        "prefix": "blackstallion",
        "clips": {"main": ("pet_blackstallion.xml", "pet_blackstallion.plist"), "ripe": ("pet_blackstallion-ripe.xml", "pet_blackstallion.plist")},
    },
    "dragon": {
        "prefix": "dragon",
        "clips": {
            "main": ("pet_dragon.xml", "pet_dragon.plist"),
            "idle": ("pet_dragon-idle.xml", "pet_dragon.plist"),
            "ripe": ("pet_dragon-ripe.xml", "pet_dragon.plist"),
        },
    },
    "eagle": {
        "prefix": "eagle",
        "clips": {"main": ("pet_eagle.xml", "pet_eagle.plist"), "ripe": ("pet_eagle-ripe.xml", "pet_eagle.plist")},
    },
    "icedragon": {
        "prefix": "icedragon",
        "rig": "pet_dragon_rig.json",
        "clips": {"main": ("pet_icedragon.xml", "pet_icedragon.plist")},
    },
    "lion": {
        "prefix": "lion",
        "clips": {"main": ("pet_lion.xml", "pet_lion.plist"), "ripe": ("pet_lion-ripe.xml", "pet_lion.plist")},
    },
    "owl": {
        "prefix": "owl",
        "clips": {"main": ("pet_owl.xml", "pet_owl.plist"), "ripe": ("pet_owl-ripe.xml", "pet_owl.plist")},
    },
    "phoenix": {
        "prefix": "pheonix",
        "clips": {"main": ("pet_pheonix.xml", "pet_pheonix.plist"), "ripe": ("pet_pheonix-ripe.xml", "pet_pheonix.plist")},
    },
    "pony": {
        "prefix": "pony",
        "clips": {"main": ("pet_pony.xml", "pet_pony.plist"), "ripe": ("pet_pony-ripe.xml", "pet_pony_store.plist")},
    },
    "redbobcat": {
        "prefix": "redbobcat",
        "clips": {"main": ("pet_redbobcat.xml", "pet_redbobcat.plist")},
    },
    "shadowcat": {
        "prefix": "shadowcat",
        "clips": {"main": ("pet_shadowcat.xml", "pet_shadowcat.plist"), "ripe": ("pet_shadowcat-ripe.xml", "pet_shadowcat.plist")},
    },
    "snowleopard": {
        "prefix": "snowleopard",
        "clips": {"main": ("pet_snowleopard.xml", "pet_snowleopard.plist"), "ripe": ("pet_snowleopard-ripe.xml", "pet_snowleopard.plist")},
    },
    "spider": {
        "prefix": "spider",
        "clips": {"main": ("pet_spider.xml", "pet_spider.plist")},
    },
    "turkey": {
        "prefix": "turkey",
        "clips": {"main": ("pet_turkey.xml", "pet_turkey.plist")},
    },
    "unicorn": {
        "prefix": "unicorn",
        "clips": {"main": ("pet_unicorn.xml", "pet_unicorn.plist"), "ripe": ("pet_unicorn-ripe.xml", "pet_unicorn.plist")},
    },
    "wolf": {
        "prefix": "wolf",
        "clips": {"main": ("pet_wolf.xml", "pet_wolf.plist"), "ripe": ("pet_wolf-ripe.xml", "pet_wolf.plist")},
    },
}

CUSTOM_PET_IDS = {
    "blackstallion": "pet_blackstallion",
    "dragon": "pet_dragon",
    "eagle": "pet_eagle",
    "icedragon": "pet_icedragon",
    "lion": "pet_lion",
    "owl": "pet_owl",
    "phoenix": "pet_pheonix",
    "pony": "pet_pony",
    "redbobcat": "pet_redbobcat",
    "shadowcat": "pet_shadowcat",
    "snowleopard": "pet_snowleopard",
    "spider": "pet_spider",
    "turkey": "pet_turkey",
    "unicorn": "pet_unicorn",
    "wolf": "pet_wolf",
}

OUTPUT_SIZE = 192
OVERSAMPLE = 2
GROUND_LINE = 0.85
BODY_FILL = 0.82


def numbers(value: str) -> list[float]:
    return [float(item) for item in re.findall(r"-?\d+(?:\.\d+)?", value)]


def asset_key(name: str) -> str:
    stem = name.lower()
    while stem.endswith(".png"):
        stem = stem[:-4]
    if stem.startswith("n_"):
        stem = stem[2:]
    return re.sub(r"[^a-z0-9]", "", stem)


def parse_atlas(path: Path) -> dict[str, dict[str, Any]]:
    with path.open("rb") as stream:
        atlas = plistlib.load(stream)
    return atlas["frames"]


def sprite_from_atlas(sheet: Image.Image, entry: dict[str, Any]) -> Image.Image:
    x, y, width, height = (int(round(value)) for value in numbers(entry["frame"]))
    rotated = bool(entry.get("rotated"))
    if rotated:
        packed = sheet.crop((x, y, x + height, y + width))
        sprite = packed.rotate(90, expand=True, resample=Image.Resampling.BICUBIC)
    else:
        sprite = sheet.crop((x, y, x + width, y + height))

    source_rect = numbers(entry.get("sourceColorRect", "{{0,0},{0,0}}"))
    source_size = numbers(entry.get("sourceSize", "{0,0}"))
    if len(source_rect) == 4 and len(source_size) == 2:
        sx, sy, sw, sh = (int(round(value)) for value in source_rect)
        full_w, full_h = (int(round(value)) for value in source_size)
        if (sw, sh) != (full_w, full_h) or sx or sy:
            full = Image.new("RGBA", (full_w, full_h), (0, 0, 0, 0))
            full.alpha_composite(sprite.convert("RGBA"), (sx, sy))
            return full
    return sprite.convert("RGBA")


def parse_key(key: ET.Element) -> tuple[float, float, float, float, float, float]:
    position = numbers(key.attrib["position"])
    scale = numbers(key.attrib["scale"])
    return (
        position[0],
        position[1],
        float(key.attrib.get("rotation", "0")),
        scale[0] / 100,
        scale[1] / 100,
        max(0, min(1, float(key.attrib.get("alpha", "100")) / 100)),
    )


def transformed_bounds(
    width: float,
    height: float,
    anchor_x: float,
    anchor_y: float,
    values: tuple[float, float, float, float, float, float],
) -> list[tuple[float, float]]:
    pos_x, pos_y, rotation, scale_x, scale_y, _ = values
    angle = math.radians(rotation)
    anchor_u = anchor_x * width
    anchor_v = (1 - anchor_y) * height
    result = []
    for u, v in ((0, 0), (width, 0), (0, height), (width, height)):
        local_x = (u - anchor_u) * scale_x
        local_y = (anchor_v - v) * scale_y
        result.append((
            pos_x + math.cos(angle) * local_x - math.sin(angle) * local_y,
            pos_y + math.sin(angle) * local_x + math.cos(angle) * local_y,
        ))
    return result


def transformed_layer(
    source: Image.Image,
    anchor_x: float,
    anchor_y: float,
    values: tuple[float, float, float, float, float, float],
    px_per_unit: float,
    canvas_center_x: float,
    canvas_ground_y: float,
) -> tuple[Image.Image, tuple[int, int]]:
    pos_x, pos_y, rotation, scale_x, scale_y, alpha = values
    width = max(1, round(source.width * scale_x * px_per_unit))
    height = max(1, round(source.height * scale_y * px_per_unit))
    layer = source.resize((width, height), Image.Resampling.LANCZOS)
    anchor_u = anchor_x * width
    anchor_v = (1 - anchor_y) * height
    original_center_x = width / 2
    original_center_y = height / 2
    layer = layer.rotate(rotation, resample=Image.Resampling.BICUBIC, expand=True)

    angle = math.radians(rotation)
    delta_x = anchor_u - original_center_x
    delta_y = anchor_v - original_center_y
    rotated_anchor_x = layer.width / 2 + math.cos(angle) * delta_x + math.sin(angle) * delta_y
    rotated_anchor_y = layer.height / 2 - math.sin(angle) * delta_x + math.cos(angle) * delta_y
    target_anchor_x = canvas_center_x + pos_x * px_per_unit
    target_anchor_y = canvas_ground_y - pos_y * px_per_unit
    left = round(target_anchor_x - rotated_anchor_x)
    top = round(target_anchor_y - rotated_anchor_y)
    if alpha < 1:
        layer.putalpha(layer.getchannel("A").point(lambda value: round(value * alpha)))
    return layer, (left, top)


def render_clip(
    source_dir: Path,
    frame_dir: Path,
    xml_name: str,
    plist_name: str,
    rig_path: Path,
) -> dict[str, Any]:
    xml_path = source_dir / xml_name
    atlas_path = source_dir / plist_name
    rig = json.loads(rig_path.read_text(encoding="utf-8-sig"))
    atlas = parse_atlas(atlas_path)
    sheet_name = atlas_path.stem.removesuffix("_store") + ".png"
    sheet = Image.open(source_dir / sheet_name).convert("RGBA")
    root = ET.parse(xml_path).getroot()
    clip_duration = float(root.attrib.get("clipDuration", "1"))
    frame_duration = float(root.attrib.get("frameDuration", "0.033333333333"))

    atlas_names = {asset_key(name): name for name in atlas}
    tracks: dict[str, list[tuple[float, float, float, float, float, float]]] = {}
    track_atlas_names: dict[str, str] = {}
    for layer in root.findall("layer"):
        name = layer.attrib.get("name", "")
        atlas_name = atlas_names.get(asset_key(name))
        if not atlas_name:
            # A few clips reference optional talisman decorations absent from the
            # extracted bundle. The character remains complete without them.
            continue
        tracks[name] = [parse_key(key) for key in layer.findall("key")]
        track_atlas_names[name] = atlas_name

    rig_layers = []
    for rig_layer in rig.get("layers", []):
        track_name = next((name for name in tracks if asset_key(name) == asset_key(rig_layer.get("name", ""))), None)
        if track_name:
            rig_layers.append({**rig_layer, "name": track_name, "atlasName": track_atlas_names[track_name]})
    if not rig_layers:
        raise ValueError(f"No atlas-backed layers found for {xml_name}")
    frame_count = max((len(keys) for keys in tracks.values()), default=0)
    frame_count = frame_count or max(1, round(clip_duration / frame_duration))

    sprites: dict[str, Image.Image] = {}
    frame_metadata: dict[str, tuple[float, float, float, float]] = {}
    world_points: list[tuple[float, float]] = []
    for layer in rig_layers:
        name = layer["name"]
        sprite = sprite_from_atlas(sheet, atlas[layer["atlasName"]])
        sprites[name] = sprite
        frame_metadata[name] = (sprite.width, sprite.height, float(layer["anchorX"]), float(layer["anchorY"]))
        for values in tracks[name]:
            world_points.extend(transformed_bounds(sprite.width, sprite.height, *frame_metadata[name][2:], values))

    min_x = min(point[0] for point in world_points)
    max_x = max(point[0] for point in world_points)
    min_y = min(point[1] for point in world_points)
    max_y = max(point[1] for point in world_points)
    model_span = max(max_x - min_x, max_y - min_y, 1)
    px_per_unit = OUTPUT_SIZE * BODY_FILL / model_span
    canvas_size = OUTPUT_SIZE * OVERSAMPLE
    layer_scale = px_per_unit * OVERSAMPLE
    center_x = canvas_size / 2
    ground_y = canvas_size * GROUND_LINE

    frame_dir.mkdir(parents=True, exist_ok=True)
    for frame_index in range(frame_count):
        canvas = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        for layer in rig_layers:
            name = layer["name"]
            values_list = tracks[name]
            values = values_list[min(frame_index, len(values_list) - 1)]
            drawn, position = transformed_layer(
                sprites[name],
                float(layer["anchorX"]),
                float(layer["anchorY"]),
                values,
                layer_scale,
                center_x,
                ground_y + min_y * layer_scale,
            )
            canvas.alpha_composite(drawn, position)
        final = canvas.resize((OUTPUT_SIZE, OUTPUT_SIZE), Image.Resampling.LANCZOS)
        final.save(frame_dir / f"frame_{frame_index:03}.png", optimize=True)

    return {
        "frameDurationSec": frame_duration,
        "durationSec": round(frame_count * frame_duration, 4),
        "frames": frame_count,
        "frames": [f"./textures/pets/imported/{frame_dir.parent.name}/{frame_dir.name}/frame_{index:03}.png" for index in range(frame_count)],
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True, help="Extracted app assets directory")
    parser.add_argument("--public-root", type=Path, default=Path("public"), help="Clone public directory")
    parser.add_argument("--manifest", type=Path, default=Path("src/data/pets/pet-animations.json"))
    parser.add_argument(
        "--custom-manifest",
        type=Path,
        default=Path("variants/custom/src/data/pets/pet-animations.json"),
        help="Pet-id aliases for the Pocket Potions custom clone",
    )
    args = parser.parse_args()

    source_dir = args.source.resolve()
    public_root = args.public_root.resolve()
    manifest: dict[str, Any] = {}
    for pet_id, config in PET_ASSETS.items():
        prefix = config["prefix"]
        rig_path = source_dir / config.get("rig", f"pet_{prefix}_rig.json")
        if not rig_path.exists():
            raise FileNotFoundError(f"Missing rig file: {rig_path}")
        destination = public_root / "textures" / "pets" / "imported" / pet_id
        store_image = source_dir / f"pet_{prefix}-store.png"
        if not store_image.exists():
            raise FileNotFoundError(f"Missing store image: {store_image}")
        destination.mkdir(parents=True, exist_ok=True)
        shutil.copy2(store_image, destination / "store.png")

        clips: dict[str, Any] = {}
        for clip_name, (xml_name, plist_name) in config["clips"].items():
            clip = render_clip(
                source_dir,
                destination / clip_name,
                xml_name,
                plist_name,
                rig_path,
            )
            clips[clip_name] = clip
            print(f"{pet_id}/{clip_name}: {len(clip['frames'])} frames")

        idle_clip = "idle" if "idle" in clips else "main"
        manifest[pet_id] = {
            "idleClip": idle_clip,
            "happyClip": "ripe" if "ripe" in clips else idle_clip,
            "clips": clips,
        }

    args.manifest.parent.mkdir(parents=True, exist_ok=True)
    args.manifest.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote animation manifest: {args.manifest}")
    custom_manifest = {CUSTOM_PET_IDS[pet_id]: animation for pet_id, animation in manifest.items()}
    args.custom_manifest.parent.mkdir(parents=True, exist_ok=True)
    args.custom_manifest.write_text(json.dumps(custom_manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote custom-clone animation manifest: {args.custom_manifest}")


if __name__ == "__main__":
    main()
