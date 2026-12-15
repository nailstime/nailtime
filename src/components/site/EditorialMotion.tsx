'use client'
import { useRef, useSyncExternalStore } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'
import s from './editorial.module.css'

const reducedQuery = '(prefers-reduced-motion: reduce)'
function subscribeMotion(update: () => void) {
  const media = window.matchMedia(reducedQuery)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export function useSiteReducedMotion() {
  return useSyncExternalStore(subscribeMotion, () => window.matchMedia(reducedQuery).matches, () => false)
}

export function EditorialMotion({ children, className, amount = 50 }: { children: React.ReactNode; className?: string; amount?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useSiteReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [-amount, amount])
  return <motion.div ref={ref} className={className} style={{ position: 'absolute', ...(reduce ? {} : { y }) }}>{children}</motion.div>
}

export function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return <motion.div aria-hidden="true" className={s.progress} style={{ scaleX: scrollYProgress }} />
}
