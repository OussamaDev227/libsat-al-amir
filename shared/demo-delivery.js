// DEMO DELIVERY SETTINGS: used ONLY while no Sanity project is configured,
// alongside the demo catalog (the storefront shows a "demo mode" banner).
//
// The prices below are ILLUSTRATIVE, not real courier rates. They are never
// seeded into Sanity. In a real store, every wilaya starts unavailable until the
// merchant enters prices in Studio → إدارة التوصيل.
//
// Coverage is deliberately partial, so the demo also shows a disabled method,
// an inactive wilaya and an unconfigured wilaya.
import { findWilaya } from './wilayas.js'
import { rateKey } from './delivery.js'

const row = (code, { home = null, desk = null, homeOn = home !== null, deskOn = desk !== null, active = true, notes = '' } = {}) => ({
  _key: rateKey(code),
  wilayaCode: code,
  wilayaName: findWilaya(code).name,
  active,
  homeEnabled: homeOn,
  homePrice: home,
  deskEnabled: deskOn,
  deskPrice: desk,
  notes,
})

export const DEMO_DELIVERY = {
  _id: 'deliverySettings',
  _updatedAt: '2026-12-01T00:00:00Z',
  rates: [
    row(16, { home: 600, desk: 400 }),
    row(31, { home: 500, desk: 300 }),
    row(1, { home: 900, desk: 600, notes: 'قد يستغرق التوصيل إلى الجنوب أياماً إضافية.' }),
    row(9, { home: 600, desk: 400 }),
    row(25, { home: 650, desk: 400 }),
    row(19, { home: 650, deskOn: false, desk: 400 }), // stop desk disabled
    row(35, { home: 600, desk: 400 }),
    row(42, { home: 600, desk: 400 }),
    row(37, { home: 1200, desk: 900, active: false }), // whole wilaya disabled
    // every other wilaya: not configured → unavailable
  ],
}
