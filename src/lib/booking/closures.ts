import type { Database } from '@/types/database'

export type Rule = Database['public']['Tables']['shop_closures']['Row']
export type NewRule = Omit<Rule, 'id'>

export function shopNow() {
  const iso = new Date(Date.now() + 7 * 3600000).toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}

export function plusDays(date: string, n: number) {
  const d = new Date(date + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function bookingDates(days = 21) {
  const today = shopNow().date
  return Array.from({ length: days }, (_, index) => plusDays(today, index))
}

export function matches(rule: NewRule, date: string) {
  return date >= rule.starts_on && (!rule.ends_on || date <= rule.ends_on)
    && (rule.weekday === null || new Date(date).getUTCDay() === rule.weekday)
}

export function dayClosed(rules: NewRule[], date: string) {
  let end = '00:00'
  for (const rule of rules.filter(r => matches(r, date)).sort((a,b) => a.closes_at.localeCompare(b.closes_at))) {
    if (rule.closes_at.slice(0,5) > end) break
    if (rule.opens_at.slice(0,5) > end) end = rule.opens_at.slice(0,5)
  }
  return end === '24:00'
}

export function thaiDate(date: string) {
  return new Date(date + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function period(rule: NewRule) {
  return rule.closes_at.startsWith('00:00') && rule.opens_at.startsWith('24:00')
    ? 'ทั้งวัน' : rule.closes_at.slice(0,5) + ' – ' + rule.opens_at.slice(0,5) + ' น.'
}
