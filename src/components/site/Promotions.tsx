'use client'

import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Gift, X } from 'lucide-react'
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

export function PromoDialog({ items, start, dismiss, preview }: {
  items: Promotion[]; start: number; dismiss: () => void; preview?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(start)
  const item = items[index]
  useEffect(() => {
    dialog.current?.showModal()
  }, [])
  useEffect(() => {
    if (preview || new URLSearchParams(location.search).get('previewPromo') === '1') return
    try { localStorage.setItem('promo:' + item.id, thaiDay()) } catch {}
  }, [item.id, preview])
  function close() { dialog.current?.close() }
  return <dialog ref={dialog} aria-label={item.headline} className={s.dialog} onClose={dismiss}
    onClick={event => { if (event.target === event.currentTarget) close() }}>
    <div className={preview && item.placement === 'banner' ? s.banner : s.panel}>
      <button type="button" className={s.close} onClick={close} aria-label="ปิดโปรโมชั่น"><X size={21} /></button>
      <div aria-live="polite"><Offer item={item} close={item.placement === 'banner' ? undefined : close} preview={preview} /></div>
      {items.length > 1 && <div className={s.pages}>
        <button type="button" aria-label="โปรโมชั่นก่อนหน้า" onClick={() => setIndex((index + items.length - 1) % items.length)}><ChevronLeft /></button>
        {index + 1} / {items.length}
        <button type="button" aria-label="โปรโมชั่นถัดไป" onClick={() => setIndex((index + 1) % items.length)}><ChevronRight /></button>
      </div>}
    </div>
  </dialog>
}

export function Promotions({ items }: { items: Promotion[] }) {
  const offers = items.filter(p => p.placement !== 'banner')
  const [start, setStart] = useState<number | null>(null)
  useEffect(() => {
    const testing = new URLSearchParams(location.search).get('previewPromo') === '1'
    if (location.hash || !items.some(p => p.placement === 'popup')) return
    let timer: number
    function open() {
      if (document.hidden || window.scrollY > 80 || document.querySelector('dialog[open], input:focus, textarea:focus, select:focus')) return
      const index = items.filter(p => p.placement !== 'banner').findIndex(p => {
        if (p.placement !== 'popup') return false
        if (testing) return true
        try { return localStorage.getItem('promo:' + p.id) !== thaiDay() } catch { return true }
      })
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
