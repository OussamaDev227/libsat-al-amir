# Algerian administrative dataset

`wilayas-data.js` and `communes-data.js` are **generated** by [`scripts/build-geo.mjs`](../../scripts/build-geo.mjs). Do not edit them by hand. Edit the script (overrides, expected totals) and run `npm run geo:build`.

They hold geography only. Delivery prices live in Sanity (`deliverySettings`) and are never stored here.

## What it contains

| | Count | Fields |
|---|---:|---|
| Wilayas | 69 | official code, Arabic name, Latin name, `parent` for wilayas 59-69, search `aliases` |
| Communes | 1,541 | official ONS commune code (the stable id), Arabic name, Latin name |

## Legal basis

- **Law 84-09** (1984): wilayas 1-48.
- **Law 19-12** of 11 Dec 2019 (JO n° 78, 18 Dec 2019): wilayas 49-58.
- **Law 26-06** of 4 Apr 2026 (JO n° 25, 5 Apr 2026): 11 new wilayas, for a total of **69 wilayas and 1,541 communes** (Article 3).
  - Numbers 59-69 come from presidential decree 26-206 (JO n° 40, 2026), which follows the order of the mother wilayas' codes.
  - Codes 1-58 are unchanged.
  - Transition: under Article 54, mother wilayas hand over their powers by **31 Dec 2026** at the latest.

| Code | Wilaya | Carved from |
|---:|---|---|
| 59 | أفلو | 03 الأغواط |
| 60 | بريكة | 05 باتنة |
| 61 | القنطرة | 07 بسكرة |
| 62 | بئر العاتر | 12 تبسة |
| 63 | العريشة | 13 تلمسان |
| 64 | قصر الشلالة | 14 تيارت |
| 65 | عين وسارة | 17 الجلفة |
| 66 | مسعد | 17 الجلفة |
| 67 | قصر البخاري | 26 المدية |
| 68 | بوسعادة | 28 المسيلة |
| 69 | الأبيض سيدي الشيخ | 32 البيض |

During the transition, couriers may still book these destinations under the mother wilaya's code. For that reason, the Telegram order message shows the mother wilaya next to any wilaya numbered 59-69.

## Sources

- **Primary:** [`geoalgeria` 2.4.0](https://www.npmjs.com/package/geoalgeria) (`data/csv/communes.csv`, `data/wilayas.json`).
  - It is compiled from the ONS *Code géographique national 2021*, JO n° 25/2026 and JO n° 78/2019, as listed in its metadata.
  - Licence: the compilation of names and administrative codes is MIT. We keep **only** those columns. The coordinates are dropped because some of them are ODbL (OpenStreetMap).
  - Note: communes moved into wilayas 59-69 keep their historical ONS prefix. For example, Aflou is commune `319` but belongs to wilaya 59. The code is only used as an id; the wilaya a commune belongs to always comes from the grouping in `communes-data.js`.
- **Cross-check:** [`islam-re/Algeria-wilayas`](https://github.com/islam-re/Algeria-wilayas) (MIT), built from JO n° 25/2026. `build-geo.mjs` downloads it and fails if the number of communes in any wilaya disagrees.
  - The one reviewed exception is **Tabelbala**. islam-re lists it under Béchar (08). Law 19-12 attached the Tabelbala daïra to Béni Abbès (52), which is where geoalgeria and this store place it.
  - We kept geoalgeria's Arabic spellings because they were more accurate on the new wilayas. For example, islam-re garbles several Médéa and M'Sila commune names.

### Spelling overrides (both spellings stay searchable)

- 55: **تقرت** (the store's existing spelling, in official use) instead of توقرت.
- 59: **أفلو** instead of آفلو.

Verified on 2 Dec 2026.

## When the map changes again

1. Bump `SOURCE_VERSION` (or pass `--from <dir>` with reviewed files), and update `EXPECTED_WILAYAS` / `EXPECTED_COMMUNES` to match the new law.
2. Run `npm run geo:build`, then `npm test`.
3. Any new wilaya then appears in Studio → **إدارة التوصيل** as "not added". The merchant adds it with the **إضافة الولايات الناقصة** button. A new wilaya starts **unavailable** until the merchant enters its prices.
