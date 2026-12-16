export async function loadSlots<T>(params: URLSearchParams, signal: AbortSignal) {
  const response = await fetch('/api/slots?' + params, { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('Availability request failed')
  const data = await response.json()
  if (!Array.isArray(data)) throw new Error('Invalid availability response')
  return { slots: data as T[], preview: response.headers.get('X-Slots-Preview') === '1' }
}
