import { defaultShareImage } from '@/lib/shareImage'
import type { Metadata, Viewport } from 'next'
import { Montserrat, Fraunces, Kanit, Noto_Serif_Thai } from 'next/font/google'
import Script from 'next/script'
import { ChatGPTPixel } from '@/components/ChatGPTPixel'
import './globals.css'

const FB_PIXEL_ID = process.env.NEXT_PUBLIC_FB_PIXEL_ID

const montserrat = Montserrat({
  subsets: ['latin'],
  variable: '--font-montserrat',
  display: 'swap',
})

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700', '900'],
})

const kanit = Kanit({
  subsets: ['thai', 'latin'],
  variable: '--font-thai-modern',
  display: 'swap',
  weight: ['300', '400', '500', '600', '700'],
})

const notoSerifThai = Noto_Serif_Thai({
  subsets: ['thai', 'latin'],
  variable: '--font-thai-soft',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
})

export const metadata: Metadata = {
  title: 'Nail Time & Spa ネイルタイム — ดอนหัวฬอ ชลบุรี',
  description: 'ร้านทำเล็บเจล เพ้นท์เล็บ ต่อเล็บ สปามือเท้า สไตล์ญี่ปุ่น-เกาหลี ตรงข้ามเทศบาลดอนหัวฬอ ใกล้อมตะซิตี้ ชลบุรี จองคิวออนไลน์ได้ทุกวัน 09:00–19:00 น.',
  keywords: 'ร้านทำเล็บ,ร้านทำเล็บดอนหัวฬอ,ร้านทำเล็บชลบุรี,ร้านทำเล็บอมตะนคร,เล็บเจล,เพ้นท์เล็บ,ต่อเล็บเจล,สปามือเท้า,nail salon chonburi',
  verification: {
    google: 'eLHJHsUt8feWNa30v3bYDIPgRPAqfepLHTQVRGB7PpI',
  },
  metadataBase: new URL('https://nailtimebytt.com'),
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Nail Time & Spa ネイルタイム — ดอนหัวฬอ ชลบุรี',
    description: 'ร้านทำเล็บเจล เพ้นท์เล็บ ต่อเล็บ สปามือเท้า สไตล์ญี่ปุ่น-เกาหลี ตรงข้ามเทศบาลดอนหัวฬอ ใกล้อมตะซิตี้ ชลบุรี',
    locale: 'th_TH',
    type: 'website',
    url: 'https://nailtimebytt.com',
    siteName: 'Nail Time & Spa',
    images: [
      {
        url: defaultShareImage,
        width: 1200,
        height: 630,
        alt: 'Nail Time & Spa ネイルタイム — ร้านทำเล็บเจลดอนหัวฬอ ชลบุรี',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nail Time & Spa ネイルタイム — ดอนหัวฬอ ชลบุรี',
    description: 'ร้านทำเล็บเจล เพ้นท์เล็บ ต่อเล็บ สไตล์ญี่ปุ่น-เกาหลี ดอนหัวฬอ ชลบุรี',
    images: [defaultShareImage],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" data-scroll-behavior="smooth" className={`${montserrat.variable} ${fraunces.variable} ${kanit.variable} ${notoSerifThai.variable}`}>
      <body className="font-sans antialiased min-h-full">
        <ChatGPTPixel />
        {children}
        <Script id="gtag" strategy="afterInteractive" src="https://www.googletagmanager.com/gtag/js?id=AW-18147547311" />
        <Script id="gtag-init" strategy="afterInteractive">{`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', 'AW-18147547311');
        `}</Script>
        {FB_PIXEL_ID && (
          <>
            <Script id="fb-pixel" strategy="afterInteractive">
              {`
                !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
                n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
                document,'script','https://connect.facebook.net/en_US/fbevents.js');
                fbq('init','${FB_PIXEL_ID}');
                fbq('track','PageView');
              `}
            </Script>
            <noscript>
              <img height="1" width="1" style={{ display: 'none' }}
                src={`https://www.facebook.com/tr?id=${FB_PIXEL_ID}&ev=PageView&noscript=1`}
                alt=""
              />
            </noscript>
          </>
        )}
      </body>
    </html>
  )
}
