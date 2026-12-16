'use client'
import { useState } from 'react'
import Link from 'next/link'

import Image from 'next/image'
import { ArrowLeft, ArrowUpRight, CalendarDays, Clock, MessageSquare, Search, UserRound } from 'lucide-react'
import { HeaderBrand } from '@/components/site/Brand'
import { SHOP } from '@/components/site/data'
import s from '../booking.module.css'

type Booking = {
  booking_no: string
  status: string
  slot_date: string
  start_time: string
  end_time: string
  guest_name: string
  note: string | null
  services: { name: string } | null
}

const STATUS_LABEL: Record<string, string> = {
  pending:   'รอยืนยัน',
  confirmed: 'ยืนยันแล้ว',
  completed: 'เสร็จสิ้น',
  cancelled: 'ยกเลิก',
}
const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-[#f7edda] text-[#7a511a]',
  confirmed: 'bg-[#e5eee6] text-[#325640]',
  completed: 'bg-stone-100 text-stone-700',
  cancelled: 'bg-[#f7e6e6] text-[#842d42]',
}

export default function BookingStatusPage() {
  const [query, setQuery] = useState('')
  const [bookings, setBookings] = useState<Booking[]>([])
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const loading = state === 'loading'

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    const q = query.trim()
    if (!q || loading) return
    setState('loading')
    setBookings([])
    try {
      const res = await fetch(`/api/booking-lookup?q=${encodeURIComponent(q)}`, { cache: 'no-store' })
      if (!res.ok) throw new Error()
      const data = await res.json()
      if (!Array.isArray(data)) throw new Error()
      setBookings(data)
      setState('done')
    } catch {
      setState('error')
    }
  }

  return (
    <>
      <header className={s.header}>
        <Link href="/" aria-label="Nail Time & Spa หน้าแรก"><HeaderBrand /></Link>
        <Link href="/booking">จองคิวใหม่ <ArrowUpRight size={16} /></Link>
      </header>
      <main className={s.layout}>
        <aside className={s.intro}>
          <div className={s.cover}>
            <Image src="/hero/ivory.webp" fill sizes="(min-width: 900px) 40vw, 100vw" alt="" />
            <h1>Your<br /><em>visit.</em></h1>
          </div>
          <div className={s.caption}>
            <span>NAIL TIME & SPA</span><span>ดอนหัวฬ่อ · ชลบุรี</span>
          </div>
        </aside>
        <section className={`${s.form} pt-8 min-[900px]:pt-3`}>
          <div className="mb-5 flex items-center gap-4 text-[10px] font-medium tracking-[.22em] text-[var(--color-sand)]">
            MY APPOINTMENTS <span className="h-px flex-1 bg-[var(--line)]" />
          </div>
          <h2>เช็กสถานะการจอง</h2>
          <p className={s.hint}>ดูนัดหมายตั้งแต่วันนี้เป็นต้นไป พร้อมวัน เวลา และบริการที่จองไว้</p>
          <form onSubmit={handleSearch} className="pt-2">
            <label htmlFor="lookup" className="text-sm font-medium">เบอร์โทรศัพท์หรือเลขที่การจอง</label>
            <div className="mt-2 flex flex-col gap-2 sm:flex-row">
              <input id="lookup" value={query} readOnly={loading} enterKeyHint="search" spellCheck={false}
                onChange={e => { setQuery(e.target.value); setState('idle'); setBookings([]) }}
                placeholder="0812345678 หรือ NT-20260508-1234"
                className="h-13 min-w-0 flex-auto rounded-none border border-[#cfbabd] bg-white px-3 placeholder:text-sm focus:outline-2 focus:outline-[var(--color-sand)]" />
              <button type="submit" disabled={loading || !query.trim()}
                className="flex h-13 items-center justify-center gap-3 bg-[var(--color-sand)] px-7 text-sm font-medium text-white enabled:hover:bg-[var(--color-sand-deep)] disabled:bg-[#876670]">
                <Search size={17} />{loading ? 'กำลังค้นหา' : 'ค้นหา'}
              </button>
            </div>
          </form>
          <div aria-live="polite" aria-busy={loading} className="text-sm">
            {state === 'error' && <p className="mt-5 text-[var(--color-sand)]">ค้นหาไม่ได้ในขณะนี้ กรุณาลองอีกครั้ง หรือติดต่อร้านทาง LINE</p>}
            {state === 'done' && !bookings.length && (
              <div className="mt-6 border-l-2 border-[#ae7886] bg-[#f5edeb] p-4">
                <p className="font-medium">ไม่พบนัดหมายตั้งแต่วันนี้เป็นต้นไป</p>
                <p className="mt-1 text-[var(--color-site-gray)]">ลองตรวจสอบเบอร์โทรศัพท์หรือเลขที่การจองอีกครั้ง</p>
              </div>
            )}
            {bookings.map(b => (
              <article key={b.booking_no} className="mt-5 border border-[var(--line)] bg-white p-5 wrap-anywhere sm:p-6">
                <div className="mb-4 flex items-start justify-between gap-2 border-b border-[var(--line)] pb-4">
                  <div>
                    <h3 className="text-lg font-medium">{b.services?.name || 'นัดหมายของคุณ'}</h3>
                    <p className="mt-1 text-xs tracking-wide text-[var(--color-site-gray)]">{b.booking_no}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_COLOR[b.status] || ''}`}>
                    {STATUS_LABEL[b.status] || b.status}
                  </span>
                </div>
                <div className="space-y-2 [&>p]:flex [&>p]:items-center [&>p]:gap-3 [&_svg]:shrink-0 [&_svg]:text-[var(--color-sand)]">
                  <p><CalendarDays size={16} />{new Date(b.slot_date + 'T00:00:00').toLocaleDateString('th-TH', { dateStyle: 'full' })}</p>
                  <p><Clock size={16} />{b.start_time.slice(0,5)} – {b.end_time.slice(0,5)} น.</p>
                  <p><UserRound size={16} />{b.guest_name}</p>
                  {b.note && <p className="text-[var(--color-site-gray)]"><MessageSquare size={16} />{b.note}</p>}
                </div>
                {b.status === 'cancelled' && <p className="mt-4 text-[var(--color-sand)]">การจองนี้ถูกยกเลิกแล้ว หากมีข้อสงสัยกรุณาติดต่อร้าน</p>}
                {['pending','confirmed'].includes(b.status) && <a className="mt-4 inline-block text-[var(--color-sand)] underline underline-offset-4" href={SHOP.tel}>โทรแจ้งร้านหากต้องการยกเลิก</a>}
              </article>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-5 text-sm text-[var(--color-sand)]">
            <Link href="/" className="flex items-center gap-2 text-[var(--color-site-gray)]"><ArrowLeft size={15} />กลับหน้าหลัก</Link>
            <a href={SHOP.line} className="flex items-center gap-1">สอบถามทาง LINE <ArrowUpRight size={16} /></a>
          </div>
        </section>
      </main>
    </>
  )
}
