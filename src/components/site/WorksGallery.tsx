'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { useSiteReducedMotion } from './EditorialMotion'
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { BookingLink } from './BookingChoice'
import s from './editorial.module.css'
import { WORKS, COLLECTIONS } from './data'

export function WorksGallery() {
  const reduce = useSiteReducedMotion()
  const [active, setActive] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = dialog.current
    if (!d) return
    if (active !== null && !d.open) d.showModal()
    if (active === null && d.open) d.close()
  }, [active])

  const step = (dir: number) => setActive((i) => (i === null ? i : (i + dir + WORKS.length) % WORKS.length))

  return (
    <>
      <div className={s.collectionGrid}>
        {WORKS.map((src, i) => (
          <motion.button
            key={src}
            type="button"
            onClick={() => setActive(i)}
            initial={false}
            whileInView={reduce ? undefined : { y: [14, 0], opacity: [.72, 1] }}
            viewport={{ once: true, amount: .12 }}
            transition={{ duration: .65, delay: (i % 2) * .1 }}
            aria-label={'ดูผลงาน ' + COLLECTIONS[i]}
          >
            <Image src={src} alt={`ผลงานทำเล็บเจลลาย ${COLLECTIONS[i]} — Nail Time & Spa ดอนหัวฬอ ชลบุรี`} fill sizes={i === 0 ? '55vw' : '35vw'} />
            <span><small>0{i+1}</small> {COLLECTIONS[i]}</span>
          </motion.button>
        ))}
      </div>

      <dialog
        ref={dialog}
        onClose={() => setActive(null)}
        onClick={(e) => e.target === e.currentTarget && setActive(null)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1)
          if (e.key === 'ArrowLeft') step(-1)
        }}
        className="m-auto max-h-[92svh] w-[min(92vw,720px)] overflow-visible bg-transparent p-0 backdrop:bg-[#1c150f]/85 backdrop:backdrop-blur-sm"
        aria-label="ผลงานแบบเต็มจอ"
      >
        {active !== null && (
          <div className="relative">
            <div className="relative aspect-[4/5] max-h-[63svh] w-full overflow-hidden rounded-2xl">
              <Image src={WORKS[active]} alt={`ผลงานทำเล็บเจลลาย ${COLLECTIONS[active]} — Nail Time & Spa ดอนหัวฬอ ชลบุรี`} fill sizes="720px" className="object-contain" />
            </div>
            <div className={s.lookCaption}>
              <span>{COLLECTIONS[active]}</span>
              <BookingLink href={'/booking?work=' + (active + 1)}>จองลายนี้ ↗</BookingLink>
            </div>
            <div className="mt-3 flex items-center justify-between text-white">
              <button type="button" onClick={() => step(-1)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="ผลงานก่อนหน้า">
                <ChevronLeft size={20} />
              </button>
              <span className="text-sm tabular-nums">{active + 1} / {WORKS.length}</span>
              <button type="button" onClick={() => step(1)} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="ผลงานถัดไป">
                <ChevronRight size={20} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setActive(null)}
              className="absolute top-2 right-2 grid h-11 w-11 place-items-center rounded-full bg-black/50 text-white hover:bg-black/70"
              aria-label="ปิด"
              autoFocus
            >
              <X size={20} />
            </button>
          </div>
        )}
      </dialog>
    </>
  )
}
