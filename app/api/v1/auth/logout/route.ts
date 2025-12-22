import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { invalidateSession } from '@/lib/services/session'

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get('session_token')?.value

  if (token) {
    await invalidateSession(token)
  }

  cookieStore.delete('session_token')

  return NextResponse.json({
    success: true,
    message: 'Logged out successfully',
  })
}


