'use client'
import { useState } from 'react'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { SHOP } from './data'
import s from './treatments.module.css'

import { groupServices, type MenuService as Service } from '@/lib/webCatalog'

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
  const groups = groupServices(services)
  const featured = services.filter(item => item.web_featured)
  const [filter, setFilter] = useState(featured.length ? 'featured' : 'all')
  const shown = filter === 'featured' && featured.length ? featured
    : groups.find(group => group.id === filter)?.items ?? services
  const tabs = [
    ...(featured.length ? [{ id: 'featured', name: 'บริการแนะนำ' }] : []),
    ...groups, { id: 'all', name: 'ทั้งหมด' },
  ]

  if (services.length === 0) {
    return (
      <p className="py-8 text-[var(--nt-ink-2)]">
        กำลังอัปเดตเมนูบริการ สอบถามราคาได้ที่ <a className="underline" href="tel:0647451946">064 745 1946</a>
      </p>
    )
  }

  return (
    <div className={s.list}>
      <div className="flex flex-wrap gap-x-5 gap-y-1 mb-5 px-2" role="group" aria-label="หมวดบริการ">
        {tabs.map(tab => <button key={tab.id} type="button" aria-pressed={filter === tab.id}
          onClick={() => setFilter(tab.id)}
          className="py-2 text-sm border-b-2 border-transparent text-stone-600 aria-pressed:border-[#762d43] aria-pressed:text-[#762d43] aria-pressed:font-semibold">
          {tab.name}
        </button>)}
      </div>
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
              <span className={s.price}>{service.price ? '฿' + service.price.toLocaleString('th-TH') : '—'}</span>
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
        {filter !== 'all' && (
          <button type="button" aria-controls="treatments" onClick={() => setFilter('all')}>
            ดูบริการทั้งหมด ({services.length}) <ChevronDown size={16} />
          </button>
        )}
        <button type="button" onClick={openAll}>เลือกหลายบริการ <ArrowUpRight size={16} /></button>
      </div>
    </div>
  )
}
