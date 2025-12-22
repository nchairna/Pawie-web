'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@/components/ui'
import { Button } from '@/components/ui'
import { PhoneInput } from '@/components/ui/PhoneInput'

export default function RegisterPhonePage() {
  const router = useRouter()
  const [countryCode, setCountryCode] = useState('+62')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Check if name and password exist
    const storedName = sessionStorage.getItem('register_name')
    const password = sessionStorage.getItem('register_password')
    if (!storedName || !password) {
      router.push('/register/name')
    }
  }, [router])

  const getFullPhoneNumber = (): string => {
    return countryCode + phoneNumber
  }

  const handleBack = () => {
    router.push('/register/password')
  }

  const handleNext = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const fullPhoneNumber = getFullPhoneNumber()

    if (!phoneNumber || phoneNumber.length < 8) {
      setError('Nomor telepon tidak valid')
      setLoading(false)
      return
    }

    const name = sessionStorage.getItem('register_name')
    const password = sessionStorage.getItem('register_password')

    if (!name || !password) {
      router.push('/register/name')
      return
    }

    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: fullPhoneNumber,
          password: password,
          name: name,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        // Store phone number for OTP verification
        sessionStorage.setItem('register_phone', fullPhoneNumber)
        router.push('/register/otp')
      } else {
        setError(data.error?.message || 'Registrasi gagal')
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
          <Logo width={80} height={35} className="mb-4" />

          {/* Title */}
          <h1 className="text-4xl sm:text-5xl font-medium text-foreground mt-4 mb-3 leading-tight max-w-xs">
            Apa nomor telepon anda
          </h1>
          <p className="text-base text-gray-600 mb-12 font-normal">
            Ini langkah terakhir. Kami akan mengirimkan kode verifikasi ke nomor anda
          </p>

          {/* Form */}
          <form onSubmit={handleNext} className="space-y-6">
            <PhoneInput
              label="Nomor telepon anda"
              value={phoneNumber}
              countryCode={countryCode}
              onValueChange={(val) => {
                setPhoneNumber(val)
                setError(null)
              }}
              onCountryCodeChange={(code) => {
                setCountryCode(code)
                setError(null)
              }}
              error={error || undefined}
              autoFocus
            />

            {/* CTA Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full mt-8"
              isLoading={loading}
            >
              Selanjutnya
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

