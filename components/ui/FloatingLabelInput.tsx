'use client'

import React, { useState, useRef, useEffect } from 'react'
import { cn } from '@/lib/utils'

interface FloatingLabelInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  error?: string
  type?: 'text' | 'password' | 'email' | 'tel' | 'number'
  showPasswordToggle?: boolean
}

export function FloatingLabelInput({
  label,
  error,
  className,
  value,
  type = 'text',
  showPasswordToggle = false,
  ...props
}: FloatingLabelInputProps) {
  const [isFocused, setIsFocused] = useState(false)
  const [hasValue, setHasValue] = useState(false)
  const [isAutofilled, setIsAutofilled] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Determine if we should show the toggle (only for password type)
  const shouldShowToggle = type === 'password' && showPasswordToggle

  // Determine actual input type
  const inputType = type === 'password' && showPassword ? 'text' : type

  useEffect(() => {
    setHasValue(!!value || (inputRef.current?.value?.length ?? 0) > 0)
  }, [value])

  // Detect browser autofill
  useEffect(() => {
    const input = inputRef.current
    if (!input) return

    // Check for autofill on animation start (Chrome/Edge trick)
    const handleAnimationStart = (e: AnimationEvent) => {
      if (e.animationName === 'onAutoFillStart') {
        setIsAutofilled(true)
        setHasValue(true)
      } else if (e.animationName === 'onAutoFillCancel') {
        setIsAutofilled(false)
      }
    }

    input.addEventListener('animationstart', handleAnimationStart)
    return () => input.removeEventListener('animationstart', handleAnimationStart)
  }, [])

  const isFloating = isFocused || hasValue || isAutofilled

  return (
    <div className="w-full">
      <style jsx>{`
        /* Autofill detection animations */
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
          /* Override autofill background */
          -webkit-box-shadow: 0 0 0 1000px white inset !important;
          -webkit-text-fill-color: black !important;
          background-color: transparent !important;
          transition: background-color 5000s ease-in-out 0s;
        }
        input:not(:-webkit-autofill) {
          animation-name: onAutoFillCancel;
        }
        /* Hide browser's default password reveal button */
        input::-ms-reveal,
        input::-ms-clear {
          display: none;
        }
        input::-webkit-credentials-auto-fill-button,
        input::-webkit-contacts-auto-fill-button {
          visibility: hidden;
          pointer-events: none;
        }
      `}</style>
      <div className="relative">
        <input
          ref={inputRef}
          value={value}
          type={inputType}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onChange={(e) => {
            setHasValue(e.target.value.length > 0)
            props.onChange?.(e)
          }}
          className={cn(
            'w-full bg-transparent border-0 border-b border-gray-400 pb-3 pt-8',
            'text-black placeholder-transparent font-medium text-xl',
            'focus:outline-none focus:border-black transition-colors',
            error && 'border-red-500 focus:border-red-500',
            shouldShowToggle && 'pr-10', // Add padding for eye icon
            className
          )}
          placeholder={label}
          {...props}
        />
        <label
          className={cn(
            'absolute left-0 transition-all duration-200 pointer-events-none',
            'text-gray-600 font-normal',
            isFloating
              ? 'top-0 text-base'
              : 'top-8 text-xl',
            error && 'text-red-500',
            isFloating && 'text-gray-600'
          )}
        >
          {label}
        </label>

        {/* Password visibility toggle - clean design matching browser style */}
        {shouldShowToggle && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-0 bottom-3 p-1 text-gray-400 hover:text-gray-600 transition-colors focus:outline-none"
            tabIndex={-1}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
          >
            {showPassword ? (
              // Eye-off icon (password visible, click to hide)
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M2.99902 3L20.999 21M9.8433 9.91364C9.32066 10.4536 8.99902 11.1892 8.99902 12C8.99902 13.6569 10.3422 15 11.999 15C12.8215 15 13.5667 14.669 14.1086 14.133M6.49902 6.64715C4.59972 7.90034 3.15305 9.78394 2.45703 12C3.73128 16.0571 7.52159 19 11.9992 19C13.9881 19 15.8414 18.4194 17.3988 17.4184M10.999 5.04939C11.328 5.01673 11.6617 5 11.9992 5C16.4769 5 20.2672 7.94291 21.5414 12C21.2607 12.894 20.8577 13.7338 20.3522 14.5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              // Eye icon (password hidden, click to show)
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 12C15 13.6569 13.6569 15 12 15C10.3431 15 9 13.6569 9 12C9 10.3431 10.3431 9 12 9C13.6569 9 15 10.3431 15 12Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M12 5C7.52246 5 3.73228 7.94288 2.45801 12C3.73226 16.0571 7.52245 19 12 19C16.4776 19 20.2677 16.0571 21.542 12C20.2677 7.94291 16.4775 5 12 5Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        )}
      </div>
      {error && (
        <p className="mt-1.5 text-sm text-red-600 font-normal">{error}</p>
      )}
    </div>
  )
}


