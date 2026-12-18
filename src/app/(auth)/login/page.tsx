import Link from 'next/link'
import LoginForm from './LoginForm'

export default async function LoginPage({ searchParams }: {
  searchParams: Promise<{ redirect?: string; reason?: string }>
}) {
  const { redirect, reason } = await searchParams
  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-6">
      <div className="w-full max-w-md">
        <Link href="/" className="block text-center font-bold text-2xl text-site-dark mb-8">
          Nail Time <span className="text-sand">&amp; Spa</span>
        </Link>
        <LoginForm redirect={redirect ?? "/"} reason={reason} />
      </div>
    </div>
  )
}
