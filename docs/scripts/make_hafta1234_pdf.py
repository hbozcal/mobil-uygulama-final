# -*- coding: utf-8 -*-
"""
Hafta-1-2-3-4-Birlesik-Rapor.pdf
Kapak + icindekiler + Hafta 1/2/3/4 PDF birlestirme (hocaya tek dosya).
"""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import XPos, YPos
from pypdf import PdfReader, PdfWriter

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
COVER = DOCS / "_hafta1234_cover.pdf"
OUT = DOCS / "Hafta-1-2-3-4-Birlesik-Rapor.pdf"

ACCENT = (28, 43, 36)
SOFT = (243, 246, 242)
MUTED = (63, 82, 73)
INK = (28, 43, 36)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
REPO = "https://github.com/hbozcal/mobil-uygulama-final"
FIGMA = "https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled"
OPTIN = "https://play.google.com/apps/testing/com.hbozcal.komsukapisi"


class Cover(FPDF):
    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=False)
        self.add_font("Arial", "", r"C:\Windows\Fonts\arial.ttf")
        self.add_font("Arial", "B", r"C:\Windows\Fonts\arialbd.ttf")

    @property
    def content_w(self):
        return self.w - self.l_margin - self.r_margin

    def band(self, y, h, fill):
        self.set_fill_color(*fill)
        self.rect(0, y, self.w, h, style="F")

    def build(self):
        self.set_margins(18, 16, 18)
        self.add_page()

        self.band(0, 8, ACCENT)

        self.set_y(28)
        self.set_x(self.l_margin)
        self.set_font("Arial", "B", 11)
        self.set_text_color(*MUTED)
        self.cell(
            self.content_w,
            7,
            "Mobil Uygulama Gelistirme  ·  Final Projesi",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        self.set_font("Arial", "B", 28)
        self.set_text_color(*ACCENT)
        self.cell(self.content_w, 14, "KomsuKapisi", new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.set_font("Arial", "B", 16)
        self.set_text_color(*INK)
        self.cell(
            self.content_w,
            10,
            "Hafta 1–4 Birlesik Rapor",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        self.ln(3)
        self.set_draw_color(*LINE)
        self.set_line_width(0.6)
        y = self.get_y()
        self.line(self.l_margin, y, self.l_margin + self.content_w, y)
        self.ln(6)

        self.set_font("Arial", "", 11)
        self.set_text_color(*INK)
        self.multi_cell(
            self.content_w,
            6,
            "Mahalle WhatsApp gruplarinda kaybolan ihtiyac ve teklifleri "
            "durumlu, numarasi gizli ilanlara tasiyan mobil uygulama. "
            "Bu dosya Hafta 1, 2, 3 ve 4 raporlarini tek PDF olarak birlestirir.",
        )

        self.ln(5)
        box_y = self.get_y()
        self.set_fill_color(*SOFT)
        self.rect(self.l_margin, box_y, self.content_w, 52, style="F")
        self.set_xy(self.l_margin + 6, box_y + 5)
        meta = [
            ("Ogrenci", "Harun Bozcal"),
            ("Numara", "231903017"),
            ("Paket", "com.hbozcal.komsukapisi"),
            ("Stack", "TypeScript + Expo SDK 58"),
            ("Play", "Kapali test Alpha Etkin · 1.0.1"),
            ("Tarih", "10.12.2026"),
        ]
        for k, v in meta:
            self.set_font("Arial", "B", 10)
            self.set_text_color(*MUTED)
            self.cell(32, 7, k)
            self.set_font("Arial", "", 10)
            self.set_text_color(*INK)
            self.cell(self.content_w - 44, 7, v, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            self.set_x(self.l_margin + 6)
        self.set_y(box_y + 56)

        self.set_font("Arial", "B", 12)
        self.set_text_color(*ACCENT)
        self.cell(self.content_w, 8, "Icerik duzeni", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_font("Arial", "", 10.5)
        self.set_text_color(*INK)
        for line in [
            "1. Kapak ve ozet (bu sayfa)",
            "2. Hafta 1 — Problem, persona, kagit tasarim",
            "3. Hafta 2 — HCI, mimari, Figma, acilis",
            "4. Hafta 3 — Cekirdek ozellik, kisit, dil tercihi, Play/imza",
            "5. Hafta 4 — Cekirdek 2, AI kod sorgulama, kapali test Alpha",
        ]:
            self.cell(self.content_w, 6.2, line, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.ln(4)
        self.set_font("Arial", "B", 11)
        self.set_text_color(*ACCENT)
        self.cell(self.content_w, 7, "Haftalik durum", new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        rows = [
            ("Hafta 1", "Problem + persona + kagit + Git", "Tamam"),
            ("Hafta 2", "Figma + mimari + acilis", "Tamam"),
            ("Hafta 3", "Cekirdek 1 + kamera/offline + dil", "Tamam"),
            ("Hafta 4", "Cekirdek 2 + AI + Alpha 1.0.1", "Etkin; opt-in/14g acik"),
        ]
        for h, d, s in rows:
            self.set_font("Arial", "B", 9.5)
            self.set_text_color(*INK)
            self.cell(22, 6, h)
            self.set_font("Arial", "", 9.5)
            self.cell(95, 6, d)
            self.set_text_color(*MUTED)
            self.cell(self.content_w - 117, 6, s, new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        self.ln(6)
        self.set_font("Arial", "B", 10)
        self.set_text_color(*MUTED)
        self.cell(self.content_w, 6, "Baglantilar", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_font("Arial", "", 10)
        self.set_text_color(*LINK)
        self.cell(self.content_w, 6, REPO, link=REPO, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.cell(self.content_w, 6, "Figma HCI Premium", link=FIGMA, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.cell(
            self.content_w,
            6,
            "Play kapali test katilim",
            link=OPTIN,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        self.band(285, 12, ACCENT)
        self.set_xy(self.l_margin, 287)
        self.set_font("Arial", "", 8)
        self.set_text_color(255, 255, 255)
        self.cell(
            self.content_w,
            8,
            "KomsuKapisi  ·  Hafta 1–4 Birlesik Rapor  ·  Harun Bozcal 231903017",
            align="C",
        )

        self.output(COVER)
        print("cover", COVER, COVER.stat().st_size)


def merge():
    parts = [
        COVER,
        DOCS / "Hafta-1-Rapor.pdf",
        DOCS / "Hafta-2-Rapor.pdf",
        DOCS / "Hafta-3-Rapor.pdf",
        DOCS / "Hafta-4-Rapor.pdf",
    ]
    for p in parts:
        if not p.exists():
            raise SystemExit(f"Eksik: {p}")

    labels = [
        "0 Kapak ve ozet",
        "1 Hafta 1 - Problem ve persona",
        "2 Hafta 2 - HCI ve Figma",
        "3 Hafta 3 - Cekirdek ve Play",
        "4 Hafta 4 - Cekirdek 2 ve kapali test",
    ]
    writer = PdfWriter()
    page_cursor = 0
    for label, p in zip(labels, parts):
        reader = PdfReader(str(p))
        start = page_cursor
        for page in reader.pages:
            writer.add_page(page)
            page_cursor += 1
        writer.add_outline_item(label, start)

    with open(OUT, "wb") as f:
        writer.write(f)
    print("OK", OUT, OUT.stat().st_size, "pages", len(writer.pages))

    if COVER.exists():
        COVER.unlink()


if __name__ == "__main__":
    Cover().build()
    merge()
