'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import type { WebCategory } from '@/lib/webCatalog'

export default function WebCategories({ categories }: { categories: WebCategory[] }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')

  function save(method: string, body: object) {
    start(async () => {
      try {
        const res = await fetch('/api/admin/services' + (method === 'PUT' ? '' : '/categories'), {
          method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
        })
        if (!res.ok) return setMessage((await res.json()).error)
        if (method === 'POST') setName('')
        setMessage('บันทึกหมวดเว็บไซต์แล้ว')
        router.refresh()
      } catch { setMessage('เชื่อมต่อไม่สำเร็จ กรุณาลองอีกครั้ง') }
    })
  }

  return <details className="mb-4 rounded-xl bg-white border border-sand/30 px-4 text-sm">
    <summary className="cursor-pointer py-3 font-semibold text-[#762d43]">จัดการหมวดเว็บไซต์ ({categories.length})</summary>
    <fieldset disabled={pending} className="max-w-xl pb-4 space-y-2">
      {categories.map((category, index) => (
        <form key={category.id + category.name} className="flex gap-1 items-center"
          onSubmit={e => { e.preventDefault(); save('PATCH', { id: category.id, name: new FormData(e.currentTarget).get('name') }) }}>
          {[-1, 1].map(direction => <button key={direction} type="button" className="p-2 disabled:opacity-25"
            disabled={!categories[index + direction]} aria-label={(direction < 0 ? 'เลื่อนขึ้น ' : 'เลื่อนลง ') + category.name}
            onClick={() => save('PUT', { categories: true, ids: categories.map(c => c.id), index, direction })}>
            {direction < 0 ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
          </button>)}
          <input name="name" aria-label={'ชื่อหมวด ' + category.name} defaultValue={category.name} required maxLength={48}
            className="flex-1 min-w-0 p-2 border border-sand/30 rounded-lg" />
          <button className="p-2 text-[#762d43]">บันทึก</button>
          <button type="button" className="p-2 text-red-700" aria-label={'ลบหมวด ' + category.name}
            onClick={() => { if (confirm('ลบหมวด ' + category.name + ' ออกจากเว็บไซต์?')) save('DELETE', { id: category.id }) }}>
            <Trash2 size={16}/>
          </button>
        </form>
      ))}
      <form className="flex gap-2 pt-2" onSubmit={e => { e.preventDefault(); save('POST', { name }) }}>
        <input className="flex-1 min-w-0 border border-sand/30 rounded-lg px-3" value={name} required maxLength={48}
          onChange={e => setName(e.target.value)} placeholder="ชื่อหมวดใหม่" aria-label="ชื่อหมวดใหม่" />
        <button className="bg-[#762d43] text-white px-4 py-2 rounded-lg">เพิ่มหมวด</button>
      </form>
      <p role="status">{pending ? 'กำลังบันทึก…' : message}</p>
    </fieldset>
  </details>
}
