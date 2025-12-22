import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { loginSchema } from '@/lib/validations/auth'
import { findUserByPhone } from '@/lib/services/user'
import { verifyPassword } from '@/lib/services/password'
import { createSession } from '@/lib/services/session'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = loginSchema.safeParse(body)

    if (!validated.success) {
      return NextResponse.json(
        {
          error: {
            code: 'VALIDATION_ERROR',
            message: validated.error.errors[0]?.message || 'Invalid request',
          },
        },
        { status: 400 }
      )
    }

    // Find user by phone number
    const user = await findUserByPhone(validated.data.phone_number)
    
    if (!user) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid phone number or password',
          },
        },
        { status: 401 }
      )
    }

    // Verify password
    if (!user.passwordHash) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid phone number or password',
          },
        },
        { status: 401 }
      )
    }

    const isValidPassword = await verifyPassword(
      validated.data.password,
      user.passwordHash
    )

    if (!isValidPassword) {
      return NextResponse.json(
        {
          error: {
            code: 'INVALID_CREDENTIALS',
            message: 'Invalid phone number or password',
          },
        },
        { status: 401 }
      )
    }

    // Create session
    const ipAddress =
      request.headers.get('x-forwarded-for') ||
      request.headers.get('x-real-ip') ||
      undefined
    const userAgent = request.headers.get('user-agent') || undefined

    const { token, expiresAt } = await createSession(
      user.id,
      ipAddress,
      userAgent
    )

    const cookieStore = await cookies()
    cookieStore.set('session_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 30 * 24 * 60 * 60, // 30 days
      path: '/',
    })

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        phone_number: user.phoneNumber,
        name: user.name,
        role: user.role,
      },
      expires_at: expiresAt.toISOString(),
    })
  } catch (error) {
    console.error('Error in login:', error)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to login' } },
      { status: 500 }
    )
  }
}


