import type { Finish } from './studio/NailScene'

export const SHOP = {
  name: 'Nail Time & Spa ネイルタイム',
  url: 'https://nailtimebytt.com',
  phone: '064 745 1946',
  telephoneE164: '+66647451946',
  tel: 'tel:0647451946',
  line: 'https://line.me/ti/p/~nailtimetk22',
  lineId: '@nailtimetk22',
  instagram: 'https://www.instagram.com/nail_time_bytt/',
  instagramHandle: '@nail_time_bytt',
  facebook:
    'https://www.facebook.com/p/Nail-Time-Spa-%E3%83%8D%E3%82%A4%E3%83%AB%E3%82%BF%E3%82%A4%E3%83%A0-100065117245969/',
  maps: 'https://maps.app.goo.gl/4x6Dyh9S1ZjC185o7',
  mapEmbed:
    'https://maps.google.com/maps?q=C2CM%2BQW+Don+Hua+Lo,+Chon+Buri+District,+Chon+Buri&output=embed&hl=th&z=17',
  hours: '09:00 – 19:00',
  geo: {
    latitude: 13.421938,
    longitude: 101.034813,
  },
}

export const FAQS = [
  {
    q: 'ร้าน Nail Time & Spa ตั้งอยู่ที่ไหน ใกล้จุดสังเกตอะไรบ้าง?',
    a: 'ร้านตั้งอยู่ที่ตำบลดอนหัวฬอ อำเภอเมืองชลบุรี จังหวัดชลบุรี อยู่ตรงข้ามที่ทำการเทศบาลดอนหัวฬอ เดินทางสะดวกจากนิคมอุตสาหกรรมอมตะซิตี้ ชลบุรี (อมตะนคร) สามารถเปิดนำทางผ่าน Google Maps ได้ทันที',
  },
  {
    q: 'ร้านเปิดให้บริการวันไหนบ้าง และเปิดกี่โมง?',
    a: 'ร้านเปิดให้บริการทุกวัน จันทร์–อาทิตย์ เวลา 09:00 – 19:00 น. แนะนำให้จองคิวล่วงหน้าเพื่อเลือกวันและเวลาที่สะดวกที่สุด',
  },
  {
    q: 'มีบริการทำเล็บอะไรบ้าง และใช้เวลานานแค่ไหน?',
    a: 'ให้บริการทำเล็บเจล เพ้นท์เล็บสไตล์ญี่ปุ่น-เกาหลี ต่อเล็บเจล อะคริลิก PVC/แก้ว รวมถึงสปามือและเท้า โดยทั่วไปใช้เวลาประมาณ 45–90 นาทีขึ้นอยู่กับบริการและรายละเอียดลาย',
  },
  {
    q: 'ต้องจองคิวล่วงหน้าไหม และจองผ่านช่องทางไหนได้บ้าง?',
    a: 'แนะนำให้จองคิวล่วงหน้าเพื่อไม่ต้องรอ สามารถเช็คคิวว่างและจองออนไลน์ได้ตลอด 24 ชม. ที่หน้าเว็บไซต์ หรือทักสอบถามลายและจองผ่าน LINE (@nailtimetk22) และโทร 064 745 1946',
  },
  {
    q: 'สีเจลที่ใช้ปลอดภัยไหม และเล็บเจลอยู่ได้นานกี่สัปดาห์?',
    a: 'ทางร้านคัดสรรสีเจลและผลิตภัณฑ์คุณภาพสูง พร้อมขั้นตอนเตรียมหน้าเล็บและดูแลผิวรอบเล็บอย่างละเอียด ทำให้สีเจลเรียบเนียน เงางาม และติดทนนานโดยเฉลี่ย 3–4 สัปดาห์',
  },
  {
    q: 'ลูกค้าใหม่มีโปรโมชันหรือส่วนลดไหม?',
    a: 'ลูกค้าที่มาใช้บริการครั้งแรกสามารถลงทะเบียนรับคูปองส่วนลด 50 บาทบนหน้าเว็บไซต์ แล้วเพิ่มเพื่อน LINE (@nailtimetk22) เพื่อแจ้งรับสิทธิ์ได้เลย',
  },
] as const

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
