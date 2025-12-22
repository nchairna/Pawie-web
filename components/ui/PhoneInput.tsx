'use client'

import React, { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

const COUNTRIES = [
  { name: 'Indonesia', code: '+62' },
  { name: 'Singapore', code: '+65' },
  { name: 'Malaysia', code: '+60' },
  { name: 'UK', code: '+44' },
  { name: 'US', code: '+1' },
] as const

interface PhoneInputProps {
  label: string
  value: string
  countryCode: string
  onValueChange: (value: string) => void
  onCountryCodeChange: (code: string) => void
  error?: string
  autoFocus?: boolean
}

export function PhoneInput({
  label,
  value,
  countryCode,
  onValueChange,
  onCountryCodeChange,
  error,
  autoFocus,
}: PhoneInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)
  const [isAutofilled, setIsAutofilled] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedCountry = COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0]
  const hasValue = value.length > 0

  // Label should float when focused, has value, dropdown is open, or autofilled
  const isFloating = isFocused || hasValue || isDropdownOpen || isAutofilled

  // Handle click outside dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false)
      }
    }

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isDropdownOpen])

  // Detect browser autofill
  useEffect(() => {
    const input = inputRef.current
    if (!input) return

    const handleAnimationStart = (e: AnimationEvent) => {
      if (e.animationName === 'onAutoFillStart') {
        setIsAutofilled(true)
      } else if (e.animationName === 'onAutoFillCancel') {
        setIsAutofilled(false)
      }
    }

    input.addEventListener('animationstart', handleAnimationStart)
    return () => input.removeEventListener('animationstart', handleAnimationStart)
  }, [])

  const normalizePhoneNumber = (val: string): string => {
    return val.replace(/\D/g, '')
  }

  return (
    <div className="w-full">
      <style jsx>{`
        @keyframes onAutoFillStart {
          from { opacity: 1; }
          to { opacity: 1; }
        }
        @keyframes onAutoFillCancel {
          from { opacity: 1; }
          to { opacity: 1; }
        }
        input:-webkit-autofill {
          animation-name: onAutoFillStart;
          -webkit-box-shadow: 0 0 0 1000px white inset !important;
          -webkit-text-fill-color: black !important;
          background-color: transparent !important;
          transition: background-color 5000s ease-in-out 0s;
        }
        input:not(:-webkit-autofill) {
          animation-name: onAutoFillCancel;
        }
      `}</style>
      
      <div className="relative">
        {/* Floating Label - positioned above the phone input field (after country code) */}
        {/* Country code width (72px) + gap (12px) = 84px offset */}
        <label
          className={cn(
            'absolute transition-all duration-200 pointer-events-none',
            'text-gray-600 font-normal z-20',
            isFloating
              ? 'top-0 left-[84px] text-base'
              : 'top-8 left-[84px] text-xl',
            error && 'text-red-500'
          )}
        >
          {label}
        </label>

        {/* Input Group */}
        <div className="relative flex items-end gap-3">
          {/* Country Code Dropdown */}
          <div className="relative shrink-0 z-10" ref={dropdownRef}>
            <div
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className={cn(
                'bg-transparent border-0 border-b border-gray-400 pb-3 pt-8',
                'text-black font-medium text-xl',
                'cursor-pointer',
                'pl-0 pr-2 w-[72px]',
                'flex items-center justify-between',
                'transition-colors',
                (isFocused || isDropdownOpen) && 'border-black',
                error && 'border-red-500'
              )}
            >
              <span className="text-black font-medium text-xl">
                {selectedCountry.code}
              </span>
              <svg
                className={cn(
                  'w-4 h-4 text-gray-500 transition-transform',
                  isDropdownOpen && 'rotate-180'
                )}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </div>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute top-full left-0 mt-2 w-[200px] bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-50">
                <div className="py-2 max-h-[240px] overflow-y-auto">
                  {COUNTRIES.map((country) => (
                    <button
                      key={country.code}
                      type="button"
                      onClick={() => {
                        onCountryCodeChange(country.code)
                        setIsDropdownOpen(false)
                      }}
                      className={cn(
                        'w-full text-left px-4 py-3 text-md font-normal',
                        'hover:bg-gray-50 transition-colors',
                        'flex items-center',
                        countryCode === country.code && 'bg-gray-50 font-medium'
                      )}
                    >
                      <span className="font-medium w-[45px] shrink-0">{country.code}</span>
                      <span className="text-gray-700">{country.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Phone Number Input */}
          <div className="flex-1">
            <input
              ref={inputRef}
              type="tel"
              value={value}
              onChange={(e) => onValueChange(normalizePhoneNumber(e.target.value))}
              onFocus={() => setIsFocused(true)}
              onBlur={() => setIsFocused(false)}
              autoFocus={autoFocus}
              autoComplete="tel"
              placeholder=""
              className={cn(
                'w-full bg-transparent border-0 border-b border-gray-400 pb-3 pt-8',
                'text-black placeholder-transparent font-medium text-xl',
                'focus:outline-none focus:border-black transition-colors',
                error && 'border-red-500 focus:border-red-500'
              )}
            />
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <p className="mt-1.5 text-sm text-red-600 font-normal">{error}</p>
      )}
    </div>
  )
}
