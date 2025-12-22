import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import RegisterPasswordPage from '../page'

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
}))

// Mock components
jest.mock('@/components/ui', () => ({
  Logo: ({ className }: { className?: string }) => <div data-testid="logo" className={className}>Logo</div>,
  Button: ({ children, onClick, type, ...props }: any) => (
    <button onClick={onClick} type={type} {...props}>{children}</button>
  ),
}))

jest.mock('@/components/ui/FloatingLabelInput', () => ({
  FloatingLabelInput: ({ label, value, onChange, error, ...props }: any) => (
    <div>
      <label>{label}</label>
      <input
        data-testid="password-input"
        type="password"
        value={value}
        onChange={onChange}
        aria-label={label}
        {...props}
      />
      {error && <span data-testid="error-message">{error}</span>}
    </div>
  ),
}))

describe('RegisterPasswordPage - Security & Validation Tests', () => {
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
    
    // Set required sessionStorage for password page
    window.sessionStorage.setItem('register_name', 'John Doe')
  })

  afterEach(() => {
    window.sessionStorage.clear()
  })

  describe('Flow Protection', () => {
    it('should redirect to name page if name not in sessionStorage', async () => {
      window.sessionStorage.removeItem('register_name')
      
      render(<RegisterPasswordPage />)
      
      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/name')
      })
    })

    it('should not redirect if name exists in sessionStorage', () => {
      render(<RegisterPasswordPage />)
      
      expect(mockPush).not.toHaveBeenCalledWith('/register/name')
    })
  })

  describe('Password Validation', () => {
    it('should show error when password is empty', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus diisi')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should show error when password is less than 8 characters', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'Short1' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password minimal 8 karakter')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should show error when password lacks uppercase letter', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'lowercase123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus mengandung minimal 1 huruf besar')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should show error when password lacks lowercase letter', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'UPPERCASE123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus mengandung minimal 1 huruf kecil')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should show error when password lacks number', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'NoNumbers' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus mengandung minimal 1 angka')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should accept valid password meeting all requirements', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'ValidPass123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/phone')
        expect(window.sessionStorage.getItem('register_password')).toBe('ValidPass123')
      })
    })
  })

  describe('Password Security', () => {
    it('should accept passwords with special characters', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'Secure!Pass123' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
    })

    it('should accept long passwords', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const longPassword = 'A'.repeat(50) + 'a1'
      fireEvent.change(input, { target: { value: longPassword } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
    })

    it('should handle common weak passwords', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const weakPasswords = [
        'password', // no uppercase, no number
        'PASSWORD', // no lowercase, no number
        'Password', // no number
        'password123', // no uppercase
        'PASSWORD123', // no lowercase
        '12345678', // no letters
      ]

      for (const weakPassword of weakPasswords) {
        fireEvent.change(input, { target: { value: weakPassword } })
        fireEvent.submit(submitButton.closest('form')!)

        await waitFor(() => {
          expect(screen.getByTestId('error-message')).toBeInTheDocument()
        })
        expect(mockPush).not.toHaveBeenCalled()
        
        // Clear error for next test
        fireEvent.change(input, { target: { value: '' } })
        await waitFor(() => {
          expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
        })
      }
    })

    it('should store password as-is (not hashed on client)', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const password = 'MySecure123'
      fireEvent.change(input, { target: { value: password } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        // Password should be stored as plaintext in sessionStorage (will be hashed on backend)
        expect(window.sessionStorage.getItem('register_password')).toBe(password)
      })
    })
  })

  describe('Error Handling', () => {
    it('should clear error when user starts typing', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      // Submit empty to trigger error
      fireEvent.submit(submitButton.closest('form')!)
      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument()
      })

      // Start typing
      fireEvent.change(input, { target: { value: 'P' } })

      await waitFor(() => {
        expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
      })
    })

    it('should show correct error message for each validation failure', async () => {
      render(<RegisterPasswordPage />)
      
      const input = screen.getByTestId('password-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      // Test empty
      fireEvent.submit(submitButton.closest('form')!)
      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus diisi')
      })

      // Test too short
      fireEvent.change(input, { target: { value: 'Short1' } })
      fireEvent.submit(submitButton.closest('form')!)
      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password minimal 8 karakter')
      })

      // Test no uppercase
      fireEvent.change(input, { target: { value: 'lowercase123' } })
      fireEvent.submit(submitButton.closest('form')!)
      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Password harus mengandung minimal 1 huruf besar')
      })
    })
  })

  describe('Navigation', () => {
    it('should navigate back to name page when back button clicked', () => {
      render(<RegisterPasswordPage />)
      
      const backButton = screen.getByRole('button', { name: '' })
      fireEvent.click(backButton)

      expect(mockPush).toHaveBeenCalledWith('/register/name')
    })

    it('should clear sessionStorage when clicking login link', () => {
      render(<RegisterPasswordPage />)
      
      const loginLink = screen.getByRole('link', { name: /masuk/i })
      fireEvent.click(loginLink)

      // After clicking, sessionStorage items should be cleared
      expect(window.sessionStorage.getItem('register_name')).toBeNull()
      expect(window.sessionStorage.getItem('register_password')).toBeNull()
      expect(window.sessionStorage.getItem('register_phone')).toBeNull()
    })
  })
})



