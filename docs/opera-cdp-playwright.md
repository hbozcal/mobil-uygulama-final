# Opera GX + CDP + Playwright (Play Console otomasyonu)

## Sorun

Opera “açık” olsa bile Playwright bağlanamaz. CDP (Chrome DevTools Protocol) portu dinlemiyordur.

Opera GX’te Playwright `connectOverCDP` **20 sn timeout** ile sık düşer; **≥60–90 sn** gerekir.

## Kalıcı çözüm

1. Opera’yı her zaman CDP ile aç:
   ```bash
   npm run opera:cdp
   ```
   veya zorla yeniden:
   ```bash
   npm run opera:cdp:restart
   ```
   Bu, profili koruyarak `--remote-debugging-port=9222` ile başlatır.

2. AAB yükle:
   ```bash
   npm run play:upload-aab
   ```
   Varsayılan dosya: `docs/kanit/releases/komsukapisi-1.0.2.aab`

3. Playwright (lokal, bir kez):
   ```bash
   npm i -D playwright
   ```
   AAB CI’ye bulaşmaz; `optionalDependencies` / lokal install.

## Kontrol

```powershell
Invoke-WebRequest http://127.0.0.1:9222/json/version -UseBasicParsing
```

200 + `webSocketDebuggerUrl` → otomasyon hazır.

## Not

Şifre/chat credential kullanma. Opera profilinde zaten girişli oturum yeter.
MCP gerekmez; yerel CDP + script yeter.
