'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function login(_previous: string, form: FormData) {
  const email = String(form.get('email') ?? '').trim()
  const password = String(form.get('password') ?? '')
  const target = String(form.get('redirect') ?? '/')
  if (!email || !password) return 'กรุณากรอกอีเมลและรหัสผ่าน'
  const unavailable = 'เชื่อมต่อระบบเข้าสู่ระบบไม่ได้ กรุณาลองอีกครั้ง'
  try {
    const client = await createClient()
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) {
      if (error.code === 'invalid_credentials') return 'อีเมลหรือรหัสผ่านไม่ถูกต้อง'
      if (error.status === 429) return 'ลองเข้าสู่ระบบหลายครั้งเกินไป กรุณารอสักครู่'
      if (error.code === 'email_not_confirmed') return 'กรุณายืนยันอีเมลก่อนเข้าสู่ระบบ'
      return unavailable
    }
  } catch {
    return unavailable
  }
  redirect(/^\/(?:admin(?:\/[a-z0-9-]+)*|history|booking)?$/.test(target) ? target : '/')
}
