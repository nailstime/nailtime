import { requireAdmin } from './auth'
import { NextResponse } from 'next/server'
import type { Database } from '@/types/database'

type ServicePayload = Omit<Database['public']['Tables']['services']['Insert'], 'sort_order'>
type NormalizedServicePayload = { data: ServicePayload } | { error: string }

function normalizeServicePayload(body: Record<string, unknown>): NormalizedServicePayload {
  const name = String(body.name ?? '').trim()
  const name_en = String(body.name_en ?? '').trim() || null
  const description = String(body.description ?? '').trim() || null
  const duration = Number(body.duration)
  const priceValue = Number(body.price ?? 0)

  const web_category_id = typeof body.web_category_id === 'string' && body.web_category_id || null
  if (body.web_visible && !web_category_id) return { error: 'เลือกหมวดเว็บไซต์ก่อนเปิดแสดง' }
  if (!name) return { error: 'Service name is required' }
  if (!Number.isFinite(duration) || duration < 15) return { error: 'Duration must be at least 15 minutes' }
  if (duration % 15 !== 0) return { error: 'Duration must be divisible by 15 minutes' }
  if (!Number.isFinite(priceValue) || priceValue < 0) return { error: 'Price must be zero or more' }

  return {
    data: {
      name,
      web_category_id,
      web_visible: body.web_visible === true,
      web_featured: body.web_featured === true,
      name_en,
      description,
      duration,
      price: priceValue,
      is_active: Boolean(body.is_active ?? true),
    },
  }
}

export async function POST(request: Request) {
  const supabase = await requireAdmin()
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const payload = normalizeServicePayload(body)
  if ('error' in payload) return NextResponse.json({ error: payload.error }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase.from('services') as any
  const last = await db.select('sort_order').order('sort_order', { ascending: false, nullsFirst: false }).limit(1).maybeSingle()
  if (last.error) return NextResponse.json({ error: 'อ่านลำดับบริการไม่สำเร็จ' }, { status: 500 })
  const { data, error } = await db
    .insert({ ...payload.data, sort_order: (last.data?.sort_order ?? 0) + 1 })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

export async function PUT(request: Request) {
  const supabase = await requireAdmin()
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json().catch(() => null)
  const { ids, index, direction } = body ?? {}
  if (!Array.isArray(ids) || !ids.every(id => typeof id === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(id))
    || !Number.isInteger(index) || ![-1, 1].includes(direction) || !ids[index] || !ids[index + direction]) {
    return NextResponse.json({ error: 'ลำดับบริการไม่ถูกต้อง' }, { status: 400 })
  }
  // The project's partial table relationships prevent inference for rpc().
  const args: Database['public']['Functions']['move_web_item']['Args'] = {
    expected_ids: ids, source_position: index + 1, direction,
    categories: body.categories === true, group_id: body.group_id || null,
  }
  const { data, error } = await supabase.rpc('move_web_item', args as never)
  if (error) return NextResponse.json({ error: 'บันทึกลำดับไม่สำเร็จ กรุณาลองอีกครั้ง' }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'รายการมีการเปลี่ยนแปลง กรุณาเลื่อนอีกครั้ง' }, { status: 409 })
  return NextResponse.json({ ok: true })
}

export async function PATCH(request: Request) {
  const supabase = await requireAdmin()
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const id = String(body.id ?? '')
  if (!id) return NextResponse.json({ error: 'Service id is required' }, { status: 400 })

  if (!body.visibilityOnly && (typeof body.web_visible !== 'boolean' || typeof body.web_featured !== 'boolean' || typeof body.is_active !== 'boolean')) {
    return NextResponse.json({ error: 'โปรดรีเฟรชหน้าจอเพื่อโหลดการตั้งค่าเว็บล่าสุด' }, { status: 400 })
  }
  const payload = body.visibilityOnly === true && typeof body.web_visible === 'boolean'
    ? { data: { web_visible: body.web_visible } }
    : normalizeServicePayload(body)
  if ('error' in payload) return NextResponse.json({ error: payload.error }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase.from('services') as any
  const { data, error } = await db
    .update(payload.data)
    .eq('id', id)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(request: Request) {
  const supabase = await requireAdmin()
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await request.json()
  if (!id) return NextResponse.json({ error: 'Service id is required' }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase.from('services') as any
  const { error } = await db
    .update({ is_active: false })
    .eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
