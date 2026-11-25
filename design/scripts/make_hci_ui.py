# -*- coding: utf-8 -*-
"""KomşuKapısı — HCI (Shneiderman) uyumlu premium ekran üreticisi."""
from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "figma-screens"
DL = Path.home() / "Downloads" / "komsu-kapisi-figma"
FONTS = ROOT / "fonts"

# HCI görsel sistem (hci-shneiderman.md)
PAPER = (243, 246, 242)
INK = (28, 43, 36)
MUTED = (92, 109, 100)
NEED = (196, 92, 38)
OFFER = (47, 111, 94)
LINE = (201, 212, 204)
SOFT = (232, 238, 230)
WHITE = (255, 255, 255)
CREAM = (250, 247, 240)
SAFE = (45, 90, 78)

W, H = 390, 844
SCALE = 2  # retina


def hex_ok(c):
    return tuple(c)


def font(path: Path, size: int):
    return ImageFont.truetype(str(path), size * SCALE)


def F_disp(size):
    return font(FONTS / "Fraunces.ttf", size)


def F_body(size):
    return font(FONTS / "SourceSans3.ttf", size)


def new_canvas(fill=PAPER):
    img = Image.new("RGB", (W * SCALE, H * SCALE), fill)
    return img, ImageDraw.Draw(img)


def rrect(draw, box, fill, radius=12, outline=None, width=1):
    x0, y0, x1, y1 = [v * SCALE for v in box]
    draw.rounded_rectangle(
        [x0, y0, x1, y1],
        radius=radius * SCALE,
        fill=fill,
        outline=outline,
        width=width * SCALE if outline else 0,
    )


def rect(draw, box, fill, outline=None, width=1):
    x0, y0, x1, y1 = [v * SCALE for v in box]
    draw.rectangle(
        [x0, y0, x1, y1],
        fill=fill,
        outline=outline,
        width=width * SCALE if outline else 0,
    )


def line(draw, a, b, fill=LINE, width=1):
    draw.line(
        [a[0] * SCALE, a[1] * SCALE, b[0] * SCALE, b[1] * SCALE],
        fill=fill,
        width=width * SCALE,
    )


def text(draw, xy, s, fnt, fill=INK, anchor="lt"):
    draw.text((xy[0] * SCALE, xy[1] * SCALE), s, font=fnt, fill=fill, anchor=anchor)


def text_center(draw, cx, y, s, fnt, fill=INK):
    text(draw, (cx, y), s, fnt, fill=fill, anchor="mt")


def status_bar(draw, dark=False):
    fill = INK
    text(draw, (28, 14), "9:41", F_body(13), fill=fill, anchor="lt")
    x = 318
    for i in range(4):
        hh = 4 + i * 2
        rect(draw, (x + i * 5, 18 + (10 - hh), x + i * 5 + 3, 28), fill)
    rrect(draw, (342, 16, 368, 28), PAPER, radius=3, outline=fill, width=1)
    rect(draw, (344, 18, 360, 26), fill)


def tag(draw, x, y, label, color):
    """Köşeli etiket — hap yok (HCI görsel yön)."""
    pad_x, pad_y = 8, 4
    f = F_body(10)
    bbox = draw.textbbox((0, 0), label, font=f)
    tw = (bbox[2] - bbox[0]) / SCALE
    th = (bbox[3] - bbox[1]) / SCALE
    w = tw + pad_x * 2
    h = th + pad_y * 2
    # açık zemin + renkli sınır
    bg = tuple(min(255, int(c + (255 - c) * 0.88)) for c in color)
    rect(draw, (x, y, x + w, y + h), bg, outline=color, width=1)
    text(draw, (x + pad_x, y + pad_y - 1), label, f, fill=color)
    return w, h


