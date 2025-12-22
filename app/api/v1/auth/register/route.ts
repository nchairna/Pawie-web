import { NextRequest, NextResponse } from 'next/server'
import { registerSchema } from '@/lib/validations/auth'
import { findUserByPhone, createUser } from '@/lib/services/user'
import { createOTP } from '@/lib/services/otp'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = registerSchema.safeParse(body)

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
    const existing = await findUserByPhone(validated.data.phone_number)
    if (existing) {
      return NextResponse.json(
        {
          error: {
            code: 'USER_EXISTS',
            message: 'User with this phone number already exists. Please login instead.',
          },
        },
        { status: 409 }
      )
    }

    // Create user account (password will be stored)
    const user = await createUser(
      validated.data.phone_number,
      validated.data.password,
      validated.data.name
    )

    // Send OTP to verify phone number
    const otpResult = await createOTP(validated.data.phone_number)

    return NextResponse.json(
      {
        success: true,
        message: 'Account created. Please verify OTP to complete registration.',
        user: {
          id: user.id,
          phone_number: user.phoneNumber,
          name: user.name,
        },
        expires_in: otpResult.expiresIn,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Error in register:', error)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to register user' } },
      { status: 500 }
    )
  }
}


