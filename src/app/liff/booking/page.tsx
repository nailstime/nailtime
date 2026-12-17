'use client'
import { bookingDates } from '@/lib/booking/closures'
import { useClosures } from '@/lib/booking/useClosures'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'

declare global {
  interface Window { liff: typeof import('@line/liff').default }
}

type Service = { id: string; name: string; duration: number; price: number | null }
type SlotRow = { id: string; slot_date: string; start_time: string; end_time: string; capacity: number; available: number }

const STEPS = ['บริการ', 'วัน', 'เวลา', 'ยืนยัน']

function formatTime(t: string) { return t.slice(0, 5) }
function formatDateThai(d: string) {
  return new Date(d + 'T00:00:00').toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })
}

export default function LiffBookingPage() {
  const [liffReady, setLiffReady] = useState(false)
  const [liffError, setLiffError] = useState(process.env.NEXT_PUBLIC_BOOKING_LIFF_ID ? '' : 'LIFF ID not configured')
  const [lineProfile, setLineProfile] = useState<{ displayName: string; userId: string; pictureUrl?: string } | null>(null)
  const [step, setStep] = useState(0)
  const [services, setServices] = useState<Service[]>([])
  const [selectedService, setSelectedService] = useState<Service | null>(null)
  const [selectedDate, setSelectedDate] = useState('')
  const [slots, setSlots] = useState<SlotRow[]>([])
  const [selectedSlot, setSelectedSlot] = useState<SlotRow | null>(null)
  const [loading, setLoading] = useState(false)
  const [bookingNo, setBookingNo] = useState('')
  const [supabase] = useState(() => createClient())
  const [slotError, setSlotError] = useState(false)
  const { isClosed, reload } = useClosures()
  const dates = bookingDates(21)

  useEffect(() => {
    const liffId = process.env.NEXT_PUBLIC_BOOKING_LIFF_ID
    if (!liffId) return

    let cancelled = false
    const timeout = setTimeout(() => {
      if (!cancelled) {
        cancelled = true
        setLiffError('เชื่อมต่อ LINE นานกว่าปกติ กรุณาลองใหม่')
      }
    }, 15000)
    const script = document.createElement('script')
    script.async = true
    script.src = 'https://static.line-scdn.net/liff/edge/2/sdk.js'
    script.onload = async () => {
      try {
        await window.liff.init({ liffId })
        if (cancelled) return
        if (!window.liff.isLoggedIn()) {
          window.liff.login({ redirectUri: window.location.href })
          return
        }
        const profile = await window.liff.getProfile()
        if (cancelled) return
        clearTimeout(timeout)
        setLineProfile(profile)
        setLiffReady(true)
      } catch (e: unknown) {
        if (cancelled) return
        clearTimeout(timeout)
        setLiffError(e instanceof Error ? e.message : 'LIFF init failed')
      }
    }
    script.onerror = () => {
      if (cancelled) return
      clearTimeout(timeout)
      setLiffError('โหลด LINE ไม่สำเร็จ กรุณาลองใหม่')
    }
    document.head.appendChild(script)
    return () => {
      cancelled = true
      clearTimeout(timeout)
      script.remove()
    }
  }, [])

  useEffect(() => {
    supabase.from('services').select('id, name, duration, price').eq('is_active', true).eq('is_bookable', true).order('sort_order')
      .then(({ data }) => { if (data) setServices(data) })
  }, [supabase])

  useEffect(() => {
    if (step !== 2 || !selectedDate || !selectedService) return
    const params = new URLSearchParams({ date: selectedDate, service_id: selectedService.id })
    let controller: AbortController
    async function fetchSlots() {
      controller?.abort()
      controller = new AbortController()
      const { signal } = controller
      try {
        const res = await fetch('/api/slots?' + params, { signal, cache: 'no-store' })
        if (!res.ok) throw new Error()
        const data = await res.json()
        if (!signal.aborted) {
          setSlotError(false)
          setSlots(Array.isArray(data) ? data : [])
        }
      } catch {
        if (!signal.aborted) setSlotError(true)
      }
    }
    void fetchSlots()
    const channel = supabase.channel('liff-slots')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, fetchSlots)
      .subscribe()
    return () => { controller?.abort(); void supabase.removeChannel(channel) }
  }, [step, selectedDate, selectedService, supabase])

  async function handleBook() {
    if (!liffReady || !lineProfile || !selectedService || !selectedSlot || loading) return
    setLoading(true)
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: selectedService!.id,
        slot_id: selectedSlot!.id,
        guest_name: lineProfile!.displayName,
        guest_line_uid: lineProfile!.userId,
      }),
    })
    const data = await res.json()
    setLoading(false)
    if (res.ok) { setBookingNo(data.booking_no); setStep(4) }
    else if (res.status === 409) {
      void reload()
      window.alert('ช่วงเวลานี้ไม่ว่างแล้ว กรุณาเลือกวันและเวลาอีกครั้ง')
      setStep(1)
    } else window.alert('บันทึกการจองไม่ได้ กรุณาลองอีกครั้ง')
  }

  if (step === 4) {
    return (
      <div className="min-h-screen bg-cream flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">✓</div>
          <h1 className="text-xl font-bold text-site-dark mb-1">จองสำเร็จ!</h1>
          <p className="text-sand font-bold text-2xl mb-4">{bookingNo}</p>
          <div className="bg-white rounded-2xl p-5 text-sm text-left space-y-2 shadow-sm border border-sand/20 mb-6">
            <div className="flex justify-between"><span className="text-site-gray">บริการ</span><span>{selectedService?.name}</span></div>
            <div className="flex justify-between"><span className="text-site-gray">วันที่</span><span>{formatDateThai(selectedSlot!.slot_date)}</span></div>
            <div className="flex justify-between"><span className="text-site-gray">เวลา</span><span>{formatTime(selectedSlot!.start_time)} – {formatTime(selectedSlot!.end_time)}</span></div>
          </div>
          <button onClick={() => window.liff.closeWindow()}
            className="w-full rounded-full bg-[#06C755] text-white text-sm font-medium py-3 hover:bg-[#05b04c] transition-colors">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* LINE-style header */}
      <div className="bg-[#06C755] text-white px-5 py-4 flex items-center gap-3">
        {lineProfile?.pictureUrl && (
          <Image unoptimized width={32} height={32} src={lineProfile.pictureUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
        )}
        <div>
          <p className="text-xs opacity-80">{lineProfile ? `สวัสดี ${lineProfile.displayName}` : 'ยินดีต้อนรับ'}</p>
          <p className="text-sm font-bold">Nail Time &amp; Spa — จองนัด</p>
        </div>
      </div>

      {/* Step bar */}
      <div className="bg-white border-b border-sand/20 px-5 py-3 flex gap-2">
        {STEPS.map((label, i) => (
          <div key={i} className={`flex-1 h-1 rounded-full transition-colors ${i <= step ? 'bg-[#06C755]' : 'bg-sand/20'}`} />
        ))}
      </div>

      <div className="max-w-sm mx-auto px-5 py-6">
        {!liffReady && (
          <div role="status" className="mb-4 rounded-xl bg-white border border-sand/20 p-3 text-sm text-site-gray">
            {liffError ? (
              <>
                <p>{liffError}</p>
                <button onClick={() => window.location.reload()} className="mt-2 underline">ลองเชื่อมต่อใหม่</button>
              </>
            ) : (
              <p>กำลังเชื่อมต่อ LINE... เลือกบริการและวันเวลารอได้เลย</p>
            )}
          </div>
        )}
        {/* Step 0: Service */}
        {step === 0 && (
          <div>
            <h2 className="text-lg font-bold text-site-dark mb-4">เลือกบริการ</h2>
            <div className="space-y-3">
              {services.map(s => (
                <button key={s.id} onClick={() => { setSelectedService(s); setStep(1) }}
                  className="w-full bg-white rounded-xl p-4 shadow-sm border border-sand/20 text-left hover:border-[#06C755] transition-all flex justify-between items-center">
                  <div>
                    <p className="font-semibold text-site-dark">{s.name}</p>
                    <p className="text-xs text-site-gray">{s.duration} นาที</p>
                  </div>
                  <p className="text-sand font-bold">{s.price ? s.price.toLocaleString() + ' ฿' : '—'}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 1: Date */}
        {step === 1 && (
          <div>
            <button onClick={() => setStep(0)} className="text-xs text-site-gray mb-3 hover:text-sand">← {selectedService?.name}</button>
            <h2 className="text-lg font-bold text-site-dark mb-4">เลือกวันที่</h2>
            <div className="grid grid-cols-3 gap-2">
              {dates.map(date => {
                const d = new Date(date + 'T00:00:00')
                return (
                  <button key={date} disabled={isClosed(date)} onClick={() => { setSlots([]); setSelectedDate(date); setStep(2) }}
                    className="disabled:cursor-not-allowed disabled:grayscale disabled:opacity-60 bg-white rounded-xl p-3 shadow-sm border border-sand/20 text-center hover:border-[#06C755] transition-all">
                    <p className="text-[10px] text-site-gray">{d.toLocaleDateString('th-TH', { weekday: 'short' })}</p>
                    <p className="text-xl font-bold text-site-dark">{d.getDate()}</p>
                    <p className="text-[10px] text-site-gray">{d.toLocaleDateString('th-TH', { month: 'short' })}</p>
                  {isClosed(date) && <span className="block text-xs font-medium">ร้านหยุด</span>}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Step 2: Slot */}
        {step === 2 && (
          <div>
            <button onClick={() => setStep(1)} className="text-xs text-site-gray mb-3 hover:text-sand">← {formatDateThai(selectedDate)}</button>
            <h2 className="text-lg font-bold text-site-dark mb-4">เลือกเวลา</h2>
            {slotError || isClosed(selectedDate) || slots.length === 0 ? (
              <p className="text-site-gray text-sm text-center py-8">{slotError ? 'โหลดเวลาไม่ได้ กรุณาลองใหม่' : isClosed(selectedDate) ? 'ร้านหยุด' : 'ไม่มีเวลาว่าง'}</p>
            ) : (
              <div className="space-y-2">
                {slots.map(slot => {
                  const full = slot.available <= 0
                  return (
                    <button key={slot.id} disabled={full}
                      onClick={() => { setSelectedSlot(slot); setStep(3) }}
                      className={`w-full bg-white rounded-xl p-4 shadow-sm border text-left transition-all flex justify-between items-center
                        ${full ? 'opacity-40 cursor-not-allowed border-sand/10' : 'border-sand/20 hover:border-[#06C755]'}`}>
                      <p className="font-bold">{formatTime(slot.start_time)} – {formatTime(slot.end_time)}</p>
                      {full ? (
                        <span className="text-xs text-red-500">เต็ม</span>
                      ) : (
                        <span className={`text-xs px-2 py-0.5 rounded-full ${slot.available <= 2 ? 'bg-amber-100 text-amber-600' : 'bg-green-100 text-green-600'}`}>
                          ว่าง {slot.available}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Step 3: Confirm */}
        {step === 3 && (
          <div>
            <button onClick={() => setStep(2)} className="text-xs text-site-gray mb-3 hover:text-sand">← เปลี่ยนเวลา</button>
            <h2 className="text-lg font-bold text-site-dark mb-4">ยืนยันการจอง</h2>
            <div className="bg-white rounded-xl p-5 shadow-sm border border-sand/20 space-y-3 text-sm mb-5">
              <div className="flex justify-between"><span className="text-site-gray">ชื่อ</span><span className="font-medium">{lineProfile?.displayName}</span></div>
              <div className="flex justify-between"><span className="text-site-gray">บริการ</span><span className="font-medium">{selectedService?.name}</span></div>
              <div className="flex justify-between"><span className="text-site-gray">วันที่</span><span className="font-medium">{formatDateThai(selectedSlot!.slot_date)}</span></div>
              <div className="flex justify-between"><span className="text-site-gray">เวลา</span><span className="font-medium">{formatTime(selectedSlot!.start_time)} – {formatTime(selectedSlot!.end_time)}</span></div>
              {selectedService && (
                <div className="flex justify-between border-t border-sand/10 pt-3"><span className="text-site-gray">ราคา</span><span className="font-bold text-sand">{selectedService.price ? selectedService.price.toLocaleString() + ' ฿' : '—'}</span></div>
              )}
            </div>
            <button onClick={handleBook} disabled={loading || !liffReady}
              className="w-full rounded-full bg-[#06C755] text-white font-medium py-3.5 hover:bg-[#05b04c] transition-colors disabled:opacity-50">
              {loading ? 'กำลังจอง...' : !liffReady ? 'รอเชื่อมต่อ LINE ก่อนยืนยัน' : 'ยืนยันการจอง'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
