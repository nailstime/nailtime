'use client'
import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { dayClosed, shopNow, type Rule } from './closures'
import type { Database } from '@/types/database'

type Schedule = {
  public: {
    Tables: Pick<Database['public']['Tables'], 'shop_closures'>
    Views: Record<string, never>
    Functions: Record<string, never>
  }
}

export function closureTable() {
  return createClient<Schedule>().from('shop_closures')
}

export function useClosures() {
  const [rules, setRules] = useState<Rule[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const reload = useCallback(async () => {
    const { data, error } = await closureTable().select('*')
      .or('ends_on.is.null,ends_on.gte.' + shopNow().date).order('starts_on')
    if (!error) setRules(data ?? [])
    setState(error ? 'error' : 'ready')
  }, [])
  useEffect(() => {
    const refresh = () => { if (!document.hidden) void reload() }
    refresh()
    document.addEventListener('visibilitychange', refresh)
    return () => document.removeEventListener('visibilitychange', refresh)
  }, [reload])
  return { rules, state, reload, isClosed: (date: string) => dayClosed(rules, date) }
}
