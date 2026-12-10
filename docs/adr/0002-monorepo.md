# ADR 0002 — npm workspaces monorepo

- **Durum:** Kabul edildi
- **Tarih:** 2026-12-10
- **Bağlam:** Teknik plan Faz 6; `app/` ile domain kodunun ayrılması

## Karar

npm **workspaces** + **Turborepo** (pnpm şart değil; mevcut npm ekosistemi).

```
/
├─ app/                      → @komsukapisi/mobile (kanonik Expo)
├─ packages/
│  ├─ core/                  → @komsukapisi/core (status, merge, types, errors…)
│  ├─ api/                   → @komsukapisi/api (Zod şemaları)
│  ├─ db/                    → @komsukapisi/db (Drizzle şema + migrations)
│  └─ ui/                    → @komsukapisi/ui (token'lar)
├─ turbo.json
└─ package.json (workspaces)
```

Fiziksel `apps/mobile` taşıması EAS/CI yollarını kırmamak için ertelendi; paket adı zaten `@komsukapisi/mobile`.

## Sonuçlar

- `npm run verify` → `turbo run lint typecheck test`
- Metro `watchFolders` + workspace `node_modules`
- Uygulama dosyaları paketleri re-export eder (kademeli göç)

## İlgili

- ADR 0001 kanonik app
- `docs/teknik-denetim-iyilestirme-plani.md` Faz 6
