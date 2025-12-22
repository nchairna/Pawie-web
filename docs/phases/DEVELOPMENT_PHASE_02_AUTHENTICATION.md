# Phase 2: Authentication System

**Product:** Pawie 🐾  
**Phase:** Phase 2 - Authentication  
**Estimated Duration:** 2-3 days  
**Prerequisites:** Phase 1 completed

---

## Overview

Implement secure phone number + password authentication system with OTP verification during registration only.

**Authentication Flow:**
- **Registration:** Phone + Password + Name → OTP sent → Verify OTP → Account created & logged in
- **Login:** Phone + Password → Logged in immediately (no OTP required)

**Goal:** Users register with phone verification (OTP), then log in with just phone + password. Sessions are managed securely. This follows industry-standard web authentication practices.

---

## Prerequisites

- ✅ Phase 1 completed
- ✅ Database schema includes `users`, `otp_codes`, `sessions` tables
- ✅ Environment variables configured

---

## Tasks

### Task 2.1: Create OTP Service

**Objective:** Build channel-agnostic OTP generation and validation service with WhatsApp support

**What is OTP?**
- One-Time Password: Temporary 6-digit code sent to phone
- Purpose: Verify phone number ownership during registration
- Expires: 10 minutes from creation
- Single-use: Once verified, cannot be reused
- Security: Proves user controls the phone number

**Steps:**
1. Create `lib/services/otp.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { otpCodes } from '@/lib/db/schema'
   import { eq, and, gt, isNull } from 'drizzle-orm'

   export function generateOTP(): string {
     return Math.floor(100000 + Math.random() * 900000).toString()
   }

   export async function createOTP(phoneNumber: string) {
     const code = generateOTP()
     const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
     
     await db.insert(otpCodes).values({
       phone_number: phoneNumber,
       code,
       expires_at: expiresAt,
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
         console.log(`[OTP] ${phoneNumber}: ${code}`)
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
           'Authorization': `Bearer ${accessToken}`,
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
                   { type: 'text', text: code }
                 ]
               }
             ]
           }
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

   export async function verifyOTP(phoneNumber: string, code: string): Promise<boolean> {
     const otp = await db.select()
       .from(otpCodes)
       .where(and(
         eq(otpCodes.phone_number, phoneNumber),
         eq(otpCodes.code, code),
         isNull(otpCodes.verified_at),
         gt(otpCodes.expires_at, new Date())
       ))
       .limit(1)
     
     if (!otp.length) return false
     
     await db.update(otpCodes)
       .set({ verified_at: new Date() })
       .where(eq(otpCodes.id, otp[0].id))
     
     return true
   }
   ```

**Checklist:**
- [x] OTP generation function created
- [x] OTP creation function created (requires password verification)
- [x] OTP verification function created
- [x] Password hashing service created
- [x] Functions are channel-agnostic (no Next.js imports)

---

### Task 2.2: Create Session Service

**Objective:** Build session management service

**Steps:**
1. Create `lib/services/session.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { sessions, users } from '@/lib/db/schema'
   import { eq, and, gt } from 'drizzle-orm'
   import { randomUUID } from 'crypto'

   export async function createSession(userId: string, ipAddress?: string) {
     const token = randomUUID()
     const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
     
     await db.insert(sessions).values({
       user_id: userId,
       token,
       expires_at: expiresAt,
       ip_address: ipAddress,
       created_at: new Date(),
       last_used_at: new Date(),
     })
     
     return { token, expiresAt }
   }

   export async function validateSession(token: string) {
     const session = await db.select()
       .from(sessions)
       .where(and(
         eq(sessions.token, token),
         gt(sessions.expires_at, new Date())
       ))
       .limit(1)
     
     if (!session.length) return null
     
     // Update last_used_at
     await db.update(sessions)
       .set({ last_used_at: new Date() })
       .where(eq(sessions.id, session[0].id))
     
     const user = await db.select()
       .from(users)
       .where(eq(users.id, session[0].user_id))
       .limit(1)
     
     return user[0] || null
   }

   export async function invalidateSession(token: string) {
     await db.delete(sessions)
       .where(eq(sessions.token, token))
   }
   ```

**Checklist:**
- [x] Session creation function created
- [x] Session validation function created
- [x] Session invalidation function created
- [x] Functions update last_used_at

---

### Task 2.3: Create User Service

**Objective:** Build user management service

**Steps:**
1. Create `lib/services/user.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { users } from '@/lib/db/schema'
   import { eq } from 'drizzle-orm'

   export async function findOrCreateUser(phoneNumber: string, name?: string) {
     const existing = await db.select()
       .from(users)
       .where(eq(users.phone_number, phoneNumber))
       .limit(1)
     
     if (existing.length) {
       return existing[0]
     }
     
     const [newUser] = await db.insert(users).values({
       phone_number: phoneNumber,
       name: name || null,
       role: 'customer',
     }).returning()
     
     return newUser
   }

   export async function getUserById(userId: string) {
     const [user] = await db.select()
       .from(users)
       .where(eq(users.id, userId))
       .limit(1)
     
     return user || null
   }
   ```

