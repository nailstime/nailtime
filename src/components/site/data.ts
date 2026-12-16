import type { Finish } from './studio/NailScene'

export const SHOP = {
  phone: '064 745 1946',
  tel: 'tel:0647451946',
  line: 'https://line.me/ti/p/~nailtimetk22',
  lineId: '@nailtimetk22',
  instagram: 'https://www.instagram.com/nail_time_bytt/',
  instagramHandle: '@nail_time_bytt',
  facebook:
    'https://www.facebook.com/p/Nail-Time-Spa-%E3%83%8D%E3%82%A4%E3%83%AB%E3%82%BF%E3%82%A4%E3%83%A0-100065117245969/',
  maps: 'https://maps.app.goo.gl/m6ivA9WGWFaRu6MRA',
  mapEmbed:
    'https://maps.google.com/maps?q=C2CM%2BQW+Don+Hua+Lo,+Chon+Buri+District,+Chon+Buri&output=embed&hl=th&z=17',
  hours: '09:00 – 19:00',
}

// Sample shades for the try-on studio. The salon mixes to match on the day.
export const SHADES = [
  { id: 'milk', name: 'Milk Beige', th: 'มิลค์เบจ', hex: '#e8d5c2' },
  { id: 'sakura', name: 'Sakura', th: 'ซากุระ', hex: '#efc2c0' },
  { id: 'rose', name: 'Rose Mauve', th: 'โรสมอฟ', hex: '#c38b8a' },
  { id: 'latte', name: 'Latte', th: 'ลาเต้', hex: '#b58865' },
  { id: 'cherry', name: 'Cherry Wine', th: 'เชอร์รี่ไวน์', hex: '#7c1c2b' },
  { id: 'matcha', name: 'Matcha Milk', th: 'มัทฉะ', hex: '#a9b799' },
  { id: 'mist', name: 'Blue Mist', th: 'บลูมิสต์', hex: '#b5c4d4' },
  { id: 'kuro', name: 'Kuro', th: 'คุโระ', hex: '#27252b' },
] as const

export const FINISH_OPTIONS: { id: Finish; th: string; en: string }[] = [
  { id: 'gloss', th: 'เจลเงา', en: 'Gloss' },
  { id: 'matte', th: 'ด้าน', en: 'Matte' },
  { id: 'glitter', th: 'กากเพชร', en: 'Glitter' },
  { id: 'chrome', th: 'ออโรร่า', en: 'Aurora' },
]

// Excerpts from the seven customer screenshots. Facebook recommendations have no star rating.
export const REVIEWS = [
  { name: 'Atth Chan', source: 'Google Maps', text: 'ร้านสะอาด งานละเอียดติดทน เคลือบเจลให้ด้วย' },
  { name: 'Nattharika Chueasawathi', source: 'Facebook', text: 'ปีใหม่นี้เล็บแดงไปเลยค่ะ สวยถูกใจ100/10ค่ะ💅😁😍' },
  { name: 'Eakachai Poom', source: 'Google Maps', text: 'ของที่ใช้ให้ลูกค้าดีมาก ทำทนทาน คุ้มค่าเกินราคาครับ' },
  { name: 'Malee Kaewtumka', source: 'Google Maps', text: 'ต่อขนตามาสวยถูกใจ ทางร้านบริการดีมากๆ' },
  { name: 'อยู่ภายในจัยเป็นหมื่นล้านคำ บอกให้เทอฟังไม่ได้ซักคำ', source: 'Facebook', text: 'ใส่ใจรายละเอียด ในการทำทุกขั้นตอน คุณแม่ถูกใจสิ่งนี้💛💚' },
  { name: 'Thanaporn Keawthong', source: 'Google Maps', text: 'สวย ทน ถูกใจจ' },
  { name: 'yuwatada virojwattanakun', source: 'Google Maps', text: 'ทำดี สีเยอะ เม้ากับช่างเพลินจนลืมกลับบ้าน' },
] as const

export const PILLARS = [
  { jp: 'ケア', en: 'Nail Care', th: 'ดูแลเล็บมือเท้าครบครัน ทำความสะอาด ตกแต่งผิว ก่อนลงสีทุกครั้ง' },
  { jp: 'アート', en: 'Nail Art', th: 'เพ้นท์ลายอิสระสไตล์ญี่ปุ่น ลาย custom ตามรูปที่ชอบได้ทุกแบบ' },
  { jp: 'トレンド', en: 'Tips & Trends', th: 'อัปเดตเทรนด์ใหม่ทุกซีซั่น ช่างช่วยแนะนำสีและลายที่เข้ากับมือคุณ' },
]

export const COLLECTIONS = ['Soft Romance', 'Cherry Ribbon', 'Midnight Bloom', 'Blue Porcelain', 'Winter Pearls', 'Ruby Wishes']
export const WORKS = [1, 2, 3, 4, 5, 6].map((n) => `/images/portfolio/${n}.webp`)
export const CATALOG = Array.from({ length: 11 }, (_, i) => `/images/catalog/${i + 1}.webp`)

export const POLISHES = [
  { src: '/images/bottle-base.png', name: 'Base Coat', sub: 'Film shadow / No.5 oz' },
  { src: '/images/bottle-gel.png', name: 'Gel Polish', sub: 'Sorbet fine / No.5 oz' },
  { src: '/images/bottle-top.png', name: 'Top Coat', sub: 'Summer mirage / No.5 oz' },
  { src: '/images/bottle-matte.png', name: 'Matte Polish', sub: 'Blue Paletts / No.5 oz' },
]
