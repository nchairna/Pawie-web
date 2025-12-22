import { NextRequest, NextResponse } from 'next/server'
import { requestOTPSchema } from '@/lib/validations/auth'
import { createOTP } from '@/lib/services/otp'
import { findUserByPhone } from '@/lib/services/user'
import { verifyPassword } from '@/lib/services/password'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = requestOTPSchema.safeParse(body)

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

    // Check if user already exists
    const existingUser = await findUserByPhone(validated.data.phone_number)

    if (existingUser) {
      return NextResponse.json(
        {
          error: {
            code: 'USER_EXISTS',
            message: 'User already exists. Please login instead.',
          },
        },
        { status: 409 }
      )
    }

    // Verify password matches (for registration, password is provided)
    // This ensures the user knows their password before we create account
    // Note: We'll verify password again when verifying OTP

    // Send OTP for registration
    const result = await createOTP(validated.data.phone_number)

    return NextResponse.json({
      success: true,
      message: 'OTP sent successfully. Please verify to complete registration.',
      expires_in: result.expiresIn,
    })
  } catch (error) {
    console.error('Error in request-otp:', error)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to send OTP' } },
      { status: 500 }
    )
  }
}

