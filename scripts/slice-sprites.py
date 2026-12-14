#!/usr/bin/env python3
"""Slice the cat sprite sheet into individual transparent PNG frames.

Source art: Cute Cat Workspace Sprite Sheet (provided by the project owner).
Run: python3 scripts/slice-sprites.py
"""
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SOURCE = Path(
    "/Users/ubuntyou/Downloads/Cute Cat Workspace Sprite Sheet.png"
)
OUT = ROOT / "public" / "sprites" / "cat"

# x0, y0, x1, y1 in source pixels (tight-ish frames; background is flood-filled)
FRAMES = {
    "base": [(58, 70, 350, 410)],
    "working": [
        (548, 90, 742, 345),
        (742, 90, 926, 345),
        (937, 90, 1120, 345),
        (1132, 90, 1315, 345),
        (1325, 90, 1505, 345),
    ],
    "eating": [
        (50, 482, 205, 660),
        (220, 482, 390, 660),
        (395, 482, 575, 660),
        (590, 482, 745, 660),
    ],
    "idle": [
        (805, 482, 960, 665),
        (980, 482, 1148, 665),
        (1160, 482, 1335, 665),
        (1348, 482, 1512, 665),
    ],
    "walking": [
        (30, 758, 195, 945),
        (198, 758, 352, 945),
        (355, 758, 510, 945),
        (520, 758, 675, 945),
        (685, 758, 845, 945),
    ],
    "sleep": [(902, 760, 1095, 952)],
    "lovely": [(1125, 755, 1295, 952)],
    "ideas": [(1340, 755, 1510, 952)],
}


def slice_frame(image: Image.Image, box: tuple[int, int, int, int]) -> Image.Image:
    frame = image.crop(box).convert("RGBA")
    # Remove the flat panel background from the border inward. The cat is
    # outlined in black, so its white fur stays opaque.
    ImageDraw.floodfill(frame, (0, 0), (0, 0, 0, 0), thresh=28)
    ImageDraw.floodfill(frame, (frame.width - 1, 0), (0, 0, 0, 0), thresh=28)
    ImageDraw.floodfill(frame, (0, frame.height - 1), (0, 0, 0, 0), thresh=28)
    ImageDraw.floodfill(
        frame, (frame.width - 1, frame.height - 1), (0, 0, 0, 0), thresh=28
    )
    bbox = frame.getbbox()
    return frame.crop(bbox) if bbox else frame


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Source sprite sheet not found: {SOURCE}")
    image = Image.open(SOURCE).convert("RGBA")
    OUT.mkdir(parents=True, exist_ok=True)
    manifest: dict[str, list[dict[str, int | str]]] = {}
    for state, boxes in FRAMES.items():
        sliced = [slice_frame(image, box) for box in boxes]
        max_w = max(frame.width for frame in sliced) + 12
        max_h = max(frame.height for frame in sliced) + 12
        manifest[state] = []
        for index, frame in enumerate(sliced):
            canvas = Image.new("RGBA", (max_w, max_h), (0, 0, 0, 0))
            x = (max_w - frame.width) // 2
            y = max_h - frame.height - 6
            canvas.alpha_composite(frame, (x, y))
            target = OUT / f"{state}-{index}.png"
            canvas.save(target, optimize=True)
            manifest[state].append(
                {"src": f"/sprites/cat/{target.name}", "w": max_w, "h": max_h}
            )
            print(f"{target.relative_to(ROOT)} {max_w}x{max_h}")
    manifest_path = OUT / "manifest.json"
    manifest_path.write_text(
        __import__("json").dumps(manifest, indent=2) + "\n", encoding="utf-8"
    )
    print(f"{manifest_path.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
