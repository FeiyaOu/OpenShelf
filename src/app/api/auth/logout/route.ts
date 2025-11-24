import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'

export async function POST(request: NextRequest) {
  try {
    // Clear all authentication cookies
    const cookieStore = await cookies()
    
    // Clear the main auth token
    cookieStore.delete('auth-token')
    
    // Clear any session cookies
    cookieStore.delete('session')
    cookieStore.delete('next-auth.session-token')
    
    // Clear any other auth-related cookies you might have
    cookieStore.delete('user-id')
    
    // Create response with success message
    const response = NextResponse.json({ message: 'Logged out successfully' })
    
    // Set cookies with past expiration to ensure they're cleared
    response.cookies.set('auth-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: new Date(0) // Past date to clear cookie
    })
    
    response.cookies.set('session', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      expires: new Date(0)
    })

    return response
  } catch (error) {
    console.error('Logout API error:', error)
    return NextResponse.json({ error: 'Logout failed' }, { status: 500 })
  }
}

