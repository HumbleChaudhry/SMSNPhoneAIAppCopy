import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get('code')
  const type = requestUrl.searchParams.get('type')

  try {
    if (code) {
      const cookieStore = cookies()
      const supabase = createRouteHandlerClient({ cookies: () => cookieStore })

      // Exchange the code for a session
      await supabase.auth.exchangeCodeForSession(code)

      // If this is an email confirmation, redirect to the confirmation page
      if (type === 'email_confirmation' || type === 'signup') {
        return NextResponse.redirect(new URL('/auth/confirmed', requestUrl.origin))
      }
    }
  } catch (error) {
    console.error('Error in auth callback:', error)
    // If there's an error, redirect to an error page or home page
    return NextResponse.redirect(new URL('/?error=auth_callback_error', requestUrl.origin))
  }

  // For other auth flows, redirect to the home page or dashboard
  return NextResponse.redirect(requestUrl.origin)
}
