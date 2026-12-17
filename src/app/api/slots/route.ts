import { createAdminClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { getBookableSlots, getBookableSlotsForServices, getAllSlotsWithAvailability } from '@/lib/booking/availability'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const date = searchParams.get('date')
  const serviceId = searchParams.get('service_id')
  const serviceIds = searchParams.get('service_ids')
  const showAll = searchParams.get('show_all') === '1'

  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return NextResponse.json({ error: 'Invalid date' }, { status: 400 })
  }

  let supabase: ReturnType<typeof createAdminClient>

  try {
    supabase = createAdminClient()
  } catch {
    // Explicit local preview only. Never forward cookies, personal data or writes.
    if (process.env.NODE_ENV === 'development' && process.env.NAILTIME_PREVIEW_SLOTS === '1') {
      const params = new URLSearchParams({ date })
      if (serviceIds) params.set('service_ids', serviceIds)
      else if (serviceId) params.set('service_id', serviceId)
      if (showAll) params.set('show_all', '1')
      try {
        const result = await fetch('https://nailtimebytt.com/api/slots?' + params, {
          cache: 'no-store', signal: AbortSignal.timeout(10000), redirect: 'error',
        })
        if (result.ok) {
          const slots = await result.json()
          if (Array.isArray(slots)) {
            return NextResponse.json(slots, { headers: { 'X-Slots-Preview': '1', 'Cache-Control': 'no-store' } })
          }
        }
      } catch {
        // A failed lookup is not an empty booking calendar.
      }
    }
    return NextResponse.json({ error: 'Availability unavailable' }, { status: 503 })
  }

  if (serviceIds) {
    const ids = serviceIds.split(',').map(id => id.trim()).filter(Boolean)
    if (showAll) {
      // Compute total duration for the selected services, then return all slots
      const { data: services, error: servicesError } = await supabase
        .from('services')
        .select('duration')
        .in('id', ids)
        .eq('is_active', true)
        .eq('web_visible', true)
        .eq('is_bookable', true)
      if (servicesError || !services?.length || services.length !== new Set(ids).size) {
        return NextResponse.json({ error: 'Cannot load selected services' }, { status: 503 })
      }
      const totalDuration = services.reduce((sum: number, s: { duration: number }) => sum + s.duration, 0)
      const { data, error } = await getAllSlotsWithAvailability(supabase, date, totalDuration)
      if (error) return NextResponse.json({ error: error.message }, { status: 500 })
      return NextResponse.json(data)
    }
    const { data, error } = await getBookableSlotsForServices(supabase, date, ids)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  }

  if (serviceId) {
    const { data, error } = await getBookableSlots(supabase, date, serviceId)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json(data)
  }

  const { data, error } = await supabase
    .from('slot_availability')
    .select('*')
    .eq('slot_date', date)
    .eq('is_active', true)
    .order('start_time')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
