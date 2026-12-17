'use client'
import { useEffect, useOptimistic, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, Edit2, Eye, EyeOff, Plus, Trash2, X } from 'lucide-react'

import WebCategories from './WebCategories'
import type { WebCategory } from '@/lib/webCatalog'

type WebSettings = {
  web_category_id: string | null
  web_visible: boolean
  web_featured: boolean
}

type Service = WebSettings & {
  id: string
  name: string
  name_en: string | null
  description: string | null
  duration: number
  price: number | null
  is_active: boolean
  is_bookable: boolean
}

type ServiceForm = WebSettings & {
  name: string
  name_en: string
  description: string
  duration: string
  price: string
  is_active: boolean
}

const emptyForm: ServiceForm = {
  name: '',
  name_en: '',
  description: '',
  duration: '30',
  price: '',
  is_active: true,
  web_category_id: null,
  web_visible: false,
  web_featured: false,
}

function serviceToForm(service: Service): ServiceForm {
  return {
    name: service.name,
    name_en: service.name_en ?? '',
    description: service.description ?? '',
    duration: String(service.duration),
    price: service.price === null ? '' : String(service.price),
    is_active: service.is_active,
    web_category_id: service.web_category_id,
    web_visible: service.web_visible,
    web_featured: service.web_featured,
  }
}

function slotCount(duration: number) {
  return Math.ceil(duration / 15)
}