def tab_bar(draw, active: int):
    y0 = H - 72
    rect(draw, (0, y0, W, H), WHITE)
    line(draw, (0, y0), (W, y0), LINE, 1)
    labels = ["Mahalle", "İlan ver", "İlanlarım"]
    icons = ["⌂", "+", "☰"]
    slot = W / 3
    for i, (lab, ic) in enumerate(zip(labels, icons)):
        cx = slot * i + slot / 2
        col = INK if i == active else MUTED
        text_center(draw, cx, y0 + 14, ic, F_body(16), col)
        text_center(draw, cx, y0 + 36, lab, F_body(11), col)
        if i == active:
            rect(draw, (cx - 22, y0 + 2, cx + 22, y0 + 4), INK)


def save(img: Image.Image, name: str):
    OUT.mkdir(parents=True, exist_ok=True)
    DL.mkdir(parents=True, exist_ok=True)
    # downscale with LANCZOS for crisp UI
    out = img.resize((W, H), Image.Resampling.LANCZOS)
    p1 = OUT / name
    p2 = DL / name
    out.save(p1, "PNG", optimize=True)
    out.save(p2, "PNG", optimize=True)
    print("wrote", name, p1.stat().st_size)


def atmosphere(img):
    """Hafif mahalle atmosferi — düz tek renk değil."""
    overlay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(overlay)
    # soft sage wash top-left
    for i in range(40):
        a = int(18 * (1 - i / 40))
        d.ellipse(
            [-200 * SCALE + i * 8, -180 * SCALE + i * 6, 420 * SCALE - i * 4, 360 * SCALE - i * 3],
            fill=(47, 111, 94, a),
        )
    # warm wash bottom-right
    for i in range(30):
        a = int(14 * (1 - i / 30))
        d.ellipse(
            [120 * SCALE + i * 5, 480 * SCALE + i * 4, 520 * SCALE + i * 2, 960 * SCALE],
            fill=(196, 92, 38, a),
        )
    base = img.convert("RGBA")
    return Image.alpha_composite(base, overlay).convert("RGB")


# ---------- screens ----------

