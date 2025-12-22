import { db } from '@/lib/db'
import { otpCodes } from '@/lib/db/schema'
import { eq, and, gt, isNull } from 'drizzle-orm'

export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

export async function createOTP(phoneNumber: string, requirePassword = false) {
  const code = generateOTP()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes

  await db.insert(otpCodes).values({
    phoneNumber,
    code,
    expiresAt,
  })

  // Send OTP via configured provider
  await sendOTP(phoneNumber, code)

  return { expiresIn: 600 }
}

async function sendOTP(phoneNumber: string, code: string) {
  const provider = process.env.OTP_SMS_PROVIDER || 'mock'

  switch (provider) {
    case 'whatsapp':
      await sendWhatsAppOTP(phoneNumber, code)
      break
    case 'sms':
      await sendSMSOTP(phoneNumber, code)
      break
    case 'mock':
    default:
      // Development: log to console
      console.log(`\n[OTP] Phone: ${phoneNumber}`)
      console.log(`[OTP] Code: ${code}`)
      console.log(`[OTP] Expires in: 10 minutes\n`)
      break
  }
}

async function sendWhatsAppOTP(phoneNumber: string, code: string) {
  // WhatsApp Cloud API implementation
  // See: https://developers.facebook.com/docs/whatsapp/cloud-api
  const whatsappApiUrl = `https://graph.facebook.com/v18.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN

  if (!accessToken || !process.env.WHATSAPP_PHONE_NUMBER_ID) {
    console.warn('WhatsApp credentials not configured, falling back to mock')
    console.log(`[OTP] ${phoneNumber}: ${code}`)
    return
  }

  try {
    const response = await fetch(whatsappApiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: phoneNumber.replace(/^\+/, ''),
        type: 'template',
        template: {
          name: 'otp_template', // Configure in Meta Business Manager
          language: { code: 'en' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: code },
              ],
            },
          ],
        },
      }),
    })

    if (!response.ok) {
      throw new Error(`WhatsApp API error: ${response.statusText}`)
    }
  } catch (error) {
    console.error('Failed to send WhatsApp OTP:', error)
    // Fallback to console log in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`[OTP FALLBACK] ${phoneNumber}: ${code}`)
    }
    throw error
  }
}

async function sendSMSOTP(phoneNumber: string, code: string) {
  // SMS provider implementation (Twilio, etc.)
  // Placeholder for future SMS support
  console.log(`[SMS OTP] ${phoneNumber}: ${code}`)
}

export async function verifyOTP(
  phoneNumber: string,
  code: string
): Promise<boolean> {
  const otp = await db
    .select()
    .from(otpCodes)
    .where(
      and(
        eq(otpCodes.phoneNumber, phoneNumber),
        eq(otpCodes.code, code),
        isNull(otpCodes.verifiedAt),
        gt(otpCodes.expiresAt, new Date())
      )
    )
    .limit(1)

  if (!otp.length) return false

  await db
    .update(otpCodes)
    .set({ verifiedAt: new Date() })
    .where(eq(otpCodes.id, otp[0].id))

  return true
}

