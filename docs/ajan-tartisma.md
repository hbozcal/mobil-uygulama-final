# 12 ajan tartışma özeti

Tasarım sürecinde roller ayrıldı; çelişen öneriler ana ajan tarafından süzüldü.

| # | Rol | Karar |
| --- | --- | --- |
| 1 | Tutarlılık | İhtiyaç turuncu / Teklif yeşil; CTA yeri sabit |
| 2 | Kısayollar | Arama + 2–3 filtre; “Tekrarla” önerildi, spam riski için v1’de elendi |
| 3 | Geri bildirim | Yayın / yanıt / offline / boş akış mikro metinleri (metinler HCI doc’ta) |
| 4 | Kapanış | Yayınla → kabul/yanıt → tamamla → iptal; her birinde onay kapanışı |
| 5 | Hata önleme | Tür zorunlu; telefon gizli; benzer ilan uyarısı; günlük limit |
| 6 | Geri alma | 15 sn Geri Al; soft-delete; engeli/sessizi kaldır |
| 7 | Kontrol | Profil sınırlı; konum kapalı; mesaj yalnız ilan yanıtı |
| 8 | Bellek yükü | 4 sekme önerildi → sentez **3 sekme** (Mahalle · İlan ver · İlanlarım) |
| 9 | Görsel sistem | Gündüz yeşil/taş; Fraunces + Source Sans 3; need coral / offer teal |
| 10 | Rakip / mimari | Nextdoor + Naberise; Firebase+Room |
| 11 | Persona / problem | WhatsApp kaybı; Ayşe / Mehmet / Elif (Zeynep alternatifi not) |
| 12 | Güven | Mesaj birincil CTA; numara kademeli; ⋯ menüde bildir/engel |

Çözülen çelişkiler: 4 sekme vs 3 → 3; Tekrarla → v2; 200 m GPS yarıçapı → mahalle adı (GPS kapalı varsayılan).

Ayrıntılı kurallar: `hci-shneiderman.md`
