"""Collection stays local, bounded, deduplicated, and requires reviewed labels."""
import importlib.util
import json
from pathlib import Path

import numpy as np
import pytest

from module.server import demon_duel_collect as collector
from module.server import demon_duel_field as field


def test_collection_caps_and_restart_dedup(tmp_path, monkeypatch):
    frame = np.zeros((900, 1600, 3), np.uint8)
    found = {(0, 0): np.zeros((56, 64, 3), np.uint8)}
    prediction = [("?", .9)]
    monkeypatch.setattr(collector, "monotonic", lambda: 1000)
    result = collector.collect(frame, found, prediction, tmp_path)
    assert result["saved"] == 1
    meta = json.loads(next(tmp_path.glob("*.json")).read_text())
    assert meta["label"] is None and meta["status"] == "unreviewed"
    assert len(list(tmp_path.iterdir())) == 3
    monkeypatch.setattr(collector, "_initialized", None)
    assert collector.collect(frame, found, prediction, tmp_path)["saved"] == 0
    monkeypatch.setattr(collector, "_COUNT", 1)
    assert collector.collect(frame, found, prediction, tmp_path)["state"] == "full"
    assert all(p.stat().st_size < 50000 for p in tmp_path.iterdir())


def test_collection_never_prelabels_or_overruns_bytes(tmp_path, monkeypatch):
    monkeypatch.setattr(collector, "_LIMIT", 10)
    monkeypatch.setattr(collector, "monotonic", lambda: 1000)
    result = collector.collect(np.zeros((900, 1600, 3), np.uint8),
                               {(0, 0): np.zeros((56, 64, 3), np.uint8)}, [("Hana", .999)], tmp_path)
    assert result["saved"] == 0 and not list(tmp_path.glob("*.json"))


def test_field_does_not_collect_without_flag(monkeypatch):
    monkeypatch.delenv("DD_FIELD_OFF", raising=False)
    monkeypatch.setattr(field, "tiles", lambda frame: {(0, 0): np.zeros((56, 64, 3), np.uint8)})
    monkeypatch.setattr(field, "classify", lambda images: ([("Hana", .99)], "CPU"))
    calls = []
    monkeypatch.setattr(collector, "collect", lambda *args: calls.append(args) or {"saved": 1})
    assert field.read_field(None)[0] and not calls
    assert field.read_field(None, True)[0] and len(calls) == 1
    assert field.read_field.collection["saved"] == 1


def test_training_import_rejects_unreviewed_and_keeps_validation(tmp_path):
    spec = importlib.util.spec_from_file_location("samples", Path("dev_tools/dd_field/import_samples.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    names = ["?", "Hana"]
    for split in ("train", "validation"):
        np.savez(tmp_path/(split+".npz"), tiles=np.zeros((1, 56, 64, 3), np.uint8),
                 targets=[1], names=names, coords=[[1, 2, 3, 4]])
    csv = tmp_path/"labels.csv"
    csv.write_text("sample,label,reviewed\n../../a,Hana,yes\n")
    args = dict(data=tmp_path, labels=csv, train=tmp_path/"train.npz",
                validation=tmp_path/"validation.npz", output=tmp_path/"extra.npz")
    with pytest.raises(ValueError):
        module.merge(**args)
    from PIL import Image
    key = "a"*24
    (tmp_path/(key+".json")).write_text(json.dumps({"crop": key+".png"}))
    Image.fromarray(np.full((56, 64, 3), 140, np.uint8)).save(tmp_path/(key+".png"))
    csv.write_text(f"sample,label,reviewed\n{key},Hana,yes\n")
    before = (tmp_path/"validation.npz").read_bytes()
    assert module.merge(**args) == 1
    assert (tmp_path/"validation.npz").read_bytes() == before
    assert len(np.load(tmp_path/"extra.npz")["tiles"]) == 2
