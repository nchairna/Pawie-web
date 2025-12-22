'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@/components/ui'
import { Button } from '@/components/ui'
import { OTPInput } from '@/components/ui/OTPInput'

const RESEND_COOLDOWN = 60 // 60 seconds
const MAX_RESEND_ATTEMPTS = 3
const RESEND_WINDOW = 15 * 60 * 1000 // 15 minutes in milliseconds

export default function RegisterOTPPage() {
  const router = useRouter()
  const [otp, setOtp] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [phoneNumber, setPhoneNumber] = useState('')
  const [resendTimer, setResendTimer] = useState(0)
  const [resendLoading, setResendLoading] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)

  useEffect(() => {
    // Get phone number from sessionStorage
    const phone = sessionStorage.getItem('register_phone')
    if (!phone) {
      router.push('/register/name')
      return
    }
    setPhoneNumber(phone)
    
    // Check for existing resend timer
    const lastResend = localStorage.getItem(`otp_resend_${phone}`)
    if (lastResend) {
      const timeSinceLastResend = Date.now() - parseInt(lastResend)
      const remainingCooldown = Math.max(0, RESEND_COOLDOWN - Math.floor(timeSinceLastResend / 1000))
      if (remainingCooldown > 0) {
        setResendTimer(remainingCooldown)
      }
    }
  }, [router])

  useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    if (resendTimer > 0) {
      interval = setInterval(() => {
        setResendTimer((prev) => {
          if (prev <= 1) {
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [resendTimer])

  const handleResendOTP = async () => {
    // Check rate limiting
    const resendKey = `otp_resend_${phoneNumber}`
    const attemptsKey = `otp_attempts_${phoneNumber}`
    
    const lastResend = localStorage.getItem(resendKey)
    const attempts = JSON.parse(localStorage.getItem(attemptsKey) || '[]')
    
    // Filter attempts within the time window
    const recentAttempts = attempts.filter((timestamp: number) => 
      Date.now() - timestamp < RESEND_WINDOW
    )
    
    if (recentAttempts.length >= MAX_RESEND_ATTEMPTS) {
      setResendError(`Terlalu banyak permintaan. Coba lagi dalam ${Math.ceil((RESEND_WINDOW - (Date.now() - recentAttempts[0])) / 60000)} menit.`)
      return
    }
    
    if (resendTimer > 0) {
      return
    }
    
    setResendLoading(true)
    setResendError(null)
    
    try {
      // Resend OTP using dedicated resend endpoint
      const res = await fetch('/api/v1/auth/resend-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: phoneNumber,
        }),
      })
      
      const data = await res.json()
      
      if (res.ok) {
        // Update rate limiting
        const newAttempts = [...recentAttempts, Date.now()]
        localStorage.setItem(attemptsKey, JSON.stringify(newAttempts))
        localStorage.setItem(resendKey, Date.now().toString())
        setResendTimer(RESEND_COOLDOWN)
        setResendError(null)
      } else {
        setResendError(data.error?.message || 'Gagal mengirim ulang OTP')
      }
    } catch (error) {
      setResendError('Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setResendLoading(false)
    }
  }

  const handleBack = () => {
    router.push('/register/phone')
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    if (otp.length !== 6) {
      setError('OTP harus 6 digit')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/v1/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: phoneNumber,
          code: otp,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        // Clear sessionStorage
        sessionStorage.removeItem('register_name')
        sessionStorage.removeItem('register_password')
        sessionStorage.removeItem('register_phone')
        
        // Redirect to shop
        router.push('/shop')
      } else {
        setError(data.error?.message || 'OTP tidak valid')
      }
    } catch (error) {
      setError('Terjadi kesalahan. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex items-start justify-center px-8 pt-32 pb-8">
        <div className="w-full max-w-md">
          {/* Back Button */}
          <button
            onClick={handleBack}
            className="mb-6 -ml-2 text-black hover:opacity-70 transition-opacity"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M15 19l-7-7 7-7"
              />
            </svg>
          </button>

          {/* Logo */}
          <Logo width={80} height={35} className="mb-10" />

          {/* Title */}
          <h1 className="text-4xl sm:text-5xl font-medium text-foreground mt-4 mb-3 leading-tight max-w-xs">
            Masukkan kode OTP
          </h1>
          <p className="text-base text-gray-600 mb-2 font-normal">
            Cek kode OTP yang dikirim ke{' '}
            <span className="text-black font-medium">{phoneNumber}</span>
          </p>
          <p className="text-sm mb-12">
            <button
              type="button"
              onClick={handleBack}
              className="text-black font-medium underline hover:opacity-70 transition-opacity"
            >
              Salah nomor?
            </button>
          </p>

          {/* Form */}
          <form onSubmit={handleVerify} className="space-y-6">
            <OTPInput
              value={otp}
              onChange={(value) => {
                setOtp(value)
                setError(null)
              }}
              error={error || undefined}
              length={6}
            />

            {/* Resend OTP */}
            <div className="text-center mt-6">
              <p className="text-sm text-gray-600 mb-0">
                Tidak menerima kode?
              </p>
              {resendTimer > 0 ? (
                <p className="text-sm text-gray-500">
                  Kirim ulang dalam {resendTimer} detik
                </p>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOTP}
                  disabled={resendLoading}
                  className="text-sm text-black font-medium hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {resendLoading ? 'Mengirim...' : 'Kirim ulang kode OTP'}
                </button>
              )}
              {resendError && (
                <p className="mt-2 text-sm text-red-600">{resendError}</p>
              )}
            </div>

            {/* CTA Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full mt-8"
              isLoading={loading}
              disabled={otp.length !== 6}
            >
              Verifikasi
            </Button>
          </form>

          {/* Sign In Link */}
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Sudah punya akun?{' '}
              <Link
                href="/login"
                className="text-black font-medium hover:underline"
                onClick={() => {
                  sessionStorage.removeItem('register_name')
                  sessionStorage.removeItem('register_password')
                  sessionStorage.removeItem('register_phone')
                }}
              >
                Masuk
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}


