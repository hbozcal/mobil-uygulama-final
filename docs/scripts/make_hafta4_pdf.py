# -*- coding: utf-8 -*-
"""Hafta-4-Rapor.pdf — cekirdek 2, AI sorgulama, kapali test Alpha."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KANIT = DOCS / "kanit"
OUT = DOCS / "Hafta-4-Rapor.pdf"

ACCENT = (28, 43, 36)
SOFT = (243, 246, 242)
MUTED = (63, 82, 73)
INK = (28, 43, 36)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
REPO = "https://github.com/hbozcal/mobil-uygulama-final"
HEADINGS = FontFace(emphasis="BOLD", color=(255, 255, 255), fill_color=ACCENT)
PAGES = 3

COMMITS = [
    (
        "Sync/outbox + AAB CI",
        f"{REPO}/commit/1688286",
    ),
    (
        "Mobil v1 API + istemci + testler",
        f"{REPO}/commit/4a93fad",
    ),
    (
        "AAB CI duzeltmeleri",
        f"{REPO}/commit/ac6babe",
    ),
    (
        "Faz 1-5 Play 1.0.1",
        f"{REPO}/commit/05e154a",
    ),
]


class Report(FPDF):
    def __init__(self):
        super().__init__()
        self.set_auto_page_break(auto=False)
        self.add_font("Arial", "", r"C:\Windows\Fonts\arial.ttf")
        self.add_font("Arial", "B", r"C:\Windows\Fonts\arialbd.ttf")

    def footer(self):
        self.set_y(-12)
        self.set_font("Arial", "", 8)
        self.set_text_color(*MUTED)
        self.cell(
            0,
            8,
            f"KomsuKapisi  ·  Haftalik Rapor  ·  Hafta 4  ·  {self.page_no()}/{PAGES}",
            align="C",
        )

    @property
    def content_w(self):
        return self.w - self.l_margin - self.r_margin

    def page_band(self, title):
        left, width = self.l_margin, self.content_w
        self.set_fill_color(*ACCENT)
        self.set_text_color(255, 255, 255)
        self.set_x(left)
        self.set_font("Arial", "B", 11)
        self.cell(width, 8, f"  {title}", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.ln(4)
        self.set_text_color(*INK)

    def header_block(self):
        left, width = self.l_margin, self.content_w
        self.set_fill_color(*ACCENT)
        self.set_text_color(255, 255, 255)
        self.set_font("Arial", "B", 16)
        self.set_x(left)
        self.cell(
            width,
            12,
            "  Haftalik Rapor  |  Hafta 4",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KomsuKapisi  —  cekirdek 2, AI kod sorgulama, kapali test Alpha",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(5)
        rows = [
            ("Ogrenci", "Harun Bozcal", "Numara", "231903017"),
            ("Proje", "KomsuKapisi", "Tarih", "10.12.2026"),
        ]
        lw, vw = 28, 62
        for a, b, c, d in rows:
            self.set_x(left)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*MUTED)
            self.cell(lw, 8, a)
            self.set_font("Arial", "", 11)
            self.set_text_color(*INK)
            self.cell(vw, 8, b)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*MUTED)
            self.cell(lw, 8, c)
            self.set_font("Arial", "", 11)
            self.set_text_color(*INK)
            self.cell(vw, 8, d, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_x(left)
        self.set_font("Arial", "B", 10)
        self.set_text_color(*MUTED)
        self.cell(lw, 8, "Depo")
        self.set_font("Arial", "", 10)
        self.set_text_color(*LINK)
        self.cell(width - lw, 8, REPO, link=REPO, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_draw_color(*LINE)
        self.line(left, self.get_y() + 1.5, left + width, self.get_y() + 1.5)
        self.ln(6)
        self.set_text_color(*INK)

    def heading(self, text):
        self.ln(2.5)
        self.set_x(self.l_margin)
        self.set_font("Arial", "B", 12)
        self.set_text_color(*ACCENT)
        self.multi_cell(self.content_w, 6.5, text)

    def para(self, text):
        self.set_x(self.l_margin)
        self.set_font("Arial", "", 10.5)
        self.set_text_color(*INK)
        self.multi_cell(self.content_w, 5.5, text)
        self.ln(1.2)

    def caption(self, text):
        self.set_x(self.l_margin)
        self.set_font("Arial", "", 8.5)
        self.set_text_color(*MUTED)
        self.multi_cell(self.content_w, 4.5, text)
        self.set_text_color(*INK)
        self.ln(1.5)

    def soft_note(self, text):
        left, width = self.l_margin, self.content_w
        self.set_font("Arial", "", 9.5)
        lines = self.multi_cell(width - 8, 5, text, dry_run=True, output="LINES")
        h = len(lines) * 5 + 8
        y0 = self.get_y()
        self.set_fill_color(*SOFT)
        self.rect(left, y0, width, h, style="F")
        self.set_xy(left + 4, y0 + 4)
        self.set_text_color(*INK)
        self.multi_cell(width - 8, 5, text)
        self.set_y(y0 + h + 3)

    def styled_table(self, rows, col_widths, line_height=5.2):
        self.set_font("Arial", "", 9)
        self.set_draw_color(*LINE)
        with self.table(
            col_widths=col_widths,
            line_height=line_height,
            text_align="LEFT",
            headings_style=HEADINGS,
            cell_fill_color=SOFT,
            cell_fill_mode=TableCellFillMode.ROWS,
            borders_layout="SINGLE_TOP_LINE",
            first_row_as_headings=True,
            width=self.content_w,
        ) as table:
            for row_data in rows:
                row = table.row()
                for cell in row_data:
                    row.cell(cell)
        self.ln(3)

    def fit_image(self, fname, max_h=95):
        path = KANIT / fname
        if not path.exists():
            self.para(f"[eksik kanit: {fname}]")
            return
        left, width = self.l_margin, self.content_w
        iw, ih = PILImage.open(path).size
        aspect = iw / ih
        h = max_h
        w = h * aspect
        if w > width:
            w = width
            h = w / aspect
        x = left + (width - w) / 2
        self.image(str(path), x=x, y=self.get_y(), w=w, h=h)
        self.set_y(self.get_y() + h + 2)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    # ===== SAYFA 1 =====
    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Hedef")
    pdf.para(
        "Cekirdek ozellik 2 (yanit -> kabul -> tamamla + duzenle/geri cek + guven) "
        "calissin; AI kod sorgulama (>=3 sorun + duzeltme) belgelensin; imzali AAB "
        "1.0.1 kapali test (Alpha) kanalinda yayinlansin."
    )

    pdf.heading("2. Durum ozeti")
    pdf.styled_table(
        [
            ("Madde", "Durum"),
            ("Cekirdek ozellik 2", "Tamam"),
            ("Faz 1-5", "Tamam (docs/fazlar.md)"),
            ("AAB 1.0.1 / versionCode 2", "Tamam (CI + kanit/releases)"),
            ("Kapali test Alpha", "Etkin · 1.0.1 · 10 Ara 10:26"),
            ("AI kod sorgulama >=3", "Tamam (bu rapor §7)"),
            (">=12 opt-in + 14 gun", "Acik (uretim onkosulu)"),
        ],
        (70, 100),
        line_height=5.4,
    )

    pdf.heading("3. Cekirdek ozellik 2")
    pdf.para(
        "Akis: Ilan detayi -> yanit / Yardim edebilirim -> sahip kabul -> guvenlik CTA "
        "-> tamamla; sahip duzenler veya geri ceker. Telefon yok; yanit uygulama icinde. "
        "Figma Mesaj ekrani ayri sohbet degil — urun karari: durumlu yanit."
    )
    pdf.styled_table(
        [
            ("Islev", "Kanit"),
            ("Yanit + responded", "ilan/[id].tsx · respondToListing"),
            ("Sahip kabulu", "acceptResponseByOwner · Faz 2"),
            ("Duzenle / geri cek", "/ilan/[id]/duzenle"),
            ("Sikayet / engelle", "reportsApi · blocks · Faz 3"),
            ("Favori + deep link", "komsukapisi://ilan/{id} · Faz 5"),
        ],
        (55, 115),
        line_height=5.2,
    )

    # ===== SAYFA 2 =====
    pdf.add_page()
    pdf.page_band("Haftalik Rapor  |  Hafta 4  —  Play kapali test kaniti")

    pdf.heading("4. Play Console — kapali test")
    pdf.para(
        "Paket com.hbozcal.komsukapisi. Kanal: Kapali test Alpha Etkin. "
        "Surum 1.0.1 belirli test kullanicilarina 10 Ara 10:26'da acildi. "
        "Kategori Sosyal -> Seyahat ve Yerel (CSAE engeli kaldirildi)."
    )
    pdf.fit_image("closed-testing-active-opera.png", max_h=88)
    pdf.caption(
        "Sekil 1. Opera — Kapali test Alpha Etkin · 1.0.1 · belirli testerlara acik"
    )
    pdf.soft_note(
        "Kisisel hesap: >=12 tester opt-in x 14 gun dolmadan uretim yolu acilmaz. "
        "Saat Alpha'nin kullanima sunuldugu 10.12.2026 10:26 itibariyla; opt-in sayisi "
        "Play'de takip edilir. Tester katilim baglantisi kanal -> Test kullanicilari."
    )

    # ===== SAYFA 3 =====
    pdf.add_page()
    pdf.page_band("Haftalik Rapor  |  Hafta 4  —  commitler + AI sorgulama")

    pdf.heading("5. Hafta ici commitler (>=3)")
    rows = [("Commit", "Link")]
    for title, url in COMMITS:
        rows.append((title, url))
    pdf.styled_table(rows, (55, 115), line_height=5.0)

    pdf.heading("6. AI gunlugu")
    pdf.para(
        "Kaynak: docs/ai-gunlugu.md — Hafta 4'te >=6 satir. Temalar: Bearer oturum, "
        "monoton durum, CSAE kategori, GitHub Actions AAB, Opera CDP, durumlu yanit."
    )

    pdf.heading("7. AI kod sorgulama (>=3)")
    pdf.styled_table(
        [
            ("#", "AI / sorun", "Duzeltme"),
            ("1", "Client authorId spoof", "Bearer; sunucu authorId"),
            ("2", "Last-write-wins durum", "Monoton rank + yanit birlesimi"),
            ("3", "Kategori Sosyal / CSAE", "Seyahat ve Yerel"),
            ("4", "Yalniz EAS AAB", "GitHub Actions imzali AAB"),
            ("5", "Ayri sohbet odasi", "Ilan detayinda yanit+kabul"),
            ("6", "Cursor tarayici Play", "Opera GX CDP :9222"),
        ],
        (12, 70, 88),
        line_height=5.2,
    )

    pdf.heading("8. Checklist + gelecek hafta")
    pdf.para(
        "[x] Cekirdek 2  [x] AI sorgulama>=3  [x] AAB 1.0.1  [x] Alpha Etkin SS  "
        "[x] >=3 commit  [ ] >=12 opt-in + 14 gun (Hafta 5-6)."
    )
    pdf.para(
        "Hafta 5: tester davetini paylas, test plani + ASO, 14 gun takibi."
    )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    pdf.output(str(OUT))
    print(f"Wrote {OUT}")


if __name__ == "__main__":
    build()
