import { NextResponse } from 'next/server'
import { requireAdmin } from '../auth'

async function changeCategory(request: Request) {
  const supabase = await requireAdmin()
  if (!supabase) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const body = await request.json().catch(() => null)
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (request.method !== 'DELETE' && (!name || name.length > 48 || ['ทั้งหมด','บริการแนะนำ','รอจัดหมวด'].includes(name))) {
    return NextResponse.json({ error: 'กรุณาใช้ชื่อหมวดอื่น ความยาวไม่เกิน 48 ตัวอักษร' }, { status: 400 })
  }
  if (request.method !== 'POST' && !body?.id) return NextResponse.json({ error: 'ไม่พบหมวด' }, { status: 400 })
  const table = supabase.from('web_categories')
  const query = request.method === 'POST' ? table.insert({ name } as never)
    : request.method === 'DELETE' ? table.delete().eq('id', body.id)
    : table.update({ name } as never).eq('id', body.id)
  const { error } = await query.select('id').single()
  if (error) return NextResponse.json({ error: error.code === '23503' ? 'กรุณาย้ายบริการออกจากหมวดก่อนลบ'
    : error.code === '23505' ? 'ชื่อหมวดนี้มีอยู่แล้ว' : 'บันทึกหมวดไม่สำเร็จ' }, { status: 409 })
  return NextResponse.json({ ok: true })
}

export { changeCategory as POST, changeCategory as PATCH, changeCategory as DELETE }
