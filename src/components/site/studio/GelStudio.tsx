'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { FINISH_OPTIONS, SHADES } from '../data'
import { classicCrop, ritualCrop, paintPolish, reflectPolish } from './paintPolish'
import styles from '../site.module.css'
import s from '../story.module.css'

type Shade = (typeof SHADES)[number]
type Finish = (typeof FINISH_OPTIONS)[number]['id']
type Selection = { shade: Shade; finish: Finish }

export function HandPreview({ shade, finish, ritual = false }: Selection & { ritual?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const painted = useRef(false)
  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    const photo = new Image()
    const next = document.createElement('canvas')
    next.width = canvas.width
    next.height = canvas.height
    const surface = next.getContext('2d')
    if (!surface) return
    let raf = 0, tilt = 0, ready = false
    const [x0,y0,w,h] = ritual ? ritualCrop : classicCrop
    const draw = () => {
      raf = 0
      ctx.clearRect(x0,y0,w,h)
      ctx.drawImage(next,x0,y0,w,h,x0,y0,w,h)
      if (!reduce.matches) reflectPolish(ctx, finish, tilt, ritual)
    }
    const move = (event: PointerEvent) => {
      if (!ready || reduce.matches || finish === 'matte') return
      const bounds = canvas.getBoundingClientRect()
      if (bounds.bottom < 0 || bounds.top > innerHeight) return
      const x = (event.clientX - bounds.left) / bounds.width
      const y = (event.clientY - bounds.top) / bounds.height
      const value = Math.max(-1, Math.min(1, (x-.6)*2 + (y-.5)*.5))
      if (Math.abs(value-tilt) < .01) return
      tilt = value
      if (!raf) raf = requestAnimationFrame(draw)
    }
    photo.onload = () => {
      surface.drawImage(photo, 0, 0, next.width, next.height)
      if (shade.id !== 'sakura' || finish !== 'gloss') paintPolish(surface, photo, shade.hex, finish, ritual)
      if (!painted.current || reduce.matches) {
        ctx.drawImage(next, 0, 0)
        painted.current = ready = true
        return
      }
      const start = performance.now()
      const wipe = (now: number) => {
        const t = Math.min(1, (now-start)/440)
        if (t >= 1) {
          ready = true
          draw()
          return
        }
        // The diagonal edge follows the brush across the nail beds.
        const edge = x0 - 20 + 820*t
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(x0,y0)
        ctx.lineTo(edge,y0)
        ctx.lineTo(edge-165,y0+h)
        ctx.lineTo(x0,y0+h)
        ctx.clip()
        ctx.drawImage(next, x0,y0,w,h,x0,y0,w,h)
        ctx.restore()
        raf = requestAnimationFrame(wipe)
      }
      raf = requestAnimationFrame(wipe)
    }
    photo.src = ritual ? '/hero/ritual-5.webp' : '/hero/desktop/0193.webp'
    window.addEventListener('pointermove', move, { passive:true })
    return () => {
      photo.onload = null
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', move)
    }
  }, [shade, finish, ritual])
  return <canvas className={s.hand} width={ritual ? 1752 : 1920} height={ritual ? 1314 : 1080} ref={ref} />
}

export function GelStudio({shade, finish, pickShade, pickFinish}: Selection & {
  pickShade: (shade: Shade) => void
  pickFinish: (finish: Finish) => void
}) {
  const finishLabel = FINISH_OPTIONS.find((f) => f.id === finish)!
  const radioKeys = (event: KeyboardEvent<HTMLButtonElement>, index: number, length: number, pick: (index: number) => void) => {
    const direction = ['ArrowRight', 'ArrowDown'].includes(event.key) ? 1 : ['ArrowLeft', 'ArrowUp'].includes(event.key) ? -1 : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? length - 1 : (index + direction + length) % length
    pick(next)
    event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus()
  }

  return (
      <div className={s.palette}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--nt-accent)]">Gel Studio · ลองสีก่อนจอง</p>
          <p className="text-right text-sm text-[var(--nt-ink-2)]" aria-live="polite">
            <span className="font-semibold text-[var(--nt-ink)]">{shade.name}</span> · {finishLabel.th}
          </p>
        </div>

        <div data-shades role="radiogroup" aria-label="เลือกสีเล็บ" className="mt-3 grid grid-cols-8 justify-items-center">
          {SHADES.map((s, index) => (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={shade.id === s.id}
              tabIndex={shade.id === s.id ? 0 : -1}
              onKeyDown={(event) => radioKeys(event, index, SHADES.length, (next) => pickShade(SHADES[next]))}
              aria-label={`${s.name} (${s.th})`}
              title={s.th}
              onClick={() => pickShade(s)}
              className={`${styles.swatchButton} grid h-11 w-full place-items-center rounded-full`}
            >
              <span className={`${styles.swatch} ${shade.id === s.id ? styles.swatchOn : ''}`} style={{ background: s.hex }} />
            </button>
          ))}
        </div>

        <div role="radiogroup" aria-label="เลือกผิวสัมผัส" className="mt-3 grid grid-cols-4 gap-1 rounded-full bg-[var(--nt-paper)] p-1">
          {FINISH_OPTIONS.map((f, index) => (
            <button
              key={f.id}
              type="button"
              role="radio"
              aria-checked={finish === f.id}
              tabIndex={finish === f.id ? 0 : -1}
              onKeyDown={(event) => radioKeys(event, index, FINISH_OPTIONS.length, (next) => pickFinish(FINISH_OPTIONS[next].id))}
              onClick={() => pickFinish(f.id)}
              className={`min-h-10 rounded-full px-2 text-[13px] transition-colors duration-200 ${finish === f.id ? 'bg-[var(--nt-ink)] text-white' : 'text-[var(--nt-ink-2)] hover:bg-white/70'}`}
            >
              {f.th}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-[var(--nt-ink-2)]">
            สีบนจอเป็นโทนตัวอย่าง ช่างผสมให้ตรงโทนได้ที่ร้าน
            <br className="hidden sm:block" /> สีที่เลือกจะปรากฏในหมายเหตุเมื่อจองคิว
          </p>
          <a
            href="#reserve"
            className="group inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[var(--nt-accent)] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#7d4253]"
          >
            เลือกวันจองคิว
            <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
          </a>
        </div>
      </div>
  )
}
