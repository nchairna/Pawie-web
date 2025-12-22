import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import RegisterPhonePage from '../page'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock fetch
global.fetch = jest.fn()

// Mock components
jest.mock('@/components/ui', () => ({
  Logo: ({ className }: { className?: string }) => <div data-testid="logo" className={className}>Logo</div>,
  Button: ({ children, onClick, type, isLoading, ...props }: any) => (
    <button onClick={onClick} type={type} disabled={isLoading} {...props}>
      {isLoading ? 'Loading...' : children}
    </button>
  ),
}))

jest.mock('@/components/ui/PhoneInput', () => ({
  PhoneInput: ({
    label,
    value,
    countryCode,
    onValueChange,
    onCountryCodeChange,
    error,
    ...props
  }: any) => (
    <div>
      <label>{label}</label>
      <select
        data-testid="country-code-dropdown"
        value={countryCode}
        onChange={(e) => onCountryCodeChange(e.target.value)}
      >
        <option value="+62">+62</option>
        <option value="+1">+1</option>
      </select>
      <input
        data-testid="phone-input"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        aria-label={label}
        {...props}
      />
      {error && <span data-testid="error-message">{error}</span>}
    </div>
  ),
}))

describe('RegisterPhonePage - Security & Validation Tests', () => {
  const mockPush = jest.fn()
  const mockReplace = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    ;(useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
      replace: mockReplace,
      prefetch: jest.fn(),
      back: jest.fn(),
    })
    
    // Set required sessionStorage
    window.sessionStorage.setItem('register_name', 'John Doe')
    window.sessionStorage.setItem('register_password', 'SecurePass123')
    
    ;(global.fetch as jest.Mock).mockClear()
  })

  afterEach(() => {
    window.sessionStorage.clear()
  })

  describe('Flow Protection', () => {
    it('should redirect to name page if name not in sessionStorage', async () => {
      window.sessionStorage.removeItem('register_name')
      
      render(<RegisterPhonePage />)
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/name')
      })
    })

    it('should redirect to name page if password not in sessionStorage', async () => {
      window.sessionStorage.removeItem('register_password')
      
      render(<RegisterPhonePage />)
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/name')
      })
    })

    it('should not redirect if both name and password exist', () => {
      render(<RegisterPhonePage />)
      
      expect(mockPush).not.toHaveBeenCalledWith('/register/name')
    })
  })

  describe('Phone Number Validation', () => {
    it('should show error when phone number is empty', async () => {
      render(<RegisterPhonePage />)
      
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Nomor telepon tidak valid')).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should show error when phone number is too short', async () => {
      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '1234567' } }) // Less than 8 digits
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Nomor telepon tidak valid')).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should accept phone number input', async () => {
      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input') as HTMLInputElement
      
      // In the real component, PhoneInput normalizes the value internally
      // The mock passes through the value as-is for testing purposes
      fireEvent.change(input, { target: { value: '81234567890' } })
      
      expect(input.value).toBe('81234567890')
    })

    it('should accept valid Indonesian phone number', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Account created',
        }),
      })

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            password: 'SecurePass123',
            name: 'John Doe',
          }),
        })
      })
    })
  })

  describe('API Security', () => {
    it('should handle duplicate registration attempt', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({
          error: {
            code: 'USER_EXISTS',
            message: 'User with this phone number already exists',
          },
        }),
      })

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('User with this phone number already exists')).toBeInTheDocument()
      })
      expect(mockPush).not.toHaveBeenCalledWith('/register/otp')
    })

    it('should handle validation errors from API', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Phone number must be Indonesian format',
          },
        }),
      })

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Phone number must be Indonesian format')).toBeInTheDocument()
      })
    })

    it('should handle server errors gracefully', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Terjadi kesalahan. Silakan coba lagi.')).toBeInTheDocument()
      })
    })

    it('should send correct data format to API', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Account created',
        }),
      })

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            password: 'SecurePass123',
            name: 'John Doe',
          }),
        })
      })
    })

    it('should store phone number in sessionStorage on successful registration', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Account created',
        }),
      })

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/otp')
        expect(window.sessionStorage.getItem('register_phone')).toBe('+6281234567890')
      })
    })
  })

  describe('Country Code Handling', () => {
    it('should combine country code with phone number', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Account created',
        }),
      })

      render(<RegisterPhonePage />)
      
      const countryCode = screen.getByTestId('country-code-dropdown')
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(countryCode, { target: { value: '+1' } })
      fireEvent.change(input, { target: { value: '1234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/register', expect.objectContaining({
          body: JSON.stringify({
            phone_number: '+11234567890',
            password: 'SecurePass123',
            name: 'John Doe',
          }),
        }))
      })
    })
  })

  describe('Loading States', () => {
    it('should show loading state during API call', async () => {
      let resolveFetch: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolveFetch = resolve
      })
      ;(global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise)

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Loading...')).toBeInTheDocument()
      })

      resolveFetch!({
        ok: true,
        json: async () => ({ success: true }),
      })

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })
    })

    it('should disable button during loading', async () => {
      let resolveFetch: (value: any) => void
      const fetchPromise = new Promise((resolve) => {
        resolveFetch = resolve
      })
      ;(global.fetch as jest.Mock).mockReturnValueOnce(fetchPromise)

      render(<RegisterPhonePage />)
      
      const input = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(submitButton).toBeDisabled()
      })

      resolveFetch!({
        ok: true,
        json: async () => ({ success: true }),
      })
    })
  })

  describe('Navigation', () => {
    it('should navigate back to password page when back button clicked', () => {
      render(<RegisterPhonePage />)
      
      const backButton = screen.getByRole('button', { name: '' })
      fireEvent.click(backButton)

      expect(mockPush).toHaveBeenCalledWith('/register/password')
    })

    it('should clear sessionStorage when clicking login link', () => {
      render(<RegisterPhonePage />)
      
      const loginLink = screen.getByRole('link', { name: /masuk/i })
      fireEvent.click(loginLink)

      // After clicking, sessionStorage items should be cleared
      expect(window.sessionStorage.getItem('register_name')).toBeNull()
      expect(window.sessionStorage.getItem('register_password')).toBeNull()
      expect(window.sessionStorage.getItem('register_phone')).toBeNull()
    })
  })
})



