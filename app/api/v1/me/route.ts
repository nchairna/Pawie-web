import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/auth/middleware'

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request)

    return NextResponse.json({
      id: user.id,
      phone_number: user.phoneNumber,
      name: user.name,
      role: user.role,
      email: user.email,
      created_at: user.createdAt,
    })
  } catch (error: unknown) {
    const err = error as { message?: string }
    if (err.message === 'UNAUTHORIZED') {
      return NextResponse.json(
        { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
        { status: 401 }
      )
    }

    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to get user' } },
      { status: 500 }
    )
  }
}