**Checklist:**
- [x] User registration function created (with password)
- [x] User find by phone function created
- [x] Get user by ID function created
- [x] Password hashing implemented
- [x] Functions are channel-agnostic

---

### Task 2.4: Create Auth Validation Schemas

**Objective:** Define Zod schemas for request validation

**Steps:**
1. Create `lib/validations/auth.ts`:
   ```typescript
   import { z } from 'zod'

   export const requestOTPSchema = z.object({
     phone_number: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format'),
   })

   export const verifyOTPSchema = z.object({
     phone_number: z.string().regex(/^\+?[1-9]\d{1,14}$/),
     code: z.string().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
   })
   ```

**Checklist:**
- [x] Request OTP schema created (includes password)
- [x] Verify OTP schema created
- [x] Register schema created (phone + password)
- [x] Phone number validation included
- [x] Password validation included (min 6 characters)
- [x] OTP code validation included

---

### Task 2.5: Create Auth API Routes

**Objective:** Build API endpoints for authentication

**Steps:**
1. Create `app/api/v1/auth/request-otp/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requestOTPSchema } from '@/lib/validations/auth'
   import { createOTP } from '@/lib/services/otp'

   export async function POST(request: NextRequest) {
     try {
       const body = await request.json()
       const validated = requestOTPSchema.safeParse(body)
       
       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 400 }
         )
       }
       
       const result = await createOTP(validated.data.phone_number)
       
       return NextResponse.json({
         success: true,
         message: 'OTP sent successfully',
         expires_in: result.expiresIn,
       })
     } catch (error) {
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to send OTP' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/auth/verify-otp/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { cookies } from 'next/headers'
   import { verifyOTPSchema } from '@/lib/validations/auth'
   import { verifyOTP } from '@/lib/services/otp'
   import { findOrCreateUser } from '@/lib/services/user'
   import { createSession } from '@/lib/services/session'

   export async function POST(request: NextRequest) {
     try {
       const body = await request.json()
       const validated = verifyOTPSchema.safeParse(body)
       
       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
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
       
       const user = await findOrCreateUser(validated.data.phone_number)
       const { token, expiresAt } = await createSession(user.id)
       
       const cookieStore = await cookies()
       cookieStore.set('session_token', token, {
         httpOnly: true,
         secure: process.env.NODE_ENV === 'production',
         sameSite: 'strict',
         maxAge: 30 * 24 * 60 * 60,
         path: '/',
       })
       
       return NextResponse.json({
         success: true,
         user: {
           id: user.id,
           phone_number: user.phone_number,
           name: user.name,
           role: user.role,
         },
         expires_at: expiresAt.toISOString(),
       })
     } catch (error) {
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to verify OTP' } },
         { status: 500 }
       )
     }
   }
   ```

3. Create `app/api/v1/auth/logout/route.ts`:
   ```typescript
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
   ```

**Checklist:**
- [x] POST /auth/register endpoint created
- [x] POST /auth/request-otp endpoint created (requires password)
- [x] POST /auth/verify-otp endpoint created
- [x] POST /auth/logout endpoint created
- [x] Password verification implemented
- [x] Cookie handling implemented
- [x] Error handling implemented

---

### Task 2.6: Create Auth Middleware

**Objective:** Build middleware to protect routes

**Steps:**
1. Create `lib/auth/middleware.ts`:
   ```typescript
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
   ```

**Checklist:**
- [x] requireAuth function created
- [x] requireAdmin function created
- [x] Error handling implemented

---

### Task 2.7: Create Login Page

**Objective:** Build user-facing login page

