const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const ts = require('typescript')
const vm = require('node:vm')
const rules = {}
const code = ts.transpileModule(fs.readFileSync('src/lib/booking/closures.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText
vm.runInNewContext(code, { exports: rules, Date: class extends Date {
  static now() { return Date.parse('2026-12-31T17:01:00Z') }
} })
const full = { starts_on: '2026-12-16', ends_on: '2026-12-18', weekday: null, closes_at: '00:00:00', opens_at: '24:00:00' }

test('Bangkok calendar turns over at midnight even in a different time zone', () => {
  assert.equal(rules.bookingDates(1)[0], '2027-01-01')
})
test('closure range includes its first and last date only within the range', () => {
  for (const d of [15,16,17,18,19]) assert.equal(rules.dayClosed([full], '2026-12-' + d), d >= 16 && d <= 18)
})
test('weekly rule begins on the first matching weekday on or after its start', () => {
  const weekly = { ...full, weekday: 3, ends_on: null }
  assert.equal(rules.dayClosed([weekly], '2026-12-09'), false)
  assert.equal(rules.dayClosed([weekly], '2026-12-23'), true)
  assert.equal(rules.dayClosed([weekly], '2026-12-24'), false)
})
test('partial holidays disable a day only when the union covers it', () => {
  const morning = { ...full, opens_at: '12:00' }
  const evening = { ...full, closes_at: '12:00' }
  assert.equal(rules.dayClosed([morning], full.starts_on), false)
  assert.equal(rules.dayClosed([evening, morning], full.starts_on), true)
  assert.equal(rules.dayClosed([morning, { ...evening, closes_at: '12:15' }], full.starts_on), false)
})
