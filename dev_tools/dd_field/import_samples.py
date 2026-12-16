"""Merge explicitly reviewed local crops into training, retaining validation."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import re

import numpy as np
from PIL import Image


def merge(data, labels, train, validation, output):
    with np.load(train, allow_pickle=False) as archive:
        original = {key: archive[key] for key in archive.files}
    with np.load(validation, allow_pickle=False) as archive:
        excluded = {hashlib.sha256(im.tobytes()).digest() for im in archive["tiles"]}
    names = original["names"].tolist()
    images, targets = [], []
    seen = {hashlib.sha256(im.tobytes()).digest() for im in original["tiles"]}
    rows = list(csv.DictReader(Path(labels).open(encoding="utf-8-sig", newline="")))
    for row in rows:
        sample, label = row["sample"], row["label"]
        if row.get("reviewed") != "yes" or not re.fullmatch("[a-f0-9]{24}", sample):
            raise ValueError("CSV contains an unreviewed or invalid sample")
        if label not in names:
            raise ValueError("Train a revised class list before adding new unit names")
        meta = json.loads((Path(data) / (sample + ".json")).read_text(encoding="utf-8"))
        if meta["crop"] != sample + ".png":
            raise ValueError("Sample path mismatch")
        with Image.open(Path(data) / (sample + ".png")) as im:
            if im.size != (64, 56):
                raise ValueError("Expected 64x56 crop")
            tile = np.asarray(im.convert("RGB"))[:, :, ::-1].copy()
        digest = hashlib.sha256(tile.tobytes()).digest()
        if digest in seen or digest in excluded:
            continue
        images.append(tile)
        targets.append(names.index(label))
        seen.add(digest)
    if not images:
        raise ValueError("No new reviewed samples")
    # Keep original training coordinates. New records have separate CSV provenance.
    original["tiles"] = np.concatenate((original["tiles"], images))
    original["targets"] = np.concatenate((original["targets"], targets))
    if "coords" in original:
        original["coords"] = np.concatenate((original["coords"], np.full((len(images), 4), -1)))
    if Path(output).exists():
        raise FileExistsError("Choose a new output file")
    np.savez_compressed(output, **original)
    Path(str(output)+".review.json").write_text(json.dumps(dict(
        added=len(images), total=len(original["tiles"]), source=str(labels),
        note="Split new recording sessions into a separate test set before release")))
    return len(images)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for name in ("data", "labels", "train", "validation", "output"):
        parser.add_argument("--"+name, required=True)
    args = parser.parse_args()
    print("Added", merge(**vars(args)))
