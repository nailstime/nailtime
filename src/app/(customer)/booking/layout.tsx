import { shareImage } from '@/lib/shareImage'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { anuphan } from '@/components/site/fonts'
import styles from './booking.module.css'

export async function generateMetadata(): Promise<Metadata> {
  const fallbackTitle = 'จองคิวทำเล็บออนไลน์ — Nail Time & Spa ดอนหัวฬอ ชลบุรี'
  const fallbackDesc = 'เช็คคิวว่างและจองนัดทำเล็บเจล เพ้นท์เล็บ ต่อเล็บ สปามือเท้า ออนไลน์ได้ทันทีที่ Nail Time & Spa ดอนหัวฬอ ชลบุรี'
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('seo_settings')
      .select('title, description, keywords, og_title, og_description, og_image')
      .eq('page_key', 'booking')
      .single()
    const seo = data as {
      title: string | null
      description: string | null
      keywords: string | null
      og_title: string | null
      og_description: string | null
      og_image: string | null
    } | null
    const title = seo?.title || fallbackTitle
    const description = seo?.description || fallbackDesc
    const image = shareImage(seo?.og_image)
    return {
      title,
      description,
      keywords: seo?.keywords || 'จองคิวทำเล็บ,จองนัดทำเล็บ,ร้านทำเล็บดอนหัวฬอ,ร้านทำเล็บชลบุรี',
      alternates: { canonical: '/booking' },
      openGraph: {
        title: seo?.og_title || title,
        description: seo?.og_description || description,
        type: 'website',
        locale: 'th_TH',
        siteName: 'Nail Time & Spa',
        url: 'https://nailtimebytt.com/booking',
        images: [image],
      },
      twitter: {
        card: 'summary_large_image',
        title: seo?.og_title || title,
        description: seo?.og_description || description,
        images: [image],
      },
    }
  } catch {
    return {
      title: fallbackTitle,
      description: fallbackDesc,
      alternates: { canonical: '/booking' },
    }
  }
}

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <div className={[anuphan.variable, styles.theme].join(' ')}>{children}</div>
}
