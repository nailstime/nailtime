'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Heart, Pause, Play } from 'lucide-react'
import { useInView } from 'framer-motion'
import { useSiteReducedMotion } from './EditorialMotion'
import { REVIEWS, SHOP } from './data'
import s from './reviews.module.css'

const count = REVIEWS.length
const number = (n: number) => String(n).padStart(2, '0')

export function CustomerReviews() {
  const section = useRef<HTMLElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const inView = useInView(section, { amount: .5 })
  const reduced = useSiteReducedMotion()
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const playing = !paused && !reduced && inView

  useEffect(() => {
    if (!playing) return
    const timer = window.setInterval(() => {
      if (!document.hidden && !touch.current) setActive(i => (i + 1) % count)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [playing])

  function move(delta: number) {
    setPaused(true)
    setActive(i => (i + delta + count) % count)
  }

  return (
    <section id="reviews" ref={section} className={s.reviews} aria-labelledby="reviews-title"
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') move(-1)
        if (e.key === 'ArrowRight') move(1)
      }}>
      <div className={s.heading}>
        <span>06 &nbsp; — &nbsp; KIND WORDS</span>
        <h2 id="reviews-title">เสียงจากลูกค้า</h2>
        <a href={SHOP.maps} target="_blank" rel="noopener noreferrer">
          อ่านรีวิวเพิ่มเติมบน Google Maps <ArrowUpRight size={16} />
        </a>
      </div>
      <div className={s.carousel}>
        <div className={s.slides} aria-live={playing ? 'off' : 'polite'}
          onTouchStart={e => {
            const finger = e.touches[0]
            touch.current = { x: finger.clientX, y: finger.clientY }
          }}
          onTouchCancel={() => { touch.current = null }}
          onTouchEnd={e => {
            if (!touch.current) return
            const dx = e.changedTouches[0].clientX - touch.current.x
            const dy = e.changedTouches[0].clientY - touch.current.y
            touch.current = null
            if (Math.abs(dx) > Math.max(40, Math.abs(dy))) move(dx < 0 ? 1 : -1)
          }}>
          {REVIEWS.map(({ name, text, source }, i) => (
            <figure key={name} aria-hidden={active !== i}>
              {source === 'Google Maps'
                ? <span role="img" aria-label="5 จาก 5 ดาว" className={s.stars}>★★★★★</span>
                : <span className={s.recommend}><Heart size={15} fill="currentColor" /> แนะนำร้านนี้</span>}
              <blockquote>“{text}”</blockquote>
              <figcaption>{name} <span>· {source}</span></figcaption>
            </figure>
          ))}
        </div>
        <div className={s.controls}>
          <button type="button" aria-label="รีวิวก่อนหน้า" onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <span>{number(active + 1)} / {number(count)}</span>
          <button type="button" aria-label="รีวิวถัดไป" onClick={() => move(1)}><ArrowRight size={18} /></button>
          {!reduced && <button type="button" aria-label={paused ? 'เล่นรีวิวอัตโนมัติ' : 'หยุดเล่นรีวิวอัตโนมัติ'}
            onClick={() => setPaused(value => !value)}>
            {paused ? <Play size={14} /> : <Pause size={14} />}
          </button>}
        </div>
      </div>
    </section>
  )
}
