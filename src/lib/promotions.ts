export type Promotion = {
  id: string
  created_at: string
  headline: string
  description: string
  desktop: string
  mobile: string | null
  placement: 'popup' | 'floating' | 'banner'
  destination: 'booking' | 'service' | 'line' | 'url'
  service_id: string | null
  link: string | null
  label: string
  starts_on: string
  ends_on: string
  enabled: boolean
}

export function thaiDay() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok' }).format(new Date())
}

export function validLink(value: string | null) {
  if (!value?.startsWith('https://') || /\s/.test(value)) return false
  try {
    const url = new URL(value)
    return !url.username && !url.password && !!url.hostname
  } catch { return false }
}
