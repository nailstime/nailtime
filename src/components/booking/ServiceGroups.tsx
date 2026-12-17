'use client'

import { useEffect, useState, type ReactNode } from 'react'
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
  const [search, setSearch] = useState('')
  const query = search.trim().toLowerCase()
  const groups = groupServices(services).map(group => ({
    ...group,
    items: group.items.filter(item =>
      [group.name, item.name, item.name_en].some(label => label?.toLowerCase().includes(query))),
  })).filter(group => group.items.length)
  if (!services.length) return null
  return (
    <div className="space-y-2">
      <input type="search" value={search} placeholder="ค้นหาบริการหรือหมวด" aria-label="ค้นหาบริการหรือหมวด"
        onChange={event => setSearch(event.target.value)}
        className="w-full rounded-lg border border-[#eadedb] bg-white px-3 py-2.5 text-base text-[#40232c] focus:outline-[#762d43]" />
      {!groups.length && <p role="status" className="px-3 py-4 text-sm">ไม่พบบริการ ลองค้นหาด้วยคำอื่น</p>}
      {groups.map((group, index) => {
        const count = group.items.filter(item => selected.includes(item.id)).length
        return <details key={group.id + (query ? '-search' : '')}
          open={!!query || index === 0 || count > 0} className="border-b border-[#eadedb]">
          <summary className="cursor-pointer py-3 px-2 text-sm font-semibold text-[#762d43]">
            <span className="float-right text-xs font-normal leading-5">{count ? 'เลือกแล้ว ' + count + ' / ' : ''}{group.items.length} รายการ</span>
            {group.name}
          </summary>
          {group.items.map(children)}
        </details>
      })}
    </div>
  )
}
