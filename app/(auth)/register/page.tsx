'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function RegisterPage() {
  const router = useRouter()

  useEffect(() => {
    // Clear any previous registration data
    sessionStorage.removeItem('register_name')
    sessionStorage.removeItem('register_password')
    sessionStorage.removeItem('register_phone')
    
    // Redirect to first step: name
    router.replace('/register/name')
  }, [router])

  return null
}

