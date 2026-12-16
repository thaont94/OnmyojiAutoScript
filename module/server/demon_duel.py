"""Local, read-only OCR for the browser-selected Demon Duel window."""
import re
from functools import lru_cache
from io import BytesIO
from statistics import median
from threading import Lock
from time import perf_counter

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

router = APIRouter(prefix="/tool/demon-duel", tags=["Demon Duel"])
MAX_BYTES = 2 * 1024 * 1024
_gate = Lock()


@lru_cache(maxsize=1)
def _recognizer():
    # Deliberately local even if an OAS profile points its OCR client to another computer.
    from module.ocr.ppocr import TextSystem
    return TextSystem()


def _decode(data: bytes):
    import numpy as np
    from PIL import Image

    try:
        with Image.open(BytesIO(data), formats=("JPEG", "PNG")) as image:
            w, h = image.size
            if not (320 <= w <= 1920 and 180 <= h <= 1200 and 1 <= w / h <= 3):
                raise HTTPException(422, "Hãy chọn cửa sổ trò chơi nằm ngang, từ 320×180 đến 1920×1200.")
            return np.asarray(image.convert("RGB"))[:, :, ::-1].copy()
    except (ValueError, OSError, Image.DecompressionBombError) as exc:
        raise HTTPException(422, "Khung hình không hợp lệ.") from exc


def _player_hp(frame, lines, recognizer):
    """Match the player's gold health arc, then read only that row's digits."""
    import cv2
    import numpy as np

    h, w = frame.shape[:2]
    # Sample the ring clockwise from twelve o'clock. Rivals have red arcs,
    # and a gold shop card can cover several rows when the shop is open.
    strip = cv2.resize(frame[:, round(w * 1800 / 1920):], (120, 1080))
    mask = cv2.inRange(cv2.cvtColor(strip, cv2.COLOR_BGR2HSV), (17, 100, 140), (36, 255, 255))
    angle = np.arange(100)[:, None] * (2 * np.pi / 100)
    radius = np.arange(37, 42)
    x = np.rint(75 + radius * np.sin(angle)).astype(int)
    dy = np.rint(-radius * np.cos(angle)).astype(int)
    rows = []
    for i in range(8):
        center = 111 + round(i * 93.5)
        arc = (mask[center + dy, x] > 0).sum(axis=1) >= 3
        # Fit a contiguous arc starting at the top. A flame or cursor can
        # hide the first few samples without changing the end of the arc.
        length = int(np.argmax(np.cumsum(np.where(arc, 1, -1)))) + 1
        errors = length - int(arc[:length].sum()) + int(arc[length:].sum())
        if length >= 5 and errors <= min(10, length * .2):
            rows.append((center + 19, length))
    if len(rows) != 1:
        return None
    y, length = rows[0]
    rect = (1779, y - 17, 1829, y + 17)
    digits = {l["text"]: l["score"] for l in lines
              if abs(l["x"] - .944) < .012 and abs(l["y"] - y / 1080) < .013
              and l["score"] >= .86 and re.fullmatch(r"[1-9]\d?|100", l["text"])}
    if len(digits) > 1:
        return None
    if digits:
        text, score = digits.popitem()
        hp = int(text)
    else:
        left, top, right, bottom = rect
        crop = frame[round(top*h/1080):round(bottom*h/1080), round(left*w/1920):round(right*w/1920)]
        result = recognizer.ocr_single_line(crop)
        if not result or result[1] < .93 or not re.fullmatch(r"[1-9]\d?|100", result[0].strip()):
            return None
        hp, score = int(result[0]), result[1]
    # Never estimate HP from colour alone. Reject conflicting readings during animations.
    if abs(hp - length) > (2 if score < .91 else 6):
        return None
    return ("hp", rect), (str(hp), score)


