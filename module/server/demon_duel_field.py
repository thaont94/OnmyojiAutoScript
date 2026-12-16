"""Local Global 7 classifier for stationary units on the player's two rows."""
import json
import logging
import os
from functools import lru_cache
from pathlib import Path

MODEL = Path(__file__).with_name("dd_field.onnx")
MIN_SCORE = .97
log = logging.getLogger(__name__)


def tiles(frame):
    """Anchor below complete gold bars. Coordinates are in a 1600x900 view."""
    import cv2
    import numpy as np

    view = frame if frame.shape[:2] == (900, 1600) else cv2.resize(
        frame, (1600, 900), interpolation=cv2.INTER_AREA)
    hsv = cv2.cvtColor(view[300:590, 280:1310], cv2.COLOR_BGR2HSV)
    mask = cv2.inRange(hsv, (14, 85, 193), (35, 255, 255))
    mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((1, 6), np.uint8))
    rows = [(402, (465, 594, 724, 855, 983, 1113)),
            (535, (430, 573, 716, 859, 1002, 1145))]
    found = {}
    for contour in cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)[0]:
        x, y, w, h = cv2.boundingRect(contour)
        if not (63 <= w <= 77 and 5 <= h <= 12):
            continue
        x += 280 + w // 2
        y += 300 + h // 2
        for row, (cy, centers) in enumerate(rows):
            if abs(y - cy) > 4:
                continue
            for column, cx in enumerate(centers):
                if abs(x - cx) <= 8:
                    crop = view[y+22:y+126, x-61:x+61]
                    found[row, column] = cv2.resize(crop, (64, 56), interpolation=cv2.INTER_AREA)
    return found


@lru_cache(maxsize=2)
def _session(cpu=False):
    import onnxruntime as ort

    options = ort.SessionOptions()
    options.intra_op_num_threads = 2
    options.execution_mode = ort.ExecutionMode.ORT_SEQUENTIAL
    providers = ["CPUExecutionProvider"]
    if not cpu:
        available = ort.get_available_providers()
        if "DmlExecutionProvider" in available:
            options.enable_mem_pattern = False
            providers.insert(0, ("DmlExecutionProvider", {"device_id": os.getenv("DD_GPU_ID", "0")}))
        elif "CUDAExecutionProvider" in available:
            providers.insert(0, "CUDAExecutionProvider")
    session = ort.InferenceSession(str(MODEL), options, providers=providers)
    return session, json.loads(session.get_modelmeta().custom_metadata_map["names"])


_cpu_only = False


def classify(crops):
    """Run one batch for both rows. The OCR gate serializes calls."""
    import numpy as np

    global _cpu_only
    batch = np.ascontiguousarray(np.stack(crops).transpose(0, 3, 1, 2), dtype=np.float32) / 255
    try:
        session, names = _session(_cpu_only)
        logits = session.run(None, {"tiles": batch})[0]
    except Exception:
        if _cpu_only:
            raise
        _cpu_only = True
        log.warning("DD field acceleration unavailable, retrying on CPU", exc_info=True)
        session, names = _session(True)
        logits = session.run(None, {"tiles": batch})[0]
    probs = np.exp(logits - logits.max(axis=1, keepdims=True))
    probs /= probs.sum(axis=1, keepdims=True)
    device = session.get_providers()[0].replace("ExecutionProvider", "")
    return [(names[p.argmax()], float(p.max())) for p in probs], device


def read_field(frame, collect_samples=False):
    read_field.collection = {"state": "idle"}
    if os.getenv("DD_FIELD_OFF") == "1":
        return [], "off"
    found = tiles(frame)
    if not found:
        return [], "idle"
    predictions, device = classify(list(found.values()))
    if collect_samples:
        from module.server.demon_duel_collect import collect
        read_field.collection = collect(frame, found, predictions)
    lines = []
    for (row, col), (name, score) in zip(found, predictions):
        if name == "?" or not score >= MIN_SCORE:
            continue
        x = ((465, 594, 724, 855, 983, 1113), (430, 573, 716, 859, 1002, 1145))[row][col]
        lines.append(dict(text=name, score=round(score, 4), hud="unit", row=row, column=col,
                          x=x / 1600, y=((402, 535)[row]+74) / 900, w=122/1600, h=104/900))
    return lines, device


read_field.collection = {"state": "off", "total": 0}
