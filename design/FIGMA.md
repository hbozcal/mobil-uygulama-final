# KomşuKapısı — Figma

Dosya: https://www.figma.com/design/5S1tVJ48VMAsR8FPHgC5ZG/Untitled

## Canvas’a ekran bas

1. Yukarıdaki dosyayı aç (`bozcalharun@gmail.com`).
2. **Plugins → Development → Import plugin from manifest…**
3. `design/figma-plugin/manifest.json` seç → **Run**
4. 6 telefon ekranı + Prototype bağları gelir (boş Frame 1 temizlenir).
5. **Prototype → Play** ile akışı dene.

## Token (opsiyonel, REST okuma)

`.env` (gitignore’lı; asla commit etme):

```
FIGMA_ACCESS_TOKEN=figd_...
FIGMA_FILE_KEY=5S1tVJ48VMAsR8FPHgC5ZG
```

```powershell
powershell -ExecutionPolicy Bypass -File design\scripts\figma-verify.ps1
```

REST canvas’a yazmaz; yerleştirme eklenti ile yapılır.

## PNG / HTML yedek

- PNG: `design/figma-screens/`
- HTML prototip: `design/prototype.html`
- Yeniden üret: `python design\scripts\make_hci_ui.py`

HCI kurallar: `docs/hci-shneiderman.md`