def _mark_traits(frame, lines):
    """Distinguish lit badges from grey previews on the anchored Global sidebar."""
    import numpy as np

    h, w = frame.shape[:2]

    def brightness(left, top, right, bottom):
        tile = frame[round(top*h/1080):round(bottom*h/1080),
                     round(left*w/1920):round(right*w/1920)]
        return np.percentile(tile.max(axis=2), 95)

    for line in lines:
        x, y = line["x"] * 1920, round(line["y"] * 1080)
        if not (110 < x < 211 and 160 <= y <= 784 and abs((y - 173 + 50) % 100 - 50) < 8):
            continue
        # The badge can be bronze, silver or gold. Confirm its brightness
        # against the adjacent name, never against the tier ladder below.
        icon = brightness(59, y - 6, 86, y + 31)
        name = brightness(111, y - 11, 203, y + 10)
        if icon >= 175 and name >= 150:
            line["traitState"] = "active"
        elif 85 <= icon <= 141 and 75 <= name <= 142:
            line["traitState"] = "inactive"
        else:
            line["traitState"] = "unknown"


def _global_hud(frame, lines, recognizer):
    """Refine small labels on the English 16:9 board only, using small OCR crops."""
    import cv2

    h, w = frame.shape[:2]
    if w < 900 or abs(w / h - 16 / 9) > .025:
        return []

    # Two independent anchors keep unrelated games, menus and other layouts out.
    def at(pattern, x, y, dx=.035, dy=.03):
        return next((line for line in lines
                     if abs(line["x"] - x) < dx and abs(line["y"] - y) < dy
                     and re.fullmatch(pattern, line["text"].replace(" ", ""), re.I)), None)

    if not (at("l{1,2}ineup", .227, .047) and
            (at("buy(?:exp?)?", .069, .917) or at(r"\d+/\d+", .069, .800))):
        return []

    _mark_traits(frame, lines)
    regions, images = [], []

    def add(key, rect, binary=False, threshold=135):
        x, y, r, b = rect
        crop = frame[round(y*h/1080):round(b*h/1080), round(x*w/1920):round(r*w/1920)]
        if binary:
            gray = cv2.cvtColor(crop, cv2.COLOR_BGR2GRAY)
            mask = cv2.threshold(gray, threshold, 255, cv2.THRESH_BINARY_INV)[1]
            crop = cv2.cvtColor(mask, cv2.COLOR_GRAY2BGR)
        images.append(crop)
        regions.append((key, rect))

    # Remove the bronze flourish that can turn “7 Round” into “37 Round”.
    add("round", (681, 6, 810, 42), binary=True)
    add("level", (215, 1034, 250, 1070), binary=True)
    add("gold", (1806, 972, 1868, 1007))
    # The badge sits to the left of the ladder. The ladder itself is not a count.
    split = next((l for l in lines if l["text"].lower() == "split" and
                  l.get("traitState") != "inactive" and .053 < l["x"] < .106 and .13 < l["y"] < .74 and l["score"] >= .72), None)
    # The row slides horizontally while the shop opens or rerolls. Name widths
    # vary, but their left edges keep the same pitch, even across empty slots.
    pitch = 282
    offsets = {}
    for line in lines:
        if not (.27 < line["x"] < .99 and abs(line["y"] - .389) < .018 and
                re.search("[a-zA-Z]{3}", line["text"])):
            continue
        left = (line["x"] - line["w"] / 2) * 1920
        slot = round((left - 525) / pitch)
        origin = left - slot * pitch
        if 0 <= slot < 5 and 505 <= origin <= 590:
            offsets[slot] = origin
    shop_open = len(offsets) >= 2 or at("refresh", .96, .695, .06)
    if shop_open:
        # Account for the margin between card boundary and first letter.
        start = round(median(offsets.values())) - 7 if offsets else 519
        for i in range(5):
            x = start + i * pitch
            add("offer", (x, 395, min(x + 204, 1920), 442))

    labels = []
    patterns = {"round": r"([1-9]\d?)\s*round", "level": r"(10|[1-9])",
                "gold": r"(0|[1-9]\d{0,2})", "split": r"([2468])", "hp": r"([1-9]\d?|100)"}
    # Batching a badge together with long words pads its tiny digit excessively.
    readings = list(zip(regions, recognizer.ocr_lines(images)))
    # At level 7 the glow can erase the top stroke on a small badge.
    # Retry only uncertain 1/7 readings, never override a confident digit.
    if len(readings) >= 2:
        text, score = readings[1][1]
        if text.strip() in {"1", "7"} and score < .90:
            add("level", (216, 1034, 250, 1072), binary=True, threshold=165)
            retry = recognizer.ocr_single_line(images[-1])
            if retry and retry[0].strip() == "7" and retry[1] >= .94:
                readings[1] = (regions[-1], retry)
    if split:
        y = round(split["y"] * 1080)
        add("split", (74, y + 15, 103, y + 46))
        result = recognizer.ocr_single_line(images[-1])
        if result:
            readings.append((regions[-1], result))
    if not shop_open:
        health = _player_hp(frame, lines, recognizer)
        if health:
            readings.append(health)
    for (key, (x, y, r, b)), (text, score) in readings:
        text = text.strip()
        if key == "offer":
            if score < .84 or not re.fullmatch(r"[A-Za-z][A-Za-z '.-]{2,28}", text):
                continue
        else:
            match = re.fullmatch(patterns[key], text, re.I)
            if not match or score < {"round": .80, "hp": .86}.get(key, .90):
                continue
            text = key + " " + match[1]
        labels.append({"text": text, "score": round(float(score), 3), "hud": key,
                       "x": round((x+r)/3840, 4), "y": round((y+b)/2160, 4),
                       "w": round((r-x)/1920, 4), "h": round((b-y)/1080, 4)})
    from module.server.demon_duel_bench import read_bench
    labels.extend(read_bench(frame))
    return labels


