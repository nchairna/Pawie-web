import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { createOTP } from '@/lib/services/otp'

const resendOTPSchema = z.object({
  phone_number: z.string().regex(/^\+62\d{9,12}$/, 'Phone number must be Indonesian format (+62XXXXXXXXXX)'),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = resendOTPSchema.safeParse(body)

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

    // Resend OTP without checking if user exists
    // This is safe because:
    // 1. If user is on OTP page, they've already passed registration (user exists)
    // 2. If user doesn't exist, createOTP will still work (creates OTP record)
    // 3. User existence check happens on /register endpoint, not here
    const result = await createOTP(validated.data.phone_number)

    return NextResponse.json({
      success: true,
      message: 'OTP resent successfully',
      expires_in: result.expiresIn,
    })
  } catch (error) {
    console.error('Error in resend-otp:', error)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to resend OTP' } },
      { status: 500 }
    )
  }
}

