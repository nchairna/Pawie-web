import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { verifyOTPSchema } from '@/lib/validations/auth'
import { verifyOTP } from '@/lib/services/otp'
import { findUserByPhone } from '@/lib/services/user'
import { createSession } from '@/lib/services/session'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = verifyOTPSchema.safeParse(body)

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

    const isValid = await verifyOTP(
      validated.data.phone_number,
      validated.data.code
    )

    if (!isValid) {
      return NextResponse.json(
        { error: { code: 'OTP_INVALID', message: 'Invalid or expired OTP' } },
        { status: 401 }
      )
    }

    // User should exist (created during registration)
    const user = await findUserByPhone(validated.data.phone_number)
    
    if (!user) {
      return NextResponse.json(
        { 
          error: { 
            code: 'REGISTRATION_INCOMPLETE', 
            message: 'User not found. Please complete registration.' 
          } 
        },
        { status: 404 }
      )
    }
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
      message: 'Registration completed successfully',
      user: {
        id: user.id,
        phone_number: user.phoneNumber,
        name: user.name,
        role: user.role,
      },
      expires_at: expiresAt.toISOString(),
    })
  } catch (error) {
    console.error('Error in verify-otp:', error)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to verify OTP' } },
      { status: 500 }
    )
  }
}

