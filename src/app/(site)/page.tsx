import type { MenuService } from '@/lib/webCatalog'
import { thaiDay, type Promotion } from '@/lib/promotions'
import { defaultShareImage, shareImage } from '@/lib/shareImage'
import { createClient } from '@/lib/supabase/server'
import type { Metadata } from 'next'
import { EditorialHome } from '@/components/site/EditorialHome'
import { FAQS, SHOP } from '@/components/site/data'

const FALLBACK_TITLE = 'Nail Time & Spa ネイルタイム — ร้านทำเล็บเจล ดอนหัวฬอ ชลบุรี'
const FALLBACK_DESC = 'ร้านทำเล็บเจล เพ้นท์เล็บ ต่อเล็บ สปามือเท้า สไตล์ญี่ปุ่น-เกาหลี ตรงข้ามเทศบาลดอนหัวฬอ ใกล้อมตะซิตี้ ชลบุรี จองคิวออนไลน์ได้ทุกวัน 09:00–19:00 น.'

export async function generateMetadata(): Promise<Metadata> {
  try {
    const supabase = await createClient()
    const { data } = await supabase
      .from('seo_settings').select('*').eq('page_key', 'home').single()
    const seo = data as { title: string; description: string; keywords: string; og_title: string; og_description: string; og_image: string } | null
    const title = seo?.title || FALLBACK_TITLE
    const description = seo?.description || FALLBACK_DESC
    const image = shareImage(seo?.og_image)
    return {
      title,
      description,
      keywords: seo?.keywords || 'ร้านทำเล็บ,ร้านทำเล็บดอนหัวฬอ,ร้านทำเล็บชลบุรี,ร้านทำเล็บอมตะนคร,เล็บเจล,เพ้นท์เล็บ,ต่อเล็บเจล',
      alternates: {
        canonical: '/',
      },
      openGraph: {
        title: seo?.og_title || title,
        description: seo?.og_description || description,
        type: 'website',
        locale: 'th_TH',
        siteName: 'Nail Time & Spa',
        url: SHOP.url,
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
      title: FALLBACK_TITLE,
      description: FALLBACK_DESC,
      alternates: { canonical: '/' },
    }
  }
}

export default async function HomePage() {
  const supabase = await createClient()
  const today = thaiDay()
  const [{ data }, campaigns] = await Promise.all([supabase.from('services')
    .select('id, name, name_en, description, duration, price, is_bookable, web_featured, category:web_categories!inner(id,name,position)')
    .eq('is_active', true).eq('web_visible', true)
    .order('web_order').order('created_at').order('id'),
    supabase.from('website_promotions').select('*').eq('enabled', true)
      .lte('starts_on', today).gte('ends_on', today)
      .order('sort_order').order('created_at', { ascending: false }).order('id'),
  ])
  const services = (data ?? []) as MenuService[]
  const promotions = ((campaigns.data ?? []) as Promotion[]).filter(p =>
    p.destination !== 'service' || services.some(s => s.id === p.service_id && s.is_bookable))

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': ['NailSalon', 'LocalBusiness'],
        '@id': `${SHOP.url}/#nailsalon`,
        name: SHOP.name,
        alternateName: ['Nail Time & Spa', 'ネイルタイム', 'ร้านทำเล็บ Nail Time ดอนหัวฬอ'],
        description: FALLBACK_DESC,
        url: SHOP.url,
        image: `${SHOP.url}${defaultShareImage}`,
        telephone: SHOP.telephoneE164,
        priceRange: '฿฿',
        currenciesAccepted: 'THB',
        paymentAccepted: 'Cash, PromptPay',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'ตรงข้ามที่ทำการเทศบาลดอนหัวฬอ ตำบลดอนหัวฬอ',
          addressLocality: 'อำเภอเมืองชลบุรี',
          addressRegion: 'ชลบุรี',
          postalCode: '20000',
          addressCountry: 'TH',
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: SHOP.geo.latitude,
          longitude: SHOP.geo.longitude,
        },
        hasMap: SHOP.maps,
        areaServed: [
          { '@type': 'Place', name: 'ดอนหัวฬอ' },
          { '@type': 'Place', name: 'นิคมอุตสาหกรรมอมตะซิตี้ ชลบุรี' },
          { '@type': 'City', name: 'เมืองชลบุรี' },
          { '@type': 'AdministrativeArea', name: 'ชลบุรี' },
        ],
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          opens: '09:00',
          closes: '19:00',
        },
        sameAs: [SHOP.facebook, SHOP.instagram, SHOP.line, SHOP.maps],
        potentialAction: {
          '@type': 'ReserveAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${SHOP.url}/booking`,
            actionPlatform: [
              'http://schema.org/DesktopWebPlatform',
              'http://schema.org/MobileWebPlatform',
            ],
          },
          result: {
            '@type': 'Reservation',
            name: 'จองคิวทำเล็บ Nail Time & Spa',
          },
        },
        ...(services.length > 0
          ? {
              hasOfferCatalog: {
                '@type': 'OfferCatalog',
                name: 'บริการทำเล็บและสปา Nail Time & Spa',
                itemListElement: services.map((service) => ({
                  '@type': 'Offer',
                  ...(service.price
                    ? {
                        price: service.price,
                        priceCurrency: 'THB',
                      }
                    : {}),
                  itemOffered: {
                    '@type': 'Service',
                    name: service.name,
                    ...(service.description ? { description: service.description } : {}),
                  },
                })),
              },
            }
          : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${SHOP.url}/#website`,
        url: SHOP.url,
        name: SHOP.name,
        inLanguage: 'th-TH',
        publisher: { '@id': `${SHOP.url}/#nailsalon` },
      },
      {
        '@type': 'WebPage',
        '@id': `${SHOP.url}/#webpage`,
        url: SHOP.url,
        name: FALLBACK_TITLE,
        description: FALLBACK_DESC,
        inLanguage: 'th-TH',
        isPartOf: { '@id': `${SHOP.url}/#website` },
        about: { '@id': `${SHOP.url}/#nailsalon` },
        breadcrumb: { '@id': `${SHOP.url}/#breadcrumb` },
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${SHOP.url}/#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'หน้าแรก',
            item: SHOP.url,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        '@id': `${SHOP.url}/#faq`,
        mainEntity: FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
    ],
  }

  return <>
    <link rel="preload" as="image" href="/hero/ivory.webp" fetchPriority="high" />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    <EditorialHome services={services} promotions={promotions} />
  </>
}
