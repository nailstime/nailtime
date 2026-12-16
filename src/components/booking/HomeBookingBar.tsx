'use client'
import { loadSlots } from '@/lib/booking/loadSlots'
import { useEffect, useMemo, useState } from 'react'
import { BookingLink } from '../site/BookingChoice'
import { ArrowUpRight, Check, ChevronDown } from 'lucide-react'

type Service = {
  id: string
  name: string
  duration: number
  price: number | null
}

type Slot = {
  id: string
  slot_date: string
  start_time: string
  end_time: string
  available: number
}

function getDates(days = 21) {
  const result: string[] = []
  const today = new Date()

  for (let index = 0; index < days; index += 1) {
    const date = new Date(today)
    date.setDate(today.getDate() + index)
    result.push(formatDateValue(date))
  }

  return result
}

function formatDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function formatTime(time: string) {
  return time.slice(0, 5)
}

function formatDate(date: string, showWeekday = true) {
  return new Date(date + 'T00:00:00').toLocaleDateString('th-TH', {
    weekday: showWeekday ? 'short' : undefined,
    day: 'numeric',
    month: 'short',
  })
}

function StepNumber({ step, current }: { step: number; current: number }) {
  const tone = step === current ? 'bg-[#762d43] text-white border-[#762d43]'
    : step < current ? 'bg-[#f4e6e6] text-[#762d43] border-transparent' : 'border-[#c9b6b5] text-[#795f66]'
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-full border text-sm font-medium tabular-nums transition-colors ${tone}`}>
      <span className="sr-only">ขั้นตอนที่ </span>0{step}
    </span>
  )
}

export function HomeBookingBar() {
  const dates = useMemo(() => getDates(), [])
  const [services, setServices] = useState<Service[]>([])
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  const [selectedDate, setSelectedDate] = useState('')
  const [slots, setSlots] = useState<Slot[]>([])
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null)
  const [openPanel, setOpenPanel] = useState<'services' | 'date' | 'time' | null>(null)
  const [dropDir, setDropDir] = useState<'up' | 'down'>('up')

  function togglePanel(panel: 'services' | 'date' | 'time', el: HTMLElement | null) {
    if (openPanel === panel) { setOpenPanel(null); return }
    if (el) {
      const rect = el.getBoundingClientRect()
      setDropDir(window.innerHeight - rect.bottom > 320 ? 'down' : 'up')
    }
    setOpenPanel(panel)
  }
  const [slotsFailed, setSlotsFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [mounted, setMounted] = useState(false)

  const currentStep = !selectedServiceIds.length ? 1 : !selectedDate ? 2 : !selectedSlot ? 3 : 4
  const selectedServices = services.filter(service => selectedServiceIds.includes(service.id))
  const totalDuration = selectedServices.reduce((total, service) => total + service.duration, 0)
  const selectedServiceLabel = selectedServices.length === 0
    ? 'เลือกบริการ'
    : selectedServices.length === 1
      ? selectedServices[0].name
      : `${selectedServices.length} บริการ`
  const bookingHref = selectedServices.length > 0 && selectedDate && selectedSlot
    ? `/booking?services=${selectedServiceIds.join(',')}&date=${selectedDate}&slot=${selectedSlot.id}`
    : '/booking'

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  useEffect(() => {
    function onSelectService(e: Event) {
      const id = (e as CustomEvent<{ id: string }>).detail.id
      setSelectedServiceIds([id])
      setSelectedDate('')
      setSelectedSlot(null)
      setSlots([])
      setOpenPanel('date')
    }
    function onOpenServicesPanel() {
      setOpenPanel('services')
    }
    window.addEventListener('select-service', onSelectService)
    window.addEventListener('open-services-panel', onOpenServicesPanel)
    return () => {
      window.removeEventListener('select-service', onSelectService)
      window.removeEventListener('open-services-panel', onOpenServicesPanel)
    }
  }, [])

  useEffect(() => {
    if (!mounted) return

    fetch('/api/services')
      .then(res => res.json())
      .then(data => setServices(Array.isArray(data) ? data : []))
      .catch(() => setServices([]))
  }, [mounted])

  useEffect(() => {
    if (!mounted) return

    if (selectedServiceIds.length === 0 || !selectedDate) {
      return
    }

    const controller = new AbortController()
    const params = new URLSearchParams({
      date: selectedDate,
      service_ids: selectedServiceIds.join(','),
      show_all: '1',
    })

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoadingSlots(true)

    loadSlots<Slot>(params, controller.signal)
      .then(({ slots }) => {
        if (controller.signal.aborted) return
        setSlotsFailed(false)
        setSlots(slots)
      })
      .catch(() => {
        if (controller.signal.aborted) return
        setSlots([])
        setSlotsFailed(true)
      })
      .finally(() => { if (!controller.signal.aborted) setLoadingSlots(false) })

    return () => controller.abort()
  }, [mounted, selectedDate, selectedServiceIds, retry])

  function toggleService(id: string) {
    setSelectedSlot(null)
    setSlots([])
    setSelectedServiceIds(current => {
      const next = current.includes(id)
        ? current.filter(serviceId => serviceId !== id)
        : [...current, id]
      return next
    })
  }

  return (
    <div id="book" className="relative z-30 border-y border-[#d8c9c4] py-3 text-[#40232c]">
      <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr_1fr_auto] md:items-center">
        <div data-panel className="relative min-w-0 border-b border-[#e2d6d2] md:border-b-0 md:border-r">
          <button
            type="button"
            aria-current={currentStep === 1 ? 'step' : undefined}
            aria-expanded={openPanel === 'services'}
            onClick={e => togglePanel('services', e.currentTarget.closest('[data-panel]') as HTMLElement)}
            className="flex w-full items-center gap-3 py-3 text-left enabled:cursor-pointer enabled:hover:bg-[#f9f4f1] disabled:text-[#79666b] md:px-3 lg:px-6"
          >
            <StepNumber step={1} current={currentStep} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-[#765360]">{currentStep > 1 ? 'เลือกแล้ว' : currentStep === 1 ? 'เริ่มที่นี่' : 'ขั้นตอนที่ 1'}</span>
              <span className="truncate text-base font-medium">{selectedServiceLabel}</span>
              {totalDuration > 0 && <span className="text-[11px] text-[#75666b]">{totalDuration} นาที</span>}
            </span>
            <ChevronDown size={17} className={`ml-auto shrink-0 text-[#86596a] transition-transform duration-200 ${openPanel === 'services' ? 'rotate-180' : ''}`} />
          </button>

          {openPanel === 'services' && (
            <div className={`absolute left-0 right-0 ${dropDir === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'} z-40 max-h-[70svh] overflow-y-auto rounded-2xl border border-sand/20 bg-white p-2 shadow-xl md:left-4 md:right-4 md:max-h-80`}>
              {services.length === 0 && <p className="p-3 text-sm">ยังไม่มีรายการบริการ <BookingLink className="underline" href="/booking">ไปหน้าจองคิว</BookingLink></p>}
              {services.map(service => {
                const selected = selectedServiceIds.includes(service.id)
                return (
                  <button
                    type="button"
                    key={service.id}
                    onClick={() => toggleService(service.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-3 text-left transition-colors ${selected ? 'bg-sand/10' : 'hover:bg-cream'}`}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-site-dark">{service.name}</span>
                      <span className="block text-xs text-site-gray">{service.duration} นาที{service.price ? ` · ${service.price.toLocaleString()} บาท` : ''}</span>
                    </span>
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? 'border-sand bg-sand text-white' : 'border-sand/30 text-transparent'}`}>
                      <Check size={13} />
                    </span>
                  </button>
                )
              })}
              {selectedServiceIds.length > 0 && (
                <button type="button" onClick={() => setOpenPanel('date')}
                  className="sticky bottom-0 mt-2 w-full cursor-pointer rounded-xl bg-[#762d43] py-3 text-sm text-white">
                  ถัดไป · เลือกวันที่
                </button>
              )}
            </div>
          )}
        </div>

        <div data-panel className="relative min-w-0 border-b border-[#e2d6d2] md:border-b-0 md:border-r">
          <button
            type="button"
            disabled={currentStep < 2}
            aria-current={currentStep === 2 ? 'step' : undefined}
            aria-expanded={openPanel === 'date'}
            onClick={e => togglePanel('date', e.currentTarget.closest('[data-panel]') as HTMLElement)}
            className="flex w-full items-center gap-3 py-3 text-left enabled:cursor-pointer enabled:hover:bg-[#f9f4f1] disabled:text-[#79666b] md:px-3 lg:px-6"
          >
            <StepNumber step={2} current={currentStep} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-[#765360]">{currentStep > 2 ? 'เลือกแล้ว' : currentStep === 2 ? 'ขั้นตอนถัดไป' : 'วันที่'}</span>
              <span className="truncate text-base font-medium">{selectedDate ? formatDate(selectedDate, false) : 'เลือกวันที่'}</span>
            </span>
          </button>

          {openPanel === 'date' && (
            <div className={`absolute left-0 right-0 ${dropDir === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'} z-40 grid max-h-[70svh] grid-cols-2 gap-2 overflow-y-auto rounded-2xl border border-sand/20 bg-white p-3 shadow-xl sm:grid-cols-3 md:grid-cols-2 xl:grid-cols-3 md:left-4 md:right-4 md:max-h-80`}>
              {dates.map(date => (
                <button
                  type="button"
                  key={date}
                  onClick={() => {
                    setSelectedDate(date)
                    if (date !== selectedDate) {
                      setSelectedSlot(null)
                      setSlots([])
                    }
                    setOpenPanel('time')
                  }}
                  className={`rounded-xl px-3 py-3 text-center text-sm transition-colors ${selectedDate === date ? 'bg-sand text-white' : 'bg-cream text-site-dark hover:bg-sand/10'}`}
                >
                  {formatDate(date)}
                </button>
              ))}
            </div>
          )}
        </div>

        <div data-panel className="relative">
          <button
            type="button"
            disabled={selectedServiceIds.length === 0 || !selectedDate}
            aria-current={currentStep === 3 ? 'step' : undefined}
            aria-expanded={openPanel === 'time'}
            onClick={e => togglePanel('time', e.currentTarget.closest('[data-panel]') as HTMLElement)}
            className="flex w-full items-center gap-3 py-3 text-left enabled:cursor-pointer enabled:hover:bg-[#f9f4f1] disabled:text-[#79666b] md:px-3 lg:px-6"
          >
            <StepNumber step={3} current={currentStep} />
            <span className="flex min-w-0 flex-col gap-1">
              <span className="text-xs text-[#765360]">{currentStep > 3 ? 'เลือกแล้ว' : currentStep === 3 ? 'ขั้นตอนถัดไป' : 'เวลา'}</span>
              <span className="truncate text-base font-medium">
                {selectedSlot ? `${formatTime(selectedSlot.start_time)} - ${formatTime(selectedSlot.end_time)}` : 'เลือกเวลา'}
              </span>
            </span>
          </button>

          {openPanel === 'time' && (
            <div className={`absolute left-0 right-0 ${dropDir === 'up' ? 'bottom-full mb-2' : 'top-full mt-2'} z-40 max-h-[70svh] overflow-y-auto rounded-2xl border border-sand/20 bg-white p-3 shadow-xl md:left-4 md:right-4 md:max-h-80`}>
              {loadingSlots ? (
                <p className="py-6 text-center text-sm text-site-gray">กำลังโหลดเวลา...</p>
              ) : slotsFailed ? (
                <div role="alert" className="py-5 text-center text-sm">
                  โหลดเวลาว่างไม่สำเร็จ
                  <button type="button" className="block mx-auto mt-2 underline" onClick={() => setRetry(n => n + 1)}>ลองอีกครั้ง</button>
                </div>
              ) : slots.length === 0 ? (
                <p className="py-6 text-center text-sm text-site-gray">ไม่มีเวลาที่พอสำหรับบริการที่เลือก</p>
              ) : (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {slots.map(slot => {
                    const bookable = slot.available > 0
                    const isSelected = selectedSlot?.id === slot.id
                    return (
                      <button
                        type="button"
                        key={slot.id}
                        disabled={!bookable}
                        onClick={() => {
                          setSelectedSlot(slot)
                          setOpenPanel(null)
                        }}
                        className={`rounded-xl px-3 py-3 text-center text-sm font-semibold transition-colors
                          ${isSelected ? 'bg-sand text-white' : bookable ? 'bg-cream text-site-dark hover:bg-sand/10' : 'bg-stone-100 text-stone-300 cursor-not-allowed'}`}
                      >
                        {formatTime(slot.start_time)}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center pt-3 md:pt-0 md:pl-6">
          <BookingLink
            data-book-cta
            href={bookingHref}
            aria-disabled={!selectedSlot}
            tabIndex={selectedSlot ? 0 : -1}
            className="inline-flex min-h-14 w-full items-center justify-center gap-6 bg-[#762d43] px-8 text-sm font-medium text-white hover:bg-[#602136] aria-disabled:pointer-events-none aria-disabled:bg-[#80676e]"
          >
            จองคิว <ArrowUpRight size={18} aria-hidden="true" />
          </BookingLink>
        </div>
      </div>
    </div>
  )
}
