'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import s from './story.module.css'

const chapters = ['Time', 'Pause', 'Beauty', 'Craft', 'Your time']
const FRAME_COUNT = 193
const frameSrc = (dir: string, i: number) => `/hero/${dir}/${String(i + 1).padStart(4, '0')}.webp`
// The scroll is a row of stops the copy parks on. Chapter 3 has two stops so
// "Beauty" and "Happiness" each get a full hold. VIDEO is where the clip sits at each
// stop, in chapter units (0–4).
const STOPS = [0, 1, 2, 2, 3, 4]
const VIDEO = [0, 1, 2, 2.5, 3, 4]
const MORPH_STOP = 2
// Each stop holds for HOLD and moves to the next over MOVE. The first stop is already on
// screen before anyone scrolls, so it only holds for FIRST; the last gets an extra TAIL
// so the booking buttons linger before the next section scrolls in.
const HOLD = .55
const MOVE = .45
const FIRST = .2
const TAIL = .35
const SKIP = HOLD - FIRST
const UNITS = STOPS.length * HOLD + (STOPS.length - 1) * MOVE + TAIL - SKIP
// How much of the video keeps playing while copy holds (the rest plays in the moves).
const DRIFT = .55
// Camera per stop on desktop: how far to push in, and the point of the frame
// (0–1) that stays put while it does. Pause leans into the bottle, Beauty
// slides the pour right to make room for the centred copy, Craft fills the
// screen with the nails.
const ZOOM = [1.04, 1.2, 1.12, 1.12, 1.32, 1.02]
const FOCUS_X = [.72, .72, 0, 0, .76, .7]
const FOCUS_Y = [.55, .42, .25, .25, .5, .5]
// On phones the frame is pushed up so the subject sits above the copy,
// which is anchored to the bottom of the screen.
const PHONE_LIFT = .17
// Foreground petals and drops, drifting past faster than the footage behind them.
// x/y in % of the stage, size in px, speed in screens over the whole story.
const BITS = [
  { x: 86, y: 18, size: 150, speed: 1.9, spin: 70, blur: 9, kind: 'petal', phone: true },
  { x: 93, y: 72, size: 46, speed: 1.2, spin: -120, blur: 0, kind: 'drop', phone: false },
  { x: 62, y: 104, size: 70, speed: 2.6, spin: 160, blur: 3, kind: 'petal', phone: true },
  { x: -3, y: 96, size: 210, speed: 2.2, spin: -50, blur: 14, kind: 'petal', phone: false },
  { x: 48, y: 128, size: 28, speed: 3.1, spin: 0, blur: 0, kind: 'drop', phone: true },
  { x: 76, y: 140, size: 96, speed: 3.4, spin: -140, blur: 5, kind: 'petal', phone: false },
  { x: 18, y: 150, size: 40, speed: 2.9, spin: 90, blur: 1, kind: 'petal', phone: true },
]
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t) }
const lerpAt = (values: number[], x: number) => {
  const i = Math.min(values.length - 2, Math.floor(x))
  return values[i] + (values[i + 1] - values[i]) * (x - i)
}

const BookButton = () => <Link href="/booking" className={s.book}>จองคิว <ArrowUpRight size={15} /></Link>

