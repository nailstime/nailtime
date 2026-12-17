import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('services')
    .select('id, name, name_en, duration, price, category:web_categories!inner(id,name,position)')
    .eq('is_active', true)
    .eq('web_visible', true)
    .eq('is_bookable', true)
    .order('web_order').order('created_at').order('id')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data ?? [])
}