**Steps:**
1. Create `app/(auth)/login/page.tsx`:
   ```typescript
   'use client'

   import { useState } from 'react'
   import { useRouter } from 'next/navigation'

   export default function LoginPage() {
     const [step, setStep] = useState<'phone' | 'otp'>('phone')
     const [phoneNumber, setPhoneNumber] = useState('')
     const [otp, setOtp] = useState('')
     const [loading, setLoading] = useState(false)
     const router = useRouter()

     const handleRequestOTP = async (e: React.FormEvent) => {
       e.preventDefault()
       setLoading(true)
       
       try {
         const res = await fetch('/api/v1/auth/request-otp', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ phone_number: phoneNumber }),
         })
         
         if (res.ok) {
           setStep('otp')
         }
       } catch (error) {
         console.error(error)
       } finally {
         setLoading(false)
       }
     }

     const handleVerifyOTP = async (e: React.FormEvent) => {
       e.preventDefault()
       setLoading(true)
       
       try {
         const res = await fetch('/api/v1/auth/verify-otp', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ phone_number: phoneNumber, code: otp }),
         })
         
         if (res.ok) {
           router.push('/shop')
         }
       } catch (error) {
         console.error(error)
       } finally {
         setLoading(false)
       }
     }

     return (
       <div className="container mx-auto px-4 py-8 max-w-md">
         <h1 className="text-3xl font-bold mb-6">Login</h1>
         
         {step === 'phone' ? (
           <form onSubmit={handleRequestOTP}>
             <input
               type="tel"
               value={phoneNumber}
               onChange={(e) => setPhoneNumber(e.target.value)}
               placeholder="Phone number"
               className="w-full p-3 border rounded mb-4"
               required
             />
             <button
               type="submit"
               disabled={loading}
               className="w-full bg-blue-600 text-white p-3 rounded"
             >
               {loading ? 'Sending...' : 'Send OTP'}
             </button>
           </form>
         ) : (
           <form onSubmit={handleVerifyOTP}>
             <p className="mb-4">OTP sent to {phoneNumber}</p>
             <input
               type="text"
               value={otp}
               onChange={(e) => setOtp(e.target.value)}
               placeholder="Enter 6-digit OTP"
               className="w-full p-3 border rounded mb-4"
               maxLength={6}
               required
             />
             <button
               type="submit"
               disabled={loading}
               className="w-full bg-blue-600 text-white p-3 rounded"
             >
               {loading ? 'Verifying...' : 'Verify OTP'}
             </button>
             <button
               type="button"
               onClick={() => setStep('phone')}
               className="w-full mt-2 text-blue-600"
             >
               Change phone number
             </button>
           </form>
         )}
       </div>
     )
   }
   ```

**Checklist:**
- [x] Login page created
- [x] Phone number input implemented (with Indonesian format normalization)
- [x] Password input implemented
- [x] OTP input implemented (for registration)
- [x] Three-step flow working (login/register → OTP → logged in)
- [x] Error handling implemented
- [x] Loading states implemented
- [x] Registration flow integrated

---

### Task 2.8: Create GET /me Endpoint

**Objective:** Build endpoint to get current user

**Steps:**
1. Create `app/api/v1/me/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'

   export async function GET(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       
       return NextResponse.json({
         id: user.id,
         phone_number: user.phone_number,
         name: user.name,
         role: user.role,
         email: user.email,
         created_at: user.created_at,
       })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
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
   ```

**Checklist:**
- [x] GET /me endpoint created
- [x] Authentication check implemented
- [x] User data returned correctly

---

## Testing

### Manual Testing

1. **Register:**
   - Navigate to `/register` or `/login`
   - Enter phone number and password
   - Click "Register"
   - Account created

2. **Request OTP:**
   - Navigate to `/login`
   - Enter phone number and password
   - Click "Send OTP"
   - Password verified before OTP sent
   - Check console for OTP code
   - Verify OTP code in database

3. **Verify OTP:**
   - Enter OTP code
   - Click "Verify OTP"
   - Should redirect to `/shop`
   - Check cookie is set
   - Verify session in database

4. **Get Current User:**
   - Call `GET /api/v1/me`
   - Should return user data
   - Test without cookie (should return 401)

5. **Logout:**
   - Call `POST /api/v1/auth/logout`
   - Cookie should be deleted
   - Session should be invalidated

---

## Checklist Summary

### Services
- [x] OTP service created
- [x] Session service created
- [x] User service created (with password support)
- [x] Password hashing service created
- [x] All services are channel-agnostic

### API Routes
- [x] POST /auth/register created
- [x] POST /auth/login created (phone + password, no OTP)
- [x] POST /auth/request-otp created (for registration only)
- [x] POST /auth/verify-otp created
- [x] POST /auth/logout created
- [x] GET /me created

### Validation
- [x] Register schema created (phone + password)
- [x] Request OTP schema created (phone + password)
- [x] Verify OTP schema created
- [x] Password validation working correctly
- [x] Validation working correctly

### UI
- [x] Register page created (integrated in login)
- [x] Login page created (phone + password + OTP)
- [x] Three-step flow working (phone/password → OTP → logged in)
- [x] Error handling implemented
- [x] Loading states implemented

### UI Components
- [x] FloatingLabelInput component created
- [x] PhoneInput component created (unified floating label for country code + phone)
- [x] CountryCodeDropdown component created
- [x] OTPInput component created (6-digit input boxes)
- [x] Button component with loading state
- [x] Logo component

