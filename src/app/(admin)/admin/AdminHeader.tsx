'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, CalendarOff, LayoutDashboard, LogOut, Scissors, Globe2, Gift } from 'lucide-react'
import { HeaderBrand } from '@/components/site/Brand'

const links = [
  { href: '/admin', label: 'ภาพรวม', icon: LayoutDashboard },
  { href: '/admin/bookings', label: 'การจอง', icon: CalendarDays },
  { href: '/admin/closures', label: 'วันหยุด', icon: CalendarOff },
  { href: '/admin/services', label: 'บริการ', icon: Scissors },
  { href: '/admin/promotions', label: 'โปรโมชั่น', icon: Gift },
  { href: '/admin/seo', label: 'SEO', icon: Globe2 },
]

export default function AdminHeader() {
  const path = usePathname()
  return (
    <header className="sticky top-0 z-20 border-b border-[#e9dedc] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-4 px-4 md:px-8">
        <Link href="/" className="flex items-center gap-3 py-3">
          <HeaderBrand />
          <span className="border-l border-[#dfcecf] pl-3 font-sans text-[10px] tracking-[.16em] text-[#784256] max-[370px]:hidden md:hidden lg:block">ADMIN</span>
        </Link>
        <nav aria-label="เมนูผู้ดูแล" className="order-last flex w-full justify-between gap-2 overflow-x-auto whitespace-nowrap lg:order-none lg:w-auto lg:self-stretch lg:gap-6">
          {links.map(({href, label, icon: Icon}) => (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
              className="flex items-center gap-1.5 border-b-2 border-transparent py-3 text-sm text-[#705f64] hover:text-[#762d43] aria-[current=page]:border-[#762d43] aria-[current=page]:font-medium aria-[current=page]:text-[#762d43]">
              <Icon size={16} className="max-[440px]:hidden" />{label}
            </Link>
          ))}
        </nav>
        <form action="/api/auth/signout" method="POST">
          <button type="submit" className="flex items-center gap-2 py-3 text-xs text-[#705f64] hover:text-[#762d43]"><LogOut size={15} />ออกจากระบบ</button>
        </form>
      </div>
    </header>
  )
}
