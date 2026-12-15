'use client'

import { useEffect, useRef, type KeyboardEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { FINISH_OPTIONS, SHADES } from '../data'
import { paintPolish } from './paintPolish'
import styles from '../site.module.css'
import s from '../story.module.css'

type Shade = (typeof SHADES)[number]
type Finish = (typeof FINISH_OPTIONS)[number]['id']
type Selection = { shade: Shade; finish: Finish }

export function HandPreview({ shade, finish }: Selection) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    const photo = new Image()
    photo.onload = () => {
      ctx.drawImage(photo, 0, 0, 1920, 1080)
      if (shade.id !== 'sakura' || finish !== 'gloss') paintPolish(ctx, photo, shade.hex, finish)
    }
    photo.src = '/hero/desktop/0193.webp'
    return () => { photo.onload = null }
  }, [shade, finish])
  return <canvas className={s.hand} width={1920} height={1080} ref={ref} />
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
            <br className="hidden sm:block" /> แจ้งชื่อสี <strong className="text-[var(--nt-ink)]">{shade.name}</strong> ตอนมาทำได้เลย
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
