'use client'
import { loadSlots } from '@/lib/booking/loadSlots'
import { Suspense, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Check, Plus, ArrowRight, ArrowUpRight } from 'lucide-react'
import { SHADES, FINISH_OPTIONS, COLLECTIONS } from '@/components/site/data'
import { StudioBrand, HeaderBrand } from '@/components/site/Brand'
import styles from './booking.module.css'

type Service = { id: string; name: string; name_en: string | null; duration: number; price: number | null }
type SlotRow = { id: string; slot_date: string; start_time: string; end_time: string; capacity: number; available: number }

const STEPS = ['บริการ', 'วันที่', 'เวลา', 'ข้อมูล']

function formatDateThai(dateStr: string) {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
}

function formatTime(t: string) {
  return t.slice(0, 5)
}

function getDates(days = 30) {
  const result: string[] = []
  const today = new Date()
  for (let i = 0; i < days; i++) {
    const d = new Date(today)
    d.setDate(today.getDate() + i)
    result.push(formatDateValue(d))
  }
  return result
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function BookingContent() {
  const searchParams = useSearchParams()
  const [step, setStep] = useState(0)
  const [services, setServices] = useState<Service[]>([])
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [slots, setSlots] = useState<SlotRow[]>([])
  const [selectedSlot, setSelectedSlot] = useState<SlotRow | null>(null)
  const shade = SHADES.find(item => item.id === searchParams.get('shade'))
  const finish = FINISH_OPTIONS.find(item => item.id === searchParams.get('finish'))
  const work = Number(searchParams.get('work'))
  const collection = Number.isInteger(work) ? COLLECTIONS[work - 1] : undefined
  const inspiration = [
    collection && 'ลายอ้างอิง No. ' + String(work).padStart(2, '0') + ' · ' + collection,
    shade && 'สี ' + shade.name + (finish ? ' · ' + finish.th : ''),
  ].filter(Boolean).join(' / ')
  const [form, setForm] = useState({ name: '', phone: '', lineId: '', note: inspiration })
  const [loading, setLoading] = useState(false)
  const [preview, setPreview] = useState(false)
  const [slotsFailed, setSlotsFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [slotsLoading, setSlotsLoading] = useState(false)
  const [error, setError] = useState('')
  const [userProfile, setUserProfile] = useState<{ full_name: string | null; phone: string | null } | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [step])

  const dates = getDates(30)
  const [supabase] = useState(createClient)
  const router = useRouter()
  const selectedServices = services.filter(service => selectedServiceIds.includes(service.id))
  const selectedServiceNames = selectedServices.map(service => service.name).join(', ')
  const totalDuration = selectedServices.reduce((total, service) => total + service.duration, 0)

  useEffect(() => {
    supabase.from('services').select('id, name, name_en, duration, price').eq('is_active', true).eq('is_bookable', true).order('sort_order')
      .then(({ data }) => { if (data) setServices(data) })

    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase.from('profiles').select('full_name, phone').eq('id', user.id).single() as { data: { full_name: string | null; phone: string | null } | null; error: unknown }
      if (data) {
        setUserProfile(data)
        setForm(f => ({ ...f, name: data.full_name ?? '', phone: data.phone ?? '' }))
      }
    })
  }, [supabase])

  useEffect(() => {
    const serviceIds = searchParams.get('services')?.split(',').filter(Boolean) ?? []
    const date = searchParams.get('date')
    const slotId = searchParams.get('slot')

    if (serviceIds.length === 0 || !date || !slotId) return

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedServiceIds(serviceIds)
    setSelectedDate(date)

    const params = new URLSearchParams({ date, service_ids: serviceIds.join(',') })
    const controller = new AbortController()
    loadSlots<SlotRow>(params, controller.signal)
      .then(({ slots, preview }) => {
        if (controller.signal.aborted) return
        setPreview(preview)
        setSlots(slots)
        const slot = slots.find(item => item.id === slotId && item.available > 0)
        if (slot) {
          setSelectedSlot(slot)
          setStep(3)
        } else showSlots(date)
      })
      .catch(() => { if (!controller.signal.aborted) showSlots(date) })
    return () => controller.abort()
  }, [searchParams])

  function showSlots(date: string) {
    setSelectedDate(date)
    setSlotsLoading(true)
    setSelectedSlot(null)
    setStep(2)
  }

  useEffect(() => {
    if (step !== 2 || !selectedDate || !selectedServiceIds.length) return
    const params = new URLSearchParams({ date: selectedDate, service_ids: selectedServiceIds.join(',') })
    let controller: AbortController | undefined
    async function refresh() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      try {
        const result = await loadSlots<SlotRow>(params, signal)
        if (signal.aborted) return
        setSlots(result.slots)
        setPreview(result.preview)
        setSlotsFailed(false)
      } catch {
        if (!signal.aborted) {
          setSlots([])
          setSlotsFailed(true)
        }
      } finally {
        if (!signal.aborted) setSlotsLoading(false)
      }
    }
    refresh()

    const channel = supabase
      .channel('bookings-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        refresh()
      })
      .subscribe()

    return () => { controller?.abort(); supabase.removeChannel(channel) }
  }, [step, selectedDate, selectedServiceIds, supabase, retry])

  async function handleSubmit() {
    if (preview) return
    setLoading(true)
    setError('')
    const payload: Record<string, string> = {
      service_id: selectedServiceIds[0],
      service_ids: selectedServiceIds.join(','),
      slot_id: selectedSlot!.id,
      note: [`บริการที่เลือก: ${selectedServiceNames}`, form.note].filter(Boolean).join('\n'),
    }
    payload.guest_name = form.name
    payload.guest_phone = form.phone
    payload.guest_line_uid = form.lineId

    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json()
    if (!res.ok) { setError(data.error || 'เกิดข้อผิดพลาด'); setLoading(false); return }
    const params = new URLSearchParams({
      no: data.booking_no,
      service: selectedServiceNames,
      date: formatDateThai(selectedSlot!.slot_date),
      time: `${formatTime(selectedSlot!.start_time)} – ${formatTime(selectedSlot!.end_time)}`,
      name: form.name || userProfile?.full_name || '',
    })
    router.push(`/booking/confirmed?${params.toString()}`)
  }

  return (
    <>
      <div className={styles.arrival} aria-hidden="true"><StudioBrand /></div>
      <header className={styles.header}>
        <Link href="/" aria-label="Nail Time & Spa หน้าแรก"><HeaderBrand /></Link>
        <Link href="/booking/status">เช็กสถานะการจอง <ArrowUpRight size={16} /></Link>
      </header>
      <main className={styles.layout}>
        <aside className={styles.intro}>
          <div className={styles.cover}>
            <Image src="/hero/ivory.webp" fill sizes="(min-width: 900px) 40vw, 100vw" alt="" />
            <h1>Book<br /><em>your time.</em></h1>
          </div>
          <div className={styles.caption}>
            <span>NAIL TIME & SPA</span><span>ดอนหัวฬอ · ชลบุรี</span>
          </div>
          <div className={styles.summary}>
            <p>จองช่วงเวลาดี ๆ ให้ตัวเอง</p>
            {selectedServices.length ? (
              <>
                <p>{selectedServiceNames}</p>
                <p>{totalDuration} นาที {step >= 2 && selectedDate && ' · ' + formatDateThai(selectedDate)}</p>
              </>
            ) : <p>เลือกบริการที่ชอบ แล้วเลือกวันและเวลาที่สะดวก</p>}
          </div>
        </aside>
        <div className={styles.form}>
          <ol className={styles.steps} aria-label="ขั้นตอนการจอง">
            {STEPS.map((label, i) => (
              <li key={label} aria-current={i === step ? 'step' : undefined}>
                <button disabled={i >= step} onClick={() => i === 2 ? showSlots(selectedDate) : setStep(i)}>
                  <span>{i < step ? <Check size={16} /> : '0' + (i + 1)}</span>
                  {label}
                </button>
              </li>
            ))}
          </ol>
          {preview && step >= 2 && (
            <p className="mb-5 text-sm text-[var(--color-sand)]">โหมดทดสอบ · แสดงเวลาจากเว็บจริง ยืนยันการจองในเครื่องไม่ได้</p>
          )}
          {inspiration && step < 3 && (
            <div className={styles.inspiration}>
              {collection && <Image src={'/images/portfolio/' + work + '.webp'} alt={collection} width={50} height={58} />}
              {shade && <span style={{ backgroundColor: shade.hex }} />}
              <p>{inspiration}<small>ปรับรายละเอียดในหมายเหตุขั้นสุดท้ายได้</small></p>
            </div>
          )}
        {/* Step 0: Select Service */}
        {step === 0 && (
          <div>
            <h2 className="text-xl font-bold text-[var(--color-site-dark)] mb-6">เลือกบริการ</h2>
            <p className={styles.hint}>เลือกได้มากกว่า 1 บริการ</p>
            <div className={styles.services}>
              {services.map(s => {
                const selected = selectedServiceIds.includes(s.id)
                return (
                <button key={s.id} aria-pressed={selected} onClick={() => {
                  setSelectedServiceIds(current => selected ? current.filter(id => id !== s.id) : [...current, s.id])
                }}
                  className={styles.service}>
                  <div>
                    <p className="font-semibold text-[var(--color-site-dark)]">{s.name}</p>
                    {s.name_en && <p className="text-xs text-[var(--color-site-gray)] mt-0.5">{s.name_en}</p>}
                    <p className="text-xs text-[var(--color-site-gray)] mt-1">ระยะเวลา {s.duration} นาที</p>
                  </div>
                  <div className={styles.price}>
                    {s.price != null && <span>{s.price.toLocaleString()} ฿</span>}
                    {selected ? <Check size={18} /> : <Plus size={18} />}
                  </div>
                </button>
              )})}
            </div>
            <div className={styles.next}>
              <span aria-live="polite">{selectedServices.length} บริการ · {totalDuration} นาที</span>
              <button disabled={!selectedServices.length} onClick={() => setStep(1)}>
                เลือกวันที่ <ArrowRight size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Select Date */}
        {step === 1 && (
          <div>
            <button onClick={() => setStep(0)} className="text-xs text-[var(--color-site-gray)] mb-4 hover:text-[var(--color-sand)] transition-colors flex items-center gap-1">
              ← {selectedServices.length} บริการ · {totalDuration} นาที
            </button>
            <h2 className="text-xl font-bold text-[var(--color-site-dark)] mb-6">เลือกวันที่</h2>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {dates.map(date => {
                const d = new Date(date + 'T00:00:00')
                const isToday = date === formatDateValue(new Date())
                return (
                  <button key={date} onClick={() => showSlots(date)}
                    className={`bg-white p-2 min-h-24 border border-[var(--color-sand)]/20 text-center hover:border-[var(--color-sand)] transition-colors
                      ${selectedDate === date ? 'border-[var(--color-sand)] ring-2 ring-[var(--color-sand)]/20' : ''}`}>
                    <p className="text-xs text-[var(--color-site-gray)]">{d.toLocaleDateString('th-TH', { weekday: 'short' })}</p>
                    <p className="text-2xl font-bold text-[var(--color-site-dark)]">{d.getDate()}</p>
                    <p className="text-xs text-[var(--color-site-gray)]">{d.toLocaleDateString('th-TH', { month: 'short', year: 'numeric' })}</p>
                    {isToday && <span className="text-[10px] bg-[var(--color-sand)]/20 text-[var(--color-sand)] px-2 py-0.5 rounded-full mt-1 inline-block">วันนี้</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 2: Select Time Slot */}
        {step === 2 && (
          <div>
            <button onClick={() => setStep(1)} className="text-xs text-[var(--color-site-gray)] mb-4 hover:text-[var(--color-sand)] transition-colors flex items-center gap-1">
              ← {formatDateThai(selectedDate)}
            </button>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-[var(--color-site-dark)]">เลือกเวลา</h2>
              <span className="text-xs text-[var(--color-sand)] bg-[var(--color-sand)]/10 px-3 py-1 rounded-full">อัปเดตสด</span>
            </div>
            {slotsLoading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="bg-white rounded-sm h-20 animate-pulse border border-[var(--color-sand)]/10" />
                ))}
              </div>
            ) : slotsFailed ? (
              <div role="alert" className="text-center py-12">
                <p>โหลดเวลาว่างไม่สำเร็จ กรุณาลองอีกครั้ง</p>
                <button className="mt-3 underline" onClick={() => { setSlotsLoading(true); setRetry(n => n + 1) }}>ลองอีกครั้ง</button>
              </div>
            ) : slots.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-[var(--color-site-gray)] text-sm">ไม่มีเวลาว่างต่อเนื่อง {totalDuration} นาทีในวันที่เลือก</p>
                <button onClick={() => setStep(1)} className="text-[var(--color-sand)] text-sm mt-2 hover:underline">เลือกวันอื่น</button>
              </div>
            ) : (
              <div className="space-y-3">
                {slots.map(slot => {
                  const full = slot.available <= 0
                  return (
                    <button key={slot.id} disabled={full}
                      onClick={() => { setSelectedSlot(slot); setStep(3) }}
                      className={`w-full bg-white rounded-sm p-4 border text-left transition-all
                        ${full ? 'opacity-50 cursor-not-allowed border-[var(--color-sand)]/10' : 'border-[var(--color-sand)]/20 hover:border-[var(--color-sand)] hover:bg-[var(--color-sand)]/5'}`}>
                      <div className="flex justify-between items-center">
                        <div>
                          <p className="font-bold text-[var(--color-site-dark)] text-lg">{formatTime(slot.start_time)} – {formatTime(slot.end_time)} น.</p>
                        </div>
                        <div className="text-right">
                          {full ? (
                            <span className="text-xs bg-red-100 text-red-500 px-3 py-1 rounded-full">เต็มแล้ว</span>
                          ) : (
                            <div>
                              <span className={`text-xs px-3 py-1 rounded-full font-medium
                                ${slot.available <= 2 ? 'bg-[var(--color-sand)]/10 text-[var(--color-sand)]' : 'bg-[#edf1e8] text-[#40513d'}`}>
                                ว่าง {slot.available}/{slot.capacity}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Fill Details */}
        {step === 3 && (
          <div>
            <button onClick={() => showSlots(selectedDate)} className="text-xs text-[var(--color-site-gray)] mb-4 hover:text-[var(--color-sand)] transition-colors flex items-center gap-1">
              ← {formatTime(selectedSlot!.start_time)} – {formatTime(selectedSlot!.end_time)} น.
            </button>
            <h2 className="text-xl font-bold text-[var(--color-site-dark)] mb-2">ข้อมูลผู้จอง</h2>

            {/* Summary card */}
            <div className="bg-[var(--color-sand)]/10 rounded-sm p-4 mb-6 space-y-1.5 text-sm">
              <div className="flex justify-between gap-4"><span className="text-[var(--color-site-gray)]">บริการ</span><span className="font-medium text-right">{selectedServiceNames}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-site-gray)]">ระยะเวลา</span><span className="font-medium">{totalDuration} นาที</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-site-gray)]">วันที่</span><span className="font-medium">{formatDateThai(selectedSlot!.slot_date)}</span></div>
              <div className="flex justify-between"><span className="text-[var(--color-site-gray)]">เวลา</span><span className="font-medium">{formatTime(selectedSlot!.start_time)} – {formatTime(selectedSlot!.end_time)} น.</span></div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-site-gray)]">ชื่อ-นามสกุล *</label>
                <input type="text" required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  className="border border-[var(--color-sand)]/30 rounded-sm px-4 py-3 text-sm outline-none focus:border-[var(--color-sand)] transition-colors bg-white" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-site-gray)]">เบอร์โทรศัพท์ *</label>
                <input type="tel" required value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
                  className="border border-[var(--color-sand)]/30 rounded-sm px-4 py-3 text-sm outline-none focus:border-[var(--color-sand)] transition-colors bg-white" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-site-gray)]">LINE ID</label>
                <input type="text" value={form.lineId} onChange={e => setForm(f => ({ ...f, lineId: e.target.value }))}
                  className="border border-[var(--color-sand)]/30 rounded-sm px-4 py-3 text-sm outline-none focus:border-[var(--color-sand)] transition-colors bg-white" />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-widest text-[var(--color-site-gray)]">หมายเหตุ (ถ้ามี)</label>
                <textarea value={form.note} onChange={e => setForm(f => ({ ...f, note: e.target.value }))} rows={3}
                  placeholder="เช่น แบบเล็บที่ต้องการ, สีที่ชอบ..."
                  className="border border-[var(--color-sand)]/30 rounded-sm px-4 py-3 text-sm outline-none focus:border-[var(--color-sand)] transition-colors bg-white resize-none" />
              </div>

              {error && <p className="text-red-500 text-xs">{error}</p>}

              <button onClick={handleSubmit} disabled={preview || loading || !form.name || !form.phone}
                className="w-full bg-[var(--color-sand)] text-white text-base font-medium py-3.5 hover:bg-[var(--color-sand-dark)] transition-all disabled:opacity-50 mt-2">
                {loading ? 'กำลังยืนยัน...' : 'ยืนยันการจอง'}
              </button>

              {!userProfile && (
                <p className="text-center text-xs text-[var(--color-site-gray)]">
                  มีบัญชีแล้ว?{' '}
                  <Link href={`/login?redirect=/booking`} className="text-[var(--color-sand)] font-semibold">เข้าสู่ระบบ</Link>
                  {' '}เพื่อจองได้เร็วขึ้น
                </p>
              )}
            </div>
          </div>
        )}
        </div>
      </main>
    </>
  )
}

export default function BookingPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--color-cream)]" />}>
      <BookingContent />
    </Suspense>
  )
}
