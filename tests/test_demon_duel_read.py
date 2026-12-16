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


def test_english_hud_only_refines_anchored_16_9_views():
    class OCR:
        def ocr_lines(self, crops):
            assert len(crops) == 8
            assert crops[0].min() == 255
            assert crops[1].shape == (36, 35, 3)
            assert crops[1].min() == 255
            return [("32 ROUND", .97), ("7", .96), ("03", .95),
                    ("Kaoru", .98), ("Yuki Onna", .96), ("Kujaku-Myoo", .96),
                    ("Tanuki", .92), ("Yoto Hime", .91)]

        def ocr_single_line(self, crop):
            assert crop.shape == (31, 29, 3)
            return ("2", .96)

    frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
    lines = [dict(text="Lineup", x=.227, y=.047, score=.98),
             dict(text="Buy EXP", x=.069, y=.917, score=.98),
             dict(text="Split", x=.075, y=.253, score=.95),
             dict(text="Refresh", x=.96, y=.695, score=.90)]
    assert dd._global_hud(frame, lines[1:], OCR()) == []
    assert dd._global_hud(frame[:, :1440], lines, OCR()) == []
    labels = dd._global_hud(frame, lines, OCR())
    assert [r["text"] for r in labels] == [
        "round 32", "level 7", "Kaoru", "Yuki Onna", "Kujaku-Myoo", "Tanuki", "Yoto Hime", "split 2"]


@pytest.mark.parametrize("shift", [0, 50])
def test_english_shop_moves_with_detected_names_across_empty_slots(shift):
    frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
    lines = [dict(text="Lineup", x=.227, y=.047, score=.98),
             dict(text="Buy EXP", x=.069, y=.917, score=.98)]
    for slot, width in [(1, 115), (3, 180)]:
        left = 525 + slot * 282 + shift
        lines.append(dict(text="Unit", x=(left + width / 2) / 1920, y=.39,
                          w=width/1920, score=.95))

    class OCR:
        def ocr_lines(self, crops):
            assert len(crops) == 8
            return [("Round", .1)] * 3 + [("Komatsu", .98)] * 5

    labels = dd._global_hud(frame, lines, OCR())
    assert len(labels) == 5
    for slot, label in enumerate(labels):
        assert label["hud"] == "offer"
        assert (label["x"] - label["w"] / 2) * 1920 == pytest.approx(518 + shift + slot*282, abs=.2)