export default function ServicesClient({ services, categories }: { services: Service[]; categories: WebCategory[] }) {
  const [filter, setFilter] = useState('all')
  const groups = [...categories, { id: null, name: 'รอจัดหมวด' }]
  const selectedGroup = groups.find(group => (group.id ?? 'pending') === filter)
  const router = useRouter()
  const [editing, setEditing] = useState<Service | null>(null)
  const [showForm, setShowForm] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    if (!showForm) return
    const modal = dialog.current!
    const previous = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    modal.showModal()
    modal.querySelector('input')?.focus({ preventScroll: true })
    return () => {
      document.documentElement.style.overflow = previous
      modal.close()
    }
  }, [showForm])
  const [form, setForm] = useState<ServiceForm>(emptyForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [moving, startMove] = useTransition()
  const [rows, setRows] = useOptimistic(services)
  const [notice, setNotice] = useState('')

  const visibleRows = (selectedGroup ? [selectedGroup] : groups).flatMap(group =>
    rows.filter(row => row.web_category_id === group.id))

  function toggleVisibility(service: Service) {
    if (!service.web_category_id) {
      startEdit(service)
      return
    }
    startMove(async () => {
      setRows(services.map(row => row.id === service.id ? { ...row, web_visible: !row.web_visible } : row))
      try {
        const res = await fetch('/api/admin/services', {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: service.id, visibilityOnly: true, web_visible: !service.web_visible }),
        })
        if (!res.ok) throw new Error()
        setNotice(service.name + (service.web_visible ? ' · ซ่อนจากเว็บไซต์แล้ว' : ' · แสดงบนเว็บไซต์แล้ว'))
      } catch { setNotice('บันทึกการแสดงผลไม่สำเร็จ กรุณาลองอีกครั้ง') }
      startMove(() => router.refresh())
    })
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    const group_id = visibleRows[index].web_category_id
    if (moving || visibleRows[target]?.web_category_id !== group_id) return
    const group = visibleRows.filter(s => s.web_category_id === group_id)
    const next = [...visibleRows]
    next[index] = visibleRows[target]
    next[target] = visibleRows[index]
    setNotice('')
    startMove(async () => {
      setRows(next)
      try {
        const res = await fetch('/api/admin/services', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: group.map(s => s.id), index: group.indexOf(visibleRows[index]), group_id, direction }),
        })
        if (!res.ok) {
          const data = await res.json()
          throw new Error(data.error || 'บันทึกลำดับไม่สำเร็จ')
        }
        setNotice('บันทึกแล้ว · ' + visibleRows[index].name + ' · จัดลำดับในหมวดแล้ว')
      } catch (err) {
        setNotice(err instanceof Error ? err.message : 'บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง')
      } finally {
        startMove(() => router.refresh())
      }
    })
  }

  function startCreate() {
    setEditing(null)
    setForm(emptyForm)
    setShowForm(true)
    setError('')
  }

  function startEdit(service: Service) {
    setEditing(service)
    setForm(serviceToForm(service))
    setShowForm(true)
    setError('')
  }

  async function saveService() {
    setLoading(true)
    setError('')

    const payload = {
      id: editing?.id,
      name: form.name,
      name_en: form.name_en,
      description: form.description,
      duration: Number(form.duration),
      price: Number(form.price),
      is_active: form.is_active,
      web_category_id: form.web_category_id,
      web_visible: form.web_visible,
      web_featured: form.web_featured,
    }

    try {
      const res = await fetch('/api/admin/services', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const data = await res.json()
        setError(data.error ?? 'บันทึกบริการไม่สำเร็จ')
        return
      }
      dialog.current?.close()
      router.refresh()
    } catch {
      setError('บันทึกไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง')
    } finally {
      setLoading(false)
    }
  }

  async function deleteService(service: Service) {
    if (!confirm(`ปิดบริการ "${service.name}"? พนักงานจะจองไม่ได้ด้วย หากต้องการซ่อนเฉพาะเว็บให้ใช้ปุ่มรูปตา`)) return

    const res = await fetch('/api/admin/services', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: service.id }),
    })

    if (!res.ok) {
      const data = await res.json()
      alert(data.error ?? 'ปิดบริการไม่สำเร็จ')
      return
    }

    router.refresh()
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-site-dark">บริการ</h1>
          <p className="text-sm text-site-gray mt-1">ตั้งค่าราคาและเวลาที่ใช้ ระบบจะคิด slot ละ 15 นาที</p>
        </div>
        <button
          onClick={startCreate}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-sand text-white text-xs font-medium tracking-widest uppercase px-5 py-2.5 hover:bg-sand-dark transition-colors"
        >
          <Plus size={15} />
          เพิ่มบริการ
        </button>
      </div>

      <WebCategories categories={categories} />
      <div className="flex flex-wrap gap-2 mb-4">
        {[{ id: 'all', name: 'ทั้งหมด' }, ...groups].map(group => {
          const id = group.id ?? 'pending'
          return <button key={id} type="button" aria-pressed={(selectedGroup ? filter : 'all') === id}
            onClick={() => setFilter(id)}
            className="px-3 py-2 rounded-full border border-sand/30 text-sm bg-white aria-pressed:bg-[#762d43] aria-pressed:text-white">
            {group.name} ({id === 'all' ? services.length : services.filter(s => s.web_category_id === group.id).length})
          </button>
        })}
      </div>
      <dialog ref={dialog} aria-labelledby="service-title"
        onClose={() => setShowForm(false)}
        onCancel={event => { if (loading) event.preventDefault() }}
        className="fixed inset-0 m-auto w-[min(42rem,92vw)] max-h-[90dvh] rounded-2xl bg-white text-[#40232c] shadow-xl backdrop:bg-[#29171e]/40 backdrop:backdrop-blur-sm">
        {showForm && <form className="flex max-h-[90dvh] flex-col"
          onSubmit={event => { event.preventDefault(); if (!loading) void saveService() }}>
          <div className="flex items-center justify-between border-b border-sand/25 px-5 py-3 sm:px-7">
            <h2 id="service-title" className="text-xl font-semibold">{editing ? 'แก้ไขบริการ' : 'เพิ่มบริการ'}</h2>
            <button type="button" aria-label="ปิดหน้าต่าง" disabled={loading} onClick={() => dialog.current?.close()}
              className="grid size-10 place-items-center rounded-full hover:bg-sand/10"><X size={20} /></button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto overscroll-contain p-5 sm:p-7">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="service-name" className="text-xs font-semibold text-site-gray uppercase tracking-wide">ชื่อบริการ *</label>
              <input
                id="service-name" required
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                className="border border-sand/30 rounded-lg px-3 py-2 text-base sm:text-sm outline-none focus:border-sand"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="service-name_en" className="text-xs font-semibold text-site-gray uppercase tracking-wide">ชื่ออังกฤษ</label>
              <input
                id="service-name_en" value={form.name_en}
                onChange={e => setForm(f => ({ ...f, name_en: e.target.value }))}
                className="border border-sand/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-sand"
              />
            </div>
            <div className="sm:col-span-2 flex flex-col gap-1.5">
              <label htmlFor="service-description" className="text-xs font-semibold text-site-gray uppercase tracking-wide">รายละเอียด</label>
              <textarea
                id="service-description" value={form.description}
                rows={2}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                className="border border-sand/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-sand resize-none"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="service-duration" className="text-xs font-semibold text-site-gray uppercase tracking-wide">เวลา (นาที)</label>
              <input
                type="number"
                id="service-duration" min="15" required
                step="15"
                value={form.duration}
                onChange={e => setForm(f => ({ ...f, duration: e.target.value }))}
                className="border border-sand/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-sand"
              />
              <span className="text-[11px] text-site-gray">เช่น 30 นาที = {slotCount(Number(form.duration || 0)) || 0} slot</span>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="service-price" className="text-xs font-semibold text-site-gray uppercase tracking-wide">ราคา</label>
              <input
                type="number"
                min="0" step="any"
                id="service-price" value={form.price}
                placeholder="—"
                onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                className="border border-sand/30 rounded-lg px-3 py-2 text-sm outline-none focus:border-sand"
              />
              <span className="text-[11px] text-site-gray">ใส่ 0 หรือเว้นว่างเพื่อแสดงราคาเป็น —</span>
            </div>
            <label className="flex items-center gap-2 text-sm text-site-dark">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))}
                className="h-4 w-4 accent-sand"
              />
              เปิดใช้งานบริการ (รวมการจองโดยพนักงาน)
            </label>
            <fieldset className="sm:col-span-2 grid gap-3 border-t border-sand/30 text-sm pt-3">
              <h3 className="font-semibold">การแสดงผลบนเว็บไซต์</h3>
              <label className="flex flex-col gap-2">หมวดหมู่เว็บไซต์
                <select className="rounded-lg border border-sand/40 p-2" value={form.web_category_id ?? ''}
                  onChange={e => setForm({ ...form, web_category_id: e.target.value || null,
                    web_visible: !!e.target.value && form.web_visible })}>
                  <option value="">รอจัดหมวด</option>
                  {categories.map(group => <option key={group.id} value={group.id}>{group.name}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-4 accent-[#762d43]" checked={form.web_visible}
                  disabled={!form.web_category_id} onChange={e => setForm({ ...form, web_visible: e.target.checked })}/>
                แสดงบนเว็บไซต์และ LINE { !form.web_category_id && '(เลือกหมวดก่อน)' }
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" className="size-4 accent-[#762d43]" checked={form.web_featured}
                  onChange={e => setForm({ ...form, web_featured: e.target.checked })}/>
                บริการแนะนำบนหน้าแรก
              </label>
              <p className="text-xs text-site-gray">{!form.is_active ? 'ปิดใช้งานทุกช่องทาง รวมถึงการจองโดยพนักงาน'
                : !form.web_visible ? 'ซ่อนจากลูกค้า พนักงานยังจองแทนได้'
                : editing && !editing.is_bookable ? 'แสดงในเมนูให้สอบถามทาง LINE พนักงานยังจองแทนได้'
                : 'สิทธิ์จองออนไลน์กำหนดจาก POS'}</p>
            </fieldset>
          </div>

          {error && <p role="alert" className="text-red-700 text-sm px-5 pb-3">{error}</p>}
          <div className="flex justify-end gap-3 border-t border-sand/25 px-5 py-4 sm:px-7">
            <button
              type="submit"
              disabled={loading}
              className="rounded-full bg-[#762d43] text-white text-sm font-medium px-8 py-2.5 hover:bg-[#572133] disabled:opacity-50"
            >
              {loading ? 'กำลังบันทึก...' : 'บันทึก'}
            </button>
            <button
              type="button" disabled={loading} onClick={() => dialog.current?.close()}
              className="order-first rounded-full border border-sand/40 text-sm font-medium px-6 py-2.5 hover:border-sand"
            >
              ยกเลิก
            </button>
          </div>
        </form>}
      </dialog>

      <p role="status" className="mb-3 text-sm text-[#762d43]">
        {moving ? 'กำลังบันทึก…' : notice || 'กดลูกศรขึ้นหรือลงเพื่อเรียงบริการในหมวดเว็บไซต์ ระบบจะบันทึกให้อัตโนมัติ'}
      </p>
      <div className="bg-white rounded-2xl shadow-sm border border-sand/20 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-cream/50">
              <tr>
                {['เรียง', 'บริการ', 'เวลา', 'ราคา', 'สถานะบริการ', 'เว็บไซต์', 'จองออนไลน์ (POS)', 'จัดการ'].map(header => (
                  <th key={header} className="text-left px-4 py-3 text-xs font-semibold text-site-gray uppercase tracking-wide whitespace-nowrap">{header}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((service, index) => (
                <tr key={service.id} className="border-t border-sand/10 hover:bg-cream/20 transition-colors">
                  <td className="w-px px-3 py-2">
                    <div className="flex gap-1">
                      {([-1, 1] as const).map(direction => {
                        const Icon = direction === -1 ? ChevronUp : ChevronDown
                        const label = direction === -1 ? 'เลื่อนขึ้น' : 'เลื่อนลง'
                        return <button key={direction} type="button" title={label}
                          aria-label={label + ' ' + service.name}
                          disabled={moving || loading || visibleRows[index + direction]?.web_category_id !== service.web_category_id}
                          onClick={() => move(index, direction)}
                          className="grid size-10 sm:size-9 place-items-center rounded-lg border border-[#762d43]/15 text-[#762d43] enabled:hover:bg-[#762d43]/10 disabled:opacity-25">
                          <Icon size={18} />
                        </button>
                      })}
                    </div>
                  </td>
                  <td className="min-w-44 px-4 py-3">
                    <p className="text-xs text-[#762d43]">{groups.find(group => group.id === service.web_category_id)?.name}{service.web_featured && ' · ★ แนะนำ'}</p>
                    <p className="font-semibold text-site-dark">{service.name}</p>
                    {service.name_en && <p className="text-xs text-site-gray">{service.name_en}</p>}
                    {service.description && <p className="text-xs text-site-gray mt-1 max-w-sm">{service.description}</p>}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <p className="font-medium">{service.duration} นาที</p>
                    <p className="text-xs text-site-gray">{slotCount(service.duration)} slot</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {service.price ? <span className="font-semibold text-sand">{service.price.toLocaleString()} บาท</span> : <span className="text-site-gray">—</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${service.is_active ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-500'}`}>
                      {service.is_active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
                    </span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <button type="button" disabled={moving || loading || !service.is_active}
                      onClick={() => toggleVisibility(service)}
                      aria-label={(!service.web_category_id ? 'จัดหมวด ' : service.web_visible ? 'ซ่อนจากเว็บไซต์ ' : 'แสดงบนเว็บไซต์ ') + service.name}
                      className="inline-flex gap-2 items-center rounded-lg px-2 py-2 text-xs text-[#762d43] hover:bg-sand/10 disabled:opacity-50">
                      {service.web_visible && service.is_active ? <Eye size={17}/> : <EyeOff size={17}/>}
                      {!service.is_active ? 'ปิดใช้งาน' : !service.web_category_id ? 'จัดหมวด' : service.web_visible ? 'แสดง' : 'ซ่อน'}
                    </button>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${service.is_active && service.is_bookable ? 'bg-green-100 text-green-600' : 'bg-stone-100 text-stone-500'}`}>
                      {service.is_active && service.is_bookable ? 'เปิดให้จอง' : 'ปิดรับจอง'}
                    </span>
                    <p className="mt-1 text-[11px] text-site-gray">{service.is_active && !service.web_visible ? 'ซ่อนจากลูกค้า' : 'ตั้งค่าจาก POS'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        onClick={() => startEdit(service)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-sand/10 text-sand hover:bg-sand/20 transition-colors"
                        aria-label="แก้ไขบริการ"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => deleteService(service)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors"
                        aria-label="ปิดบริการ"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
