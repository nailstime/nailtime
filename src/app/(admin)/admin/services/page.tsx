import { createClient } from '@/lib/supabase/server'
import ServicesClient from './ServicesClient'

export default async function AdminServicesPage() {
  const supabase = await createClient()

  const { data: services, error: serviceError } = await supabase
    .from('services')
    .select('id,name,name_en,description,duration,price,is_active,is_bookable,web_visible,web_featured,web_category_id')
    .order('web_order')
    .order('created_at')
    .order('id')

  const { data: categories, error } = await supabase.from('web_categories')
    .select('id,name,position').order('position').order('id')
  if (serviceError || error) throw serviceError ?? error
  return <ServicesClient categories={categories ?? []} services={services ?? []} />
}
