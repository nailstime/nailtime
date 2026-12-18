'use client'
import { useActionState } from 'react'
import { login } from './actions'
import Link from 'next/link'

export default function LoginForm({ redirect, reason }: { redirect: string; reason?: string }) {
  const [error, submit, loading] = useActionState(login, '')
  const notice = reason === 'role' ? 'เข้าสู่ระบบแล้ว แต่บัญชีนี้ไม่มีสิทธิ์ผู้ดูแล' :
    reason === 'profile' ? 'ตรวจสอบสิทธิ์ไม่ได้ กรุณาลองอีกครั้ง' : ''

  return (
    <div className="bg-white rounded-2xl p-8 shadow-sm border border-sand/20">
      <h1 className="text-xl font-bold mb-6">เข้าสู่ระบบ</h1>
      <form action={submit} className="flex flex-col gap-4">
        <input type="hidden" name="redirect" value={redirect} />
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-widest text-site-gray">อีเมล</label>
          <input type="email" required name="email" autoComplete="username"
            className="border border-sand/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-sand transition-colors" />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-widest text-site-gray">รหัสผ่าน</label>
          <input type="password" required name="password" autoComplete="current-password"
            className="border border-sand/30 rounded-lg px-4 py-3 text-sm outline-none focus:border-sand transition-colors" />
        </div>
        {(error || notice) && <p role="alert" className="text-red-700 text-sm">{error || notice}</p>}
        <button type="submit" disabled={loading}
          className="rounded-full bg-sand text-white text-xs font-medium tracking-widest uppercase py-3.5 hover:bg-sand-dark transition-all disabled:opacity-50 mt-2">
          {loading ? 'กำลังเข้าสู่ระบบ...' : 'เข้าสู่ระบบ'}
        </button>
      </form>
      <p className="text-center text-sm text-site-gray mt-6">
        ยังไม่มีบัญชี?{' '}
        <Link href="/register" className="text-sand font-semibold">สมัครสมาชิก</Link>
      </p>
    </div>
  )
}
