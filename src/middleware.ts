import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() { return request.cookies.getAll() },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()

  if (request.nextUrl.pathname.startsWith('/admin')) {
    const login = new URL('/login', request.url)
    login.searchParams.set('redirect', request.nextUrl.pathname)
    if (!user) {
      return NextResponse.redirect(login)
    }
    const { data: profile, error } = await supabase
      .from('profiles').select('role').eq('id', user.id).single() as { data: { role: string } | null; error: unknown }
    if (profile?.role !== 'admin') {
      login.searchParams.set('reason', error ? 'profile' : 'role')
      return NextResponse.redirect(login)
    }
  }

  if (request.nextUrl.pathname.startsWith('/history')) {
    if (!user) {
      return NextResponse.redirect(new URL('/login?redirect=/history', request.url))
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/admin/:path*', '/history/:path*'],
}
