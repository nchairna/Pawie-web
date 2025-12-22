import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import LoginPage from '../page'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock components
jest.mock('@/components/ui', () => ({
  Logo: ({ className }: { className?: string }) => (
    <div data-testid="logo" className={className}>
      Logo
    </div>
  ),
  Button: ({ children, onClick, type, isLoading, ...props }: any) => (
    <button onClick={onClick} type={type} disabled={isLoading} {...props}>
      {isLoading ? 'Loading...' : children}
    </button>
  ),
}))

jest.mock('@/components/ui/FloatingLabelInput', () => ({
  FloatingLabelInput: ({
    label,
    value,
    onChange,
    error,
    type,
    ...props
  }: any) => (
    <div>
      <label>{label}</label>
      <input
        data-testid="password-input"
        value={value}
        onChange={onChange}
        type={type}
        aria-label={label}
        {...props}
      />
      {error && <span data-testid="password-error">{error}</span>}
    </div>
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
        data-testid="country-code-select"
        value={countryCode}
        onChange={(e) => onCountryCodeChange(e.target.value)}
      >
        <option value="+62">+62</option>
        <option value="+65">+65</option>
        <option value="+1">+1</option>
      </select>
      <input
        data-testid="phone-input"
        value={value}
        onChange={(e) => onValueChange(e.target.value)}
        aria-label={label}
        {...props}
      />
      {error && <span data-testid="phone-error">{error}</span>}
    </div>
  ),
}))

// Mock fetch
global.fetch = jest.fn()

describe('LoginPage - Security & Validation Tests', () => {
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
    ;(global.fetch as jest.Mock).mockReset()
  })

  describe('Rendering', () => {
    it('should render all essential elements', () => {
      render(<LoginPage />)

      expect(screen.getByTestId('logo')).toBeInTheDocument()
      expect(screen.getByText('Selamat datang kembali')).toBeInTheDocument()
      expect(
        screen.getByText('Masuk ke akun anda untuk melanjutkan')
      ).toBeInTheDocument()
      expect(screen.getByTestId('phone-input')).toBeInTheDocument()
      expect(screen.getByTestId('password-input')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: /masuk/i })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /daftar/i })).toBeInTheDocument()
    })
  })

  describe('Phone Number Validation', () => {
    it('should show error for empty phone number', async () => {
      render(<LoginPage />)

      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Nomor telepon tidak valid')).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should show error for phone number less than 8 digits', async () => {
      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '1234567' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Nomor telepon tidak valid')).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should accept valid phone number with 8+ digits', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            password: 'Password123',
          }),
        })
      })
    })
  })

  describe('Password Validation', () => {
    it('should show error for empty password', async () => {
      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Password harus diisi')).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })
  })

  describe('API Integration', () => {
    it('should call login API with correct payload', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'SecurePass123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            password: 'SecurePass123',
          }),
        })
      })
    })

    it('should redirect to /shop on successful login', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/shop')
      })
    })

    it('should display API error message on failed login', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({
          error: { message: 'Invalid credentials' },
        }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'WrongPass' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Invalid credentials')).toBeInTheDocument()
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should display default error message when API returns no message', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({}),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'WrongPass' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(
          screen.getByText('Nomor telepon atau password salah')
        ).toBeInTheDocument()
      })
    })

    it('should handle network errors gracefully', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(
        new Error('Network error')
      )

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(
          screen.getByText('Terjadi kesalahan. Silakan coba lagi.')
        ).toBeInTheDocument()
      })
    })
  })

  describe('Country Code Selection', () => {
    it('should use selected country code in API call', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<LoginPage />)

      const countrySelect = screen.getByTestId('country-code-select')
      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(countrySelect, { target: { value: '+1' } })
      fireEvent.change(phoneInput, { target: { value: '5551234567' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+15551234567',
            password: 'Password123',
          }),
        })
      })
    })
  })

  describe('XSS & Injection Prevention', () => {
    it('should handle script tags in password', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      const maliciousPassword = '<script>alert("XSS")</script>'
      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: maliciousPassword } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            password: maliciousPassword,
          }),
        })
      })
    })

    it('should handle SQL injection in phone number', async () => {
      // SQL injection strings that are 8+ chars will pass client-side validation
      // Backend should handle SQL injection prevention
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ error: { message: 'Invalid phone number' } }),
      })

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      // This SQL injection is 24 chars, so passes length validation
      const sqlInjection = "'; DROP TABLE users; --"
      fireEvent.change(phoneInput, { target: { value: sqlInjection } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        // API should be called (client validation passes due to length)
        // Backend handles SQL injection prevention
        expect(global.fetch).toHaveBeenCalled()
      })
    })
  })

  describe('Flow Integrity', () => {
    it('should navigate to home when clicking back button', () => {
      render(<LoginPage />)

      // Find back button (first button, no text)
      const buttons = screen.getAllByRole('button')
      const backButton = buttons[0]
      fireEvent.click(backButton)

      expect(mockPush).toHaveBeenCalledWith('/')
    })

    it('should have register link pointing to /register', () => {
      render(<LoginPage />)

      const registerLink = screen.getByRole('link', { name: /daftar/i })
      expect(registerLink).toHaveAttribute('href', '/register')
    })

    it('should clear error when phone number changes', async () => {
      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      // Trigger error
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Nomor telepon tidak valid')).toBeInTheDocument()
      })

      // Change phone number
      fireEvent.change(phoneInput, { target: { value: '8' } })

      await waitFor(() => {
        expect(
          screen.queryByText('Nomor telepon tidak valid')
        ).not.toBeInTheDocument()
      })
    })

    it('should clear error when password changes', async () => {
      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      // Trigger error
      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Password harus diisi')).toBeInTheDocument()
      })

      // Change password
      fireEvent.change(passwordInput, { target: { value: 'p' } })

      await waitFor(() => {
        expect(
          screen.queryByText('Password harus diisi')
        ).not.toBeInTheDocument()
      })
    })
  })

  describe('Loading State', () => {
    it('should show loading state during API call', async () => {
      let resolvePromise: (value: any) => void
      const promise = new Promise((resolve) => {
        resolvePromise = resolve
      })

      ;(global.fetch as jest.Mock).mockReturnValueOnce(promise)

      render(<LoginPage />)

      const phoneInput = screen.getByTestId('phone-input')
      const passwordInput = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /masuk/i })

      fireEvent.change(phoneInput, { target: { value: '81234567890' } })
      fireEvent.change(passwordInput, { target: { value: 'Password123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByText('Loading...')).toBeInTheDocument()
      })

      // Resolve the promise
      resolvePromise!({
        ok: true,
        json: async () => ({ success: true }),
      })

      await waitFor(() => {
        expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
      })
    })
  })
})