export function StoryHero() {
  const root = useRef<HTMLElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [active, setActive] = useState(0)

  useEffect(() => {
    const el = root.current, target = canvas.current
    const ctx = target?.getContext('2d')
    if (!el || !target || !ctx) return
    const media = matchMedia('(prefers-reduced-motion: reduce)')
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[data-panel]'))
    const phone = innerWidth < 760
    const dir = phone ? 'mobile' : 'desktop'
    const frames: HTMLImageElement[] = []
    const loaded: boolean[] = []
    let raf = 0, current = -1, frame = 0, drawn = ''
    let zoom = 1, fx = .5, fy = .5

    const draw = () => {
      // Fall back to the nearest earlier frame that has finished loading.
      if (!target.width || !target.height) return
      let i = frame
      while (i > 0 && !loaded[i]) i--
      const key = `${i}|${zoom.toFixed(3)}|${fx.toFixed(3)}|${fy.toFixed(3)}`
      if (!loaded[i] || key === drawn) return
      drawn = key
      const img = frames[i], w = target.width, h = target.height
      const cover = Math.max(w / img.naturalWidth, h / img.naturalHeight)
      const dw = img.naturalWidth * cover * zoom, dh = img.naturalHeight * cover * zoom
      // Keep the focus point where it sits at zoom 1, then clamp so the frame still covers.
      const bw = img.naturalWidth * cover, bh = img.naturalHeight * cover
      let x = (w - bw) / 2 + fx * bw - fx * dw
      let y = (h - bh) / 2 + fy * bh - fy * dh
      x = Math.min(0, Math.max(w - dw, x))
      y = phone ? (h - dh) / 2 - h * PHONE_LIFT : Math.min(0, Math.max(h - dh, y))
      ctx.fillStyle = '#faf8f5'
      ctx.fillRect(0, 0, w, h)
      ctx.drawImage(img, x, y, dw, dh)
      target.dataset.ready = ''
    }
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2)
      target.width = Math.round(target.clientWidth * dpr)
      target.height = Math.round(target.clientHeight * dpr)
      drawn = ''
    }
    const update = () => {
      raf = 0
      const reduced = media.matches
      el.dataset.motion = reduced ? 'still' : 'full'
      const stage = el.firstElementChild as HTMLElement
      const travel = Math.max(1, el.offsetHeight - stage.offsetHeight)
      const p = clamp((68 - el.getBoundingClientRect().top) / travel)
      // `stop` parks on each stop for HOLD, then eases to the next; `steady` moves evenly.
      // The video mostly follows `stop` so the busy pour/hand shots don't race past the copy.
      const last = STOPS.length - 1
      const u = p * UNITS + SKIP
      const k = Math.min(last, Math.floor(u / (HOLD + MOVE)))
      const stop = k === last ? last : k + ease((u - k * (HOLD + MOVE) - HOLD) / MOVE)
      const steady = Math.max(0, Math.min(last, (u - HOLD / 2) / (HOLD + MOVE)))
      const t = lerpAt(STOPS, stop)
      const morph = clamp(stop - MORPH_STOP)
      const index = Math.round(t)
      if (current !== index) { current = index; setActive(index) }
      panels.forEach((panel, i) => {
        const distance = t - i
        // Fully gone by the midpoint between chapters so two headlines never overlap.
        const opacity = 1 - ease((Math.abs(distance) - .18) / .3)
        const away = clamp(Math.abs(distance) - .1)
        panel.style.setProperty('--alpha', String(opacity))
        panel.style.setProperty('--shift', `${-distance * 64}px`)
        panel.style.setProperty('--blur', `${(away * 14).toFixed(2)}px`)
        panel.style.setProperty('--scale', String(1 - away * .06))
        panel.inert = !reduced && index !== i
        if (reduced) panel.removeAttribute('aria-hidden')
        else panel.setAttribute('aria-hidden', String(index !== i))
      })
      el.style.setProperty('--progress', String(p))
      el.style.setProperty('--happiness', String(morph))
      el.style.setProperty('--beauty', String(1 - morph))
      // Beauty swaps the left-hand wash for a soft glow behind centred copy.
      const centre = clamp(1 - Math.abs(t - 2) * 1.6)
      el.style.setProperty('--wash', String(1 - centre))
      el.style.setProperty('--glow', String(centre))
      const at = DRIFT * steady + (1 - DRIFT) * stop
      frame = Math.round((lerpAt(VIDEO, at) / 4) * (FRAME_COUNT - 1))
      // Drift the camera a touch while each stop holds so it never sits dead still.
      const breathe = 1 + (steady - Math.floor(steady)) * .025
      zoom = phone ? 1 : lerpAt(ZOOM, stop) * breathe
      fx = lerpAt(FOCUS_X, stop)
      fy = lerpAt(FOCUS_Y, stop)
      if (!reduced) draw()
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update) }
    // The canvas is display:none until motion mode is decided, so size it whenever its box changes.
    const observer = new ResizeObserver(() => { size(); draw() })
    observer.observe(target)

    for (let i = 0; i < FRAME_COUNT; i++) {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => { loaded[i] = true; if (Math.abs(i - frame) < 3 || i === 0) { drawn = ''; draw() } }
      img.src = frameSrc(dir, i)
      frames.push(img)
    }

    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', schedule)
      frames.forEach(img => { img.onload = null })
    }
  }, [])

  const goTo = (index: number) => {
    const el = root.current
    if (!el) return
    if (el.dataset.motion !== 'full') {
      el.querySelectorAll('[data-panel]')[index]?.scrollIntoView({ behavior: 'auto' })
      return
    }
    const height = (el.firstElementChild as HTMLElement).offsetHeight
    const at = Math.max(0, STOPS.indexOf(index) * (HOLD + MOVE) + HOLD / 2 - SKIP)
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - 68 + (el.offsetHeight - height) * (at / UNITS), behavior: 'smooth' })
  }

  return <section id="top" ref={root} className={s.hero} aria-label="Your time for happiness — เรื่องราวของ Nail Time">
    <div className={s.stage}>
      <div className={s.topline}><span>NAIL TIME & SPA</span><span>A LITTLE TIME, JUST FOR YOU.</span><a href="#story">ข้ามเรื่องราว <ArrowUpRight size={12} /></a></div>
      <div className={s.visuals} aria-hidden="true">
        <canvas ref={canvas} className={s.canvas} />
        <div className={s.shade} />
      </div>

      <article data-panel className={`${s.panel} ${s.time}`}>
        <span className={s.kicker}>01 / TIME</span>
        <h1>Because your<br /><em>time matters.</em></h1>
        <p>ในวันที่ทุกอย่างหมุนเร็วขึ้น<br />บางครั้งสิ่งที่เราต้องการที่สุด<br />คือเวลาเล็ก ๆ ให้กับตัวเอง</p>
        <BookButton />
        <button className={s.begin} onClick={() => goTo(1)}><ArrowDown size={15} /> TAKE A LITTLE TIME</button>
      </article>
      <article data-panel className={`${s.panel} ${s.pause}`}>
        <span className={s.kicker}>02 / PAUSE</span>
        <h2>A moment<br /><em>to pause.</em></h2>
        <p>วางทุกอย่างไว้ข้างนอก<br />แล้วให้เวลานี้เป็นของคุณ</p>
        <BookButton />
        <span className={s.whisper}>BREATHE IN. &nbsp; SLOW DOWN.</span>
      </article>
      <article data-panel className={`${s.panel} ${s.beauty}`}>
        <span className={s.kicker}>03 / BEAUTY</span>
        <h2><span className={s.morph}><span>Beauty</span><em>Happiness</em></span><span className={s.subtitle}>is more than what you see.</span></h2>
        <p>ความสวยไม่ใช่แค่สีบนปลายเล็บ<br />แต่คือความรู้สึกดีที่คุณพากลับไปด้วย</p>
        <BookButton />
      </article>
      <article data-panel className={`${s.panel} ${s.craft}`}>
        <span className={s.kicker}>04 / CRAFT</span>
        <h2>Made<br /><em>with care.</em></h2>
        <p>สีเจลพรีเมียม<br />เทคนิคที่ประณีต<br />และความใส่ใจในทุกรายละเอียด</p>
        <BookButton />
        <span className={s.whisper}>EVERY CURVE. EVERY COLOR. EVERY YOU.</span>
      </article>
      <article data-panel className={`${s.panel} ${s.payoff}`}>
        <span className={s.flower} aria-hidden="true">✳</span>
        <span className={s.kicker}>05 / THIS IS YOUR TIME.</span>
        <h2>Your time<br /><em>for happiness.</em></h2>
        <div className={s.brand}>NAIL TIME <span>& SPA</span></div>
        <div className={s.actions}><Link href="/booking">Book Your Time <ArrowUpRight size={17} /></Link><a href="#menu">Explore Our Services <ArrowUpRight size={17} /></a></div>
      </article>

      <div className={s.foreground} aria-hidden="true">
        {BITS.map((b, i) => <span key={i} className={`${s.bit} ${b.kind === 'drop' ? s.drop : s.petal} ${b.phone ? '' : s.wide}`} style={{
          left: `${b.x}%`, top: `${b.y}%`, width: b.size, height: b.size,
          '--speed': b.speed, '--spin': `${b.spin}deg`, filter: b.blur ? `blur(${b.blur}px)` : undefined,
        } as CSSProperties} />)}
      </div>

      <div className={s.bottomline}>
        <span className={s.scrollHint}>SCROLL TO FEEL <ArrowDown size={12} /></span>
        <nav aria-label="ฉากในเรื่องราว" className={s.chapters}>{chapters.map((label, i) => <button key={label} onClick={() => goTo(i)} aria-current={active === i ? 'step' : undefined} aria-label={`ฉาก ${i + 1}: ${label}`}><span>0{i + 1}</span><span>{label}</span></button>)}</nav>
      </div>
      <div className={s.progress} />
    </div>
  </section>
}
