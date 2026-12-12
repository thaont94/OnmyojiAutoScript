"""No emulator or saved game captures required."""
import asyncio
from io import BytesIO
from types import SimpleNamespace

import httpx
import numpy as np
import pytest
from fastapi import FastAPI
from PIL import Image

from module.server import demon_duel as dd


def image(size=(640, 360)):
    output = BytesIO()
    Image.new("RGB", size, color="red").save(output, format="PNG")
    return output.getvalue()


def post(data, peer="127.0.0.1", **headers):
    app = FastAPI()
    app.include_router(dd.router)
    origin = "http://127.0.0.1:22267"

    async def run():
        transport = httpx.ASGITransport(app=app, client=(peer, 1234))
        async with httpx.AsyncClient(transport=transport, base_url=origin) as c:
            return await c.post("/tool/demon-duel/read", content=data, headers={
                "origin": origin, "content-type": "image/png", **headers,
            })
    return asyncio.run(run())


def test_local_ocr_returns_only_text_and_normalized_bounds(monkeypatch):
    class OCR:
        def detect_and_ocr(self, frame, **kwargs):
            assert frame.shape == (360,640,3)
            assert frame[0,0].tolist() == [0,0,255]
            return [SimpleNamespace(ocr_text=" Lv. 7 ", score=.971,
                                    box=np.array([[64,36],[192,36],[192,108],[64,108]]))]
    monkeypatch.setattr(dd,"_recognizer", OCR)
    response = post(image())
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    assert response.json()["lines"] == [
        {"text":"Lv. 7","score":.971,"x":.2,"y":.2,"w":.2,"h":.2}]


@pytest.mark.parametrize("headers,code", [
    ({"peer":"192.0.2.1"},403),
    ({"origin":"https://other.example"},403),
    ({"sec-fetch-site":"cross-site"},403),
    ({"content-type":"text/plain"},415),
    ({"host":"public.example","origin":"http://public.example"},403),
])
def test_invalid_requests_blocked_before_decode(headers, code):
    assert post(b"",**headers).status_code == code


def test_size_limits_and_malformed_frames():
    assert post(b"broken").status_code == 422
    assert post(image((1921, 1080))).status_code == 422
    assert post(image((600, 900))).status_code == 422
    assert post(b"x" * (dd.MAX_BYTES+1)).status_code == 413


def test_busy_model_and_ocr_failure_do_not_leak_frames(monkeypatch):
    with dd._gate:
        assert post(image()).status_code == 429
    def broken():
        raise ValueError("private image data")
    monkeypatch.setattr(dd,"_recognizer",broken)
    response = post(image())
    assert response.status_code == 503
    assert "private" not in response.text
    assert not dd._gate.locked()


def test_bundled_ocr_on_generated_text():
    """Exercise the real model without recording any player's screen."""
    from PIL import ImageDraw, ImageFont

    for family in ("DejaVuSans.ttf", "arial.ttf", "LiberationSans-Regular.ttf"):
        try:
            font = ImageFont.truetype(family, size=36)
            break
        except OSError:
            continue
    else:
        pytest.skip("No suitable TrueType font for the generated frame")

    canvas = Image.new("RGB", (960, 540), "#1b2836")
    labels = ImageDraw.Draw(canvas)
    labels.text((40, 40), "Round 21", font=font, fill="white")
    labels.text((320, 180), "Enma", font=font, fill="white")
    data = BytesIO()
    canvas.save(data, format="JPEG", quality=92)
    response = post(data.getvalue(), **{"content-type": "image/jpeg"})
    assert response.status_code == 200
    texts = {line["text"].lower().replace(" ", "") for line in response.json()["lines"]}
    assert {"round21", "enma"}.issubset(texts)
