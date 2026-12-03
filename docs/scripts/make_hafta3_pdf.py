# -*- coding: utf-8 -*-
"""Hafta-3-Rapor.pdf — çekirdek özellik, kısıt, dil tercihi, Play/imza, commitler."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KANIT = DOCS / "kanit"
OUT = DOCS / "Hafta-3-Rapor.pdf"

ACCENT = (28, 43, 36)
SOFT = (243, 246, 242)
MUTED = (63, 82, 73)
INK = (28, 43, 36)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
REPO = "https://github.com/hbozcal/mobil-uygulama-final"
HEADINGS = FontFace(emphasis="BOLD", color=(255, 255, 255), fill_color=ACCENT)
PAGES = 4

COMMITS = [
    (
        "Cekirdek + kisit + kanit",
        f"{REPO}/commit/54812ddd77a6617bb14babba9fd91d67bf7a7c41",
    ),
    (
        "AAB/Play rapor netlestirme",
        f"{REPO}/commit/8c883f5b9587ff7f446db40afbb1cd7f350c3454",
    ),
    (
        "EAS preview + keystore README",
        f"{REPO}/commit/dd4aacc0931a7d6d82472271ef1b500a4441dbd7",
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
            f"KomsuKapisi  ·  Haftalik Rapor  ·  Hafta 3  ·  {self.page_no()}/{PAGES}",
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
            "  Haftalik Rapor  |  Hafta 3",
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
            "  KomsuKapisi  —  cekirdek ozellik, kisit, dil tercihi, Play/imza",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(5)
        rows = [
            ("Ogrenci", "Harun Bozcal", "Numara", "231903017"),
            ("Proje", "KomsuKapisi", "Tarih", "03.12.2026"),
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

    def phone_row(self, thumbs, height_mm=88):
        left, width = self.l_margin, self.content_w
        gap = 6
        n = len(thumbs)
        aspect = 390 / 844
        for fname, _ in thumbs:
            p = KANIT / fname
            if p.exists():
                iw, ih = PILImage.open(p).size
                aspect = iw / ih
                break
        th = height_mm
        tw = th * aspect
        total = n * tw + (n - 1) * gap
        if total > width:
            scale = width / total
            tw *= scale
            th *= scale
            total = width
        start_x = left + (width - total) / 2
        y0 = self.get_y()
        for i, (fname, label) in enumerate(thumbs):
            path = KANIT / fname
            x = start_x + i * (tw + gap)
            if path.exists():
                self.image(str(path), x=x, y=y0, w=tw, h=th)
            self.set_xy(x, y0 + th + 2)
            self.set_font("Arial", "B", 8.5)
            self.set_text_color(*MUTED)
            self.cell(tw, 5, label, align="C")
        self.set_y(y0 + th + 10)
        self.set_text_color(*INK)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    # ===== SAYFA 1 =====
    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Hedef")
    pdf.para(
        "Cekirdek ozellik 1 (mahalle akisi + ilan olusturma) calissin; kisisel kisit "
        "(kamera + offline taslak) prototipi gorunsun; imza anahtari hazir olsun; "
        "Play Console'da uygulama kaydi ve ic test yolu acilsin."
    )

    pdf.heading("2. Dil / teknoloji tercihi (neden bu dil?)")
    pdf.para(
        "Secim: TypeScript + Expo (React Native). Paket: com.hbozcal.komsukapisi. "
        "Android odakli. UI metinleri Turkce (hedef kullanici: mahalle komsusu)."
    )
    pdf.styled_table(
        [
            ("Alternatif", "Neden secilmedi"),
            ("Saf Kotlin + Compose", "6 haftada UI+Room+Play+kisit maliyeti yuksek"),
            ("Flutter / Dart", "Onceki hafta Expo iskeletiyle uyumsuz; cift dil"),
            ("Saf JavaScript", "Listing/Draft modellerinde tip hatalari gec yakalanir"),
        ],
        (55, 105),
        line_height=5.4,
    )
    pdf.soft_note(
        "Neden TypeScript? (1) Tip guvenligi — Listing/Draft/Session derleme aninda. "
        "(2) Expo SDK 58 — kamera, ag, sqlite, Router tek dilde. "
        "(3) 6 haftalik MVP — native Kotlin'e gore hizli; Room yerine expo-sqlite. "
        "(4) Savunmada AI kodunu sorgulamak daha net (Hafta 4). "
        "Dogrulama: app/package.json + npm run typecheck."
    )

    pdf.heading("3. Cekirdek ozellik 1")
    pdf.para(
        "Akis: Acilis -> mahalle sec -> Mahalle (liste + arama + filtre) / Ilan ver / "
        "Ilanlarim -> Ilan detayi. Telefon alani yok; Ihtiyac=turuncu / Teklif=yesil."
    )
    pdf.phone_row(
        [
            ("hafta3-01-acilis.png", "1 · Acilis"),
            ("hafta3-02-mahalle.png", "2 · Mahalle"),
            ("hafta3-03-ilan-foto.png", "3 · Ilan + foto"),
        ],
        height_mm=92,
    )
    pdf.caption("Sekil 1a. Acilis · Mahalle akisi · Ilan ver (kamera kaniti)")

    # ===== SAYFA 2 =====
    pdf.add_page()
    pdf.page_band("Haftalik Rapor  |  Hafta 3  —  kisit kanitlari + Play/imza")

    pdf.heading("4. Kisisel kisit (kamera + offline)")
    pdf.para(
        "Kamera/galeri ile opsiyonel foto (persistPhoto). Offline'da pendingPublish=1 "
        "sqlite taslak. Ag gelince flush: bootstrap + Mahalle + Ilanlarim."
    )
    pdf.phone_row(
        [
            ("hafta3-04-offline.png", "4 · Offline"),
            ("hafta3-05-ilanlarim.png", "5 · Ilanlarim"),
            ("hafta3-play-hazir.png", "Play hazirlik"),
        ],
        height_mm=92,
    )
    pdf.caption("Sekil 1b. Offline taslak · Ilanlarim · Play hazirlik notu")

    pdf.heading("5. Play Console / imza / AAB")
    pdf.styled_table(
        [
            ("Madde", "Durum", "Kanit"),
            ("Play uygulama kaydi", "Taslak olusturuldu", "com.hbozcal.komsukapisi"),
            ("Keystore", "Hazir (Git disi)", "play-eas-notlari.md"),
            ("eas.json preview AAB", "Hazir", "app/eas.json"),
            ("Cloud AAB → ic test", "Acik", "eas login bekleniyor"),
            ("Ic test SS", "Acik", "hafta3-play-ic-test.png"),
        ],
        (52, 48, 60),
        line_height=5.2,
    )
    pdf.soft_note(
        "Imza notu: Yerel gradlew bundleRelease Windows MAX_PATH + NDK/CMake'de kirildi. "
        "Upload keystore yerelde uretildi (SHA1/SHA256 play-eas-notlari.md). "
        "AAB icin onerilen yol: eas build -p android --profile preview."
    )

    # ===== SAYFA 3 =====
    pdf.add_page()
    pdf.page_band("Haftalik Rapor  |  Hafta 3  —  commitler, AI, mimari")

    pdf.heading("6. Hafta ici commitler (>=3)")
    for title, url in COMMITS:
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Arial", "B", 10)
        pdf.set_text_color(*INK)
        pdf.cell(pdf.content_w, 5.5, f"· {title}", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Arial", "", 8.5)
        pdf.set_text_color(*LINK)
        pdf.multi_cell(pdf.content_w, 4.5, url, link=url)
        pdf.ln(1)
    pdf.set_text_color(*INK)
    pdf.para(
        "Ek (ayni hafta): arama/detay c963119 · README 42bfb5a · UI tasarim sistemi 1adc2fe."
    )

    pdf.heading("7. AI gunlugu (>=6) ve AI duzeltmesi")
    pdf.para(
        "Kaynak: docs/ai-gunlugu.md — Hafta 3'te 9 satir. Eski satirlar silinmedi."
    )
    pdf.soft_note(
        "Ornek duzeltme: AI 'Room + Firebase zorunlu / native Room sablonu' dedi → "
        "Expo'da Room yok; expo-sqlite drafts+cache secildi; demo modda Firebase config "
        "null iken lokal calisir. Diger: mesaj ekrani Hafta 4'e; WorkManager yerine "
        "pendingPublish + flush; zorunlu foto yerine opsiyonel kamera."
    )

    pdf.heading("8. Mimari (Hafta 3 gerceklesen)")
    pdf.para(
        "UI (Expo Router) → hooks/session → listingsRepo → expo-sqlite "
        "(+ opsiyonel Firebase stub). Hafta 2 planindaki 'Room' ifadesi uygulamada "
        "expo-sqlite ile karsilandi (docs/ajan-tartisma-hafta3.md)."
    )

    pdf.heading("9. Zorunlu kanit checklist")
    pdf.styled_table(
        [
            ("Madde", "Durum"),
            ("Cekirdek ozellik ekran goruntuleri", "Tamam"),
            ("Kisisel kisit kaniti (foto + offline)", "Tamam"),
            ("Imzalama adimlarinin kisa notu", "Tamam"),
            ("Imzali AAB ic testte", "Acik (EAS)"),
            ("Play Console ic test SS", "Acik"),
            (">=3 commit (linkli)", "Tamam"),
            ("AI gunlugu >=6 + duzeltme", "Tamam"),
            ("Dil tercihi gerekcesi (§2)", "Tamam"),
        ],
        (110, 50),
        line_height=5.2,
    )

    # ===== SAYFA 4 =====
    pdf.add_page()
    pdf.page_band("Haftalik Rapor  |  Hafta 3  —  ozet ve gelecek")

    pdf.heading("10. Gelecek hafta")
    pdf.para(
        "1) EAS AAB → dahili test + SS. "
        "2) Cekirdek ozellik 2. "
        "3) AI kod sorgulama (>=3 sorun + duzeltme)."
    )

    pdf.heading("Belge ve depo")
    pdf.para(
        "Markdown: docs/hafta-3-rapor.md · PDF: docs/Hafta-3-Rapor.pdf · "
        "AI: docs/ai-gunlugu.md · Play: docs/play-eas-notlari.md · "
        "Gizlilik: docs/gizlilik-politikasi.md · "
        "Depo public: " + REPO
    )
    board = KANIT / "hafta3-kanit-board.png"
    if board.exists():
        left = pdf.l_margin
        w = pdf.content_w
        iw, ih = PILImage.open(board).size
        h = w * (ih / iw)
        max_h = 120
        if h > max_h:
            h = max_h
            w = h * (iw / ih)
            left = pdf.l_margin + (pdf.content_w - w) / 2
        pdf.image(str(board), x=left, y=pdf.get_y(), w=w, h=h)
        pdf.set_y(pdf.get_y() + h + 4)
        pdf.caption("Sekil 2. Hafta 3 kanit board (docs/kanit/hafta3-kanit-board.png)")

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
