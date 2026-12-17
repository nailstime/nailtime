'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { GelStudio, HandPreview } from './studio/GelStudio'
import { usePolish } from './BookingChoice'
import { SHADES } from './data'
import s from './story.module.css'
import { StudioBrand } from './Brand'

// Each still has a scroll interval. Give the cap lift and the final hand more room.
const chapters = [
  { label: 'Time', time: 0, start: 0, end: .015 },
  { label: 'Pause', time: 4.6, start: .295, end: .35 },
  { label: 'Beauty', time: 7.1, start: .54, end: .575 },
  { label: 'Craft', time: 9.7, start: .755, end: .79 },
  { label: 'Your time', time: 11.95, start: .945, end: 1 },
]
const ritualChapters = [
  { label:'Prep', time:0, title:'Bare', accent:'perfection.', copy:'เริ่มต้นด้วยการดูแลทรงเล็บอย่างอ่อนโยน' },
  { label:'Tint', time:3.25, title:'Sheer', accent:'syrup glow.', copy:'แต้มสีชมพูระเรื่อ ให้ปลายเล็บดูใสเป็นธรรมชาติ' },
  { label:'Pearl', time:6, title:'Velvet', accent:'& pearl.', copy:'ประกายมุกละเอียด เปลี่ยนไปตามแสงที่ตกกระทบ' },
  { label:'Care', time:9, title:'A drop', accent:'of care.', copy:'หยดออยล์บำรุงผิวรอบเล็บ เติมสัมผัสนุ่มชุ่มชื้น' },
  { label:'Your time', time:9.82, title:'Your quiet', accent:'moment.', copy:'ลองเลือกสีที่ชอบ แล้วจองเวลาสำหรับคุณ' },
]
const subscribe = () => () => {}
const isRitual = () => new URLSearchParams(location.search).get('hero') === 'ritual'
const clamp = (v: number) => Math.max(0, Math.min(1, v))
const ease = (v: number) => { const t = clamp(v); return t * t * (3 - 2 * t) }

function chapterPosition(scroll: number) {
  const next = chapters.findIndex(chapter => scroll < chapter.start)
  if (next < 0) return chapters.length - 1
  const previous = chapters[next - 1]
  const t = clamp((scroll - previous.end) / (chapters[next].start - previous.end))
  // Short acceleration ramps keep the middle of the brush sweep at a steady speed.
  const ramp = .14
  const edge = Math.min(t, 1 - t)
  const offset = (edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2) / (1 - ramp)
  return next - 1 + (t < .5 ? offset : 1 - offset)
}
const BookButton = () => <a href="#reserve" className={s.book}>จองคิว <ArrowUpRight size={15} /></a>

