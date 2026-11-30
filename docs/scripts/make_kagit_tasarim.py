# -*- coding: utf-8 -*-
"""Hafta 1 — profesyonel düşük sadakat wireframe (pano + 3 ayrı ekran)."""
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

DOCS = Path(__file__).resolve().parents[1]
OUT_JPG = DOCS / "kagit-tasarim.jpg"
OUT_PNG = DOCS / "kagit-tasarim.png"
SCREENS_DIR = DOCS / "kagit-screens"

BG = (247, 249, 247)
INK = (27, 42, 36)
MUTED = (100, 112, 105)
SOFT = (232, 238, 233)
LINE = (190, 200, 193)
ACCENT = (27, 42, 36)
ORANGE = (196, 110, 52)
GREEN = (70, 120, 90)
WHITE = (255, 255, 255)

W, H = 1800, 980


def font(name, size):
    try:
        return ImageFont.truetype(str(Path(r"C:\Windows\Fonts") / name), size)
    except OSError:
        return ImageFont.load_default()


def rounded(d, xy, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(xy, radius=r, fill=fill, outline=outline, width=width)


def draw_phone(d, x, y, w, h, title, rows, fonts, active_nav):
    f_h, f_b, f_s = fonts
    rounded(d, [x, y, x + w, y + h], 28, fill=WHITE, outline=ACCENT, width=3)
    rounded(d, [x + w * 0.32, y + 10, x + w * 0.68, y + 22], 6, fill=ACCENT)
    d.text((x + 18, y + 28), "9:41", fill=MUTED, font=f_s)
    d.text((x + 18, y + 52), title, fill=INK, font=f_h)
    d.line([x + 16, y + 82, x + w - 16, y + 82], fill=LINE, width=1)

    yy = y + 96
    for kind, label, sub in rows:
        if kind == "btn":
            rounded(d, [x + 16, yy, x + w - 16, yy + 40], 10, fill=ACCENT)
            tw = d.textlength(label, font=f_b)
            d.text((x + (w - tw) / 2, yy + 10), label, fill=WHITE, font=f_b)
            yy += 52
            continue
        if kind == "field":
            rounded(d, [x + 16, yy, x + w - 16, yy + 36], 8, fill=SOFT, outline=LINE, width=1)
            d.text((x + 26, yy + 9), label, fill=MUTED, font=f_s)
            yy += 46
            continue
        if kind == "tab":
            tw = (w - 40) / 3
            for i, t in enumerate(label.split("|")):
                if t == "—":
                    continue
                tx = x + 16 + i * (tw + 4)
                fill = ACCENT if i == 0 else WHITE
                fg = WHITE if i == 0 else INK
                rounded(d, [tx, yy, tx + tw, yy + 26], 6, fill=fill, outline=LINE, width=1)
                twid = d.textlength(t, font=f_s)
                d.text((tx + (tw - twid) / 2, yy + 5), t, fill=fg, font=f_s)
            yy += 38
            continue

        bar = ORANGE if kind == "need" else GREEN if kind == "offer" else MUTED
        badge_bg = (255, 236, 220) if kind == "need" else (230, 240, 232)
        badge = "İHTİYAÇ" if kind == "need" else "TEKLİF" if kind == "offer" else ""
        card_h = 58 if sub else 44
        rounded(d, [x + 16, yy, x + w - 16, yy + card_h], 10, fill=WHITE, outline=LINE, width=1)
        d.rectangle([x + 16, yy, x + 22, yy + card_h], fill=bar)
        if badge:
            bw = d.textlength(badge, font=f_s) + 10
            rounded(d, [x + 30, yy + 8, x + 30 + bw, yy + 24], 4, fill=badge_bg)
            d.text((x + 35, yy + 9), badge, fill=bar, font=f_s)
            d.text((x + 30, yy + 28), label, fill=INK, font=f_b)
            if sub:
                d.text((x + 30, yy + 44), sub, fill=MUTED, font=f_s)
        yy += card_h + 10

    nav_y = y + h - 48
    d.line([x + 16, nav_y, x + w - 16, nav_y], fill=LINE, width=1)
    for i, t in enumerate(["Mahalle", "İlan ver", "İlanlarım"]):
        tx = x + 28 + i * ((w - 56) / 3)
        col = ACCENT if i == active_nav else MUTED
        d.text((tx, nav_y + 14), t, fill=col, font=f_s)


SCREENS = [
    (
        "mahalle",
        "1 · MAHALLE",
        0,
        [
            ("tab", "Tümü|İhtiyaç|Teklif", ""),
            ("need", "Matkap lazım (bugün)", "Ayşe · Açık"),
            ("offer", "Merdiven ödünç", "Mehmet · Açık"),
            ("need", "Kargo alınır mı?", "Elif · Yanıtlandı"),
        ],
    ),
    (
        "ilan-yaz",
        "2 · İLAN YAZ",
        1,
        [
            ("tab", "İhtiyaç|Teklif", ""),
            ("field", "Başlık", ""),
            ("field", "Kategori", ""),
            ("field", "Açıklama", ""),
            ("btn", "Yayınla", ""),
        ],
    ),
    (
        "ilanlarim",
        "3 · İLANLARIM",
        2,
        [
            ("need", "Matkap lazım", "Açık"),
            ("offer", "Merdiven", "Tamamlandı"),
            ("btn", "Tamamlandı işaretle", ""),
        ],
    ),
]


def main():
    f_h = font("arialbd.ttf", 22)
    f_b = font("arial.ttf", 16)
    f_s = font("arial.ttf", 13)
    f_cap = font("arial.ttf", 15)
    fonts = (f_h, f_b, f_s)

    # --- full board ---
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 72], fill=ACCENT)
    d.text((40, 18), "KomşuKapısı  ·  Hafta 1  ·  Kağıt / düşük sadakat wireframe", fill=WHITE, font=f_h)

    rounded(d, [40, 96, 880, 220], 14, fill=WHITE, outline=LINE, width=1)
    d.text((60, 110), "PROBLEM", fill=ORANGE, font=f_h)
    d.text((60, 145), "Mahalle WhatsApp’ında ihtiyaç/teklif mesajı akışta kayboluyor.", fill=INK, font=f_b)
    d.text((60, 172), "Kim istedi, kim yanıtladı, iş bitti mi takip edilemiyor.", fill=INK, font=f_b)

    rounded(d, [920, 96, W - 40, 220], 14, fill=WHITE, outline=LINE, width=1)
    d.text((940, 110), "ÇÖZÜM", fill=GREEN, font=f_h)
    d.text((940, 145), "İhtiyaç / Teklif ilanı + mahalle akışı", fill=INK, font=f_b)
    d.text((940, 172), "Numara gizli · Yanıt · Tamamlandı", fill=INK, font=f_b)

    rounded(d, [40, 240, W - 40, 300], 12, fill=SOFT, outline=LINE, width=1)
    d.text((60, 258), "Ayşe 34 · İhtiyaç    |    Mehmet 58 · Teklif    |    Elif 29 · Yönetim", fill=INK, font=f_b)

    pw, ph = 340, 560
    gap = 80
    total = 3 * pw + 2 * gap
    start = (W - total) // 2
    y_phone = 330
    phone_boxes = []
    for i, (_key, title, nav, rows) in enumerate(SCREENS):
        x = start + i * (pw + gap)
        draw_phone(d, x, y_phone, pw, ph, title, rows, fonts, nav)
        phone_boxes.append((x, y_phone, pw, ph))
        if i < 2:
            ax0, ax1 = x + pw + 18, x + pw + gap - 18
            ay = y_phone + ph // 2
            d.line([ax0, ay, ax1, ay], fill=ACCENT, width=3)
            d.polygon([(ax1, ay), (ax1 - 12, ay - 8), (ax1 - 12, ay + 8)], fill=ACCENT)

    rounded(d, [40, H - 70, W - 40, H - 24], 10, fill=ACCENT)
    flow = "TEMEL AKIŞ    Aç  →  mahalle seç  →  akış  →  ilan detay  →  yanıtla  →  tamamlandı"
    tw = d.textlength(flow, font=f_cap)
    d.text(((W - tw) / 2, H - 58), flow, fill=WHITE, font=f_cap)

    img.save(OUT_PNG, "PNG")
    img.convert("RGB").save(OUT_JPG, "JPEG", quality=94)

    # --- individual screens for PDF (readable) ---
    SCREENS_DIR.mkdir(exist_ok=True)
    pad = 24
    for i, (key, title, nav, rows) in enumerate(SCREENS):
        sw, sh = 390, 780
        phone_img = Image.new("RGB", (sw + pad * 2, sh + pad * 2), BG)
        pd = ImageDraw.Draw(phone_img)
        draw_phone(pd, pad, pad, sw, sh, title, rows, fonts, nav)
        path = SCREENS_DIR / f"{i+1:02d}-{key}.png"
        phone_img.save(path, "PNG")
        print("screen", path.name)

    print("OK", OUT_JPG, OUT_JPG.stat().st_size)


if __name__ == "__main__":
    main()
