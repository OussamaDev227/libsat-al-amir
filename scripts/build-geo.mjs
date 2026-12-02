// Regenerates the Algerian administrative dataset used by checkout and by the
// order function:
//   shared/geo/wilayas-data.js   69 wilayas (code, Arabic + Latin name, parent)
//   shared/geo/communes-data.js  1,541 communes grouped by wilaya
//
//   npm run geo:build                    download the pinned source and rebuild
//   npm run geo:build -- --from <dir>    use local copies of communes.csv + wilayas.json
//
// Source and provenance: see shared/geo/README.md. Only the MIT-licensed columns
// (names, wilaya code, ONS commune code) are kept. Coordinates are dropped:
// part of them are ODbL (OpenStreetMap) and checkout does not need them.
//
// The build FAILS (and writes nothing) if the counts or codes do not match the
// legal totals, so a bad upstream release cannot slip into the store.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const SOURCE_VERSION = 'geoalgeria@2.4.0'
const SOURCE_BASE = `https://unpkg.com/${SOURCE_VERSION}/data`
const CROSS_CHECK_URL = 'https://raw.githubusercontent.com/islam-re/Algeria-wilayas/main/json/wilaya-commune/wilaya-commune.json'

// Law 26-06 of 4 April 2026 (JO n° 25 of 5 April 2026), Article 3.
const EXPECTED_WILAYAS = 69
const EXPECTED_COMMUNES = 1541

// Spelling choices that differ from the upstream source. Both spellings stay
// searchable through `aliases`.
const NAME_OVERRIDES = {
  55: { name: 'تقرت', aliases: ['توقرت'] }, // the spelling already used by this store and in official use
  59: { name: 'أفلو', aliases: ['آفلو'] },
}

// Known, reviewed disagreements with the cross-check dataset (islam-re).
// Tabelbala: Law 19-12 (2019) attached the daïra of Tabelbala to Béni Abbès (52);
// islam-re still lists it under Béchar (08).
const KNOWN_CROSS_CHECK_DIFFS = new Set([8, 52])

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const outDir = path.join(root, 'shared', 'geo')

async function readSource(name, fromDir) {
  if (fromDir) return fs.readFileSync(path.join(fromDir, name), 'utf8')
  const res = await fetch(`${SOURCE_BASE}/${name === 'communes.csv' ? 'csv/communes.csv' : name}`)
  if (!res.ok) throw new Error(`download ${name}: HTTP ${res.status}`)
  return res.text()
}

function parseCsv(text) {
  const [header, ...rows] = text.trim().split(/\r?\n/)
  const cols = header.split(',')
  return rows.map((line, i) => {
    if (line.includes('"')) throw new Error(`row ${i + 2}: quoted CSV fields are not supported`)
    const cells = line.split(',')
    if (cells.length !== cols.length) throw new Error(`row ${i + 2}: expected ${cols.length} columns, got ${cells.length}`)
    return Object.fromEntries(cols.map((c, j) => [c, cells[j].trim()]))
  })
}

const fail = (msg) => {
  console.error(`geo:build FAILED: ${msg}`)
  process.exit(1)
}

const normalize = (s) =>
  String(s).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim()

