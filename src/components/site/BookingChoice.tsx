'use client'

import Link from 'next/link'
import { createContext, useContext, useState, type ComponentProps, type ReactNode } from 'react'
import { SHADES, FINISH_OPTIONS } from './data'

type Polish = {
  shade: (typeof SHADES)[number]
  finish: (typeof FINISH_OPTIONS)[number]['id']
}

const Choice = createContext<{
  polish: Polish | null
  choose: (value: Polish) => void
}>({ polish: null, choose: () => {} })

export function BookingChoice({ children }: { children: ReactNode }) {
  const [polish, choose] = useState<Polish | null>(null)
  return <Choice.Provider value={{ polish, choose }}>{children}</Choice.Provider>
}

export function usePolish() {
  return useContext(Choice)
}

// Only include a colour after the customer explicitly interacts with the palette.
export function BookingLink({ href = '/booking', ...props }: Omit<ComponentProps<typeof Link>, 'href'> & { href?: string }) {
  const { polish } = usePolish()
  const suffix = polish ? (href.includes('?') ? '&' : '?') + new URLSearchParams({
    shade: polish.shade.id, finish: polish.finish,
  }) : ''
  return <Link {...props} href={href + suffix} />
}
