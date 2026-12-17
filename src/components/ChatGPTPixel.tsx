'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

declare global {
  interface Window {
    oaiq?: (...args: unknown[]) => void
  }
}

function initialize() {
  if (window.oaiq) return
  // Keep the SDK's queue format while the asynchronous script downloads.
  function queue() {
    // eslint-disable-next-line prefer-rest-params -- match the SDK's IArguments queue
    queue.q.push(arguments)
  }
  queue.q = [] as IArguments[]
  window.oaiq = queue
  window.oaiq('init', {
    pixelId: '4ucjjtxBKmWV6AXX9GDjxM',
    debug: process.env.NODE_ENV === 'development',
  })
  const sdk = document.createElement('script')
  sdk.async = true
  sdk.src = 'https://bzrcdn.openai.com/sdk/oaiq.min.js'
  document.head.appendChild(sdk)
}

export function measureAppointment() {
  try {
    window.oaiq?.('measure', 'appointment_scheduled', { type: 'customer_action' })
  } catch {
    // An unavailable tracker must never interrupt the confirmation flow.
  }
}

export function ChatGPTPixel() {
  const path = usePathname()
  const previous = useRef<string | null>(null)
  useEffect(() => {
    if (previous.current === path) return
    previous.current = path
    if (path !== '/' && path !== '/booking') return
    try {
      initialize()
      const id = path === '/' ? 'home' : 'booking'
      window.oaiq?.('measure', 'page_viewed', {
        type: 'contents', contents: [{ id, content_type: 'page' }],
      })
      if (path === '/booking') {
        window.oaiq?.('measure', 'checkout_started', { type: 'contents' })
      }
    } catch {
      // Browsing must still work when the browser blocks advertising scripts.
    }
  }, [path])
  return null
}
