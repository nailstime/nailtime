'use client'

import { useEffect, useState } from 'react'
import { Phone } from 'lucide-react'
import { FacebookIcon, InstagramIcon, LineIcon } from '../site/SocialIcons'
import { BookingLink } from '../site/BookingChoice'
import { SHOP } from '../site/data'
import s from '../site/treatments.module.css'

const contacts = [
  { label: 'โทร', href: SHOP.tel, icon: <Phone size={17} /> },
  { label: 'Facebook', href: SHOP.facebook, icon: <FacebookIcon /> },
  { label: 'Instagram', href: SHOP.instagram, icon: <InstagramIcon /> },
  { label: 'LINE', href: SHOP.line, icon: <LineIcon /> },
]

export function FloatingCTA() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const hero = document.getElementById('top')
    const booking = document.getElementById('book')
    const footer = document.querySelector('footer')
    if (!hero || !booking || !footer) return
    const update = () => {
      const bar = booking.getBoundingClientRect()
      setVisible(hero.getBoundingClientRect().bottom <= 0 &&
        (bar.bottom <= 0 || bar.top >= innerHeight) &&
        footer.getBoundingClientRect().top >= innerHeight)
    }
    const observer = new IntersectionObserver(update)
    for (const element of [hero, booking, footer]) observer.observe(element)
    update()
    return () => observer.disconnect()
  }, [])

  return (
    <nav aria-label="ติดต่อและจองคิว" className={s.dock} inert={!visible}>
      {contacts.map(({ label, href, icon }) => (
        <a key={label} href={href} target={href === SHOP.tel ? undefined : '_blank'} rel="noopener noreferrer">
          {icon}{label}
        </a>
      ))}
      <BookingLink>จองคิว</BookingLink>
    </nav>
  )
}