def read_frame(data: bytes, collect_samples=False):
    if not _gate.acquire(blocking=False):
        raise HTTPException(429, "Đang xử lý một khung hình khác.")
    try:
        start = perf_counter()
        frame = _decode(data)
        h, w = frame.shape[:2]
        try:
            recognizer = _recognizer()
            results = recognizer.detect_and_ocr(frame, drop_score=0.65, box_thresh=0.5)
        except Exception as exc:
            raise HTTPException(503, "Không chạy được OCR. Kiểm tra ppocr-onnx và onnxruntime của OAS.") from exc
        lines = []
        for result in results[:180]:
            text = result.ocr_text.strip()
            if not text or len(text) > 90:
                continue
            x0, y0 = result.box.min(axis=0)
            x1, y1 = result.box.max(axis=0)
            lines.append({
                "text": text,
                "score": round(float(result.score), 3),
                "x": round(float(x0 + x1) / (2 * w), 4),
                "y": round(float(y0 + y1) / (2 * h), 4),
                "w": round(float(x1 - x0) / w, 4),
                "h": round(float(y1 - y0) / h, 4),
            })
        try:
            lines.extend(_global_hud(frame, lines, recognizer))
        except Exception:
            # Optional fine pass must not discard a valid full-frame reading.
            pass
        device = "idle"
        collection = {"state": "off"}
        if any(l.get("hud") in ("level", "round", "gold") for l in lines):
            try:
                from module.server.demon_duel_field import read_field
                units, device = read_field(frame, collect_samples=collect_samples)
                collection = read_field.collection if collect_samples else {"state": "off"}
                lines.extend(units)
            except Exception:
                # Missing model or acceleration runtime must leave OCR usable.
                device = "error"
        return {"lines": lines, "fieldDevice": device, "collection": collection,
                "elapsedMs": round((perf_counter() - start) * 1000)}
    finally:
        _gate.release()


@router.post("/read")
async def read_screen(request: Request):
    # The legacy API allows broad CORS. Only the local OAS page can submit browser frames.
    if (not request.client or request.client.host not in {"127.0.0.1", "::1"}
            or request.url.hostname not in {"127.0.0.1", "localhost", "::1"}
            or request.headers.get("origin") != str(request.base_url).rstrip("/")
            or request.headers.get("sec-fetch-site", "same-origin") != "same-origin"):
        raise HTTPException(403, "Mở trợ lý từ địa chỉ 127.0.0.1 trên máy chạy OAS.")
    if request.headers.get("content-type") not in {"image/jpeg", "image/png"}:
        raise HTTPException(415, "Chỉ nhận khung hình JPEG hoặc PNG.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > MAX_BYTES:
            raise HTTPException(413, "Khung hình vượt quá 2 MB.")
        data.extend(chunk)
    result = await run_in_threadpool(read_frame, bytes(data), request.headers.get("x-dd-collect") == "1")
    return JSONResponse(result, headers={"Cache-Control": "no-store"})
