"""Smoke test across the main flows. Run: python manage.py test"""
import io
import time

import jwt
import pymupdf as fitz
from django.test import TestCase, override_settings
from docx import Document
from openpyxl import Workbook
from PIL import Image
from pptx import Presentation

GUEST = "guest-test-0001"


def png_bytes(size=(320, 200), color=(200, 60, 40)):
    im = Image.new("RGB", size)
    px = im.load()
    for x in range(size[0]):
        for y in range(size[1]):
            px[x, y] = ((x * 3) % 256, (y * 5) % 256, color[2])
    b = io.BytesIO()
    im.save(b, "PNG")
    return b.getvalue()


def noise_png(size):
    import os
    im = Image.frombytes("RGB", size, os.urandom(size[0] * size[1] * 3)).resize(size)
    b = io.BytesIO()
    im.save(b, "PNG")
    return b.getvalue()


def pdf_bytes(pages=4):
    doc = fitz.open()
    for i in range(pages):
        p = doc.new_page()
        p.insert_text((72, 100), f"Page {i + 1} hello OneStack", fontsize=18)
        p.insert_image(fitz.Rect(72, 150, 372, 350), stream=png_bytes((600, 400)))
    return doc.tobytes()


def upload(name, data):
    f = io.BytesIO(data)
    f.name = name
    return f


