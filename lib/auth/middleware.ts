import { cookies } from 'next/headers'
import { validateSession } from '@/lib/services/session'
import { NextRequest } from 'next/server'

export async function requireAuth(request?: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get('session_token')?.value

  if (!token) {
    throw new Error('UNAUTHORIZED')
  }

  const user = await validateSession(token)

  if (!user) {
    throw new Error('UNAUTHORIZED')
  }

  return user
}

export async function requireAdmin(request?: NextRequest) {
  const user = await requireAuth(request)

  if (user.role !== 'admin') {
    throw new Error('FORBIDDEN')
  }

  return user
}


