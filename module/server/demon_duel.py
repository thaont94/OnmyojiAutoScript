"""Local, read-only OCR for the browser-selected Demon Duel window."""
from functools import lru_cache
from io import BytesIO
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


def read_frame(data: bytes):
    if not _gate.acquire(blocking=False):
        raise HTTPException(429, "Đang xử lý một khung hình khác.")
    try:
        start = perf_counter()
        frame = _decode(data)
        h, w = frame.shape[:2]
        try:
            results = _recognizer().detect_and_ocr(frame, drop_score=0.65, box_thresh=0.5)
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
        return {"lines": lines, "elapsedMs": round((perf_counter() - start) * 1000)}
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
    result = await run_in_threadpool(read_frame, bytes(data))
    return JSONResponse(result, headers={"Cache-Control": "no-store"})
