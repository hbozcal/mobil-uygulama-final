# -*- coding: utf-8 -*-
"""Hafta-1-Rapor.pdf — profesyonel, ferah, 3 sayfa."""
from pathlib import Path

from fpdf import FPDF
from fpdf.enums import TableCellFillMode, XPos, YPos
from fpdf.fonts import FontFace
from PIL import Image as PILImage

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "docs"
KAGIT_SCREENS = DOCS / "kagit-screens"
OUT = DOCS / "Hafta-1-Rapor.pdf"

ACCENT = (27, 42, 36)
SOFT = (243, 246, 242)
MUTED = (92, 109, 100)
INK = (27, 42, 36)
LINE = (201, 212, 204)
LINK = (20, 70, 130)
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
            f"KomşuKapısı  ·  Haftalık Rapor  ·  Hafta 1  ·  {self.page_no()}/{PAGES}",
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
        self.cell(width, 12, "  Haftalık Rapor  |  Hafta 1", fill=True, new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        self.set_fill_color(*SOFT)
        self.set_text_color(*ACCENT)
        self.set_font("Arial", "", 9)
        self.set_x(left)
        self.cell(
            width,
            6,
            "  KomşuKapısı  —  problem, persona, fikir ve kısıt",
            fill=True,
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        self.ln(5)
        rows = [
            ("Öğrenci", "Harun Bozçal", "Numara", "231903017"),
            ("Proje", "KomşuKapısı", "Tarih", "24.11.2026"),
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

    def persona_cards(self):
        left, width = self.l_margin, self.content_w
        gap = 5
        cw = (width - gap * 2) / 3
        cards = [
            (
                "Ayşe, 34",
                "İhtiyaç sahibi",
                "İki çocuklu site sakini. Vidalı matkap gibi aletlere ara sıra ihtiyaç duyar. "
                "WhatsApp’ta gece yazılan mesaj sabah kaybolur. Uygulamayı İhtiyaç ilanı açıp yanıtı görmek için kullanır.",
            ),
            (
                "Mehmet, 58",
                "Teklif eden",
                "Emekli; garajında kullanılmayan aletler var. Paylaşmaya açık ama telefonunu herkese yazdırmak istemez. "
                "Teklif ilanı + uygulama içi kısa mesaj kullanır.",
            ),
            (
                "Elif, 29",
                "Site asistanı",
                "Site duyurularını WhatsApp’ta yönetmek zor; spam çoğalıyor. "
                "Kategorili mahalle akışı ve uygunsuz ilanı Bildir için kullanır.",
            ),
        ]
        y0 = self.get_y()
        h = 52
        for i, (name, role, body) in enumerate(cards):
            x = left + i * (cw + gap)
            self.set_fill_color(*SOFT)
            self.set_draw_color(*LINE)
            self.rect(x, y0, cw, h, style="FD")
            self.set_xy(x + 4, y0 + 4)
            self.set_font("Arial", "B", 10)
            self.set_text_color(*ACCENT)
            self.cell(cw - 8, 5, name)
            self.set_xy(x + 4, y0 + 11)
            self.set_font("Arial", "B", 8.5)
            self.set_text_color(*MUTED)
            self.cell(cw - 8, 4, role)
            self.set_xy(x + 4, y0 + 18)
            self.set_font("Arial", "", 8)
            self.set_text_color(*INK)
            self.multi_cell(cw - 8, 3.8, body)
        self.set_y(y0 + h + 4)


def build():
    pdf = Report()
    pdf.set_margins(16, 14, 16)

    # ========== SAYFA 1 ==========
    pdf.add_page()
    pdf.header_block()

    pdf.heading("1. Hedef")
    pdf.para(
        "Kılavuzun sorduğu asıl soru “hangi uygulamayı yapayım?” değil, "
        "“hangi gerçek problemi çözüyorum?”. Bu hafta WhatsApp mahalle gruplarındaki "
        "dağınık yardımlaşmayı gerçek bir problem olarak sabitledim; ürünü sosyal ağ değil "
        "ihtiyaç–teklif köprüsü olarak tanımladım."
    )

    pdf.heading("2. Problem ve hedef kullanıcı")
    pdf.para(
        "Mahalle WhatsApp gruplarında “matkap lazım”, “benim var kullanabilirsiniz” gibi "
        "mesajlar sohbet akışında kayboluyor. Kim ne istedi, kim ne verdi, iş bitti mi "
        "takip edilemiyor; aynı soru günlerce tekrar yazılıyor. KomşuKapısı ihtiyacı ve "
        "teklifi ayrı ilan türü olarak mahalle akışında tutar; yanıtı ve tamamlanmayı görünür kılar."
    )
    pdf.soft_note(
        "Hedef kullanıcı: aynı mahalle / site / sokaktaki komşular — eşya ödünç almak/vermek, "
        "küçük ihtiyaç duyurmak ve güvenli şekilde (numara gizli) yanıt vermek isteyenler."
    )

    pdf.heading("3. Üç persona")
    pdf.para(
        "Her persona için kullanım amacı net: ihtiyaç aç, teklif ver, akışı yönet. "
        "AI’dan üretilen taslaklar aşağıda düzeltildi."
    )
    pdf.persona_cards()

    pdf.heading("4. AI gerçek dışı varsayımlar ve düzeltmeler")
    pdf.para("En az iki gerçek dışı varsayım arandı; üçü bulundu ve ürün kurallarına işlendi.")
    pdf.styled_table(
        [
            ("AI varsayımı", "Neden gerçek dışı", "Düzeltme"),
            (
                "Herkes GPS’i sürekli açık tutar",
                "Çoğu kullanıcı mahalle adını seçer",
                "Mahalle seçimi zorunlu; hassas konum kapalı varsayılan",
            ),
            (
                "Telefon numarası ilanda görünmeli",
                "Güvenlik ve rahatsızlık riski",
                "Numara gizli; önce uygulama içi yanıt",
            ),
            (
                "Mahalle tek büyük sohbet gibi akar",
                "Bu WhatsApp’ın kendisi; problem budur",
                "İlan kartı + durum (Açık / Yanıtlandı / Tamamlandı)",
            ),
        ],
        (48, 52, 60),
        line_height=5.4,
    )

    # ========== SAYFA 2 ==========
    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 1  —  fikir, kısıt, ekranlar")

    pdf.heading("5. Fikir tablosu (AI önerisi → benim değişikliğim)")
    pdf.para(
        "AI önce sosyal ağ + beğeni + şehir haritası önerdi. Problem kaybolan ihtiyaç olduğu "
        "için öneriler elendi; MVP yalnız İhtiyaç/Teklif odaklı kaldı."
    )
    pdf.styled_table(
        [
            ("AI önerisi", "Benim değişikliğim", "Neden"),
            ("Sosyal ağ + beğeni + hikâye", "Yalnız İhtiyaç / Teklif ilanı", "Beğeni kaybolan ihtiyacı çözmez"),
            ("Herkese açık şehir haritası", "Mahalle / site sınırlı akış", "Spam ve güven riski"),
            ("Zorunlu sesli arama", "Kısa uygulama içi mesaj", "Kontrol kullanıcıda kalsın"),
            ("Puan / liderlik tablosu", "Skor yok; isteğe bağlı işaret", "Yardımı oyuna çevirmemek"),
            ("Süresiz açık ilanlar", "14 günde arşiv + tamamla", "Eski ilan kirliliğini önlemek"),
        ],
        (52, 58, 50),
        line_height=5.2,
    )

    pdf.heading("6. Kişisel kısıt")
    pdf.para(
        "Eğitmen henüz kişisel kısıt atamadı. Atanınca bu bölüm güncellenir. "
        "Varsayılan plan iki senaryoya hazır; Hafta 2 mimarisi (Firebase + Room) bunu destekler."
    )
    left, width = pdf.l_margin, pdf.content_w
    gap = 6
    cw = (width - gap) / 2
    y0 = pdf.get_y()
    cards = [
        (
            "Kamera gelirse",
            "İlan oluştururken fotoğraf ekleme. Görüntü Firebase Storage’a gider; "
            "çekim ve önizleme önce cihazda tutulur.",
        ),
        (
            "Offline gelirse",
            "Ağ yokken ilan taslağı Room’da kalır. Bağlantı gelince Repository "
            "Firestore ile senkronlar; kullanıcı yarım kalan ilanı kaybetmez.",
        ),
    ]
    for i, (title, body) in enumerate(cards):
        x = left + i * (cw + gap)
        pdf.set_fill_color(*SOFT)
        pdf.set_draw_color(*LINE)
        pdf.rect(x, y0, cw, 32, style="FD")
        pdf.set_xy(x + 4, y0 + 4)
        pdf.set_font("Arial", "B", 10)
        pdf.set_text_color(*ACCENT)
        pdf.cell(cw - 8, 5, title)
        pdf.set_xy(x + 4, y0 + 12)
        pdf.set_font("Arial", "", 9)
        pdf.set_text_color(*INK)
        pdf.multi_cell(cw - 8, 4.4, body)
    pdf.set_y(y0 + 38)

    pdf.heading("7. Kağıt tasarım — 3 ana ekran")
    pdf.para(
        "Kılavuz: AI’siz kağıda problem, kullanıcı, çözüm, üç ana ekran ve temel akış. "
        "Aşağıda aynı içeriğin rapor için temizlenmiş wireframe’leri."
    )
    thumbs = [
        ("01-mahalle.png", "Mahalle"),
        ("02-ilan-yaz.png", "İlan yaz"),
        ("03-ilanlarim.png", "İlanlarım"),
    ]
    gap_s = 8
    n = 3
    th = 95
    aspect = 438 / 828
    sample = KAGIT_SCREENS / thumbs[0][0]
    if sample.exists():
        iw, ih = PILImage.open(sample).size
        aspect = iw / ih
    tw = th * aspect
    total = n * tw + (n - 1) * gap_s
    start_x = left + (width - total) / 2
    y_ph = pdf.get_y()
    for i, (fname, label) in enumerate(thumbs):
        path = KAGIT_SCREENS / fname
        x = start_x + i * (tw + gap_s)
        if path.exists():
            pdf.image(str(path), x=x, y=y_ph, w=tw, h=th)
        pdf.set_xy(x, y_ph + th + 2)
        pdf.set_font("Arial", "B", 9)
        pdf.set_text_color(*MUTED)
        pdf.cell(tw, 5, label, align="C")
    pdf.set_y(y_ph + th + 10)
    pdf.set_text_color(*INK)
    pdf.caption("Şekil 1. Hafta 1 wireframe — Mahalle · İlan yaz · İlanlarım")

    # ========== SAYFA 3 ==========
    pdf.add_page()
    pdf.page_band("Haftalık Rapor  |  Hafta 1  —  pano, kanıtlar, AI günlüğü")

    pdf.heading("8. Kağıt tasarım — büyük ekranlar")
    pdf.para(
        "Temel akış: Aç → mahalle seç → akış → ilan detay → yanıtla → tamamlandı. "
        "Tam pano dosyası: docs/kagit-tasarim.jpg"
    )
    # 3 ekranı sayfa genişliğinde büyük göster
    gap_b = 6
    n = 3
    tw = (width - gap_b * (n - 1)) / n
    aspect = 438 / 828
    sample = KAGIT_SCREENS / "01-mahalle.png"
    if sample.exists():
        iw, ih = PILImage.open(sample).size
        aspect = iw / ih
    th = tw / aspect
    # üst sınır: AI günlüğü + kanıt için yer bırak (~ max 125mm)
    if th > 125:
        th = 125
        tw = th * aspect
        total = n * tw + (n - 1) * gap_b
        start_x = left + (width - total) / 2
    else:
        start_x = left
    y_big = pdf.get_y()
    big_labels = [
        ("01-mahalle.png", "Mahalle"),
        ("02-ilan-yaz.png", "İlan yaz"),
        ("03-ilanlarim.png", "İlanlarım"),
    ]
    for i, (fname, label) in enumerate(big_labels):
        path = KAGIT_SCREENS / fname
        x = start_x + i * (tw + gap_b)
        if path.exists():
            pdf.image(str(path), x=x, y=y_big, w=tw, h=th)
        pdf.set_xy(x, y_big + th + 1.5)
        pdf.set_font("Arial", "B", 9)
        pdf.set_text_color(*MUTED)
        pdf.cell(tw, 4.5, label, align="C")
    pdf.set_y(y_big + th + 8)
    pdf.set_text_color(*INK)
    pdf.caption("Şekil 2. Kağıt tasarım ekranları (geniş). Yedek pano: docs/kagit-tasarim.jpg")

    pdf.heading("9. AI günlüğü (Hafta 1 satırları)")
    pdf.styled_table(
        [
            ("Aşama", "AI çıktısı", "Benim yaptığım"),
            ("Fikir pivot", "Sosyal ağ + beğeni + harita", "İhtiyaç/teklif + durum modeli"),
            ("Persona", "Açık telefon + sürekli GPS", "Numara gizli; mahalle seçimi"),
            ("HCI", "Genel mobil klişeler", "3 sekme; hci-shneiderman.md"),
        ],
        (32, 70, 70),
        line_height=4.8,
    )
    pdf.para("Tam tablo: docs/ai-gunlugu.md (eski satırlar silinmez).")

    pdf.heading("10. Kanıtlar")
    pdf.styled_table(
        [
            ("Kanıt", "Durum"),
            ("Kağıt / wireframe (3 ekran + pano)", "Tamam"),
            ("Problem cümlesi + hedef kullanıcı", "Tamam"),
            ("3 persona + AI varsayım düzeltmeleri", "Tamam"),
            ("Fikir tablosu (öneri / değişiklik / neden)", "Tamam"),
            ("Kişisel kısıt planı", "Plan hazır — eğitmen ataması bekleniyor"),
            ("Git deposu + README problem tanımı", "Tamam"),
            ("AI günlüğü ≥ 3 satır (Hafta 1)", "Tamam"),
        ],
        (110, 50),
        line_height=4.6,
    )

    pdf.heading("11. Gelecek hafta")
    pdf.para(
        "6+ ekran wireframe, rakip farkı, mimari seçimi, veri modeli ve açılış ekranı. "
        "Bu maddeler Hafta 2 raporunda tamamlandı."
    )

    pdf.output(OUT)
    print("OK", OUT, OUT.stat().st_size, "pages", pdf.page_no())


if __name__ == "__main__":
    build()
