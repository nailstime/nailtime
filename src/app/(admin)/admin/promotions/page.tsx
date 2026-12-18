'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { ChevronUp, ChevronDown } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { thaiDay, validLink, type Promotion } from '@/lib/promotions'
import { PromoDialog } from '@/components/site/Promotions'
import type { WebService } from '@/lib/webCatalog'
import type { Database } from '@/types/database'

type CampaignDB = { public: {
  Tables: Pick<Database['public']['Tables'], 'website_promotions'>
  Views: Record<string, never>
  Functions: Pick<Database['public']['Functions'], 'move_promotion'>
} }

const placements = { popup: 'ป๊อปอัปพร้อมปุ่มลอย', floating: 'ปุ่มลอยอย่างเดียว', banner: 'แบนเนอร์ใต้ภาพเปิดเว็บ' }
const destinations = { booking: 'หน้าจองคิว', service: 'จองบริการที่ระบุ', line: 'LINE ร้าน', url: 'ลิงก์อื่น' }
const button = 'rounded-full border border-[#e6d3cf] px-4 py-2 text-sm hover:bg-[#faf4ef]'
const primary = 'rounded-full bg-[#762d43] px-5 py-2 text-sm text-white'
const extensions: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
function blank(): Promotion {
  return { id: crypto.randomUUID(), created_at: '', headline: '', description: '', desktop: '', mobile: null,
    placement: 'popup', destination: 'booking', label: 'จองคิว', link: null, service_id: null,
    starts_on: thaiDay(), ends_on: thaiDay(), enabled: false }
}

function ImageInput({ title, value, change }: { title: string; value: string | null; change: (path: string) => void }) {
  useEffect(() => () => { if (value?.startsWith('blob:')) URL.revokeObjectURL(value) }, [value])
  return <div>
    <label>{title} {value && <span className="text-green-700">· มีรูปแล้ว</span>}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const file = e.target.files?.[0]
        if (!file) return
        if (!extensions[file.type] || file.size > 5242880) {
          e.target.value = ''
          return alert('ใช้รูป JPG, PNG หรือ WebP ไม่เกิน 5 MB')
        }
        change(URL.createObjectURL(file))
      }} />
    </label>
    {value && <button type="button" className="text-xs underline" onClick={() => change('')}>เอารูปออก</button>}
  </div>
}

async function upload(path: string) {
  if (!path.startsWith('blob:')) return path
  const blob = await (await fetch(path)).blob()
  const name = crypto.randomUUID() + '.' + extensions[blob.type]
  const { error } = await createClient().storage.from('website-promotions').upload(name, blob)
  if (error) throw error
  return name
}

