export type WebCategory = { id: string; name: string; position: number }
export type WebService = {
  id: string
  name: string
  name_en: string | null
  duration: number
  price: number | null
  category: WebCategory
}
export type MenuService = WebService & {
  description: string | null
  is_bookable: boolean
  web_featured: boolean
}

export function groupServices<T extends WebService>(services: T[]) {
  const groups = new Map<string, WebCategory & { items: T[] }>()
  for (const service of services) {
    const category = service.category
    if (!category) continue
    if (!groups.has(category.id)) groups.set(category.id, { ...category, items: [] })
    groups.get(category.id)!.items.push(service)
  }
  return Array.from(groups.values()).sort((a,b) => a.position - b.position)
}
