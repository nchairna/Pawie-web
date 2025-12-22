import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import RegisterOTPPage from '../page'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock fetch
global.fetch = jest.fn()

// Mock components
jest.mock('@/components/ui', () => ({
  Logo: ({ className }: { className?: string }) => <div data-testid="logo" className={className}>Logo</div>,
  Button: ({ children, onClick, type, isLoading, disabled, ...props }: any) => (
    <button onClick={onClick} type={type} disabled={disabled || isLoading} {...props}>
      {isLoading ? 'Loading...' : children}
    </button>
  ),
}))

jest.mock('@/components/ui/OTPInput', () => ({
  OTPInput: ({ value, onChange, error }: any) => (
    <div>
      <input
        data-testid="otp-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={6}
      />
      {error && <span data-testid="error-message">{error}</span>}
    </div>
  ),
}))

describe('RegisterOTPPage - Security & Validation Tests', () => {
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
    window.sessionStorage.setItem('register_phone', '+6281234567890')
    
    // Clear localStorage
    window.localStorage.clear()
    
    ;(global.fetch as jest.Mock).mockClear()
    
    // Mock Date.now for consistent testing
    jest.spyOn(Date, 'now').mockReturnValue(1000000000000)
  })

  afterEach(() => {
    window.sessionStorage.clear()
    window.localStorage.clear()
    jest.restoreAllMocks()
  })

  describe('Flow Protection', () => {
    it('should redirect to name page if phone not in sessionStorage', async () => {
      window.sessionStorage.removeItem('register_phone')
      
      render(<RegisterOTPPage />)
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/name')
      })
    })

    it('should not redirect if phone exists in sessionStorage', () => {
      render(<RegisterOTPPage />)
      
      expect(mockPush).not.toHaveBeenCalledWith('/register/name')
    })
  })

  describe('OTP Validation', () => {
    it('should show error when OTP is less than 6 digits', async () => {
      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '12345' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('OTP harus 6 digit')
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should show error when OTP is more than 6 digits', async () => {
      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '1234567' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('OTP harus 6 digit')
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should accept valid 6-digit OTP', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Registration completed',
        }),
      })

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '123456' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/verify-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
            code: '123456',
          }),
        })
      })
    })

    it('should disable submit button when OTP is not 6 digits', () => {
      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '12345' } })

      expect(submitButton).toBeDisabled()
    })
  })

  describe('OTP Verification Security', () => {
    it('should handle invalid OTP', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            code: 'OTP_INVALID',
            message: 'Invalid or expired OTP',
          },
        }),
      })

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '000000' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Invalid or expired OTP')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should handle expired OTP', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            code: 'OTP_INVALID',
            message: 'Invalid or expired OTP',
          },
        }),
      })

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '123456' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Invalid or expired OTP')
      })
    })

    it('should clear sessionStorage on successful verification', async () => {
      // Set up sessionStorage with registration data
      window.sessionStorage.setItem('register_name', 'John Doe')
      window.sessionStorage.setItem('register_password', 'SecurePass123')
      
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Registration completed',
        }),
      })

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '123456' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/shop')
        expect(window.sessionStorage.getItem('register_name')).toBeNull()
        expect(window.sessionStorage.getItem('register_password')).toBeNull()
        expect(window.sessionStorage.getItem('register_phone')).toBeNull()
      })
    })

    it('should handle network errors gracefully', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '123456' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Terjadi kesalahan. Silakan coba lagi.')
      })
    })
  })

  describe('Resend OTP Rate Limiting', () => {
    it('should show cooldown text during cooldown period', async () => {
      // Set last resend time to recent (30 seconds ago means 30 seconds remaining)
      const recentTime = Date.now() - 30000 // 30 seconds ago
      window.localStorage.setItem('otp_resend_+6281234567890', recentTime.toString())

      render(<RegisterOTPPage />)
      
      // During cooldown, there's no button, just a paragraph with countdown
      await waitFor(() => {
        expect(screen.getByText(/kirim ulang dalam/i)).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should allow resend after cooldown period', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'OTP resent successfully',
        }),
      })

      // Set last resend time to old (beyond cooldown)
      const oldTime = Date.now() - 70000 // 70 seconds ago
      window.localStorage.setItem('otp_resend_+6281234567890', oldTime.toString())

      render(<RegisterOTPPage />)
      
      await waitFor(() => {
        const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
        expect(resendButton).not.toBeDisabled()
      })

      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        expect(global.fetch).toHaveBeenCalledWith('/api/v1/auth/resend-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            phone_number: '+6281234567890',
          }),
        })
      })
    })

    it('should enforce max resend attempts limit', async () => {
      // Set attempts to max
      const attempts = [
        Date.now() - 10000,
        Date.now() - 5000,
        Date.now() - 1000,
      ]
      window.localStorage.setItem('otp_attempts_+6281234567890', JSON.stringify(attempts))

      render(<RegisterOTPPage />)
      
      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        expect(screen.getByText(/terlalu banyak permintaan/i)).toBeInTheDocument()
      })
      expect(global.fetch).not.toHaveBeenCalled()
    })

    it('should track resend attempts in localStorage', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'OTP resent successfully',
        }),
      })

      render(<RegisterOTPPage />)
      
      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        // After resend, the localStorage should have the resend timestamp
        const resendKey = window.localStorage.getItem('otp_resend_+6281234567890')
        expect(resendKey).toBeTruthy()
      })
    })

    it('should show cooldown timer after resend', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'OTP resent successfully',
        }),
      })

      render(<RegisterOTPPage />)
      
      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        expect(screen.getByText(/kirim ulang dalam/i)).toBeInTheDocument()
      })
    })
  })

  describe('Resend OTP Error Handling', () => {
    it('should handle resend API errors', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: async () => ({
          error: {
            code: 'SERVER_ERROR',
            message: 'Failed to resend OTP',
          },
        }),
      })

      render(<RegisterOTPPage />)
      
      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        expect(screen.getByText('Failed to resend OTP')).toBeInTheDocument()
      })
    })

    it('should handle network errors during resend', async () => {
      ;(global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'))

      render(<RegisterOTPPage />)
      
      const resendButton = screen.getByRole('button', { name: /kirim ulang kode otp/i })
      fireEvent.click(resendButton)

      await waitFor(() => {
        expect(screen.getByText('Terjadi kesalahan. Silakan coba lagi.')).toBeInTheDocument()
      })
    })
  })

  describe('Navigation', () => {
    it('should navigate back to phone page when back button clicked', () => {
      render(<RegisterOTPPage />)
      
      const backButton = screen.getByRole('button', { name: '' })
      fireEvent.click(backButton)

      expect(mockPush).toHaveBeenCalledWith('/register/phone')
    })

    it('should clear sessionStorage when clicking login link', () => {
      // Set up sessionStorage with registration data
      window.sessionStorage.setItem('register_name', 'John Doe')
      window.sessionStorage.setItem('register_password', 'SecurePass123')
      
      render(<RegisterOTPPage />)
      
      const loginLink = screen.getByRole('link', { name: /masuk/i })
      fireEvent.click(loginLink)

      // After clicking, sessionStorage items should be cleared
      expect(window.sessionStorage.getItem('register_name')).toBeNull()
      expect(window.sessionStorage.getItem('register_password')).toBeNull()
      expect(window.sessionStorage.getItem('register_phone')).toBeNull()
    })
  })

  describe('Error Clearing', () => {
    it('should clear error when user starts typing OTP', async () => {
      ;(global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: async () => ({
          error: {
            code: 'OTP_INVALID',
            message: 'Invalid or expired OTP',
          },
        }),
      })

      render(<RegisterOTPPage />)
      
      const input = screen.getByTestId('otp-input')
      const submitButton = screen.getByRole('button', { name: /verifikasi/i })

      fireEvent.change(input, { target: { value: '123456' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument()
      })

      // Start typing
      fireEvent.change(input, { target: { value: '12345' } })

      await waitFor(() => {
        expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
      })
    })
  })
})



