# Google Play’e yükleme — adım adım (bilgi gerekmez)

Paket: `com.hbozcal.komsukapisi` · AAB (App Bundle) gerekir · APK değil.

## 0) Önkoşullar

- Expo hesabı (ücretsiz): https://expo.dev/signup  
- Play Console’da uygulama taslağı (PALA STÜDYO / Komşu kapısı)  
- Bu bilgisayarda `secrets/komsukapisi-upload.keystore` (var)

## 1) EAS girişi (bir kez)

```bash
cd app
npx eas-cli login
```

Tarayıcıda Expo hesabınla giriş yap → terminale dön.

## 2) Projeyi EAS’e bağla (bir kez)

```bash
cd app
npx eas-cli init
```

Soru gelirse mevcut projeyi seç veya yeni oluştur. `app.json` / `app.config.js` içine `projectId` yazılır.

## 3) İmza (keystore)

İlk build’de EAS sorar:

- **“Use existing keystore?”** → mümkünse **yes** ve `../secrets/komsukapisi-upload.keystore`  
- Alias: `komsukapisi`  
- Şifreler: `secrets/` notunda (Git’te yok)

Keystore bulunamazsa EAS yeni üretebilir; o zaman Play’de **aynı upload key** kullanılmalı (uygulama zaten kayıtlıysa eski keystore şart).

## 4) AAB üret

```bash
cd app
npm run build:android:preview
```

Bitince terminalde / expo.dev’de **Download** → `.aab` dosyası.

Uygulama uzak sync olmadan da çalışır (yerel sqlite). İki telefon senkronu için ayrıca HTTPS sync URL veya Firebase gerekir (`docs/backend-sync.md`).

## 5) Play Console’a yükle

1. https://play.google.com/console → **Komşu kapısı**  
2. **Test et ve yayınla → Dahili test → Yeni sürüm oluştur**  
3. App Bundle’ı yükle → sürüm notu: `1.0.0 — mahalle ilan, offline, senkron`  
4. **İncelemeye gönder** / kaydet  
5. **Testerlar** → kendi Gmail’ini ekle → davet linkiyle yükle

## 6) Mağaza formu (dashboard görevleri)

Checklist: `docs/play-console-checklist.md`

- Gizlilik URL: GitHub’daki `docs/gizlilik-politikasi.md` (public)  
- Reklam: Hayır  
- App access: Hesapsız kullanılabilir  
- Data safety: konum yok, telefon yok, reklam yok  

## 7) (İsteğe bağlı) Doğrudan EAS submit

```bash
cd app
npm run submit:android
```

Play hizmet hesabı JSON ister; yoksa adım 5 (manuel yükleme) yeterli.

## Sorun giderme

| Sorun | Çözüm |
| --- | --- |
| Not logged in | `npx eas-cli login` |
| Keystore uyuşmazlığı | Play’de kayıtlı SHA ile `docs/play-eas-notlari.md` karşılaştır |
| İzin reddi (foto) | Photo Picker; geniş depolama izni bloklandı |
| Sync çalışmıyor (Play) | LAN IP Play’de olmaz; Render HTTPS veya Firebase |
