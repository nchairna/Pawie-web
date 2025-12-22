# Consistent Style Guide - Auth Pages

This document defines the consistent design patterns used across authentication pages (login, register) in the Pawie application.

## Page Layout Structure

```tsx
<div className="min-h-screen bg-background flex flex-col">
  <div className="flex-1 flex items-start justify-center px-8 pt-32 pb-8">
    <div className="w-full max-w-md">
      {/* Page content */}
    </div>
  </div>
</div>
```

### Layout Classes Breakdown

| Element | Classes | Purpose |
|---------|---------|---------|
| Outer container | `min-h-screen bg-background flex flex-col` | Full viewport height, background color, flex column |
| Content wrapper | `flex-1 flex items-start justify-center px-8 pt-32 pb-8` | Centers content, generous top padding (128px) |
| Inner container | `w-full max-w-md` | Max width 448px, full width on mobile |

---

## Component Order

Each auth page follows this consistent order:

1. **Back Button** - Navigation to previous step/page
2. **Logo** - Brand identity
3. **Title** - Main heading (h1)
4. **Subtitle** - Supporting description
5. **Form** - Input fields and submit button
6. **Alternative Link** - Switch between login/register

---

## Back Button

```tsx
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
```

### Back Button Specs
- **Size**: 24x24px (`w-6 h-6`)
- **Color**: Black (`text-black`)
- **Hover**: 70% opacity
- **Margin**: Bottom 24px, negative left 8px (`mb-6 -ml-2`)
- **Stroke Width**: 3 (bold chevron)

---

## Logo

```tsx
<Logo width={80} height={35} className="mb-4" />
```

### Logo Specs
- **Width**: 80px
- **Height**: 35px
- **Margin Bottom**: 16px (`mb-4`)

---

## Typography

### Title (H1)

```tsx
<h1 className="text-4xl sm:text-5xl font-medium text-foreground mt-4 mb-1 leading-tight max-w-xs">
  Page Title Here
</h1>
```

| Property | Mobile | Desktop |
|----------|--------|---------|
| Font size | 36px (`text-4xl`) | 48px (`text-5xl`) |
| Font weight | 500 (`font-medium`) | 500 |
| Color | `text-foreground` | `text-foreground` |
| Line height | Tight (`leading-tight`) | Tight |
| Max width | 320px (`max-w-xs`) | 320px |
| Margin | `mt-4 mb-1` | `mt-4 mb-1` |

### Subtitle

```tsx
<p className="text-base text-gray-600 mb-12 font-normal">
  Supporting description text
</p>
```

| Property | Value |
|----------|-------|
| Font size | 16px (`text-base`) |
| Font weight | 400 (`font-normal`) |
| Color | `text-gray-600` |
| Margin bottom | 48px (`mb-12`) |

---

## Form

```tsx
<form onSubmit={handleSubmit} className="space-y-6">
  {/* Input fields */}
  
  <Button
    type="submit"
    variant="primary"
    className="w-full mt-8"
    isLoading={loading}
  >
    Button Text
  </Button>
</form>
```

### Form Specs
- **Spacing between elements**: 24px (`space-y-6`)
- **Button margin top**: 32px (`mt-8`)
- **Button width**: Full width (`w-full`)
- **Button variant**: `primary`

---

## Input Components

### FloatingLabelInput

Used for text, password, phone inputs with floating label animation.

```tsx
<FloatingLabelInput
  label="Label text"
  type="text" // or "password", "tel"
  value={value}
  onChange={(e) => {
    setValue(e.target.value)
    setError(null) // Clear error on change
  }}
  error={error || undefined}
  autoFocus // Optional, for first input
/>
```

### Phone Input with Country Code

```tsx
<div className="w-full">
  <div className="relative flex items-end gap-3">
    <CountryCodeDropdown
      value={countryCode}
      onChange={handleCountryChange}
      error={!!error}
    />
    <div className="flex-1">
      <FloatingLabelInput
        label="Nomor telepon anda"
        type="tel"
        value={phoneNumber}
        onChange={handlePhoneChange}
      />
    </div>
  </div>
  {error && (
    <p className="mt-1.5 text-sm text-red-600 font-normal">{error}</p>
  )}
</div>
```

---

## Error Messages

### Inline (with FloatingLabelInput)
Pass `error` prop to the component - it handles display internally.

### Standalone (for custom layouts)
```tsx
{error && (
  <p className="mt-1.5 text-sm text-red-600 font-normal">{error}</p>
)}
```

---

## Alternative Link Section

```tsx
<div className="mt-4 text-center">
  <p className="text-sm text-gray-600">
    Prompt text?{' '}
    <Link
      href="/target-page"
      className="text-black font-medium hover:underline"
    >
      Action Text
    </Link>
  </p>
</div>
```

### Link Section Specs
| Element | Classes |
|---------|---------|
| Container | `mt-4 text-center` |
| Text | `text-sm text-gray-600` |
| Link | `text-black font-medium hover:underline` |

### Content Examples
| Page | Prompt | Link Text | Link Target |
|------|--------|-----------|-------------|
| Register pages | "Sudah punya akun?" | "Masuk" | `/login` |
| Login page | "Belum punya akun?" | "Daftar" | `/register` |

---

## Color Palette

| Usage | Color | Tailwind Class |
|-------|-------|----------------|
| Background | White/Light | `bg-background` |
| Primary text | Black | `text-foreground` |
| Secondary text | Gray | `text-gray-600` |
| Muted text | Light gray | `text-gray-500` |
| Error text | Red | `text-red-600` |
| Link text | Black | `text-black` |

---

## Spacing Summary

| Element | Spacing |
|---------|---------|
| Page top padding | 128px (`pt-32`) |
| Page horizontal padding | 32px (`px-8`) |
| Page bottom padding | 32px (`pb-8`) |
| Back button to logo | 24px (`mb-6`) |
| Logo to title | 16px (`mb-4` + `mt-4`) |
| Title to subtitle | 4px (`mb-1`) |
| Subtitle to form | 48px (`mb-12`) |
| Form elements gap | 24px (`space-y-6`) |
| Input to button | 32px (`mt-8`) |
| Form to alt link | 16px (`mt-4`) |

---

## Language (Indonesian)

All user-facing text should be in Indonesian:

| English | Indonesian |
|---------|------------|
| Next | Selanjutnya |
| Login | Masuk |
| Register | Daftar |
| Already have an account? | Sudah punya akun? |
| Don't have an account? | Belum punya akun? |
| Password | Password |
| Phone number | Nomor telepon |
| Name | Nama |
| Verify | Verifikasi |
| Error occurred | Terjadi kesalahan |
| Please try again | Silakan coba lagi |

---

## File Structure

```
app/(auth)/
├── login/
│   └── page.tsx
└── register/
    ├── page.tsx          # Redirect to name
    ├── name/
    │   └── page.tsx
    ├── password/
    │   └── page.tsx
    ├── phone/
    │   └── page.tsx
    └── otp/
        └── page.tsx
```

---

## Required Imports

```tsx
'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Logo, Button } from '@/components/ui'
import { FloatingLabelInput } from '@/components/ui/FloatingLabelInput'
// Optional for phone input:
import { CountryCodeDropdown } from '@/components/ui/CountryCodeDropdown'
// Optional for OTP:
import { OTPInput } from '@/components/ui/OTPInput'
```