export default function PromotionsPage() {
  const [rows, setRows] = useState<Promotion[]>([])
  const [services, setServices] = useState<WebService[]>([])
  const [draft, setDraft] = useState<Promotion | null>(null)
  const [preview, setPreview] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)
  useEffect(() => {
    Promise.all([
      createClient<CampaignDB>().from('website_promotions').select('*')
        .order('sort_order').order('created_at', { ascending: false }).order('id'),
      fetch('/api/services').then(res => res.ok ? res.json() : Promise.reject()),
    ]).then(([result, services]) => {
      if (result.error) throw result.error
      setRows(result.data)
      setServices(services)
    }).catch(() => setError('โหลดโปรโมชั่นหรือบริการไม่ได้ กรุณารีเฟรชหน้า')).finally(() => setBusy(false))
  }, [])
  function edit(item: Promotion | null) {
    setError('')
    setDraft(item)
  }
  function update(patch: Partial<Promotion>) {
    if (draft) setDraft({ ...draft, ...patch })
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft || busy) return
    if (!draft.desktop || !draft.headline.trim() || !draft.label.trim()) return setError('ใส่รูปหลัก หัวข้อ และข้อความบนปุ่ม')
    if (draft.destination === 'url' && !validLink(draft.link)) return setError('ใช้ลิงก์ https:// ที่ถูกต้อง')
    if (draft.destination === 'service' && !services.some(s => s.id === draft.service_id)) return setError('เลือกบริการที่เปิดรับจองอยู่')
    setError('')
    if ((e.nativeEvent as SubmitEvent).submitter?.id === 'preview') return setPreview(true)
    setBusy(true)
    try {
      const { created_at, ...data } = draft
      // Only the move RPC should change ordering, even when an older draft is saved.
      Reflect.deleteProperty(data, 'sort_order')
      data.desktop = await upload(data.desktop)
      data.mobile = data.mobile ? await upload(data.mobile) : null
      if (data.destination !== 'service') data.service_id = null
      if (data.destination !== 'url') data.link = null
      const table = createClient<CampaignDB>().from('website_promotions')
      const { data: row, error } = await (created_at ? table.update(data).eq('id', data.id) : table.insert(data)).select().single()
      if (error) throw error
      setRows(created_at ? rows.map(r => r.id === data.id ? row : r) : [row, ...rows])
      edit(null)
    } catch { setError('บันทึกไม่ได้ กรุณาตรวจสอบรูปภาพและสิทธิ์ผู้ดูแล แล้วลองอีกครั้ง') }
    finally { setBusy(false) }
  }
  async function move(index: number, direction: -1 | 1) {
    if (busy || !rows[index + direction]) return
    setBusy(true)
    setError('')
    try {
      const { data, error } = await createClient<CampaignDB>().rpc('move_promotion', {
        expected_ids: rows.map(row => row.id), source_index: index, direction,
      })
      if (error) throw error
      if (!data) return setError('รายการเปลี่ยนไปแล้ว กรุณารีเฟรชก่อนจัดลำดับอีกครั้ง')
      const next = [...rows]
      next.splice(index, 1)
      next.splice(index + direction, 0, rows[index])
      setRows(next)
    } catch { setError('บันทึกลำดับไม่ได้ กรุณาลองอีกครั้ง') }
    finally { setBusy(false) }
  }
  async function remove(item: Promotion) {
    if (!confirm('ลบโปรโมชั่น “' + item.headline + '” หรือไม่?')) return
    setBusy(true)
    setError('')
    try {
      const { error } = await createClient().from('website_promotions').delete().eq('id', item.id).select('id').single()
      if (error) throw error
      setRows(rows.filter(row => row.id !== item.id))
    } catch { setError('ลบโปรโมชั่นไม่ได้ กรุณาลองอีกครั้ง') }
    finally { setBusy(false) }
  }
  return <div className="mx-auto max-w-4xl space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{draft ? draft.created_at ? 'แก้ไขโปรโมชั่น' : 'เพิ่มโปรโมชั่น' : 'โปรโมชั่นหน้าเว็บ'}</h1>
      {!draft && <button className={primary} disabled={busy} onClick={() => edit(blank())}>+ เพิ่มโปรโมชั่น</button>}
    </header>
    <p className="text-sm">ป๊อปอัปเปิดอัตโนมัติวันละครั้ง ลูกค้ากดปุ่มลอยเพื่อดูซ้ำได้ · การตั้งค่านี้ไม่มีผลต่อราคาใน POS</p>
    {!draft && rows.length > 1 && <p className="text-sm">กดลูกศรเพื่อจัดลำดับ ระบบบันทึกทันทีและแสดงโปรที่อยู่บนสุดก่อนในแต่ละรูปแบบ</p>}
    {!draft && rows.some(p => p.enabled && p.placement === 'popup' && p.starts_on <= thaiDay() && p.ends_on >= thaiDay()) &&
      <a href="/?previewPromo=1" target="_blank" rel="noopener noreferrer" className="inline-block text-sm text-[#762d43] underline">ทดสอบป๊อปอัปหน้าแรกอีกครั้ง ↗</a>}
    {draft ? <form onSubmit={save} className="rounded-2xl border border-[#efe5df] bg-white p-5 text-sm">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 [&_input:not([type=checkbox]),&_select,&_textarea]:mt-1 [&_input:not([type=checkbox]),&_select,&_textarea]:w-full [&_input:not([type=checkbox]),&_select,&_textarea]:rounded-lg [&_input:not([type=checkbox]),&_select,&_textarea]:border [&_input:not([type=checkbox]),&_select,&_textarea]:border-[#eadbd4] [&_input:not([type=checkbox]),&_select,&_textarea]:p-2">
        <label>หัวข้อโปรโมชั่น<input required maxLength={90} placeholder="Christmas Collection" value={draft.headline} onChange={e => update({ headline:e.target.value })}/></label>
        <label>รูปแบบ<select value={draft.placement} onChange={e => update({ placement:e.target.value as Promotion['placement'] })}>{Object.entries(placements).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="sm:col-span-2">รายละเอียดและเงื่อนไข<textarea rows={3} maxLength={400} value={draft.description} onChange={e => update({ description:e.target.value })}/></label>
        <ImageInput title="รูปหลัก *" value={draft.desktop} change={desktop => update({ desktop })}/>
        <ImageInput title="รูปมือถือ (ถ้าไม่มีจะใช้รูปหลัก)" value={draft.mobile} change={mobile => update({ mobile:mobile || null })}/>
        <p className="text-xs sm:col-span-2">JPG, PNG หรือ WebP ไม่เกิน 5 MB วางจุดเด่นไว้กลางรูป รูปจะถูกครอปตามหน้าจอและเข้าถึงได้ผ่านลิงก์สาธารณะหลังบันทึก</p>
        <label>เริ่มแสดง (เวลาไทย)<input type="date" required value={draft.starts_on} onChange={e => update({ starts_on:e.target.value, ends_on:e.target.value > draft.ends_on ? e.target.value : draft.ends_on })}/></label>
        <label>แสดงถึงสิ้นวัน (เวลาไทย)<input type="date" required min={draft.starts_on} value={draft.ends_on} onChange={e => update({ ends_on:e.target.value })}/></label>
        <label>ข้อความบนปุ่ม<input required maxLength={40} value={draft.label} onChange={e => update({ label:e.target.value })}/></label>
        <label>เมื่อกดปุ่ม<select value={draft.destination} onChange={e => update({ destination:e.target.value as Promotion['destination'] })}>{Object.entries(destinations).map(([k,v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        {draft.destination === 'url' && <label className="sm:col-span-2">ลิงก์ HTTPS<input required type="url" value={draft.link ?? ''} onChange={e => update({ link:e.target.value })}/></label>}
        {draft.destination === 'service' && <label className="sm:col-span-2">บริการ<select required value={draft.service_id ?? ''} onChange={e => update({ service_id:e.target.value })}><option value="">เลือกบริการ</option>{services.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>}
        <label className="sm:col-span-2"><input type="checkbox" checked={draft.enabled} onChange={e => update({ enabled:e.target.checked })}/> เผยแพร่ตามวันที่กำหนด</label>
        {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button className={primary}>{busy ? 'กำลังบันทึก…' : draft.enabled ? 'บันทึกและเผยแพร่ตามกำหนด' : 'บันทึกแบบร่าง'}</button>
          <button className={button} id="preview">ดูตัวอย่าง</button>
          <button type="button" className={button} onClick={() => edit(null)}>ยกเลิก</button>
        </div>
      </fieldset>
      {preview && <PromoDialog items={[draft]} start={0} preview dismiss={() => setPreview(false)} />}
    </form> : <>
      {error && <p role="alert">{error}</p>}
      {busy && <p>กำลังโหลด…</p>}
      {!busy && !rows.length && !error && <p className="rounded-2xl bg-white p-10 text-center">ยังไม่มีโปรโมชั่น หน้าเว็บจะแสดงตามปกติ</p>}
      {rows.map((p, i) => <article key={p.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4">
        {rows.length > 1 && <div className="flex max-sm:flex-col">
          <button aria-label={'เลื่อนขึ้น ' + p.headline} className="grid size-10 place-items-center rounded-full hover:bg-rose-50 disabled:opacity-25" disabled={busy || i === 0} onClick={() => move(i,-1)}><ChevronUp size={20} /></button>
          <button aria-label={'เลื่อนลง ' + p.headline} className="grid size-10 place-items-center rounded-full hover:bg-rose-50 disabled:opacity-25" disabled={busy || i === rows.length - 1} onClick={() => move(i,1)}><ChevronDown size={20} /></button>
        </div>}
        <div className="min-w-0 flex-1 break-words"><h2 className="font-semibold">{p.headline}</h2>
          <p className="text-sm">{placements[p.placement]} · {p.starts_on} – {p.ends_on}</p>
          <small className="text-[#762d43]">{!p.enabled ? 'แบบร่าง' : p.ends_on < thaiDay() ? 'สิ้นสุดแล้ว' :
            p.destination === 'service' && !services.some(s => s.id === p.service_id) ? 'ซ่อนอยู่ · บริการปิดรับจอง' :
            p.starts_on > thaiDay() ? 'ตั้งเวลาแล้ว' : 'กำลังแสดง'}</small></div>
        <div className="flex gap-2 max-sm:w-full max-sm:justify-end">
          <button className={button} disabled={busy} onClick={() => edit(p)}>แก้ไข</button>
          <button className={button} disabled={busy} onClick={() => remove(p)}>ลบ</button>
        </div>
      </article>)}
    </>}
  </div>
}
