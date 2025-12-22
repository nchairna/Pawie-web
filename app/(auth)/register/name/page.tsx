'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo } from '@/components/ui'
import { FloatingLabelInput } from '@/components/ui/FloatingLabelInput'
import { Button } from '@/components/ui'

export default function RegisterNamePage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!name.trim()) {
      setError('Nama harus diisi')
      return
    }

    // Store name in sessionStorage and move to next step
    sessionStorage.setItem('register_name', name.trim())
    router.push('/register/password')
  }

  const handleBack = () => {
    // Clear any registration data
    sessionStorage.removeItem('register_name')
    sessionStorage.removeItem('register_password')
    sessionStorage.removeItem('register_phone')
    router.push('/')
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
          <h1 className="text-4xl sm:text-5xl font-medium mt-4 text-foreground mb-1 leading-tight max-w-xs">
            Siapa nama anda
          </h1>
          <p className="text-base text-gray-600 mb-12 font-normal">
            Kami ingin mengenal anda lebih baik
          </p>

          {/* Form */}
          <form onSubmit={handleNext} className="space-y-6">
            <FloatingLabelInput
              label="Nama anda"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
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

