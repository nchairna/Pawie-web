'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@/components/ui'
import { FloatingLabelInput } from '@/components/ui/FloatingLabelInput'
import { Button } from '@/components/ui'
import { PhoneInput } from '@/components/ui/PhoneInput'

export default function LoginPage() {
  const router = useRouter()
  const [countryCode, setCountryCode] = useState('+62')
  const [phoneNumber, setPhoneNumber] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const getFullPhoneNumber = (): string => {
    return countryCode + phoneNumber
  }

  const handleBack = () => {
    router.push('/')
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const fullPhoneNumber = getFullPhoneNumber()

    if (!phoneNumber || phoneNumber.length < 8) {
      setError('Nomor telepon tidak valid')
      setLoading(false)
      return
    }

    if (!password) {
      setError('Password harus diisi')
      setLoading(false)
      return
    }

    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone_number: fullPhoneNumber,
          password: password,
        }),
      })

      const data = await res.json()

      if (res.ok) {
        router.push('/shop')
      } else {
        setError(data.error?.message || 'Nomor telepon atau password salah')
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
          <h1 className="text-4xl sm:text-5xl font-medium text-foreground mt-4 mb-1 leading-tight max-w-xs">
            Selamat datang kembali
          </h1>
          <p className="text-base text-gray-600 mb-12 font-normal">
            Masuk ke akun anda untuk melanjutkan
          </p>

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-6">
            {/* Phone Input */}
            <PhoneInput
              label="Nomor telepon"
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
              autoFocus
            />

            {/* Password Input */}
            <FloatingLabelInput
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setError(null)
              }}
              showPasswordToggle
              autoComplete="current-password"
            />

            {/* Error Message */}
            {error && (
              <p className="text-sm text-red-600 font-normal">{error}</p>
            )}

            {/* CTA Button */}
            <Button
              type="submit"
              variant="primary"
              className="w-full mt-8"
              isLoading={loading}
            >
              Masuk
            </Button>
          </form>

          {/* Register Link */}
          <div className="mt-4 text-center">
            <p className="text-sm text-gray-600">
              Belum punya akun?{' '}
              <Link
                href="/register"
                className="text-black font-medium hover:underline"
              >
                Daftar
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
