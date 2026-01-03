import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { jwtVerify } from 'jose'

// Define protected routes that require authentication
const protectedRoutes = [
  '/cart',
  '/checkout', 
  '/account',
  '/admin',
  '/orders'
]

// Public routes that don't require authentication
const publicRoutes = [
  '/',
  '/books',
  '/login',
  '/register',
  '/api/books',
  '/api/auth/login',
  '/api/auth/register'
]

// Function to verify JWT token using existing auth approach
async function verifyToken(token: string): Promise<boolean> {
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'your-secret-key')
    await jwtVerify(token, secret)
    return true
  } catch (error) {
    return false
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Skip middleware for API routes (except auth routes), static files, and Next.js internals
  if (
    pathname.startsWith('/api/') && 
    !pathname.startsWith('/api/auth/') ||
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }
  
  // Check if the route needs protection
  const isProtectedRoute = protectedRoutes.some(route => 
    pathname.startsWith(route)
  )
  
  const isPublicRoute = publicRoutes.some(route => 
    pathname === route || pathname.startsWith(route)
  )
  
  if (isProtectedRoute) {
    // Check for auth token in cookies (using existing cookie name)
    const authToken = request.cookies.get('token')?.value
    
    let isAuthenticated = false
    
    // Verify JWT token if present
    if (authToken) {
      isAuthenticated = await verifyToken(authToken)
    }
    
    // If not authenticated, redirect to login with the intended path
    if (!isAuthenticated) {
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      
      // Use 302 redirect for temporary redirect
      const response = NextResponse.redirect(loginUrl, 302)
      
      // Clear any invalid auth cookies
      if (authToken) {
        response.cookies.delete('token')
      }
      
      return response
    }
  }
  
  // For authenticated users trying to access login/register pages, redirect to home
  if (pathname === '/login' || pathname === '/register') {
    const authToken = request.cookies.get('token')?.value
    
    if (authToken) {
      const isAuthenticated = await verifyToken(authToken)
      if (isAuthenticated) {
        return NextResponse.redirect(new URL('/', request.url))
      }
    }
  }
  
  return NextResponse.next()
}

// Configure which paths this middleware should run on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes, except auth)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api/(?!auth)|_next/static|_next/image|favicon.ico).*)',
  ]
}