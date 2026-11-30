# -*- coding: utf-8 -*-
"""Hafta-2-Rapor.pdf — profesyonel, ferah, 3 sayfa."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
DESIGN = ROOT / "design"
SCREENS = DESIGN / "figma-screens"
OUT = DOCS / "Hafta-2-Rapor.pdf"

ACCENT = (27, 42, 36)
SOFT = (243, 246, 242)
MUTED = (92, 109, 100)
INK = (27, 42, 36)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
FIGMA = "https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled"
REPO = "https://github.com/hbozcal/mobil-uygulama-final"
HEADINGS = FontFace(emphasis="BOLD", color=(255, 255, 255), fill_color=ACCENT)
PAGES = 3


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
            f"KomşuKapısı  ·  Haftalık Rapor  ·  Hafta 2  ·  {self.page_no()}/{PAGES}",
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
        self.cell(width, 12, "  Haftalık Rapor  |  Hafta 2", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KomşuKapısı  —  UI/UX, mimari, Figma prototip, açılış ekranı",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(5)
        rows = [
            ("Öğrenci", "Harun Bozçal", "Numara", "231903017"),
            ("Proje", "KomşuKapısı", "Tarih", "25.11.2026"),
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

    def arch_row(self):
        left, width = self.l_margin, self.content_w
        parts = ["UI (Expo)", "ViewModel", "Repository", "Firebase", "Room"]
        gap = 3
        n = len(parts)
        bw = (width - gap * (n - 1)) / n
        h = 11
        y = self.get_y()
        for i, label in enumerate(parts):
            x = left + i * (bw + gap)
            shade = 27 + i * 18
            self.set_fill_color(shade, min(42 + i * 14, 120), min(36 + i * 12, 110))
            self.set_xy(x, y)
            self.set_font("Arial", "B", 9)
            self.set_text_color(255, 255, 255)
            self.cell(bw, h, label, align="C", fill=True)
            if i < n - 1:
                self.set_draw_color(*ACCENT)
                self.set_line_width(0.5)
                self.line(x + bw, y + h / 2, x + bw + gap, y + h / 2)
        self.set_y(y + h + 4)
        self.set_text_color(*INK)

    def phone_row(self, thumbs, height_mm=100):
        left, width = self.l_margin, self.content_w
        gap = 8
        n = len(thumbs)
        aspect = 390 / 844
        for fname, _ in thumbs:
            p = SCREENS / fname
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
            path = SCREENS / fname
            x = start_x + i * (tw + gap)
            if path.exists():
                self.image(str(path), x=x, y=y0, w=tw, h=th)
            self.set_xy(x, y0 + th + 2)
            self.set_font("Arial", "B", 9)
            self.set_text_color(*MUTED)
            self.cell(tw, 5, label, align="C")
        self.set_y(y0 + th + 10)
        self.set_text_color(*INK)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    # ========== SAYFA 1 ==========
    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Hedef")
    pdf.para(
        "Kodlamaya geçmeden önce ekran akışını (≥5), rakip farkını, mimari seçimini ve "
        "veri modelini sabitlemek; çalışan açılış ekranı ve Figma prototipi ile Hafta 2 "
        "kanıtlarını göstermek."
    )

    pdf.heading("2. Ekran akışı (≥5) — Figma kanıtı")
    pdf.para(
        "Altı editable frame: Açılış → Mahalle akışı → İlan yaz → İlan detay → Mesaj → İlanlarım. "
        "Alt gezinme üç sekme (Mahalle · İlan ver · İlanlarım). Prototype Play ile bağlı."
    )
    pdf.set_x(pdf.l_margin)
    pdf.set_font("Arial", "", 10)
    pdf.set_text_color(*INK)
    pdf.write(5.5, "Ana kanıt (Share → Anyone with the link can view): ")
    pdf.set_text_color(*LINK)
    pdf.set_font("Arial", "B", 9.5)
    pdf.write(5.5, FIGMA, link=FIGMA)
    pdf.ln(8)
    pdf.set_text_color(*INK)

    pdf.para("İlk üç ekran:")
    pdf.phone_row(
        [
            ("01-acilis.png", "1 · Açılış"),
            ("02-mahalle.png", "2 · Mahalle"),
            ("03-ilan-yaz.png", "3 · İlan yaz"),
        ],
        height_mm=105,
    )
    pdf.caption("Şekil 1a. Açılış · Mahalle akışı · İlan yaz")

    # ========== SAYFA 2 ==========
    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 2  —  ekranlar (devam) + rakipler")

    pdf.heading("2. Ekran akışı — devam")
    pdf.para("Kalan üç ekran; Figma Prototype ile önceki akışa bağlı.")
    pdf.phone_row(
        [
            ("04-detay.png", "4 · Detay"),
            ("05-mesaj.png", "5 · Mesaj"),
            ("06-ilanlarim.png", "6 · İlanlarım"),
        ],
        height_mm=105,
    )
    pdf.caption(
        "Şekil 1b. İlan detay · Mesaj · İlanlarım. Sayfa: KomsuKapisi — HCI Premium. "
        "Yedek: design/ekran-akisi.png · design/prototype.html"
    )

    pdf.heading("3. Rakipler ve fark")
    pdf.para(
        "Aşağıdaki uygulamalar mahalle veya ikinci el alanına yaklaşıyor; hiçbiri "
        "WhatsApp’taki kaybolan ihtiyaç–teklif ritmini durumlu ilan olarak çözmüyor."
    )
    pdf.styled_table(
        [
            ("Uygulama", "Ne yapıyor", "Zayıf yön"),
            ("Nextdoor", "Mahalle sosyal ağı, duyuru", "İhtiyaç/teklif birincil değil"),
            ("Naberise", "TR komşuluk / etkinlik", "Acil “kimde var?” ritmi zayıf"),
            ("Letgo / Sahibinden", "İkinci el satış", "Ödünç / yardım modeli yok"),
        ],
        (36, 58, 66),
        line_height=5.4,
    )
    pdf.soft_note(
        "Fark cümlesi: KomşuKapısı satış veya sosyal duvar değil; mahalle WhatsApp’ındaki "
        "ihtiyaç–teklifi durumlu ilan olarak tutar, telefonu gizler, tamamlanınca kapatır."
    )

    # ========== SAYFA 3 ==========
    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 2  —  mimari, veri, HCI, kanıtlar")

    pdf.heading("4. Mimari seçimi")
    pdf.para(
        "Katmanlı yapı seçildi. Üstte UI, altında ViewModel ve Repository; uzakta Firebase, "
        "cihazda Room. Böylece hem çok kullanıcılı paylaşım hem çevrimdışı taslak mümkün."
    )
    pdf.arch_row()
    pdf.styled_table(
        [
            ("Seçenek", "Artı", "Eksi"),
            ("Firebase", "Hızlı auth, gerçek zamanlı", "Kurallar / maliyet dikkat ister"),
            ("REST (kendi API)", "Tam kontrol", "Backend süresi 6 haftayı yer"),
            ("Yalnız Room", "Offline güçlü", "Komşular arası paylaşım yok"),
        ],
        (38, 60, 62),
        line_height=5.2,
    )
    pdf.para(
        "Seçim Firebase + Room: MVP’de mahalle ilanı gerçek zamanlı olmalı; kendi REST’ini "
        "yazmak 6 haftayı yer. Room, eğitmen kamera/offline kısıtı verirse taslak ve son "
        "bakılan akışı tutar."
    )

    pdf.heading("5. Veri modeli")
    pdf.para(
        "Firestore koleksiyonları mahalle sınırlı okuma/yazma ile yönetilecek. "
        "Telefon users.phonePrivate; ilan ve yanıtta görünmez. Tamamlanan ilan status=closed."
    )
    pdf.styled_table(
        [
            ("Koleksiyon", "Alanlar (özet)", "Erişim"),
            ("users", "id, displayName, mahalleId, phonePrivate", "sahip"),
            ("neighborhoods", "id, name, city", "herkes oku"),
            ("listings", "type need/offer, title, status, authorId, mahalleId", "mahalle"),
            ("responses", "listingId, fromUserId, message", "taraflar"),
            ("reports", "listingId, reason, byUserId", "moderasyon"),
            ("drafts (Room)", "localId, payloadJson, updatedAt", "yalnız cihaz"),
        ],
        (34, 100, 32),
        line_height=5.0,
    )

    pdf.heading("6. HCI (Shneiderman) kararları")
    pdf.para(
        "On iki ajan sentezi sonrası sabitlenen kurallar: İhtiyaç=turuncu / Teklif=yeşil; "
        "üç sekmeden fazla yok; ilan formunda telefon alanı yok; yayın sonrası "
        "“İlanın mahallene düştü” + 10 sn geri al; Bildir ikincil; konum varsayılan kapalı. "
        "Ayrıntı: docs/hci-shneiderman.md"
    )

    pdf.heading("7. Açılış ekranı, AI günlüğü ve kanıtlar")
    splash = DOCS / "acilis-ekrani.png"
    y0 = pdf.get_y()
    left, width = pdf.l_margin, pdf.content_w
    if splash.exists():
        img_w = 34
        img_h = img_w * (844 / 390)
        pdf.image(str(splash), x=left, y=y0, w=img_w, h=img_h)
        pdf.set_xy(left + img_w + 8, y0)
        pdf.set_font("Arial", "", 10.5)
        pdf.set_text_color(*INK)
        pdf.multi_cell(
            width - img_w - 8,
            5.4,
            "Expo splash app/ klasöründe çalışıyor.\n"
            "Kanıt: docs/acilis-ekrani.png\n"
            "AI günlüğü Hafta 2 (≥3 satır): docs/ai-gunlugu.md\n"
            "  — mimari seçimi, wireframe sadeleştirme, rakip farkı, mikro metin\n"
            "Git deposu açık (≥3 commit)\n"
            "Yedek: design/ekran-akisi.png · design/prototype.html",
        )
        pdf.set_y(max(pdf.get_y(), y0 + img_h) + 3)

    pdf.heading("8. Gelecek hafta")
    pdf.para(
        "Çekirdek özellik 1: mahalle akışı listesi ve ilan oluşturma formu. "
        "Eğitmen kişisel kısıtı atarsa kamera fotoğrafı + Room taslak prototipi. "
        "Play Console iç test hazırlığı."
    )

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
