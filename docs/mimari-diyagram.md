# Mimari diyagram — KomşuKapısı

```
┌─────────────────────────────────────┐
│  UI (Expo / React Native)           │
│  Açılış · Mahalle · İlan · Mesaj    │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│  ViewModel / ekran durumu           │
│  liste, form, çevrimdışı bayrak     │
└─────────────────┬───────────────────┘
                  │
┌─────────────────▼───────────────────┐
│  Repository                         │
└───────┬─────────────────────┬───────┘
        │                     │
┌───────▼────────┐   ┌────────▼────────┐
│ Firebase       │   │ Room (yerel)    │
│ Auth           │   │ drafts          │
│ Firestore      │   │ son akış cache  │
│ Storage (foto) │   │                 │
└────────────────┘   └─────────────────┘
```

Seçim gerekçesi: Hafta 2 raporundaki karşılaştırma tablosu.
