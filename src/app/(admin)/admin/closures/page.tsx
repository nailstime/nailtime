'use client'

import { useState } from 'react'
import Link from 'next/link'
import { CalendarOff, CalendarRange, RefreshCw, Clock, Trash2 } from 'lucide-react'
import { closureTable, useClosures } from '@/lib/booking/useClosures'
import { shopNow, thaiDate, period, type NewRule } from '@/lib/booking/closures'

const days = ['อาทิตย์','จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์']
const modes = [
  { name: 'เลือกวันที่', icon: CalendarRange },
  { name: 'ทุกสัปดาห์', icon: RefreshCw },
  { name: 'ปิดวันนี้ทันที', icon: Clock },
]
function describe(rule: NewRule) {
  if (rule.weekday !== null) return 'ทุกวัน' + days[rule.weekday] + ' ตั้งแต่ ' + thaiDate(rule.starts_on)
  return thaiDate(rule.starts_on) + (rule.ends_on && rule.ends_on !== rule.starts_on ? ' – ' + thaiDate(rule.ends_on) : '')
}

export default function ClosuresPage() {
  const { rules, state, reload } = useClosures()
  const [today] = useState(() => shopNow().date)
  const [mode, setMode] = useState(0)
  const [start, setStart] = useState(today)
  const [end, setEnd] = useState(today)
  const [weekday, setWeekday] = useState(1)
  const [partial, setPartial] = useState(false)
  const [from, setFrom] = useState('13:00')
  const [to, setTo] = useState('15:00')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  async function save(removeId?: string) {
    const now = shopNow()
    const rule: NewRule = {
      starts_on: mode === 2 ? now.date : start,
      ends_on: mode === 1 ? null : mode === 2 ? now.date : end,
      weekday: mode === 1 ? weekday : null,
      closes_at: mode === 2 ? now.time : partial ? from : '00:00',
      opens_at: mode !== 2 && partial ? to : '24:00',
    }
    if (!removeId && (rule.closes_at >= rule.opens_at || rule.starts_on < now.date)) {
      setMessage('กรุณาตรวจสอบวันที่และเวลาเริ่มต้นให้มาก่อนเวลาสิ้นสุด')
      return
    }
    const selected = rules.find(r => r.id === removeId) ?? rule
    if (!removeId && rules.some(r => describe(r) === describe(rule) && period(r) === period(rule))) {
      setMessage('มีวันหยุดนี้อยู่แล้ว')
      return
    }
    if (!window.confirm((removeId ? 'ยกเลิกวันหยุด ' : 'ปิดรับจอง ') + describe(selected) + ' · ' + period(selected) + '?')) return
    setBusy(true)
    setMessage('')
    try {
      const table = closureTable()
      const { error, data } = await (removeId ? table.delete().eq('id', removeId) : table.insert(rule)).select('id')
      if (error?.message.includes('SHOP_HAS_BOOKINGS')) {
        setMessage('ยังปิดไม่ได้ มีคิวรอยืนยันหรือยืนยันแล้วในช่วงนี้ กรุณาตรวจสอบนัดกับลูกค้าก่อน ระบบยังเก็บทุกคิวไว้')
        return
      }
      if (error || !data?.length) throw new Error()
      await reload()
      setMessage(removeId ? 'ยกเลิกวันหยุดแล้ว ช่วงที่ปิดด้วยเหตุอื่นจะยังคงปิดอยู่' : 'บันทึกวันหยุดแล้ว')
    } catch {
      setMessage('บันทึกไม่ได้ กรุณาตรวจสอบสิทธิ์และโหลดข้อมูลใหม่')
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="mx-auto max-w-[1160px]">
      <h1 className="text-2xl font-medium md:text-3xl">วันหยุดของร้าน</h1>
      <p className="mt-1 mb-6 text-sm text-[#756469]">กำหนดวันและช่วงเวลาที่ปิดรับจองตามเวลาไทย</p>
      {state === 'error' && <p role="alert" className="mb-4 text-[#762d43]">โหลดวันหยุดไม่ได้ กรุณาตรวจสอบการเชื่อมต่อฐานข้อมูล <button onClick={reload} className="underline">ลองอีกครั้ง</button></p>}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <form className="rounded-xl border border-[#e9dedc] bg-white p-4 sm:p-6" onSubmit={e => {e.preventDefault(); void save()}}>
          <h2 className="mb-4 font-medium">เพิ่มวันหยุด</h2>
          <fieldset disabled={busy || state !== 'ready'} className="space-y-5 text-sm disabled:opacity-60 [&_input:not([type=checkbox])]:w-full [&_input]:rounded-lg [&_input]:border [&_input]:border-[#dacaca] [&_input]:p-2 [&_select]:w-full [&_select]:rounded-lg [&_select]:border [&_select]:border-[#dacaca] [&_select]:p-2">
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-[#faf5f3] p-1">
              {modes.map(({name,icon:Icon},i) => <button type="button" key={name} aria-pressed={mode===i} onClick={()=>{setMode(i);setMessage('')}} className="flex flex-col items-center gap-2 rounded-md px-1 py-3 text-xs aria-pressed:bg-[#68273c] aria-pressed:text-white sm:text-sm"><Icon size={17}/>{name}</button>)}
            </div>
            {mode === 2 ? <p>ปิดรับจองตั้งแต่ตอนนี้จนถึงเที่ยงคืน หากมีคิวค้างอยู่ ระบบจะแจ้งเตือนก่อนปิด</p> : <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>เริ่มวันที่<input required type="date" min={today} value={start} onChange={e=>{setStart(e.target.value);if(end < e.target.value || end === start) setEnd(e.target.value)}} /></label>
                {mode === 0 ? <label>ถึงวันที่<input required type="date" min={start} value={end} onChange={e=>setEnd(e.target.value)} /></label>
                  : <label>หยุดทุกวัน<select value={weekday} onChange={e=>setWeekday(Number(e.target.value))}>{days.map((day,i)=><option key={day} value={i}>{day}</option>)}</select></label>}
              </div>
              <label className="flex items-center gap-2"><input type="checkbox" checked={partial} onChange={e=>setPartial(e.target.checked)} className="size-4 accent-[#762d43]" />ปิดเฉพาะบางช่วงเวลา</label>
              {partial && <div className="grid grid-cols-2 gap-3">
                <label>ตั้งแต่<input required type="time" step={900} value={from} onChange={e=>setFrom(e.target.value)} /></label>
                <label>ถึง<input required type="time" step={900} value={to} onChange={e=>setTo(e.target.value)} /></label>
              </div>}
            </>}
            <button className="w-full rounded-lg bg-[#762d43] p-3 text-white hover:bg-[#602136]">{busy ? 'กำลังบันทึก…' : mode===2 ? 'ปิดรับจองที่เหลือของวันนี้' : 'บันทึกวันหยุด'}</button>
          </fieldset>
          <p role="status" className="mt-3 text-sm text-[#762d43]">{message}</p>
          <Link href="/admin/bookings" className="text-sm underline underline-offset-4">ดูตารางการจอง ↗</Link>
        </form>
        <section className="rounded-xl border border-[#e9dedc] bg-white p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 font-medium"><CalendarOff size={18}/>วันหยุดวันนี้และวันถัดไป</h2>
          {state==='loading' && <p>กำลังโหลด…</p>}
          {state==='ready' && !rules.length && <p className="border-t border-[#efe7e5] pt-5 text-sm text-[#756469]">ยังไม่ได้กำหนดวันหยุด</p>}
          {rules.map(rule=><div key={rule.id} className="flex items-center justify-between gap-3 border-t border-[#efe7e5] py-4 text-sm">
            <div><p className="font-medium">{describe(rule)}</p><p className="text-[#756469]">{period(rule)}</p></div>
            <button disabled={busy || state!=='ready'} onClick={()=>save(rule.id)} className="flex shrink-0 items-center gap-1 p-2 text-[#762d43]"><Trash2 size={14}/>ยกเลิก</button>
          </div>)}
        </section>
      </div>
    </div>
  )
}
