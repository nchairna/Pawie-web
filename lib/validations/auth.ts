import { z } from 'zod'

// Indonesian phone number format: +62XXXXXXXXXX
const indonesianPhoneRegex = /^\+62\d{9,12}$/

// Strong password validation: min 8 chars, at least one uppercase, one lowercase, one number
const passwordRefinement = (password: string) => {
  if (password.length < 8) {
    return { message: 'Password must be at least 8 characters', path: ['password'] }
  }
  if (!/[A-Z]/.test(password)) {
    return { message: 'Password must contain at least one uppercase letter', path: ['password'] }
  }
  if (!/[a-z]/.test(password)) {
    return { message: 'Password must contain at least one lowercase letter', path: ['password'] }
  }
  if (!/[0-9]/.test(password)) {
    return { message: 'Password must contain at least one number', path: ['password'] }
  }
  return true
}

export const loginSchema = z.object({
  phone_number: z
    .string()
    .regex(indonesianPhoneRegex, 'Phone number must be Indonesian format (+62XXXXXXXXXX)'),
  password: z.string().min(1, 'Password is required'),
})

export const requestOTPSchema = z.object({
  phone_number: z
    .string()
    .regex(indonesianPhoneRegex, 'Phone number must be Indonesian format (+62XXXXXXXXXX)'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((val) => /[A-Z]/.test(val), {
      message: 'Password must contain at least one uppercase letter',
    })
    .refine((val) => /[a-z]/.test(val), {
      message: 'Password must contain at least one lowercase letter',
    })
    .refine((val) => /[0-9]/.test(val), {
      message: 'Password must contain at least one number',
    }),
})

export const verifyOTPSchema = z.object({
  phone_number: z
    .string()
    .regex(indonesianPhoneRegex, 'Phone number must be Indonesian format (+62XXXXXXXXXX)'),
  code: z.string().length(6).regex(/^\d+$/, 'OTP must be 6 digits'),
})

export const registerSchema = z.object({
  phone_number: z
    .string()
    .regex(indonesianPhoneRegex, 'Phone number must be Indonesian format (+62XXXXXXXXXX)'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .refine((val) => /[A-Z]/.test(val), {
      message: 'Password must contain at least one uppercase letter',
    })
    .refine((val) => /[a-z]/.test(val), {
      message: 'Password must contain at least one lowercase letter',
    })
    .refine((val) => /[0-9]/.test(val), {
      message: 'Password must contain at least one number',
    }),
  name: z.string().optional(),
})

