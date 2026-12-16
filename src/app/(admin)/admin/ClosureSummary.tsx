'use client'

import Link from 'next/link'
import { CalendarOff, ArrowUpRight } from 'lucide-react'
import { useClosures } from '@/lib/booking/useClosures'
import { matches, period, plusDays, shopNow, thaiDate } from '@/lib/booking/closures'

export default function ClosureSummary() {
  const { rules, state, isClosed } = useClosures()
  const { date, time } = shopNow()
  const today = rules.filter(r => matches(r, date))
  const closed = today.some(r => time >= r.closes_at.slice(0,5) && time < r.opens_at.slice(0,5))
  const next = rules.map(rule => {
    const first = rule.starts_on > date ? rule.starts_on : plusDays(date, 1)
    const day = rule.weekday === null ? first : plusDays(first, (rule.weekday - new Date(first).getUTCDay() + 7) % 7)
    return { rule, day }
  }).filter(({rule,day}) => matches(rule, day)).sort((a,b)=>a.day.localeCompare(b.day) || a.rule.closes_at.localeCompare(b.rule.closes_at))[0]
  return (
    <Link href="/admin/closures" className="mb-5 flex flex-wrap items-center gap-3 rounded-xl border border-[#e9dedc] bg-white px-4 py-3 text-sm">
      <CalendarOff size={17} />
      {state === 'ready' ? <>
        <span className="font-medium">{isClosed(date) ? 'วันนี้ร้านหยุด' : today.length ? (closed ? 'กำลังปิดรับจอง' : 'วันนี้หยุดบางช่วง') + ' · ' + today.map(period).join(', ') : 'วันนี้ไม่มีวันหยุดที่ตั้งไว้'}</span>
        {next && <span className="text-[#756469]">หยุดครั้งถัดไป {thaiDate(next.day)} · {period(next.rule)}</span>}
      </> : state === 'error' ? 'โหลดวันหยุดไม่ได้' : 'กำลังตรวจสอบวันหยุด…'}
      <span className="ml-auto flex items-center gap-1 text-[#762d43]">จัดการวันหยุด <ArrowUpRight size={15}/></span>
    </Link>
  )
}