async function main() {
  const fromIdx = process.argv.indexOf('--from')
  const fromDir = fromIdx > 0 ? process.argv[fromIdx + 1] : null

  const wilayaJson = JSON.parse(await readSource('wilayas.json', fromDir))
  const csvRows = parseCsv(await readSource('communes.csv', fromDir))

  // ── Wilayas ──
  const wilayas = wilayaJson.wilayas
    .map((w) => {
      const code = Number(w.code)
      const capital = Number(w.capital_commune_code)
      const o = NAME_OVERRIDES[code] || {}
      const entry = { code, name: o.name || String(w.name_ar).trim(), latin: String(w.name_fr).trim() }
      // New wilayas keep their mother wilaya's ONS prefix on the capital commune
      // (e.g. Aflou = 0319 → Laghouat 03). Couriers still book by the old codes
      // during the transition, so the parent is shown to the merchant.
      if (code > 58) entry.parent = Math.floor(capital / 100)
      if (o.aliases) entry.aliases = o.aliases
      return entry
    })
    .sort((a, b) => a.code - b.code)

  if (wilayas.length !== EXPECTED_WILAYAS) fail(`expected ${EXPECTED_WILAYAS} wilayas, got ${wilayas.length}`)
  wilayas.forEach((w, i) => {
    if (w.code !== i + 1) fail(`wilaya codes must be 1..${EXPECTED_WILAYAS} without gaps (found ${w.code} at #${i + 1})`)
    if (!w.name || !w.latin) fail(`wilaya ${w.code} has no name`)
    if (w.code > 58 && !(w.parent >= 1 && w.parent <= 58)) fail(`wilaya ${w.code}: cannot derive its parent wilaya`)
  })

  // ── Communes ──
  const byWilaya = new Map(wilayas.map((w) => [w.code, []]))
  const seen = new Set()
  for (const r of csvRows) {
    const id = Number(r.code_commune)
    const wilaya = Number(r.wilaya_code)
    const name = r.name_ar.normalize('NFC')
    if (!Number.isInteger(id) || id <= 0) fail(`commune "${r.name_fr}" has no ONS code`)
    if (seen.has(id)) fail(`duplicate commune code ${id}`)
    seen.add(id)
    if (!byWilaya.has(wilaya)) fail(`commune ${id} points to unknown wilaya ${wilaya}`)
    if (!name || /[A-Za-z]/.test(name)) fail(`commune ${id} has no Arabic name`)
    byWilaya.get(wilaya).push([id, name, r.name_fr])
  }
  if (seen.size !== EXPECTED_COMMUNES) fail(`expected ${EXPECTED_COMMUNES} communes, got ${seen.size}`)
  for (const [code, list] of byWilaya) {
    if (list.length === 0) fail(`wilaya ${code} has no communes`)
    const names = new Set(list.map((c) => normalize(c[1])))
    if (names.size !== list.length) fail(`wilaya ${code} has two communes with the same Arabic name`)
    list.sort((a, b) => a[1].localeCompare(b[1], 'ar'))
  }

  // ── Independent cross-check (counts per wilaya) ──
  if (!process.argv.includes('--no-cross-check')) {
    try {
      const res = await fetch(CROSS_CHECK_URL)
      const other = await res.json()
      const unexpected = other.filter((w) => byWilaya.get(w.code)?.length !== w.communes.length && !KNOWN_CROSS_CHECK_DIFFS.has(w.code))
      if (other.length !== EXPECTED_WILAYAS || unexpected.length) {
        fail(`cross-check disagrees on: ${unexpected.map((w) => `${w.code} (${w.communes.length} vs ${byWilaya.get(w.code)?.length})`).join(', ') || 'wilaya count'}. Review before publishing.`)
      }
      console.log('cross-check: commune counts per wilaya agree with islam-re/Algeria-wilayas (known Tabelbala difference excluded)')
    } catch (err) {
      console.warn(`cross-check skipped (${err.message}). Re-run online before committing.`)
    }
  }

  // ── Write ──
  const banner = (what) =>
    `// GENERATED by scripts/build-geo.mjs — do not edit by hand.\n` +
    `// ${what}\n// Source: ${SOURCE_VERSION} (MIT columns only). Provenance: shared/geo/README.md\n`

  const wilayaLines = wilayas.map((w) => `  ${JSON.stringify(w)},`).join('\n')
  fs.mkdirSync(outDir, { recursive: true })
  fs.writeFileSync(
    path.join(outDir, 'wilayas-data.js'),
    `${banner(`${wilayas.length} wilayas: Law 26-06 of 4 April 2026 (JO n° 25). Codes 59-69 per presidential decree 26-206.`)}` +
      `// parent = the wilaya a new wilaya was carved from (couriers may still book by it).\n` +
      `export const WILAYA_DATA = [\n${wilayaLines}\n]\n`,
  )

  const communeLines = [...byWilaya]
    .map(([code, list]) => `  ${code}: ${JSON.stringify(list)},`)
    .join('\n')
  fs.writeFileSync(
    path.join(outDir, 'communes-data.js'),
    `${banner(`${seen.size} communes. Each entry: [ONS commune code, Arabic name, Latin name].`)}` +
      `// The ONS code is the stable commune id. Communes moved to wilayas 59-69 keep\n` +
      `// their historical prefix (e.g. Aflou 319 belongs to wilaya 59).\n` +
      `export const COMMUNES_BY_WILAYA = {\n${communeLines}\n}\n`,
  )
  console.log(`wrote ${wilayas.length} wilayas and ${seen.size} communes to shared/geo/`)
}

main().catch((err) => fail(err.message))
