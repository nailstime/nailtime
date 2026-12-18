'use client'

import { useEffect, useId, useState, type ReactNode } from 'react'
import { groupServices, type WebService } from '@/lib/webCatalog'

export function useWebServices() {
  const [services, setServices] = useState<WebService[]>([])
  const [message, setMessage] = useState('กำลังโหลดบริการ…')
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/services', { signal: controller.signal })
      .then(response => response.json())
      .then(data => {
        if (!Array.isArray(data)) throw new Error()
        setServices(data)
        setMessage(data.length ? '' : 'ยังไม่มีบริการที่เปิดให้จองออนไลน์')
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage('โหลดบริการไม่ได้ กรุณารีเฟรชหน้าเว็บ')
      })
    return () => controller.abort()
  }, [])
  return { services, message }
}

export function ServiceGroups({ services, selected = [], children }: {
  services: WebService[]
  selected?: string[]
  children: (item: WebService) => ReactNode
}) {
    const [category, setCategory] = useState('all')
  const id = useId()
  const groups = groupServices(services)
  if (!groups.length) return null
  if (groups.length === 1) return <div>{groups[0].items.map(children)}</div>

  const tabs = [{ id: 'all', name: 'ทั้งหมด', items: groups.flatMap(group => group.items) }, ...groups]
  const active = tabs.find(tab => tab.id === category) ?? tabs[0]

  return (
    <div>
      <div role="tablist" aria-label="หมวดบริการ"
        className="flex flex-wrap gap-x-3 sm:gap-x-5 border-b border-[#eadedb]">
        {tabs.map((tab, index) => {
          const count = tab.id === 'all' ? 0 : tab.items.filter(item => selected.includes(item.id)).length
          return (
            <button key={tab.id} type="button" role="tab" id={id + tab.id}
              aria-selected={active === tab} aria-controls={id + 'panel'}
              tabIndex={active === tab ? 0 : -1}
              onClick={() => setCategory(tab.id)}
              onKeyDown={event => {
                const next = {
                  ArrowLeft: (index + tabs.length - 1) % tabs.length,
                  ArrowRight: (index + 1) % tabs.length,
                  Home: 0,
                  End: tabs.length - 1,
                }[event.key]
                if (next === undefined) return
                event.preventDefault()
                setCategory(tabs[next].id)
                document.getElementById(id + tabs[next].id)?.focus()
              }}
              className="relative min-h-11 max-w-full break-words border-b-2 border-transparent px-1 text-sm font-medium text-stone-600 hover:text-[#762d43] aria-selected:border-[#762d43] aria-selected:text-[#762d43]">
              {tab.name}
              {count > 0 && <span className="absolute top-1.5 right-0 size-1.5 rounded-full bg-[#762d43]">
                <span className="sr-only">เลือกแล้ว {count} รายการ</span>
              </span>}
            </button>
          )
        })}
      </div>
      <div role="tabpanel" id={id + 'panel'} aria-labelledby={id + active.id}>
        {active.items.map(children)}
      </div>
    </div>
  )
}
