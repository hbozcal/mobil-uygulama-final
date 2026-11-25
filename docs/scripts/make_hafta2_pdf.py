# -*- coding: utf-8 -*-
"""Hafta-2-Rapor.pdf üret."""
from pathlib import Path

from fpdf import FPDF

ROOT = Path(__file__).resolve().parents[1]
MD = ROOT / "hafta-2-rapor.md"
OUT = ROOT / "Hafta-2-Rapor.pdf"
BOARD = ROOT.parent / "design" / "ekran-akisi.png"
SPLASH = ROOT / "acilis-ekrani.png"


def clean(s: str) -> str:
    repl = {
        "→": "->",
        "⇄": "<->",
        "·": "-",
        "–": "-",
        "—": "-",
        "“": '"',
        "”": '"',
        "’": "'",
        "≥": ">=",
        "✓": "[x]",
        "ş": "s",
        "Ş": "S",
        "ğ": "g",
        "Ğ": "G",
        "ü": "u",
        "Ü": "U",
        "ö": "o",
        "Ö": "O",
        "ç": "c",
        "Ç": "C",
        "ı": "i",
        "İ": "I",
    }
    for a, b in repl.items():
        s = s.replace(a, b)
    return s.encode("latin-1", "replace").decode("latin-1")


def main():
    pdf = FPDF()
    pdf.set_auto_page_break(auto=True, margin=18)
    pdf.add_page()
    pdf.set_margins(14, 14, 14)
    w = pdf.epw

    pdf.set_font("Helvetica", "B", 16)
    pdf.multi_cell(w, 9, clean("Haftalik Rapor - Hafta 2"))
    pdf.set_font("Helvetica", size=11)
    pdf.multi_cell(w, 6, clean("Ogrenci: Harun Bozcal | No: 231903017 | Proje: KomsuKapisi"))
    pdf.multi_cell(w, 6, clean("Depo: github.com/hbozcal/mobil-uygulama-final"))
    pdf.ln(3)

    for raw in MD.read_text(encoding="utf-8").splitlines()[8:]:
        line = raw.rstrip()
        if not line:
            pdf.ln(2)
            continue
        if line.startswith("## "):
            pdf.ln(2)
            pdf.set_font("Helvetica", "B", 12)
            pdf.multi_cell(w, 7, clean(line[3:]))
            pdf.set_font("Helvetica", size=10)
            continue
        if line.startswith("|"):
            pdf.set_font("Courier", size=7)
            pdf.multi_cell(w, 4, clean(line))
            pdf.set_font("Helvetica", size=10)
            continue
        if line.startswith("```"):
            continue
        if line.startswith("- "):
            pdf.multi_cell(w, 5, clean("* " + line[2:]))
            continue
        if line.startswith("**") and line.endswith("**"):
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(w, 5, clean(line.strip("*")))
            pdf.set_font("Helvetica", size=10)
            continue
        pdf.multi_cell(w, 5, clean(line))

    if BOARD.exists():
        pdf.add_page()
        pdf.set_margins(14, 14, 14)
        pdf.set_font("Helvetica", "B", 12)
        pdf.multi_cell(pdf.epw, 8, clean("Ek: Ekran akisi (6 ekran)"))
        pdf.image(str(BOARD), x=14, w=pdf.epw)

    if SPLASH.exists():
        pdf.add_page()
        pdf.set_margins(14, 14, 14)
        pdf.set_font("Helvetica", "B", 12)
        pdf.multi_cell(pdf.epw, 8, clean("Ek: Acilis ekrani (Expo)"))
        pdf.image(str(SPLASH), x=55, w=100)

    pdf.output(str(OUT))
    print("OK", OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