def leaderboard(rows, width=1920):
    import cv2

    frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
    for rank, hp, own in rows:
        center = (1875, 111 + round((rank - 1) * 93.5))
        color = (25, 200, 244) if own else (20, 48, 220)
        cv2.ellipse(frame, center, (39, 39), 0, -90, round(hp * 3.6) - 90, color, 5)
    return cv2.resize(frame, (width, width * 9 // 16))


@pytest.mark.parametrize("rank,hp,width", [(1, 68, 1600), (3, 100, 1920), (8, 82, 1280), (4, 18, 1600)])
def test_global_health_follows_the_gold_arc(rank, hp, width):
    class OCR:
        def ocr_lines(self, crops):
            return [("?", 0)] * len(crops)

    rival = 1 if rank != 1 else 2
    frame = leaderboard([(rival, 91, False), (rank, hp, True)], width)
    lines = [dict(text="Llineup", x=.227, y=.047, score=.91),
             dict(text="Buy EXP", x=.069, y=.917, score=.98),
             dict(text="91", x=.944, y=(130 + (rival - 1)*93.5)/1080, score=.99),
             dict(text=str(hp), x=.944, y=(130 + (rank - 1)*93.5)/1080, score=.98)]
    labels = dd._global_hud(frame, lines, OCR())
    assert [(l["hud"], l["text"]) for l in labels] == [("hp", f"hp {hp}")]
    assert labels[0]["y"] == pytest.approx(lines[-1]["y"], abs=.001)
    assert dd._global_hud(frame, lines[1:], OCR()) == []
    lines.append(dict(text="Refresh", x=.96, y=.695, score=.98))
    assert dd._global_hud(frame, lines, OCR()) == []


def test_hp_rejects_missing_ambiguous_and_conflicting_signals():
    class OCR:
        def ocr_single_line(self, crop):
            assert crop.shape == (34, 50, 3)
            return ("68", .98)

    frame = leaderboard([(1, 68, True)])
    assert dd._player_hp(frame, [], OCR())[1][0] == "68"
    assert dd._player_hp(leaderboard([(1, 68, False)]), [], OCR()) is None
    assert dd._player_hp(leaderboard([(1, 68, True), (3, 54, True)]), [], OCR()) is None
    assert dd._player_hp(frame, [dict(text="8", x=.944, y=.12, score=.99)], OCR()) is None
    assert dd._player_hp(leaderboard([(1, 18, True)]), [], OCR()) is None


def test_bench_signatures_reject_unknowns_and_ambiguous_matches(monkeypatch):
    from module.server import demon_duel_bench as bench
    for name, bits in bench._REFERENCES.items():
        assert bench._match(bits) == (name, 1.0)
    assert bench.read_bench(np.zeros((900, 1600, 3), dtype=np.uint8)) == []
    monkeypatch.setattr(bench, "_REFERENCES", {"first": 1, "second": 2})
    assert bench._match(1) is None


@pytest.mark.parametrize("digit,score,expected", [("7", .98, ["level 7"]), ("1", .99, []), ("7", .72, [])])
def test_level_seven_retry(digit, score, expected):
    class OCR:
        def ocr_lines(self, crops):
            return [("?", 0), ("1", .84), ("?", 0)]

        def ocr_single_line(self, crop):
            assert crop.shape == (38, 34, 3)
            return digit, score

    frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
    lines = [dict(text="Lineup", x=.227, y=.047, score=.98),
             dict(text="Buy EXP", x=.069, y=.917, score=.98)]
    assert [l["text"] for l in dd._global_hud(frame, lines, OCR())] == expected


def test_global_trait_badge_requires_matching_text_brightness():
    frame = np.zeros((1080, 1920, 3), dtype=np.uint8)
    lines = []
    for y, icon, name in [(173, 215, 172), (273, 110, 106), (373, 210, 102)]:
        frame[y-6:y+31, 59:86, 2] = icon
        frame[y-11:y+10, 111:203] = name
        lines.append(dict(x=.09, y=y/1080))
    lines.extend([dict(x=.45, y=173/1080), dict(x=.09, y=205/1080)])
    dd._mark_traits(frame, lines)
    assert [l.get("traitState") for l in lines] == ["active", "inactive", "unknown", None, None]


def test_local_field_only_uses_gold_grid_cells(monkeypatch):
    from module.server import demon_duel_field as field
    monkeypatch.delenv("DD_FIELD_OFF", raising=False)
    frame = np.zeros((900, 1600, 3), np.uint8)
    for x, y in [(465, 402), (716, 535), (573, 460), (716, 810)]:
        frame[y-4:y+4, x-35:x+35] = (40, 205, 255)
    frame[398:406, 559:629] = (0, 0, 255)
    assert set(field.tiles(frame)) == {(0, 0), (1, 2)}
    monkeypatch.setattr(field, "classify", lambda crops: ([("Hana", .98), ("Kusa", .96)], "CPU"))
    result, device = field.read_field(frame)
    assert len(result) == 1 and result[0]["hud"] == "unit" and device == "CPU"
    monkeypatch.setenv("DD_FIELD_OFF", "1")
    assert field.read_field(frame) == ([], "off")


def test_field_onnx_batch_and_cpu_fallback(monkeypatch):
    from module.server import demon_duel_field as field
    monkeypatch.setattr(field, "_cpu_only", False)
    def unavailable(cpu):
        if not cpu:
            raise RuntimeError("no GPU")
        return session
    session = field._session(True)
    assert len(session[1]) == 14 and session[1][0] == "?"
    monkeypatch.setattr(field, "_session", unavailable)
    result, device = field.classify([np.zeros((56, 64, 3), dtype=np.uint8)] * 3)
    assert device == "CPU" and len(result) == 3 and field._cpu_only