# CLOUDINARY_CONFIGURED=False: tests must never upload to a real Cloudinary account
@override_settings(SUPABASE_JWT_SECRET="x" * 40, CELERY_TASK_ALWAYS_EAGER=True, CLOUDINARY_CONFIGURED=False)
class Smoke(TestCase):
    def hdr(self, authed=False):
        h = {"HTTP_X_GUEST_ID": GUEST}
        if authed:
            tok = jwt.encode({"sub": "user-123", "email": "a@b.co", "aud": "authenticated"}, "x" * 40, algorithm="HS256")
            h["HTTP_AUTHORIZATION"] = f"Bearer {tok}"
        return h

    def post_tool(self, path, files, authed=False, **data):
        payload = dict(data)
        payload["files"] = [upload(n, d) for n, d in files]
        r = self.client.post(f"/api/tools/{path}/", payload, **self.hdr(authed))
        self.assertEqual(r.status_code, 200, r.content[:400])
        return r.json()

    def test_session_and_auth(self):
        self.assertFalse(self.client.get("/api/me/", **self.hdr()).json()["authenticated"])
        me = self.client.get("/api/me/", **self.hdr(True)).json()
        self.assertTrue(me["authenticated"])
        self.assertEqual(self.client.get("/api/links/", **self.hdr()).status_code, 401)
        self.assertEqual(self.client.get("/api/dashboard/", **self.hdr()).status_code, 401)
        bad = self.client.get("/api/me/", HTTP_AUTHORIZATION="Bearer nope")
        self.assertEqual(bad.status_code, 401)

    def test_links_flow(self):
        r = self.client.post("/api/links/", {"target_url": "example.com/a"}, content_type="application/json", **self.hdr())
        self.assertEqual(r.status_code, 201, r.content)
        guest_link = r.json()
        self.assertIsNotNone(guest_link["expires_at"])
        r = self.client.post("/api/links/", {"target_url": "https://example.com/b", "alias": "my-alias"},
                             content_type="application/json", **self.hdr(True))
        link = r.json()
        self.assertEqual(link["code"], "my-alias")
        self.assertEqual(self.client.get("/api/links/alias-available/?alias=my-alias").json()["available"], False)
        dup = self.client.post("/api/links/", {"target_url": "https://x.com", "alias": "MY-alias"},
                               content_type="application/json", **self.hdr(True))
        self.assertEqual(dup.status_code, 409)
        rd = self.client.get("/s/my-alias", HTTP_REFERER="https://news.ycombinator.com/x", HTTP_USER_AGENT="Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/605.1")
        self.assertEqual(rd.status_code, 302)
        self.assertEqual(rd["Location"], "https://example.com/b")
        an = self.client.get(f"/api/links/{link['id']}/analytics/?days=7", **self.hdr(True)).json()
        self.assertEqual(an["total_clicks"], 1)
        self.assertEqual(an["devices"][0]["name"], "Mobile")
        self.assertEqual(len(an["by_day"]), 7)
        lst = self.client.get("/api/links/", **self.hdr(True)).json()
        self.assertEqual(lst["count"], 1)
        up = self.client.patch(f"/api/links/{link['id']}/", {"is_active": False}, content_type="application/json", **self.hdr(True))
        self.assertFalse(up.json()["is_active"])
        self.assertIn("reason=disabled", self.client.get("/s/my-alias")["Location"])
        # claim guest link
        c = self.client.post("/api/claim/", **self.hdr(True)).json()
        self.assertEqual(c["links"], 1)
        d = self.client.get("/api/dashboard/", **self.hdr(True)).json()
        self.assertEqual(d["links"]["total"], 2)
        self.assertEqual(self.client.delete(f"/api/links/{link['id']}/", **self.hdr(True)).status_code, 204)

    def test_qr(self):
        for kind, data in [
            ("url", {"url": "https://example.com"}), ("text", {"text": "hi"}), ("email", {"to": "a@b.co", "subject": "Hi"}),
            ("phone", {"number": "+1 555 0100"}), ("sms", {"number": "5550100", "message": "yo"}),
            ("wifi", {"ssid": "Home;Net", "password": "p:ss", "security": "WPA"}), ("vcard", {"name": "Ada", "email": "a@b.co"}),
        ]:
            for shape in ("square", "rounded", "dots"):
                r = self.client.post("/api/qr/", {"kind": kind, "data": data, "style": {"shape": shape, "fg": "#112233", "bg": "transparent"}},
                                     content_type="application/json", **self.hdr())
                self.assertEqual(r.status_code, 200, r.content[:300])
                j = r.json()
                self.assertTrue(j["image_data_url"].startswith("data:image/png;base64,"))
                self.assertIn("<svg", j["svg"])
                self.assertFalse(j["persisted"])
        saved = self.client.post("/api/qr/", {"kind": "url", "data": {"url": "https://example.com"}, "save": True},
                                 content_type="application/json", **self.hdr(True))
        self.assertEqual(saved.status_code, 201)
        self.assertEqual(self.client.get("/api/qr/", **self.hdr(True)).json()["count"], 1)
        self.assertEqual(self.client.delete(f"/api/qr/{saved.json()['id']}/", **self.hdr(True)).status_code, 204)
        ff = self.client.post("/api/qr/from-file/", {"file": upload("pic.png", png_bytes())}, **self.hdr())
        self.assertEqual(ff.status_code, 201, ff.content[:300])

    def test_images(self):
        img = png_bytes()
        r = self.post_tool("image/convert", [("a.png", img)], format="webp")
        self.assertEqual(r["files"][0]["mime"], "image/webp")
        for fmt in ("jpg", "bmp", "tiff", "gif", "png"):
            self.post_tool("image/convert", [("a.png", img)], format=fmt)
        r = self.post_tool("image/resize", [("a.png", img)], mode="pixels", width="100", keep_aspect="true")
        self.assertEqual(r["meta"], {"width": 100, "height": 62})
        r = self.post_tool("image/resize", [("a.png", img)], mode="percent", percent="50")
        self.assertEqual(r["meta"]["width"], 160)
        big = noise_png((900, 700))
        r = self.post_tool("image/compress", [("big.png", big)], format="jpg", quality="50")
        self.assertLess(r["output_size"], r["original_size"])
        r = self.post_tool("image/compress", [("big.png", big)], format="jpg", target_kb="20")
        self.assertTrue(r["meta"]["target_met"], r["meta"])
        self.assertLessEqual(r["output_size"], 20 * 1024)
        r = self.post_tool("image/convert", [("a.png", img), ("b.png", img)], format="jpg")
        self.assertEqual(len(r["files"]), 2)
        self.assertIsNotNone(r["archive"])
        bad = self.client.post("/api/tools/image/convert/", {"files": upload("x.png", b"not an image"), "format": "jpg"}, **self.hdr())
        self.assertEqual(bad.status_code, 415)

    def test_pdf(self):
        pdf = pdf_bytes(4)
        r = self.post_tool("pdf/merge", [("a.pdf", pdf), ("b.pdf", pdf)])
        self.assertEqual(r["meta"]["pages"], 8)
        r = self.post_tool("pdf/split", [("a.pdf", pdf)], mode="ranges", ranges="1-2,4")
        self.assertEqual(len(r["files"]), 2)
        r = self.post_tool("pdf/split", [("a.pdf", pdf)], mode="every", every="3")
        self.assertEqual(r["meta"]["parts"], 2)
        r = self.post_tool("pdf/rotate", [("a.pdf", pdf)], angle="90", pages="1-2")
        r = self.post_tool("pdf/organize", [("a.pdf", pdf)], order="4,3,1")
        self.assertEqual(r["meta"]["pages"], 3)
        r = self.post_tool("pdf/compress", [("a.pdf", pdf)], level="high")
        self.assertLessEqual(r["output_size"], r["original_size"])
        r = self.post_tool("pdf/to-images", [("a.pdf", pdf)], format="jpg", dpi="72")
        self.assertEqual(len(r["files"]), 4)
        r = self.post_tool("pdf/extract-text", [("a.pdf", pdf)])
        self.assertIn("hello OneStack", r["meta"]["text_preview"])
        r = self.post_tool("pdf/from-images", [("a.png", png_bytes()), ("b.png", png_bytes())], page_size="a4")
        self.assertEqual(r["meta"]["pages"], 2)
        bad = self.client.post("/api/tools/pdf/split/", {"file": upload("a.pdf", pdf), "mode": "ranges", "ranges": "9"}, **self.hdr())
        self.assertEqual(bad.status_code, 400)

    def test_docs(self):
        d = Document()
        d.add_heading("Title", 1)
        d.add_paragraph("Hello world paragraph")
        t = d.add_table(rows=2, cols=2)
        t.cell(0, 0).text = "a"
        buf = io.BytesIO()
        d.save(buf)
        r = self.post_tool("docs/convert", [("a.docx", buf.getvalue())], target="pdf")
        self.assertEqual(r["files"][0]["kind"], "pdf")
        r = self.post_tool("docs/convert", [("a.docx", buf.getvalue())], target="txt")
        wb = Workbook()
        wb.active.append(["n", "v"])
        wb.active.append(["x", 3])
        b2 = io.BytesIO()
        wb.save(b2)
        self.post_tool("docs/convert", [("a.xlsx", b2.getvalue())], target="pdf")
        self.post_tool("docs/convert", [("a.xlsx", b2.getvalue())], target="csv")
        prs = Presentation()
        s = prs.slides.add_slide(prs.slide_layouts[1])
        s.shapes.title.text = "Deck"
        s.placeholders[1].text = "Bullet"
        b3 = io.BytesIO()
        prs.save(b3)
        self.post_tool("docs/convert", [("a.pptx", b3.getvalue())], target="pdf")
        self.post_tool("docs/convert", [("a.pptx", b3.getvalue())], target="txt")
        self.post_tool("docs/convert", [("a.txt", b"line one\nline two")], target="pdf")
        self.post_tool("docs/convert", [("a.txt", b"line one\nline two")], target="docx")
        self.post_tool("docs/convert", [("a.csv", b"a,b\n1,2\n")], target="xlsx")
        self.post_tool("docs/convert", [("a.pdf", pdf_bytes(1))], target="docx")
        self.post_tool("docs/convert", [("a.pdf", pdf_bytes(1))], target="txt")
        bad = self.client.post("/api/tools/docs/convert/", {"file": upload("a.txt", b"x"), "target": "csv"}, **self.hdr())
        self.assertEqual(bad.status_code, 422)

    def test_async_job_and_files(self):
        r = self.client.post("/api/tools/pdf/compress/", {"file": upload("a.pdf", pdf_bytes(2)), "async": "true"}, **self.hdr(True))
        self.assertEqual(r.status_code, 202, r.content)
        jid = r.json()["job_id"]
        job = self.client.get(f"/api/jobs/{jid}/", **self.hdr(True)).json()
        self.assertEqual(job["status"], "done", job)
        self.assertTrue(job["result"]["persisted"])
        fid = job["result"]["files"][0]["id"]
        lst = self.client.get("/api/files/", **self.hdr(True)).json()
        self.assertEqual(lst["count"], 1)
        self.assertEqual(self.client.get(f"/api/jobs/{jid}/", **self.hdr()).status_code, 404)  # not the owner
        dl = self.client.get(f"/api/files/{fid}/download/")
        self.assertEqual(dl.status_code, 200)
        self.assertIn("attachment", dl["Content-Disposition"])
        self.assertEqual(self.client.delete(f"/api/files/{fid}/", **self.hdr(True)).status_code, 204)


