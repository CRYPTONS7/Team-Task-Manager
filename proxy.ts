import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getTokenFromRequest, getUserFromRequest } from '@/lib/auth'
import {
  AUTH_PAGES,
  isProtectedPage,
  isPublicApiRoute,
} from '@/middleware/route-access'

function clearTokenCookie(response: NextResponse) {
  response.cookies.set('token', '', { path: '/', maxAge: 0 })
  return response
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = getTokenFromRequest(request)

  if (pathname.startsWith('/api')) {
    if (request.method === 'OPTIONS') {
      return NextResponse.next()
    }

    if (isPublicApiRoute(pathname)) {
      return NextResponse.next()
    }

    const user = getUserFromRequest(request)
    if (!user) {
      const response = NextResponse.json(
        { success: false, error: 'Please login to continue' },
        { status: 401 },
      )
      if (token) clearTokenCookie(response)
      return response
    }

    return NextResponse.next()
  }

  const user = getUserFromRequest(request)

  if (user && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  if (pathname === '/') {
    return NextResponse.redirect(
      new URL(user ? '/dashboard' : '/login', request.url),
    )
  }

  if (isProtectedPage(pathname) && !user) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    const response = NextResponse.redirect(loginUrl)
    if (token) clearTokenCookie(response)
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.*|apple-icon.*).*)'],
}
