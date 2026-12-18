'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Gift, Pause, Play, X } from 'lucide-react'
import { thaiDay, validLink, type Promotion } from '@/lib/promotions'
import { getSupabaseUrl } from '@/lib/supabase/url'
import { SHOP } from './data'
import s from './promotions.module.css'

const date = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium', timeZone: 'Asia/Bangkok' })
function photo(path: string) {
  if (path.startsWith('blob:')) return path
  return getSupabaseUrl() + '/storage/v1/object/public/website-promotions/' + encodeURIComponent(path)
}

function Offer({ item, close, preview }: { item: Promotion; close?: () => void; preview?: boolean }) {
  const href = item.destination === 'line' ? SHOP.line :
    item.destination === 'url' && validLink(item.link) ? item.link! :
    item.destination === 'service' ? '#book' : '/booking'
  return <article className={s.offer}>
    <picture>
      {item.mobile && <source media="(max-width: 700px)" srcSet={photo(item.mobile)} />}
      <img src={photo(item.desktop)} alt="" loading={close ? 'eager' : 'lazy'} />
    </picture>
    <div className={s.copy}>
      <span className={s.brand}>NAIL TIME &amp; SPA</span>
      <h2>{item.headline}</h2>
      <p>{item.description}</p>
      <small>{date.format(new Date(item.starts_on))} – {date.format(new Date(item.ends_on))}</small>
      <a className={s.action} href={preview ? undefined : href} onClick={event => {
        if (preview) return
        close?.()
        if (href === '#book') {
          event.preventDefault()
          window.dispatchEvent(new CustomEvent('select-service', { detail: { id: item.service_id } }))
          document.getElementById('book')?.scrollIntoView({ block: 'center' })
        }
      }}>{item.label} <ArrowUpRight size={17} /></a>
      {close && <button className={s.later} onClick={close} type="button">ไว้ดูภายหลัง</button>}
    </div>
  </article>
}

const seenKey = 'nailtime:promotions:seen'
function testingPopup() {
  return new URLSearchParams(location.search).get('previewPromo') === '1'
}
function markSeen(preview?: boolean) {
  if (preview || testingPopup()) return
  try { localStorage.setItem(seenKey, thaiDay()) } catch {}
}

export function PromoDialog({ items, start, dismiss, preview }: {
  items: Promotion[]; start: number; dismiss: () => void; preview?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const [index, setIndex] = useState(start)
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const item = items[index]
  const count = items.length
  useEffect(() => {
    dialog.current?.showModal()
    markSeen(preview)
  }, [preview])
  useEffect(() => {
    if (count < 2 || paused) return
    const timer = window.setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count)
    }, 5000)
    return () => window.clearInterval(timer)
  }, [count, paused])
  function select(next: number) {
    setPaused(true)
    setIndex((next + count) % count)
    if (dialog.current) dialog.current.scrollTop = 0
  }
  function close() { markSeen(preview); dialog.current?.close() }
  return <dialog ref={dialog} aria-label={item.headline} className={s.dialog} onClose={dismiss} onCancel={() => markSeen(preview)}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft') select(index - 1)
      else if (event.key === 'ArrowRight') select(index + 1)
      else if (event.key === 'Tab') setPaused(true)
    }}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className={preview && item.placement === 'banner' ? s.banner : s.panel}>
      <button type="button" className={s.close} onClick={close} aria-label="ปิดโปรโมชั่น"><X size={21} /></button>
      <div aria-live={paused ? 'polite' : 'off'} className={s.slide}
        onPointerDown={() => setPaused(true)}
        onWheel={() => setPaused(true)}
        onTouchStart={event => {
          const t = event.touches[0]
          touch.current = count > 1 && event.touches.length === 1 ? { x:t.clientX, y:t.clientY } : null
        }}
        onTouchCancel={() => { touch.current = null }}
        onTouchEnd={event => {
          const origin = touch.current
          touch.current = null
          if (!origin) return
          const t = event.changedTouches[0]
          const dx = t.clientX - origin.x
          if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(t.clientY - origin.y) * 1.4) {
            select(index + (dx < 0 ? 1 : -1))
          }
        }}>
        <Offer item={item} close={item.placement === 'banner' ? undefined : close} preview={preview} />
      </div>
      {count > 1 && <div className={s.pages}>
        <button type="button" aria-label="โปรโมชั่นก่อนหน้า" onClick={() => select(index - 1)}><ChevronLeft /></button>
        <div className={s.dots}>
          {items.map((promo, i) => <button key={promo.id} type="button" aria-label={'โปรโมชั่น ' + (i+1) + ' จาก ' + count}
            aria-current={i === index ? 'true' : undefined} onClick={() => select(i)} />)}
        </div>
        <button type="button" aria-label="โปรโมชั่นถัดไป" onClick={() => select(index + 1)}><ChevronRight /></button>
        <button type="button" aria-label={paused ? 'เล่นต่อ' : 'หยุดเลื่อนอัตโนมัติ'} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>}
    </div>
  </dialog>
}

export function Promotions({ items }: { items: Promotion[] }) {
  const offers = items.filter(p => p.placement !== 'banner')
  const [start, setStart] = useState<number | null>(null)
  useEffect(() => {
    const testing = testingPopup()
    if (location.hash || !items.some(p => p.placement === 'popup')) return
    let timer: number
    function open() {
      if (document.hidden || window.scrollY > 80 || document.querySelector('dialog[open], input:focus, textarea:focus, select:focus')) return
      if (!testing) {
        try { if (localStorage.getItem(seenKey) === thaiDay()) return } catch {}
      }
      const index = items.filter(p => p.placement !== 'banner').findIndex(p => p.placement === 'popup')
      if (index >= 0) setStart(index)
    }
    function schedule() {
      clearTimeout(timer)
      if (!document.hidden) timer = window.setTimeout(() => { cancel(); open() }, testing ? 0 : 2000)
    }
    function onInteraction(event: Event) {
      if (event.target instanceof Element && event.target.closest('a, button, input, textarea, select, [role="button"], [contenteditable]')) cancel()
    }
    function cancel() {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', schedule)
      document.removeEventListener('click', onInteraction)
      document.removeEventListener('focusin', onInteraction)
    }
    document.addEventListener('visibilitychange', schedule)
    document.addEventListener('click', onInteraction)
    document.addEventListener('focusin', onInteraction)
    schedule()
    return cancel
  }, [items])
  return <>
    {items.filter(p => p.placement === 'banner').map(p =>
      <section key={p.id} className={s.banner}><Offer item={p} /></section>)}
    {offers.length > 0 && <button type="button" className={s.gift} aria-haspopup="dialog" onClick={() => setStart(0)}>
      <Gift size={18} /> โปรโมชั่น
    </button>}
    {start !== null && offers[start] && <PromoDialog key={offers[start].id} items={offers} start={start} dismiss={() => setStart(null)} />}
  </>
}
