import AdminHeader from './AdminHeader'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { RegisterSW } from '@/components/admin/RegisterSW'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: 'Nail Time Admin',
  manifest: '/manifest-admin.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'NailTime',
  },
}

export const viewport: Viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single() as { data: { role: string } | null; error: unknown }
  if (profile?.role !== 'admin') redirect('/')

  return (
    <div className="min-h-screen bg-[#faf7f5] text-[#40232c] [font-family:var(--font-thai-modern),sans-serif] font-light [&_button:enabled]:cursor-pointer [&_:focus-visible]:outline-2 [&_:focus-visible]:outline-[#762d43]">
      <RegisterSW />
      <AdminHeader />
      <main className="w-full px-4 py-6 md:px-8 md:py-9">{children}</main>
    </div>
  )
}