### UI/UX Enhancements
- [x] Password visibility toggle (eye icon) implemented
- [x] Browser autofill styling fixed (no blue highlight)
- [x] Consistent design applied across all auth pages
- [x] Floating labels with proper positioning
- [x] OTP input boxes (smaller, centered)
- [x] "Salah nomor?" (Wrong number) link on OTP page
- [x] Improved OTP page messaging
- [x] Back button navigation on all pages
- [x] "Sudah punya akun? Masuk" / "Belum punya akun? Daftar" links

### Testing
- [x] Login page tests created (19 tests)
- [x] Register/name page tests created
- [x] Register/password page tests created
- [x] Register/phone page tests created
- [x] Register/otp page tests created
- [x] Integration tests created
- [x] All 95 tests passing

### Middleware
- [x] requireAuth created
- [x] requireAdmin created
- [x] Middleware ready for testing

---

## Next Steps

**Before moving to Phase 3:**
1. ✅ Authentication flow working end-to-end
2. ✅ Sessions managed correctly
3. ✅ Protected routes working
4. ✅ Login page functional
5. ✅ Register page functional
6. ✅ All API endpoints tested

**Phase 2 Status: ✅ COMPLETE**

All authentication tasks completed:
- ✅ OTP service with mock provider
- ✅ Session management
- ✅ User service with password support
- ✅ Password hashing (bcrypt)
- ✅ All API routes created
- ✅ Login/Register pages created
- ✅ Auth middleware ready
- ✅ Protected routes working

**UI Components Created:**
- ✅ FloatingLabelInput (with autofill fix, password toggle)
- ✅ PhoneInput (unified country code + phone with floating label)
- ✅ CountryCodeDropdown
- ✅ OTPInput (6-digit centered input boxes)
- ✅ Button (with loading state)
- ✅ Logo

**Testing:**
- ✅ 95 tests passing across all auth pages
- ✅ Login page tests (validation, API, flow)
- ✅ Register flow tests (name, password, phone, otp)
- ✅ Integration tests

**Ready for Phase 3?**  
Proceed to [Phase 3: Product Catalog](./DEVELOPMENT_PHASE_03_PRODUCTS.md)

---

## Documentation Created

- [x] `docs/CONSISTENT_STYLE.md` - Design patterns for auth pages

---

## Notes

- **Authentication Flow:** 
  - **Registration:** Phone + Password → OTP → Logged in
  - **Login:** Phone + Password → Logged in (no OTP)
- **Password Requirements:** Minimum 6 characters, stored as bcrypt hash
- **Security:** 
  - Phone verification (OTP) during registration only
  - Password + session management for login
  - Follows industry-standard web authentication practices
- **Phone Format:** Indonesian format required (+62XXXXXXXXXX)
- OTP codes expire after 10 minutes
- Sessions expire after 30 days
- Passwords are hashed using bcrypt (12 salt rounds)

**Why OTP Only for Registration?**
- ✅ Industry standard for web apps (Gmail, Facebook, Instagram all do this)
- ✅ Better UX - users don't want OTP every login
- ✅ Password + secure sessions provide sufficient security
- ✅ OTP during registration verifies phone ownership

**When to Use OTP for Login (Future Enhancements):**
- Password reset: Verify identity before resetting password
- Suspicious activity: New device, unusual location detection
- Optional 2FA: User can enable for extra security
- High-security scenarios: Banking, healthcare apps require OTP every login

**OTP Security Features:**
- Single-use: Once verified, code cannot be reused
- Expiration: Codes expire after 10 minutes
- Phone binding: Code only works for the phone number that requested it
- Rate limiting ready: Can track OTP requests per phone to prevent abuse
- **OTP Delivery Options:**
  - **Development:** Mock provider (logs to console) - FREE
  - **Production:** WhatsApp Cloud API - FREE tier (1,000 conversations/month), then ~$0.005-0.01 per message
  - **Alternative:** SMS providers (Twilio, etc.) - ~$0.005-0.02 per message

### WhatsApp OTP Setup (Optional for Production)

**Free Tier Available:**
- WhatsApp Cloud API offers 1,000 free conversations/month
- Requires Meta Business Account verification
- Setup: https://developers.facebook.com/docs/whatsapp/cloud-api

**Environment Variables Needed:**
```bash
OTP_SMS_PROVIDER="whatsapp"  # or "mock" for development
WHATSAPP_PHONE_NUMBER_ID="your_phone_number_id"
WHATSAPP_ACCESS_TOKEN="your_access_token"
```

**Cost Breakdown:**
- **Development:** FREE (mock/console)
- **Small Production (0-1K messages/month):** FREE (WhatsApp Cloud API free tier)
- **Scale Production:** ~$0.005-0.01 per OTP message (WhatsApp Cloud API)

**Recommendation:** Start with mock provider for Phase 2, add WhatsApp Cloud API when ready for production.

- Implement rate limiting in production

---

**End of Phase 2**

