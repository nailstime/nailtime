'use client'
import { useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { SHOP } from './data'
import s from './treatments.module.css'

type Service = {
  id: string
  name: string
  description: string | null
  duration: number
  price: number | null
  is_bookable: boolean
}

// Same contract as the original ServicesSection: HomeBookingBar listens for these events.
function book(serviceId: string) {
  window.dispatchEvent(new CustomEvent('select-service', { detail: { id: serviceId } }))
  document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

function openAll() {
  window.dispatchEvent(new CustomEvent('open-services-panel'))
  document.getElementById('book')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
}

export function ServiceMenu({ services }: { services: Service[] }) {
  const [expanded, setExpanded] = useState(false)
  const LIMIT = 7
  const shown = expanded ? services : services.slice(0, LIMIT)

  if (services.length === 0) {
    return (
      <p className="py-8 text-[var(--nt-ink-2)]">
        กำลังอัปเดตเมนูบริการ สอบถามราคาได้ที่ <a className="underline" href="tel:0647451946">064 745 1946</a>
      </p>
    )
  }

  return (
    <div className={s.list}>
      <div className={s.columns}><span>บริการ</span><span>ระยะเวลา</span><span>ราคา</span></div>
      <ol id="treatments">
        {shown.map(service => {
          const details = (
            <>
              <span className={s.name}>
                {service.name}
                {!service.is_bookable && <small className={s.line}>สอบถามทาง LINE</small>}
                {service.description && <small>{service.description}</small>}
              </span>
              <span className={s.duration}>{service.duration} นาที</span>
              <span className={s.price}>{service.price !== null ? '฿' + service.price.toLocaleString('th-TH') : 'สอบถาม'}</span>
              <ArrowUpRight size={17} aria-hidden="true" />
            </>
          )
          return (
            <li key={service.id}>
              {service.is_bookable ? (
                <button type="button" className={s.row} onClick={() => book(service.id)}>
                  <span className="sr-only">จอง </span>{details}
                </button>
              ) : (
                <a href={SHOP.line} className={s.row} target="_blank" rel="noopener noreferrer">
                  {details}
                </a>
              )}
            </li>
          )
        })}
      </ol>
      <div className={s.actions}>
        {services.length > LIMIT && (
          <button type="button" aria-controls="treatments" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            {expanded ? 'ย่อเมนู' : 'ดูบริการทั้งหมด (' + services.length + ')'} <ChevronDown size={16} />
          </button>
        )}
        <button type="button" onClick={openAll}>เลือกหลายบริการ <ArrowUpRight size={16} /></button>
      </div>
    </div>
  )
}
