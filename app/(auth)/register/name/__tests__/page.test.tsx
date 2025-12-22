import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { useRouter } from 'next/navigation'
import RegisterNamePage from '../page'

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
        data-testid="name-input"
        value={value}
        onChange={onChange}
        aria-label={label}
        {...props}
      />
      {error && <span data-testid="error-message">{error}</span>}
    </div>
  ),
}))

describe('RegisterNamePage - Security & Validation Tests', () => {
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
    
    // Clear sessionStorage
    window.sessionStorage.clear()
  })

  describe('Input Validation', () => {
    it('should show error when submitting empty name', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Nama harus diisi')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should show error when submitting only whitespace', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '   ' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Nama harus diisi')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should trim whitespace from name before storing', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: '  John Doe  ' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', 'John Doe')
      })
      expect(mockPush).toHaveBeenCalledWith('/register/password')
    })

    it('should accept valid name', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'John Doe' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalledWith('/register/password')
      })
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', 'John Doe')
    })
  })

  describe('XSS & Injection Prevention', () => {
    it('should handle script tags in name input', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const maliciousInput = '<script>alert("XSS")</script>'
      fireEvent.change(input, { target: { value: maliciousInput } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
      // Should store the value as-is (React handles XSS prevention)
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', maliciousInput)
    })

    it('should handle SQL injection attempts', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const sqlInjection = "'; DROP TABLE users; --"
      fireEvent.change(input, { target: { value: sqlInjection } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
      // Should store the value (backend validation handles SQL injection)
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', sqlInjection)
    })

    it('should handle very long names', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const longName = 'A'.repeat(1000)
      fireEvent.change(input, { target: { value: longName } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
      // Should accept long names (backend should validate length)
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', longName)
    })

    it('should handle special characters in name', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      const specialChars = "John O'Brien-Smith & Co."
      fireEvent.change(input, { target: { value: specialChars } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
      expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', specialChars)
    })
  })

  describe('Flow Integrity', () => {
    it('should clear error when user starts typing', async () => {
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      // Submit empty to trigger error
      fireEvent.submit(submitButton.closest('form')!)
      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toBeInTheDocument()
      })

      // Start typing
      fireEvent.change(input, { target: { value: 'J' } })

      await waitFor(() => {
        expect(screen.queryByTestId('error-message')).not.toBeInTheDocument()
      })
    })

    it('should clear sessionStorage when clicking back button', () => {
      render(<RegisterNamePage />)
      
      const backButton = screen.getByRole('button', { name: '' })
      fireEvent.click(backButton)

      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_name')
      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_password')
      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_phone')
      expect(mockPush).toHaveBeenCalledWith('/')
    })

    it('should clear sessionStorage when clicking login link', () => {
      render(<RegisterNamePage />)
      
      const loginLink = screen.getByRole('link', { name: /masuk/i })
      fireEvent.click(loginLink)

      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_name')
      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_password')
      expect(window.sessionStorage.removeItem).toHaveBeenCalledWith('register_phone')
    })
  })

  describe('SessionStorage Security', () => {
    it('should not allow bypassing validation via direct sessionStorage manipulation', async () => {
      // Simulate user trying to bypass by setting sessionStorage directly
      window.sessionStorage.setItem('register_name', '')
      
      render(<RegisterNamePage />)
      
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(screen.getByTestId('error-message')).toHaveTextContent('Nama harus diisi')
      })
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('should overwrite existing sessionStorage value with new valid input', async () => {
      window.sessionStorage.setItem('register_name', 'Old Name')
      
      render(<RegisterNamePage />)
      
      const input = screen.getByTestId('name-input')
      const submitButton = screen.getByRole('button', { name: /selanjutnya/i })

      fireEvent.change(input, { target: { value: 'New Name' } })
      fireEvent.submit(submitButton.closest('form')!)

      await waitFor(() => {
        expect(window.sessionStorage.setItem).toHaveBeenCalledWith('register_name', 'New Name')
      })
    })
  })
})



