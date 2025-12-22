'use client'

import { useRef, useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

interface OTPInputProps {
  value: string
  onChange: (value: string) => void
  error?: string
  length?: number
}

export function OTPInput({
  value,
  onChange,
  error,
  length = 6,
}: OTPInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null)

  const digits = value.split('').concat(Array(length - value.length).fill(''))

  const handleChange = (index: number, digit: string) => {
    if (!/^\d*$/.test(digit)) return

    const newValue = [...digits]
    newValue[index] = digit.slice(-1) // Only take the last character
    const newOTP = newValue.join('').slice(0, length)
    onChange(newOTP)

    // Auto-focus next input
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus()
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault()
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    onChange(pastedData)
    
    // Focus the last filled input or the first empty one
    const focusIndex = Math.min(pastedData.length, length - 1)
    inputRefs.current[focusIndex]?.focus()
  }

  useEffect(() => {
    // Auto-focus first input when component mounts
    if (value.length === 0) {
      inputRefs.current[0]?.focus()
    }
  }, [])

  return (
    <div className="w-full">
      <div className="flex gap-2 justify-center">
        {Array.from({ length }).map((_, index) => (
          <input
            key={index}
            ref={(el) => {
              inputRefs.current[index] = el
            }}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digits[index] || ''}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() => setFocusedIndex(null)}
            className={cn(
              'w-11 h-11 text-center font-medium',
              'border-b-2 border-gray-400 bg-transparent',
              'focus:outline-none focus:border-black transition-all duration-200',
              'text-black',
              digits[index] 
                ? 'text-2xl' 
                : 'text-xl',
              error && 'border-red-500 focus:border-red-500',
              focusedIndex === index && 'border-black'
            )}
          />
        ))}
      </div>
      {error && (
        <p className="mt-4 text-sm text-red-600 font-normal text-center">{error}</p>
      )}
    </div>
  )
}

