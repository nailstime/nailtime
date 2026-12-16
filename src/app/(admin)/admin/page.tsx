import ClosureSummary from './ClosureSummary'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

import { ArrowUpRight, CalendarDays, Clock3, Layers3 } from 'lucide-react'

function getBangkokNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date())
  const v = Object.fromEntries(parts.map(p => [p.type, p.value]))
  return {
    date: `${v.year}-${v.month}-${v.day}`,
    minutes: Number(v.hour) * 60 + Number(v.minute),
  }
}

function toMins(t: string) {
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return h * 60 + m
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-[#fff0cf] text-[#814e0d]',
  confirmed: 'bg-[#def0e6] text-[#245f46]',
  completed: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-rose-50 text-rose-800',
}
const STATUS_TH: Record<string, string> = {
  pending: 'รอยืนยัน', confirmed: 'ยืนยันแล้ว', completed: 'เสร็จสิ้น', cancelled: 'ยกเลิก',
}

export default async function AdminDashboard() {
  const supabase = await createClient()
  const { date: today, minutes: nowMins } = getBangkokNow()

  const [year, month] = today.split('-').map(Number)
  const monthStr = String(month).padStart(2, '0')
  const lastDay = new Date(year, month, 0).getDate()
  const monthStart = `${year}-${monthStr}-01`
  const monthEnd = `${year}-${monthStr}-${String(lastDay).padStart(2, '0')}`
  const monthName = new Date(today + 'T00:00:00').toLocaleDateString('th-TH', { month: 'long', year: 'numeric' })

  const [
    { count: totalBookings },
    { count: todayBookings },
    { count: pendingBookings },
    { data: recentBookings },
    { data: monthSlots },
    { data: monthActiveBookings },
  ] = await Promise.all([
    supabase.from('bookings').select('*', { count: 'exact', head: true }),
    supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('slot_date', today),
    supabase.from('bookings').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
    supabase.from('bookings')
      .select('booking_no, status, created_at, slot_date, start_time, services(name), profiles(full_name), guest_name')
      .order('created_at', { ascending: false })
      .limit(10),
    supabase.from('time_slots')
      .select('id, slot_date, start_time')
      .gte('slot_date', monthStart)
      .lte('slot_date', monthEnd)
      .eq('is_active', true),
    supabase.from('bookings')
      .select('slot_date, start_time, end_time, status')
      .gte('slot_date', monthStart)
      .lte('slot_date', monthEnd)
      .in('status', ['pending', 'confirmed', 'completed']),
  ])

  type SlotRow = { id: string; slot_date: string; start_time: string }
  type BookingRow = { slot_date: string; start_time: string; end_time: string; status: string }

  const activeBookings = (monthActiveBookings ?? []) as unknown as BookingRow[]
  const slots = (monthSlots ?? []) as unknown as SlotRow[]

  // Build a set of "date_HH:MM:SS" keys for every 15-min slot covered by each booking
  const occupiedKeys = new Set<string>()
  const upcomingBookedKeys = new Set<string>()
  for (const b of activeBookings) {
    if (!b.slot_date || !b.start_time || !b.end_time) continue
    const start = toMins(b.start_time)
    const end = toMins(b.end_time)
    for (let t = start; t < end; t += 15) {
      const hh = String(Math.floor(t / 60)).padStart(2, '0')
      const mm = String(t % 60).padStart(2, '0')
      const key = `${b.slot_date}_${hh}:${mm}:00`
      occupiedKeys.add(key)
      if (b.status === 'pending' || b.status === 'confirmed') upcomingBookedKeys.add(key)
    }
  }

  // Count past bookings (distinct) — not slots
  const pastComplete = activeBookings.filter(b => {
    if (!b.slot_date || !b.start_time) return false
    return b.slot_date < today || (b.slot_date === today && toMins(b.start_time) < nowMins)
  }).length

  let pastEmpty = 0, futureBooked = 0, futureAvailable = 0
  // Track which slot start-times are already counted for future booked
  for (const slot of slots) {
    const key = `${slot.slot_date}_${slot.start_time}`
    const isPast = slot.slot_date < today || (slot.slot_date === today && toMins(slot.start_time) < nowMins)
    if (isPast) {
      if (!occupiedKeys.has(key)) { pastEmpty++ }
    } else {
      if (upcomingBookedKeys.has(key)) { futureBooked++ } else { futureAvailable++ }
    }
  }

  const stats = [
    { label: 'คิววันนี้', value: todayBookings, icon: CalendarDays },
    { label: 'รอยืนยัน', value: pendingBookings, icon: Clock3 },
    { label: 'การจองทั้งหมด', value: totalBookings, icon: Layers3 },
  ]
  const summary = [
    { label: 'นัดที่ผ่านมา', value: pastComplete, unit: 'นัด', color: 'bg-[#766674]' },
    { label: 'ว่างที่ผ่านมา', value: pastEmpty, unit: 'ช่วง', color: 'bg-[#bd9275]' },
    { label: 'จองล่วงหน้า', value: futureBooked, unit: 'ช่วง', color: 'bg-[#8a4058]' },
    { label: 'ยังเปิดรับจอง', value: futureAvailable, unit: 'ช่วง', color: 'bg-[#498969]' },
  ]
  return (
    <div className="mx-auto max-w-[1160px] tabular-nums">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-medium md:text-3xl">ภาพรวมการจอง</h1>
          <p className="mt-1 text-sm text-[#756469]">{new Date(today + 'T00:00:00').toLocaleDateString('th-TH', { dateStyle: 'full' })}</p>
        </div>
        <Link href="/admin/bookings" className="flex items-center gap-2 rounded-lg border border-[#dbc6ca] bg-white px-3 py-2.5 text-sm text-[#762d43] hover:bg-[#f5e9eb]">
          ตารางการจอง <ArrowUpRight size={16} />
        </Link>
      </div>
      <ClosureSummary />
      <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-4">
        {stats.map(({label, value, icon: Icon}, i) => (
          <Link key={label} href="/admin/bookings" className={`relative rounded-xl border p-2 transition-colors sm:p-5 ${i === 0 ? 'border-[#68273c] bg-[#68273c] text-white hover:bg-[#572234]' : 'border-[#e9dedc] bg-white hover:border-[#b68190]'}`}>
            <Icon size={19} className={`mb-3 sm:absolute sm:top-5 sm:right-5 ${i === 0 ? 'text-[#f4d9de]' : i === 1 ? 'text-[#a46821]' : 'text-[#80586a]'}`} />
            <p className="text-xs sm:text-sm">{label}</p>
            <p className="mt-2 font-sans text-2xl font-semibold sm:text-4xl">{value ?? '—'}</p>
          </Link>
        ))}
      </div>
      <section className="mb-6 rounded-xl border border-[#e9dedc] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h2 className="font-medium">สรุปเดือน{monthName}</h2>
          <span className="text-xs text-[#756469]">1 ช่วงเวลา = 15 นาที</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-y-4 border-t border-[#efe7e5] pt-4 md:grid-cols-4">
          {summary.map(({label, value, unit, color}) => (
            <div key={label} className="even:border-l even:pl-4 border-[#efe7e5] md:not-first:border-l md:not-first:pl-6">
              <p className="flex items-center gap-2 text-sm text-[#68545b]"><span className={`size-2 rounded-full ${color}`} />{label}</p>
              <p className="mt-1 text-xs text-[#756469]"><strong className="mr-2 font-sans text-2xl font-medium text-[#40232c]">{value}</strong>{unit}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="overflow-hidden rounded-xl border border-[#e9dedc] bg-white">
        <div className="flex items-center justify-between px-4 py-4 sm:px-5">
          <h2 className="font-medium">การจองล่าสุด</h2>
          <Link href="/admin/bookings" className="flex items-center gap-1 text-sm text-[#762d43] hover:underline">ดูตาราง <ArrowUpRight size={15} /></Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm max-md:block">
            <thead className="bg-[#f6efed] max-md:sr-only">
              <tr>
                {['เลขที่', 'ลูกค้า', 'บริการ', 'วัน/เวลา', 'สถานะ'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-normal text-[#725d66] whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="max-md:block">
              {!recentBookings?.length && <tr><td colSpan={5} className="p-8 text-center text-sm text-[#756469]">{recentBookings ? 'ยังไม่มีการจอง' : 'โหลดข้อมูลการจองไม่ได้'}</td></tr>}
              {(recentBookings ?? []).map((b: { booking_no: string; status: string; slot_date: string | null; start_time: string | null; services: { name: string } | null; profiles: { full_name: string } | null; guest_name: string | null }) => (
                <tr key={b.booking_no} className="border-t border-[#f1eae8] hover:bg-[#fcf8f7] transition-colors max-md:grid max-md:grid-cols-[1fr_auto] max-md:gap-y-1 max-md:p-4 max-md:[&>td]:p-0">
                  <td className="px-4 py-3 font-mono text-xs max-md:col-span-2 max-md:row-start-3 max-md:text-[#756469]">{b.booking_no}</td>
                  <td className="px-4 py-3 max-md:font-medium max-md:wrap-anywhere">{b.profiles?.full_name ?? b.guest_name ?? '—'}</td>
                  <td className="px-4 py-3 max-md:row-start-2 max-md:text-xs">{b.services?.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs text-site-gray max-md:row-start-2 max-md:text-right">
                    {b.slot_date && new Date(b.slot_date + 'T00:00:00').toLocaleDateString('th-TH', { dateStyle: 'medium' })} <span className="ml-2 text-[#40232c]">{b.start_time?.slice(0, 5)}</span>
                  </td>
                  <td className="px-4 py-3 max-md:col-start-2 max-md:row-start-1 max-md:text-right">
                    <span className={`text-xs px-2 py-1 whitespace-nowrap rounded-full ${STATUS_COLOR[b.status]}`}>{STATUS_TH[b.status]}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
