"""Optional offline browser test. Run with python tests/test_dd_extractor.py."""
import json
import shutil
import subprocess
import tempfile
import threading
import unittest
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from zipfile import ZipFile

try:
    from playwright.sync_api import expect, sync_playwright
except ImportError:
    sync_playwright = None

PAGE = Path(__file__).resolve().parents[1] / "module/server/web/ui/dd/DD-Extractor.html"
CHROME = shutil.which("chromium") or shutil.which("google-chrome") or shutil.which("msedge")


@unittest.skipUnless(sync_playwright and CHROME and shutil.which("ffmpeg"),
                     "Requires Playwright, Chromium and FFmpeg on PATH")
class TestExtractor(unittest.TestCase):
    def test_extract(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        directory = Path(tmp.name)
        source = directory / "private-name.webm"
        subprocess.run([
            "ffmpeg", "-loglevel", "error", "-f", "lavfi", "-i",
            "testsrc2=size=960x432:rate=2:duration=5,noise=alls=30:allf=t,pad=960:540:0:54",
            "-c:v", "libvpx", "-crf", "8", "-b:v", "8M", str(source),
        ], check=True)

        server = ThreadingHTTPServer(("127.0.0.1", 0),
                                     partial(SimpleHTTPRequestHandler, directory=str(PAGE.parent)))
        self.addCleanup(server.server_close)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(executable_path=CHROME)
            page = browser.new_page(accept_downloads=True)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(f"http://127.0.0.1:{server.server_port}/{PAGE.name}")
            page.on("request", lambda req: errors.append(req.url) if not req.url.startswith("blob:") else None)
            page.set_input_files("#file", source)
            expect(page.locator("#run")).to_be_enabled()
            page.fill("#start", "6")
            page.click("#run")
            expect(page.locator("#message")).to_be_visible()
            page.fill("#start", "0")
            page.select_option("#step", ".5")
            page.select_option("#filter", "0")
            page.select_option("#size", label="5 MB")
            page.select_option("#format", "png")
            page.select_option("#output", "manual")
            page.check("#check-full")
            page.check("#cards")
            page.click("#trial")
            parts = 0
            images = {}
            samples = {}
            while True:
                page.locator("#saveLink:not([hidden]), #run:enabled").first.wait_for()
                if page.is_enabled("#run"):
                    break
                with page.expect_download() as event:
                    page.click("#saveLink")
                parts += 1
                path = directory / event.value.suggested_filename
                event.value.save_as(path)
                self.assertLessEqual(path.stat().st_size, 5_000_000)
                with ZipFile(path) as archive:
                    self.assertIsNone(archive.testzip())
                    data = archive.read("manifest.json")
                    self.assertNotIn(b"private-name", data)
                    info = json.loads(data)
                    self.assertEqual(info["part"], parts)
                    self.assertEqual(len(archive.namelist()), len(info["images"]) + 1)
                    full = [row for row in info["images"] if row["region"] == "full"]
                    if len(full) > 3:
                        full = [full[0], full[len(full)//2], full[-1]]
                    for row in full:
                        samples[row["name"]] = (parts, archive.getinfo(row["name"]).CRC)
                    for row in info["images"]:
                        key = (row["timeMs"], row["region"])
                        self.assertNotIn(key, images)
                        images[key] = row["rect"]
                        left, top, right, bottom = row["rect"]
                        png = archive.read(row["name"])
                        self.assertEqual(png[:4], b"\x89PNG")
                        self.assertEqual(int.from_bytes(png[16:20], "big"), right - left)
                        self.assertEqual(int.from_bytes(png[20:24], "big"), bottom - top)
                page.click("#resume")
            self.assertGreater(parts, 1)
            self.assertEqual(images[4500, "full"], [0, 54, 960, 486])
            self.assertEqual(images[0, "shop"][0], images[0, "card1"][0])
            self.assertEqual(images[0, "shop"][2], images[0, "card5"][2])
            # Repack existing parts in reverse selection order, without re-encoding.
            archives = sorted(directory.glob("*.zip"), reverse=True)
            self.assertEqual(page.input_value("#mode"), "one")
            page.set_input_files("#zipFiles", archives)
            with page.expect_download() as sample:
                page.click("#saveLink")
            self.assertLessEqual(sample.value.path().stat().st_size, 20_000_000)
            with ZipFile(sample.value.path()) as archive:
                self.assertIsNone(archive.testzip())
                selected = json.loads(archive.read("manifest.json"))
                self.assertEqual(selected["selection"], "one")
                self.assertTrue(all(row["region"] == "full" for row in selected["images"]))
                self.assertEqual(len(selected["images"]), 10)
            page.click("#resume")
            expect(page.locator("#chooseZip")).to_be_enabled()
            page.select_option("#mode", "sample")
            page.set_input_files("#zipFiles", archives)
            with page.expect_download() as result:
                page.click("#saveLink")
            with ZipFile(result.value.path()) as archive:
                self.assertIsNone(archive.testzip())
                manifest = json.loads(archive.read("manifest.json"))
                self.assertEqual(manifest["sourceRun"], info["run"])
                actual = {row["name"]: (row["sourcePart"], archive.getinfo(row["name"]).CRC)
                          for row in manifest["images"]}
                self.assertEqual(actual, samples)
            page.click("#resume")
            expect(page.locator("#chooseZip")).to_be_enabled()
            page.set_input_files("#zipFiles", {"name": "bad.zip", "mimeType": "application/zip",
                                               "buffer": b"not a ZIP"})
            expect(page.locator("#message")).to_be_visible()
            expect(page.locator("#saveLink")).to_be_hidden()
            self.assertEqual(errors, [])
            browser.close()


if __name__ == "__main__":
    unittest.main()