@override_settings(
    SUPABASE_URL="https://x.supabase.co", SUPABASE_SERVICE_KEY="k", SUPABASE_STORAGE_CONFIGURED=True,
    CLOUDINARY_CONFIGURED=False, CELERY_TASK_ALWAYS_EAGER=True,
)
class StorageRouting(TestCase):
    def test_documents_go_to_supabase_and_come_back(self):
        from unittest import mock

        from accounts.authentication import Identity
        from files import storage

        calls = []

        def fake(method, path, data=None, content_type=None):
            calls.append((method, path))
            return b"%PDF-stored" if method == "GET" else b""

        with mock.patch("files.storage._sb_request", side_effect=fake):
            row = storage.save_file(Identity(guest_id="guest-abcdef01"), b"%PDF-1.4 hi", "a.pdf", tool="t")
            self.assertEqual(row.storage, "supabase")
            self.assertTrue(row.key.startswith("outputs/") and row.key.endswith(".pdf"))
            r = self.client.get(f"/api/files/{row.id}/download/")
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.content, b"%PDF-stored")
            storage.delete_file(row)
        self.assertEqual([c[0] for c in calls], ["POST", "GET", "DELETE"])

    def test_remote_failure_falls_back_to_disk(self):
        from unittest import mock

        from accounts.authentication import Identity
        from files import storage

        with mock.patch("files.storage._sb_request", side_effect=OSError("boom")):
            row = storage.save_file(Identity(guest_id="guest-abcdef01"), b"%PDF-1.4 hi", "b.pdf", tool="t")
        self.assertEqual(row.storage, "local")
        self.assertEqual(self.client.get(f"/api/files/{row.id}/download/").status_code, 200)
        storage.delete_file(row)