export function StoryHero({ children }: { children: React.ReactNode }) {
  const ritual = useSyncExternalStore(subscribe, isRitual, () => false)
  const steps = ritual ? ritualChapters : chapters
  const track = useRef<HTMLDivElement>(null)
  const scene = useRef<HTMLDivElement>(null)
  const root = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const { polish, choose } = usePolish()
  const shade = polish?.shade ?? SHADES[1]
  const finish = polish?.finish ?? 'gloss'

  useEffect(() => {
    if (isRitual() !== ritual) return
    const el = root.current, film = video.current
    const frame = slot.current
    const runway = track.current, pinned = scene.current
    if (!el || !film || !frame || !runway || !pinned) return
    const booking = pinned.querySelector<HTMLElement>('[data-booking]')!
    const cta = booking.querySelector<HTMLElement>('[data-book-cta]')!
    const media = matchMedia('(prefers-reduced-motion: reduce), (max-height:600px)')
    const preview = new URLSearchParams(location.search).get('hero') === 'velvet'
    const panels = Array.from(el.querySelectorAll<HTMLElement>('[data-panel]'))
    let raf = 0, current = -1, desired = 0
    // Coalesce wheel events while the decoder is still seeking.
    const seek = () => {
      if (!film.seeking && film.readyState >= 1 && Math.abs(film.currentTime - desired) > .019) {
        film.currentTime = desired
      }
    }
    const update = () => {
      raf = 0
      const remaining = runway.getBoundingClientRect().top - 68
      const hold = runway.offsetHeight - pinned.offsetHeight
      const buttonBottom = cta.getBoundingClientRect().bottom - pinned.getBoundingClientRect().top
      // On short screens let the palette pass first, then hold with the booking button in view.
      const lead = Math.max(0, buttonBottom + 68 + 24 - window.innerHeight)
      const distance = -remaining - lead
      const phase = hold ? clamp(distance / hold) : 0
      runway.style.setProperty('--pin-top', (68 - lead) + 'px')
      runway.style.setProperty('--booking-height', booking.offsetHeight + 'px')
      runway.style.setProperty('--drift', (-14 * ease(phase)) + 'px')
      runway.toggleAttribute('data-shine', !media.matches && remaining < 16)
      runway.toggleAttribute('data-glow', !media.matches && distance >= hold * .42)
      const height = film.parentElement!.offsetHeight
      const travel = Math.max(1, el.offsetHeight - height - 68)
      const scroll = media.matches ? 0 : clamp(1 - (remaining - height) / travel)
      const position = chapterPosition(scroll)
      const index = Math.round(position)
      // Move the final frame from its viewport crop to the studio's own photo slot.
      const progress = media.matches ? 1 : clamp(1 - remaining / height)
      const settle = ease(progress)
      const moving = progress > 0 && progress < 1
      const reveal = ease(progress * 2.6)
      const start = film.getBoundingClientRect()
      const end = frame.getBoundingClientRect()
      const filmWidth = Math.max(start.width, start.height * 16 / 9)
      const crop = start.height < height * .8 ? .96 : .74
      el.style.setProperty('--edge-x', (start.width * crop + filmWidth * (.635 - crop)) + 'px')
      el.style.setProperty('--edge-y', (start.height * .6 - filmWidth * 9 / 16 * .1) + 'px')
      const mix = (a: number, b: number) => a + (b - a) * settle
      const inset = ritual && !matchMedia('(max-width:760px), (max-aspect-ratio:1/1)').matches ? start.width * .37 : 0
      frame.style.setProperty('--width', mix(start.width - inset, end.width) + 'px')
      frame.style.setProperty('--height', mix(start.height, end.height) + 'px')
      frame.style.setProperty('--x', moving ? (start.left + inset - end.left) * (1 - settle) + 'px' : '0px')
      frame.style.setProperty('--y', moving ? (68 - end.top) * (1 - settle) + 'px' : '0px')
      frame.style.setProperty('--crop', mix(crop * 100, 98) + '%')
      frame.style.setProperty('--curve', (settle * 120) + 'px')
      frame.style.setProperty('--reveal', String(reveal))
      frame.style.visibility = progress > 0 ? 'visible' : 'hidden'
      el.inert = !media.matches && progress >= 1 / 3
      el.style.setProperty('--exit', String(media.matches ? 0 : ease(progress * 3)))
      el.style.setProperty('--transfer', progress > 0 && !media.matches ? '0' : '1')
      if (current !== index) { current = index; setActive(index) }
      const from = Math.min(3, Math.floor(position))
      const fraction = clamp(position - from)
      desired = steps[from].time + (steps[from + 1].time - steps[from].time) * fraction
      if (ritual) {
        const dark = ease((desired - 7.23) / .3)
        const landing = ease((position - 3.37) / .4)
        el.style.setProperty('--night', String(dark * (1 - landing)))
        el.style.setProperty('--landing', String(landing))
        el.style.setProperty('--float', (1 - landing) * -32 + '%')
        el.style.setProperty('--beam', (position - 1.4) * 100 + '%')
        el.toggleAttribute('data-night', dark * (1 - landing) > .52)
        el.dataset.shot = String(index + 1)
      }
      if (preview && !media.matches) {
        // Keep each shot in place until the next one covers it, in either direction.
        const velvet = ease((position - 1.36) / .36)
        const pearl = ease((position - 2.34) / .36)
        const hand = ease((position - 3.28) / .4)
        const blush = ease((position - .33) / .62) * (1 - ease((position - 1.3) / .53))
        desired = position < 2.35 ? Math.min(7.1, desired + .8 * ease((position - 1.22) / .5)) : desired
        el.style.setProperty('--rose', String(blush))
        el.style.setProperty('--wine-edge', (1 - velvet) * 100 + '%')
        el.style.setProperty('--pearl-edge', (1 - pearl) * 100 + '%')
        el.style.setProperty('--pearl-y', (pearl - 1) * 32 + '%')
        el.style.setProperty('--hand-edge', hand * 100 + '%')
        el.style.setProperty('--hand-y', position < 3 ? '0%' : (hand - 1) * 24 + '%')
        el.toggleAttribute('data-show-wine', velvet > 0 && pearl < 1)
        el.toggleAttribute('data-show-pearl', pearl > 0 && hand < 1)
        el.toggleAttribute('data-wine-top', velvet > .07 && pearl < .07)
        el.toggleAttribute('data-wine-bottom', velvet > .93 && pearl < .93)
        el.style.setProperty('--push', String(ease((position - 2) / .55)))
        el.style.setProperty('--detail', String(ease((position - 2.36) / 1.2)))
        el.toggleAttribute('data-dark', velvet > .52 && pearl < .52)
      }
      seek()
      el.style.setProperty('--glint', String(1 - ease(position * 3)))
      el.style.setProperty('--progress', String(scroll))
      el.style.setProperty('--wash', String(1 - ease((position - 1.2) * 2) + ease((position - 2.2) * 2)))
      // Keep the held frame legible before the second word fades in.
      el.style.setProperty('--happiness', String(ease((position - 2.11) / .12)))
      el.style.setProperty('--beauty', String(1 - ease((position - 2.01) / .11)))
      panels.forEach((panel, i) => {
        const distance = position - i
        const opacity = i === 4 && !media.matches
          ? ease((position - 3.52) / .26) * (1 - ease(progress * 3))
          : 1 - ease((Math.abs(distance) - .22) / .26)
        const landing = preview && !media.matches && i >= 2
          ? ease((position - (i === 4 ? 3.58 : i - .39)) / .17) : 1
        panel.style.setProperty('--alpha', String(opacity * landing))
        panel.style.setProperty('--shift', (-distance * 54) + 'px')
        panel.inert = index !== i || opacity * landing === 0
        panel.setAttribute('aria-hidden', String(panel.inert))
      })
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(update) }
    const motion = () => {
      el.toggleAttribute('data-velvet', preview && !media.matches)
      if (!media.matches) film.src = ritual ? '/hero/ritual.mp4' : '/hero/ivory.mp4'
      else { film.removeAttribute('src'); film.load() }
      update()
    }
    const fallback = () => { if (ritual) el.toggleAttribute('data-stills', true) }
    film.addEventListener('error', fallback)
    film.addEventListener('loadedmetadata', seek)
    film.addEventListener('seeked', seek)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    media.addEventListener('change', motion)
    const resize = new ResizeObserver(schedule)
    resize.observe(pinned)
    motion()
    return () => {
      film.removeEventListener('error', fallback)
      resize.disconnect()
      cancelAnimationFrame(raf)
      film.removeEventListener('loadedmetadata', seek)
      film.removeEventListener('seeked', seek)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      media.removeEventListener('change', motion)
    }
  }, [ritual, steps])

  const goTo = (index: number) => {
    const el = root.current, stage = video.current?.parentElement
    if (!el || !stage) return
    const { start, end } = chapters[index]
    const stop = index === 0 ? 0 : (start + end) / 2
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top + (el.offsetHeight - stage.offsetHeight - 68) * stop, behavior:'smooth' })
  }

  return <>
  <section id="top" data-ritual={ritual || undefined} ref={root} className={s.hero} data-motion="full" aria-label="เรื่องราวของ Nail Time">
    <div className={s.stage}>
      <div className={s.topline}><span>A LITTLE TIME, JUST FOR YOU.</span><a href="#studio">ข้ามไปลองสี <ArrowUpRight size={12} /></a></div>
      <div className={s.visuals} aria-hidden="true">
        <video ref={video} className={s.film} poster={ritual ? "/hero/ritual.webp" : "/hero/ivory.webp"} muted playsInline preload="auto" />
        {ritual && <><div className={s.ritualLight} /><div className={s.rest} /></>}
        <div className={s.shade} />
        <div className={s.blush} />
        <div className={s.velvet} />
        <div className={s.champagne} />
        <div className={s.glint} />
      </div>

      {ritual ? ritualChapters.map(({ label, title, accent, copy }, i) => {
        const Heading = i === 0 ? 'h1' : 'h2'
        return <article key={label} data-panel className={s.panel}>
          <span className={s.kicker}>0{i+1} / {label.toUpperCase()}</span>
          <Heading>{title}<br /><em>{accent}</em></Heading>
          <p>{copy}</p>
          {i === 4 ? <a className={s.book} href="#studio">ลองสีเล็บ <ArrowDown size={15} /></a> : <BookButton />}
        </article>
      }) : <>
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
        <div className={s.brand}><StudioBrand /></div>
        <div className={s.actions}><a href="#reserve">Book Your Time <ArrowUpRight size={17} /></a><a href="#studio">ลองสีเล็บ <ArrowUpRight size={17} /></a></div>
      </article>

      </>}
      <div className={s.bottomline}>
        <span className={s.scrollHint}>SCROLL TO FEEL <ArrowDown size={12} /></span>
        <nav aria-label="ฉากในเรื่องราว" className={s.chapters}>{steps.map(({ label }, i) => <button key={label} onClick={() => goTo(i)} aria-current={active === i ? 'step' : undefined} aria-label={`ฉาก ${i + 1}: ${label}`}><span>0{i + 1}</span><span>{label}</span></button>)}</nav>
      </div>
      <div className={s.progress} />
    </div>
  </section>
  <div id="studio" data-ritual={ritual || undefined} className={s.track} ref={track}>
    <div className={s.scene} ref={scene}>
    <section className={s.studio} aria-labelledby="studio-title">
      <div className={s.photoSlot} ref={slot} role="img" aria-label={`ตัวอย่างสีเล็บ ${shade.th} บนมือ`}>
        <HandPreview key={String(ritual)} ritual={ritual} shade={shade} finish={finish} />
      </div>
      <div className={s.controls}>
        <span className={s.kicker}>02 — THE COLOR PLAYGROUND</span>
        <h2 id="studio-title">Find your<br /><em>kind of color.</em></h2>
        <GelStudio shade={shade} finish={finish} pickShade={next => choose({ shade: next, finish })} pickFinish={next => choose({ shade, finish: next })} />
      </div>
    </section>
    {children}
    </div>
    <div id="reserve" className={s.reserveAnchor} aria-hidden="true" />
  </div>
  </>
}
