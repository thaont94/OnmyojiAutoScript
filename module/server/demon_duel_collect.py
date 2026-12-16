"""Bounded, local-only queue of uncertain field crops for human review."""
import hashlib
import json
import os
from pathlib import Path
from functools import lru_cache
from threading import Lock
from time import monotonic, time
from uuid import uuid4

_SESSION = uuid4().hex

DEFAULT_ROOT = Path(__file__).resolve().parents[2] / "data" / "dd-training"
_LIMIT = 128 * 1024 * 1024
_COUNT = 1000
_lock = Lock()
_seen = set()
_last = -100.
_initialized = None


@lru_cache(maxsize=1)
def model_digest():
    return hashlib.sha256(Path(__file__).with_name("dd_field.onnx").read_bytes()).hexdigest()


def collect(frame, found, predictions, root=None):
    """Store at most two samples per ten seconds. Do not assign training labels."""
    import cv2
    import numpy as np

    global _last, _initialized
    root = Path(root or os.getenv("DD_DATA_DIR", str(DEFAULT_ROOT)))
    try:
        with _lock:
            if _initialized != root:
                _seen.clear()
                if root.exists():
                    _seen.update(p.stem for p in root.glob("*.json"))
                _initialized = root
                _last = -100.
            paths = list(root.glob("*")) if root.exists() else []
            size = sum(p.stat().st_size for p in paths if p.is_file())
            total = len(list(root.glob("*.json"))) if paths else 0
            status = {"saved": 0, "total": total, "bytes": size, "limit": _LIMIT}
            if total >= _COUNT or size >= _LIMIT:
                return {**status, "state": "full"}
            if monotonic() - _last < 10:
                return {**status, "state": "waiting"}
            view = cv2.resize(frame, (1600, 900), interpolation=cv2.INTER_AREA)
            context = cv2.resize(view[410:790, 320:1310], (640, 246), interpolation=cv2.INTER_AREA)
            pending = sorted(zip(found.items(), predictions), key=lambda v: (v[1][0] != "?", v[1][1]))
            for ((row, column), crop), (name, score) in pending:
                small = cv2.cvtColor(cv2.resize(crop, (9, 8)), cv2.COLOR_BGR2GRAY)
                bits = np.packbits(small[:, 1:] > small[:, :-1]).tobytes()
                key = hashlib.sha256(bits + name.encode()).hexdigest()[:24]
                if key in _seen:
                    continue
                _, image = cv2.imencode(".png", crop)
                _, board = cv2.imencode(".jpg", context, [cv2.IMWRITE_JPEG_QUALITY, 80])
                item = dict(schema=1, created=time(), row=row, column=column, suggested=name,
                            score=round(score, 5), label=None, status="unreviewed",
                            crop=key+".png", context=key+".jpg", model="dd_field.onnx", model_sha256=model_digest(), session=_SESSION)
                encoded = json.dumps(item, ensure_ascii=False).encode()
                cost = len(image) + len(board) + len(encoded)
                if size + cost > _LIMIT or total >= _COUNT:
                    break
                root.mkdir(parents=True, exist_ok=True)
                # JSON is written last and is the index of completed samples.
                (root / item["crop"]).write_bytes(image.tobytes())
                (root / item["context"]).write_bytes(board.tobytes())
                (root / (key+".json")).write_bytes(encoded)
                _seen.add(key)
                total += 1
                size += cost
                status.update(saved=status["saved"]+1, total=total, bytes=size)
                if status["saved"] == 2:
                    break
            _last = monotonic()
            return {**status, "state": "active"}
    except (OSError, ValueError):
        return {"state": "error", "saved": 0}
