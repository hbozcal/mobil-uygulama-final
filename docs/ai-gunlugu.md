# AI günlüğü

Eski satırlar silinmez.

| Hafta | Aşama | AI'a verilen görev (özet) | AI çıktısı | Benim yaptığım | Neden? |
| --- | --- | --- | --- | --- | --- |
| 1 | Fikir pivot | Tarihi eser fikri reddedildi; mahalle yardımlaşması için problem ve ürün tanımla | Sosyal ağ + beğeni + açık harita önerdi | Satışı ve sosyal duvarı elledim; ihtiyaç/teklif + durum modeli | Problem WhatsApp’ta kaybolan ihtiyaç; hikâye akışı değil |
| 1 | Persona | 3 persona yaz | Herkese açık telefon ve sürekli GPS varsaydı | Telefonu gizledim; mahalle seçimini varsayılan yaptım | Güven ve mahalle gerçekliği |
| 1 | HCI | Shneiderman 8 kurala göre arayüz kuralları | Genel mobil klişeler | 12 ajan sentezini `hci-shneiderman.md` ile sabitledim; 3 sekmeye indirdim | Bellek yükü ve tutarlılık |
| 2 | Mimari | Firebase / REST / Room karşılaştır | “Hepsini kullan” dedi | Firebase + Room seçtim; saf Room ve erken REST’i eledim | 6 hafta MVP; çok kullanıcılı paylaşım şart |
| 2 | Wireframe | 8+ ekranlı karmaşık navigasyon | Keşfet, hikâye, puan, harita, sohbet odası | 6 ekran, 3 sekme; puan/hikâye yok | Shneiderman kural 8 |
| 2 | Rakip | Nextdoor ve ikinci el uygulamaları | “Nextdoor klonu yap” | Farkı ihtiyaç–teklif durumlu ilan olarak yazdım | Kılavuz tek cümlelik fark istiyor |
| 2 | Mikro metin | Boş durum ve hata metinleri | Teknik İngilizce hatalar | Türkçe, suçlamayan, taslak vaat eden metinler | Geri bildirim kuralı |
| 3 | Çekirdek kapsam | Hafta 3: özellik 1 + kısıt + Play yolu | Mesaj/detay/harita erken önerdi | 3 sekme: Mahalle / İlan ver / İlanlarım; mesaj Hafta 4 | HCI bellek yükü |
| 3 | Room vs Expo | Room + Firebase zorunlu kur | Native Room şablonu | **expo-sqlite** drafts+cache; AsyncStorage yalnız bayrak | Expo SDK 58 gerçekliği |
| 3 | Auth | Email kayıt + profil | Firebase email akışı | Demo lokal uid; Firebase config null → lokal | Sürtünmesiz MVP |
| 3 | Offline kısıt | Upload kuyruğu + WorkManager | Ağır sync mimarisi | `pendingPublish` + `flushPendingDrafts` (açılış/sekme) | Kısıt prototipi yeterli |
| 3 | Kamera | Zorunlu foto + Storage | Her ilanda upload | Opsiyonel kamera/galeri; URI `documentDirectory` kopyası | İzin + offline güvenliği |
| 3 | Play/EAS | Yerel keystore + signed APK | Manuel imza adımları | `eas.json` preview AAB + managed keystore notları | İç test hızı |
| 3 | Entegrasyon QA | Tüm checklist doğrula | 13 madde PASS; tabs mahalle kilidi ve legacy entry uyarısı | Tabs redirect, legacy App.tsx silindi, gesture-handler, foto persist | Ajan paneli boşlukları |
| 3 | Play/AAB | EAS cloud AAB | Oturum yok, build başlatılamadı | Yerel keystore + `gradlew bundleRelease`; fingerprint notu | EAS login bu PC’de yoktu |
| 3 | Kanıt görselleri | Cihaz SS zorunlu | Emulator/adb yok | Playwright ile akış kanıt PNG seti (`docs/kanit/`) | Rapor 3 görsel kanıtı |
| 3 | Dil tercihi / Rapor 3 | Kotlin vs TS gerekçesi yaz | “Hepsi olur” genellemesi | TypeScript+Expo gerekçesini rapora + README’ye sabitledim; PDF ürettim | Hocanın dil tercihi maddesi |
| 3 | Birleşik PDF | Hafta 1–3 tek dosya | Ayrı PDF’leri elle birleştir demek | Kapak + pypdf birleştirme scripti; `Hafta-1-2-3-Birlesik-Rapor.pdf` | Hocaya tek teslim paketi |
| 4 | Çekirdek 2 kapsam | Mesaj odası + bildirim merkezi | Ayrı sohbet UI + push zorunlu | İlan detayında yanıt/kabul/tamamla; push iskelet | HCI bellek; telefon sızmasın |
| 4 | Auth | Firebase Auth + client authorId | Spoof edilebilir kimlik | `POST /v1/session` Bearer; sunucu authorId | Temel güven (Faz 1) |
| 4 | Sync çakışma | Last-write-wins her alanda | Tamamlandı geri açılabilir | Monoton durum + yanıt id birleşimi | Kısıt: durum geri gitmez |
| 4 | AAB üretimi | Yalnız `eas build` | EAS login yok; Windows NDK kırılgan | GitHub Actions imzalı AAB 1.0.1 | Play yükleme kanıtı |
| 4 | Play kategori | Sosyal / topluluk | CSAE engeli; yayın kilit | Seyahat ve Yerel + beyanlar | Kapalı test açılsın |
| 4 | Play otomasyon | Cursor/Playwright tarayıcı | Opera şartı; oturum kopması | Opera GX CDP :9222 ham DevTools | Hocanın kanıt yolu |
| 4 | Favori/paylaşım | Sunucu favori tablosu | Gereksiz backend karmaşı | Yerel favori + `komsukapisi://ilan/{id}` | Faz 5 cilalama |
