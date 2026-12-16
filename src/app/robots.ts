import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin/',
          '/api/',
          '/login',
          '/register',
          '/history',
          '/booking/confirmed',
          '/booking/status',
          '/liff/',
        ],
      },
    ],
    sitemap: 'https://nailtimebytt.com/sitemap.xml',
  }
}