def screen_splash():
    img, d = new_canvas(SOFT)
    img = atmosphere(img)
    d = ImageDraw.Draw(img)
    status_bar(d)

    # brand mark
    mx, my = W // 2 - 40, 210
    rect(d, (mx, my, mx + 80, my + 80), PAPER, outline=INK, width=3)
    text_center(d, W // 2, my + 22, "K", F_disp(36), INK)

    text_center(d, W // 2, 320, "KomşuKapısı", F_disp(32), INK)
    text_center(d, W // 2, 368, "Mahallede ihtiyaç ve teklif,", F_body(15), MUTED)
    text_center(d, W // 2, 390, "WhatsApp’ta kaybolmadan.", F_body(15), MUTED)

    # trust row — bellek yükü düşük, 3 nokta
    tips = [
        ("Tür renkleri sabit", "İhtiyaç turuncu · Teklif yeşil"),
        ("Numara gizli", "İlan formunda telefon yok"),
        ("3 sekme", "Mahalle · İlan ver · İlanlarım"),
    ]
    y = 450
    for title, sub in tips:
        rect(d, (28, y, W - 28, y + 52), PAPER, outline=LINE, width=1)
        text(d, (40, y + 10), title, F_body(13), INK)
        text(d, (40, y + 28), sub, F_body(11), MUTED)
        y += 60

    # primary CTA
    rect(d, (28, 720, W - 28, 768), INK)
    text_center(d, W // 2, 734, "Mahalleye gir", F_body(16), WHITE)
    text_center(d, W // 2, 780, "Yeşiltepe · varsayılan mahalle", F_body(11), MUTED)
    save(img, "01-acilis.png")


def screen_feed():
    img, d = new_canvas(PAPER)
    status_bar(d)
    text(d, (20, 52), "KomşuKapısı", F_disp(22), INK)
    # avatar
    rrect(d, (W - 52, 48, W - 20, 80), SOFT, radius=16)
    text_center(d, W - 36, 56, "A", F_body(14), INK)
    # mahalle chip — angular
    rect(d, (20, 86, 168, 108), SOFT, outline=OFFER, width=1)
    text(d, (28, 90), "Yeşiltepe · ~1 km", F_body(11), OFFER)

    # filters — tutarlılık
    filters = [("Tümü", True), ("İhtiyaç", False), ("Teklif", False)]
    x = 20
    for lab, on in filters:
        w = 78 if lab != "İhtiyaç" else 86
        if on:
            rect(d, (x, 124, x + w, 152), INK)
            text_center(d, x + w / 2, 132, lab, F_body(12), WHITE)
        else:
            rect(d, (x, 124, x + w, 152), WHITE, outline=LINE, width=1)
            text_center(d, x + w / 2, 132, lab, F_body(12), MUTED)
        x += w + 8

    cards = [
        ("need", "İHTİYAÇ", "Matkap lazım (bugün)", "Ayşe · 12 dk · Açık", None),
        ("offer", "TEKLİF", "Merdiven ödünç", "Mehmet · 1 sa · Açık", "Site kapısında bırakılabilir"),
        ("need", "İHTİYAÇ", "Kargo paketi alınır mı?", "Elif · dün · Yanıtlandı", None),
    ]
    y = 168
    for kind, lab, title, meta, sub in cards:
        color = NEED if kind == "need" else OFFER
        rect(d, (16, y, W - 16, y + (100 if sub else 88)), WHITE, outline=LINE, width=1)
        rect(d, (16, y, 20, y + (100 if sub else 88)), color)  # sol şerit
        tag(d, 32, y + 12, lab, color)
        text(d, (32, y + 38), title, F_body(15), INK)
        text(d, (32, y + 60), meta, F_body(11), MUTED)
        if sub:
            text(d, (32, y + 78), sub, F_body(11), MUTED)
        y += 112 if sub else 100

    # CTA şeridi — kural 8: istatistik yok
    rect(d, (16, y + 8, W - 16, y + 68), CREAM, outline=NEED, width=1)
    text(d, (28, y + 18), "Bir ihtiyacın mı var?", F_body(14), NEED)
    text(d, (28, y + 40), "30 sn’de ilan — numara gizli kalır.", F_body(12), MUTED)

    tab_bar(d, 0)
    save(img, "02-mahalle.png")


def screen_create():
    img, d = new_canvas(PAPER)
    status_bar(d)
    text(d, (20, 52), "İlan ver", F_disp(22), INK)
    text(d, (20, 84), "Tür seçmeden metin yazılmaz", F_body(12), MUTED)
    line(d, (0, 112), (W, 112), LINE)

    # tür — hata önleme: seçili ihtiyaç
    rect(d, (16, 128, 187, 176), NEED)
    text_center(d, 101, 144, "İhtiyaç", F_body(15), WHITE)
    rect(d, (203, 128, W - 16, 176), WHITE, outline=OFFER, width=2)
    text_center(d, (203 + W - 16) / 2, 144, "Teklif", F_body(15), OFFER)

    text(d, (16, 196), "BAŞLIK", F_body(10), MUTED)
    rect(d, (16, 214, W - 16, 258), WHITE, outline=LINE, width=1)
    text(d, (28, 226), "Matkap lazım (bugün)", F_body(14), INK)

    text(d, (16, 276), "KATEGORİ", F_body(10), MUTED)
    rect(d, (16, 294, W - 16, 338), WHITE, outline=LINE, width=1)
    text(d, (28, 306), "Alet / tamirat", F_body(14), INK)

    text(d, (16, 356), "AÇIKLAMA", F_body(10), MUTED)
    rect(d, (16, 374, W - 16, 450), WHITE, outline=LINE, width=1)
    text(d, (28, 386), "2 saatliğine vidalı matkap.", F_body(14), INK)
    text(d, (28, 408), "Akşam iade ederim.", F_body(14), INK)

    # güvenlik notu
    rect(d, (16, 468, W - 16, 520), SOFT, outline=LINE, width=1)
    text(d, (28, 480), "Telefon numarası bu formda yok.", F_body(12), INK)
    text(d, (28, 498), "Yanıtlar uygulama içi mesajla gelir.", F_body(12), MUTED)

    rect(d, (16, 540, W - 16, 588), NEED)
    text_center(d, W // 2, 554, "Yayınla", F_body(16), WHITE)

    # geri bildirim önizleme
    rect(d, (16, 604, W - 16, 656), INK)
    text(d, (28, 616), "İlanın mahallene düştü.", F_body(13), WHITE)
    text(d, (28, 636), "Komşular yakında görebilir. · 10 sn geri al", F_body(11), (180, 200, 190))

    tab_bar(d, 1)
    save(img, "03-ilan-yaz.png")


def screen_detail():
    img, d = new_canvas(PAPER)
    status_bar(d)
    text(d, (20, 52), "← İlan", F_body(14), MUTED)
    text(d, (20, 78), "Açık · 12 dk önce", F_body(12), MUTED)
    line(d, (0, 108), (W, 108), LINE)

    tag(d, 20, 124, "İHTİYAÇ", NEED)
    text(d, (20, 160), "Matkap lazım", F_disp(26), INK)
    text(d, (20, 196), "(bugün)", F_disp(26), INK)
    text(d, (20, 240), "Ayşe · Yeşiltepe · Alet / tamirat", F_body(13), MUTED)

    text(d, (20, 280), "2 saatliğine vidalı matkap.", F_body(15), INK)
    text(d, (20, 304), "Akşam iade ederim.", F_body(15), INK)

    # güven satırı — birincil CTA’yı ezmez
    rect(d, (16, 350, W - 16, 410), CREAM, outline=LINE, width=1)
    text(d, (28, 362), "Güven ipucu", F_body(11), NEED)
    text(d, (28, 382), "Tanımadığın komşuyla kalabalık", F_body(13), INK)
    text(d, (28, 402), "yerde buluş.", F_body(13), INK)

    rect(d, (16, 440, W - 16, 488), OFFER)
    text_center(d, W // 2, 454, "Yanıtla", F_body(16), WHITE)

    # Bildir taşma — ana aksiyon değil
    rect(d, (16, 504, W - 16, 548), WHITE, outline=INK, width=1)
    text_center(d, W // 2, 518, "⋯  Bildir / Engelle", F_body(14), INK)

    text_center(d, W // 2, 580, "Numara kartta yok · yalnızca yanıt verenler yazar", F_body(11), MUTED)
    save(img, "04-detay.png")


def screen_message():
    img, d = new_canvas(PAPER)
    status_bar(d)
    text(d, (20, 52), "Ayşe ile", F_disp(20), INK)
    text(d, (20, 82), "Matkap lazım · numara gizli", F_body(12), MUTED)
    line(d, (0, 112), (W, 112), LINE)

    # gelen
    rrect(d, (16, 132, 300, 196), SOFT, radius=8)
    text(d, (28, 146), "Benim var, 16:00–18:00", F_body(13), INK)
    text(d, (28, 168), "site kapısı olur mu?", F_body(13), INK)
    text(d, (28, 190), "14:02", F_body(10), MUTED)

    # giden
    rrect(d, (90, 220, W - 16, 276), WHITE, radius=8)
    # border
    x0, y0, x1, y1 = 90 * SCALE, 220 * SCALE, (W - 16) * SCALE, 276 * SCALE
    d.rounded_rectangle([x0, y0, x1, y1], radius=8 * SCALE, outline=LINE, width=SCALE)
    text(d, (102, 234), "Harika, 17:00 olur.", F_body(13), INK)
    text(d, (102, 256), "Gönderildi", F_body(10), OFFER)

    # sistem mikro metin — geri bildirim
    text_center(d, W // 2, 310, "Yanıt gönderildi · silmek için basılı tut", F_body(11), MUTED)

    # composer
    rect(d, (16, 720, W - 88, 764), WHITE, outline=LINE, width=1)
    text(d, (28, 734), "Kısa mesaj…", F_body(13), MUTED)
    rect(d, (W - 72, 720, W - 16, 764), INK)
    text_center(d, W - 44, 734, "→", F_body(18), WHITE)
    save(img, "05-mesaj.png")


def screen_mine():
    img, d = new_canvas(PAPER)
    status_bar(d)
    text(d, (20, 52), "İlanlarım", F_disp(22), INK)
    text(d, (20, 84), "Düzenle · tamamla · gizlilik", F_body(12), MUTED)
    line(d, (0, 112), (W, 112), LINE)

    # aktif kart
    rect(d, (16, 128, W - 16, 216), WHITE, outline=LINE, width=1)
    rect(d, (16, 128, 20, 216), NEED)
    tag(d, 32, 140, "İHTİYAÇ", NEED)
    text(d, (32, 168), "Matkap lazım (bugün)", F_body(15), INK)
    text(d, (32, 190), "Yanıtlandı · 1 yanıt · Açık", F_body(11), MUTED)

    rect(d, (16, 232, W - 16, 280), OFFER)
    text_center(d, W // 2, 246, "Tamamlandı işaretle", F_body(15), WHITE)

    # tamamlanan
    rect(d, (16, 300, W - 16, 380), WHITE, outline=LINE, width=1)
    rect(d, (16, 300, 20, 380), OFFER)
    tag(d, 32, 312, "TEKLİF", OFFER)
    text(d, (32, 340), "Merdiven", F_body(15), INK)
    text(d, (32, 362), "Tamamlandı · 2 gün önce", F_body(11), MUTED)

    # kontrol / gizlilik
    rect(d, (16, 404, W - 16, 480), SOFT, outline=LINE, width=1)
    text(d, (28, 416), "Gizlilik", F_body(13), INK)
    text(d, (28, 438), "Hassas konum: kapalı (varsayılan)", F_body(12), MUTED)
    text(d, (28, 458), "Bildirim: yalnızca kendi ilanıma yanıt", F_body(12), MUTED)

    tab_bar(d, 2)
    save(img, "06-ilanlarim.png")


def screen_board():
    """6’lı board — Figma sürükle-bırak / sunum."""
    gap = 40
    pad = 48
    cols = 6
    bw = pad * 2 + cols * W + (cols - 1) * gap
    bh = pad * 2 + 80 + H
    board = Image.new("RGB", (bw, bh), (232, 238, 230))
    d = ImageDraw.Draw(board)
    # title without SCALE helpers — board is 1x composite of 1x screens
    try:
        title_f = ImageFont.truetype(str(FONTS / "Fraunces.ttf"), 36)
        sub_f = ImageFont.truetype(str(FONTS / "SourceSans3.ttf"), 16)
    except Exception:
        title_f = ImageFont.load_default()
        sub_f = title_f
    d.text((pad, 28), "KomşuKapısı · Hafta 2 · HCI ekran akışı", font=title_f, fill=INK)
    d.text((pad, 72), "Shneiderman: tutarlılık · geri bildirim · hata önleme · 3 sekme · numara gizli", font=sub_f, fill=MUTED)

    names = [
        "01-acilis.png",
        "02-mahalle.png",
        "03-ilan-yaz.png",
        "04-detay.png",
        "05-mesaj.png",
        "06-ilanlarim.png",
    ]
    for i, name in enumerate(names):
        im = Image.open(OUT / name).convert("RGB")
        x = pad + i * (W + gap)
        y = pad + 80
        # phone bezel
        bezel = Image.new("RGB", (W + 16, H + 16), (42, 53, 48))
        board.paste(bezel, (x - 8, y - 8))
        board.paste(im, (x, y))

    OUT.mkdir(parents=True, exist_ok=True)
    DL.mkdir(parents=True, exist_ok=True)
    board.save(OUT / "00-board.png", "PNG", optimize=True)
    board.save(DL / "00-board.png", "PNG", optimize=True)
    print("wrote 00-board.png", (OUT / "00-board.png").stat().st_size)


def main():
    assert (FONTS / "Fraunces.ttf").exists()
    assert (FONTS / "SourceSans3.ttf").exists()
    screen_splash()
    screen_feed()
    screen_create()
    screen_detail()
    screen_message()
    screen_mine()
    screen_board()
    print("DONE →", OUT)


if __name__ == "__main__":
    main()
