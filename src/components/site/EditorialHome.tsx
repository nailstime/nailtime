import { FloatingCTA } from '../layout/FloatingCTA'
import { BookingChoice, BookingLink } from './BookingChoice'
import { StudioBrand } from './Brand'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, ArrowUp, Plus } from 'lucide-react'
import { SiteNav } from './SiteNav'
import { StoryHero } from './StoryHero'
import { CustomerReviews } from './CustomerReviews'
import { WorksGallery } from './WorksGallery'
import { ServiceMenu } from './ServiceMenu'
import { HomeBookingBar } from '../booking/HomeBookingBar'
import { LineCouponForm } from '../sections/LineCouponForm'
import { FAQS, SHOP } from './data'
import { anuphan, shippori } from './fonts'
import { EditorialMotion, ScrollProgress } from './EditorialMotion'
import base from './site.module.css'
import s from './editorial.module.css'

import type { MenuService as Service } from '@/lib/webCatalog'

import { Promotions } from './Promotions'
import type { Promotion } from '@/lib/promotions'

export function EditorialHome({ services, promotions }: { services: Service[]; promotions: Promotion[] }) {
  return (
    <div className={`${base.root} ${s.page} ${anuphan.variable} ${shippori.variable}`}>
      <BookingChoice>
      <ScrollProgress />
      <SiteNav />
      <a className={s.skip} href="#main-content">ข้ามไปเนื้อหาหลัก</a>
      <main id="main-content" tabIndex={-1}>
        <StoryHero>

        <section data-booking className={s.booking} aria-labelledby="reserve-title">
          <div className={s.bookingHeading}>
            <h2 id="reserve-title">จองช่วงเวลาดี ๆ <em>ให้ตัวเอง</em></h2>
            <a href="#register">ครั้งแรกที่ Nail Time? ลงทะเบียนรับส่วนลด 50 บาท <ArrowUpRight size={16} /></a>
          </div>
          <HomeBookingBar />
        </section>
        </StoryHero>
        {promotions.length > 0 && <Promotions items={promotions} />}

        <section id="register" className={s.offer}>
          <div className={s.voucher}>
            <div className={s.giftValue}><span>NAIL TIME & SPA</span><strong>฿50</strong><span>GIFT VOUCHER</span></div>
            <div className={s.giftText}>
              <h2>A little gift, <em>for you.</em></h2>
              <p>รับส่วนลด 50 บาท สำหรับการทำเล็บครั้งแรก</p>
              <p>ลงทะเบียนแล้วเพิ่มเพื่อนใน LINE เพื่อรับสิทธิ์</p>
            </div>
            <div className={s.offerForm}><LineCouponForm /></div>
          </div>
        </section>

        <section id="works" className={s.works}>
          <div className={s.sectionLabel}><span>03 — SELECTED WORK</span><span>HANDCRAFTED, NEVER THE SAME.</span></div>
          <div className={s.sectionHeading}><h2 className={s.sectionTitle}>Little canvases.<br /><em>Endless possibilities.</em></h2><div><p>ผลงานจริงจากมือช่างของเรา<br />ทุกรายละเอียด ตั้งใจให้เป็นคุณ</p><a className={s.textLink} href={SHOP.instagram} target="_blank" rel="noopener noreferrer">EXPLORE INSTAGRAM <ArrowUpRight size={17} /></a></div></div>
          <div className={s.gallery}><WorksGallery /></div>
          <div className={s.galleryFoot}><span>เลือกภาพเพื่อดูรายละเอียด</span><span>NAIL TIME & SPA — THE PORTFOLIO</span></div>
        </section>

        <section id="services" className={s.ritual}>
          <div className={s.ritualVisual}><EditorialMotion amount={65} className={s.ritualImage}><Image src="/images/ritual.png" alt="ภาพประกอบช่างกำลังทาเจลสีชมพูอ่อนบนเล็บ" fill sizes="(min-width: 900px) 50vw, 100vw" className={s.cover} /></EditorialMotion><span className={s.ritualStamp}>GOOD NAILS.<br /><em>Good mood.</em></span></div>
          <div className={s.ritualCopy}><span className={s.eyebrow}>04 — THE NAIL TIME RITUAL</span><h2 className={s.sectionTitle}>Slow down.<br /><em>We’ll take care.</em></h2><p>วางเรื่องวุ่น ๆ ไว้สักพัก<br />แล้วให้เราดูแลรายละเอียดที่เหลือ</p>{[['01', 'Your style', 'คุยเรื่องสี ลาย และรูปทรงที่เข้ากับคุณ'], ['02', 'Our care', 'เตรียมหน้าเล็บและดูแลผิวรอบเล็บอย่างใส่ใจ'], ['03', 'A little art', 'ลงสีและเก็บรายละเอียด ให้ทุกมุมสวยในแบบคุณ']].map(([n, title, detail]) => <div key={n} className={s.ritualStep}><span>{n}</span><div><h3>{title}</h3><p>{detail}</p></div><Plus size={17} strokeWidth={1} /></div>)}</div>
        </section>

        <section id="menu" className={s.menu}>
          <div className={s.sectionLabel}><span>05 — THE TREATMENT MENU</span><span>A MOMENT WELL SPENT.</span></div>
          <div className={s.menuGrid}>
            <div className={s.menuIntro}>
              <h2 className={s.sectionTitle}>A little care.<br /><em>A lovely change.</em></h2>
              <div className={s.menuImage}>
                <Image src="/images/hero2.webp" fill sizes="(max-width: 760px) 90vw, 430px" alt="ตัวอย่างเล็บโทนนู้ดและชมพูมุกของ Nail Time" />
              </div>
              <p>เลือกบริการที่ชอบ แล้วเลือกวันและเวลา<br />ราคาขึ้นอยู่กับความยาวเล็บและรายละเอียดลาย</p>
              <a className={s.textLink} href={SHOP.line} target="_blank" rel="noopener noreferrer">ปรึกษาลายที่ชอบทาง LINE <ArrowUpRight size={16} /></a>
            </div>
            <ServiceMenu services={services} />
          </div>
        </section>

        <CustomerReviews />

        <section id="faq" className={s.faq} aria-labelledby="faq-title">
          <div className={s.sectionLabel}><span>07 — FREQUENTLY ASKED</span><span>NAIL TIME &amp; SPA · ดอนหัวฬอ ชลบุรี</span></div>
          <div className={s.faqGrid}>
            <div className={s.faqIntro}>
              <h2 id="faq-title" className={s.sectionTitle}>คำถามที่<br /><em>พบบ่อย</em></h2>
              <p>ข้อมูลทำเล เวลาเปิด-ปิด การจองคิว และการดูแลเล็บของร้าน Nail Time &amp; Spa ตรงข้ามเทศบาลดอนหัวฬอ ใกล้อมตะซิตี้ ชลบุรี</p>
            </div>
            <div className={s.faqList}>
              {FAQS.map((item) => (
                <details key={item.q} className={s.faqItem}>
                  <summary>
                    <h3>{item.q}</h3>
                    <Plus size={17} strokeWidth={1.25} aria-hidden="true" />
                  </summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className={s.visit} aria-labelledby="visit-title">
          <div className={s.visitArt} aria-hidden="true">
            <Image src="/hero/ivory.webp" alt="" fill sizes="(max-width: 760px) 100vw, 65vw" />
          </div>
          <div className={s.visitHeadline}>
            <span>08 &nbsp; — &nbsp; SEE YOU AT THE STUDIO</span>
            <h2 id="visit-title">Your next<br /><em>happy place.</em></h2>
            <div className={s.visitActions}>
              <BookingLink>จองคิว <ArrowUpRight size={18} /></BookingLink>
              <a href="#visit">ดูแผนที่ <ArrowUpRight size={16} /></a>
            </div>
          </div>
        </section>
        <section id="visit" className={s.location} aria-labelledby="location-title">
          <iframe
            src={SHOP.mapEmbed}
            title="แผนที่ Nail Time & Spa ดอนหัวฬอ ชลบุรี"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
          <div className={s.visitDetails}>
            <span>CONTACT OUR SALON</span>
            <h2 id="location-title">ติดต่อร้านของเรา</h2>
            <a className={s.phone} href={SHOP.tel}>{SHOP.phone} <ArrowUpRight size={20} /></a>
            <p>ตรงข้ามที่ทำการเทศบาลดอนหัวฬอ (ใกล้อมตะซิตี้ ชลบุรี)<br />อำเภอเมืองชลบุรี จังหวัดชลบุรี</p>
            <p>เปิดทุกวัน &nbsp; <strong>{SHOP.hours} น.</strong></p>
            <a className={s.mapLink} href={SHOP.maps} target="_blank" rel="noopener noreferrer">
              เปิดใน Google Maps <ArrowUpRight size={16} />
            </a>
            <div className={s.social}>
              {[['LINE', SHOP.line], ['Instagram', SHOP.instagram], ['Facebook', SHOP.facebook]].map(([name, href]) => (
                <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name} <ArrowUpRight size={14} /></a>
              ))}
            </div>
          </div>
        </section>
      </main>
      <footer className={s.footer}>
        <div className={s.wordmark}><StudioBrand /></div>
        <div className={s.footerBottom}>
          <span>© {new Date().getFullYear()} NAIL TIME & SPA</span>
          <Link href="/booking/status">เช็กสถานะการจอง <ArrowUpRight size={15} /></Link>
          <a href="#top">กลับขึ้นด้านบน <ArrowUp size={15} /></a>
        </div>
      </footer>
      <FloatingCTA />
      </BookingChoice>
    </div>
  )
}
