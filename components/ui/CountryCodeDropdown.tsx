'use client'

import { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

const COUNTRIES = [
  { name: 'Indonesia', code: '+62' },
  { name: 'Singapore', code: '+65' },
  { name: 'Malaysia', code: '+60' },
  { name: 'UK', code: '+44' },
  { name: 'US', code: '+1' },
] as const

interface CountryCodeDropdownProps {
  value: string
  onChange: (code: string) => void
  error?: boolean
}

export function CountryCodeDropdown({
  value,
  onChange,
  error,
}: CountryCodeDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedCountry = COUNTRIES.find((c) => c.code === value) || COUNTRIES[0]

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  return (
    <div className="relative shrink-0 z-10" ref={dropdownRef}>
      {/* Input Display */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          'bg-transparent border-0 border-b border-gray-400 pb-3 pt-8',
          'text-black font-medium text-xl',
          'focus:outline-none focus:border-black transition-colors',
          'cursor-pointer',
          'pl-2 pr-2 w-[80px]',
          'flex items-center justify-between',
          error && 'border-red-500 focus:border-red-500'
        )}
      >
        <span className="text-black font-medium text-xl">
          {selectedCountry.code}
        </span>
        <svg
          className={cn(
            'w-5 h-5 text-black transition-transform',
            isOpen && 'rotate-180'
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
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-[220px] bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-50">
          <div className="py-2 max-h-[240px] overflow-y-auto">
            {COUNTRIES.map((country) => (
              <button
                key={country.code}
                type="button"
                onClick={() => {
                  onChange(country.code)
                  setIsOpen(false)
                }}
                className={cn(
                  'w-full text-left px-4 py-3 text-md font-normal',
                  'hover:bg-gray-50 transition-colors',
                  'flex items-center',
                  value === country.code && 'bg-gray-50 font-medium'
                )}
              >
                <span className="font-medium w-[40px] shrink-0">{country.code}</span>
                <span className="text-gray-700">{country.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

