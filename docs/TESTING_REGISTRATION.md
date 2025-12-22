# Registration Flow Testing Guide

This document outlines comprehensive testing scenarios for the registration flow.

## Test Structure

### Unit Tests
- **Component Tests**: Individual component behavior
- **Page Tests**: Page-level functionality
- **Integration Tests**: Multi-step flow testing

### Test Files
- `app/(auth)/register/name/__tests__/page.test.tsx` - Name page tests
- `app/(auth)/register/password/__tests__/page.test.tsx` - Password page tests
- `app/(auth)/register/phone/__tests__/page.test.tsx` - Phone page tests
- `app/(auth)/register/otp/__tests__/page.test.tsx` - OTP page tests
- `app/(auth)/register/__tests__/integration.test.tsx` - Integration tests
- `components/ui/__tests__/OTPInput.test.tsx` - OTP input component tests
- `components/ui/__tests__/CountryCodeDropdown.test.tsx` - Country dropdown tests

## Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- register/name

# Run tests matching pattern
npm test -- --testNamePattern="should validate"
```

## Test Scenarios

### 1. Name Page (`/register/name`)

#### Happy Path
- ✅ User enters valid name
- ✅ Name is stored in sessionStorage
- ✅ User navigates to password page

#### Validation Tests
- ✅ Empty name shows error
- ✅ Whitespace-only name shows error
- ✅ Valid name with spaces is trimmed
- ✅ Error clears when user starts typing

#### Navigation Tests
- ✅ Back button navigates to home page
- ✅ Back button clears sessionStorage
- ✅ Sign in link navigates to login
- ✅ Sign in link clears sessionStorage

### 2. Password Page (`/register/password`)

#### Happy Path
- ✅ User enters valid password
- ✅ Password is stored in sessionStorage
- ✅ User navigates to phone page

#### Validation Tests
- ✅ Empty password shows error
- ✅ Password < 8 characters shows error
- ✅ Password without uppercase shows error
- ✅ Password without lowercase shows error
- ✅ Password without number shows error
- ✅ Valid password (8+ chars, uppercase, lowercase, number) passes

#### Navigation Tests
- ✅ Redirects to name page if name missing
- ✅ Back button navigates to name page
- ✅ Sign in link clears sessionStorage

### 3. Phone Page (`/register/phone`)

#### Happy Path
- ✅ User selects country code
- ✅ User enters phone number
- ✅ Phone number is normalized
- ✅ Registration API is called
- ✅ User navigates to OTP page

#### Validation Tests
- ✅ Phone number < 8 digits shows error
- ✅ Phone number normalization (0 → +62)
- ✅ Phone number normalization (62 → +62)
- ✅ Only digits accepted in phone input

#### Country Code Tests
- ✅ Default country code is Indonesia (+62)
- ✅ Country code dropdown shows all countries
- ✅ Country code selection works
- ✅ Country codes align in column
- ✅ Full phone number combines code + number

#### API Tests
- ✅ Registration API called with correct data
- ✅ Success navigates to OTP page
- ✅ Error shows error message
- ✅ Loading state during API call
- ✅ Phone number stored in sessionStorage on success

#### Navigation Tests
- ✅ Redirects to name page if name/password missing
- ✅ Back button navigates to password page

### 4. OTP Page (`/register/otp`)

#### Happy Path
- ✅ User enters 6-digit OTP
- ✅ OTP verification API is called
- ✅ Success clears sessionStorage
- ✅ User navigates to shop page

#### OTP Input Tests
- ✅ 6 input boxes rendered
- ✅ Auto-focus next input on digit entry
- ✅ Only digits accepted
- ✅ Paste 6-digit code fills all boxes
- ✅ Backspace navigates to previous input
- ✅ Arrow keys navigate between inputs
- ✅ Filled digits show larger text

#### Validation Tests
- ✅ OTP < 6 digits shows error
- ✅ Verify button disabled when incomplete
- ✅ Verify button enabled when complete

#### API Tests
- ✅ Verify API called with correct data
- ✅ Success navigates to shop
- ✅ Error shows error message
- ✅ SessionStorage cleared on success

#### Resend OTP Tests
- ✅ Resend button calls resend API
- ✅ Timer countdown after resend
- ✅ Resend disabled during cooldown
- ✅ Rate limiting (max 3 per 15 minutes)
- ✅ Error message on rate limit exceeded

#### Navigation Tests
- ✅ Redirects to name page if phone missing
- ✅ Back button navigates to phone page

### 5. Integration Tests

#### Complete Flow
- ✅ Full registration flow (name → password → phone → OTP)
- ✅ Data persists between steps
- ✅ Navigation between steps works
- ✅ Back navigation works at each step

#### Error Recovery
- ✅ Retry after API error
- ✅ Continue after fixing validation error
- ✅ SessionStorage management

#### Edge Cases
- ✅ User goes back and changes data
- ✅ User switches to sign in mid-flow
- ✅ Multiple rapid submissions
- ✅ Network errors handled gracefully

## Component Tests

### OTPInput Component
- ✅ Renders correct number of inputs
- ✅ Custom length support
- ✅ Error message display
- ✅ Input value updates
- ✅ Auto-focus behavior
- ✅ Paste handling
- ✅ Arrow key navigation
- ✅ Visual states (filled vs empty)
- ✅ Error border styling

### CountryCodeDropdown Component
- ✅ Default country code display
- ✅ Dropdown opens/closes
- ✅ All countries displayed
- ✅ Country selection works
- ✅ Click outside closes dropdown
- ✅ Error state styling
- ✅ Arrow rotation on open
- ✅ Country code alignment

## Manual Testing Checklist

### Visual Testing
- [ ] All pages render correctly
- [ ] Responsive design works on mobile
- [ ] Loading states visible
- [ ] Error messages display correctly
- [ ] Back buttons positioned correctly
- [ ] Sign in links visible

### User Flow Testing
- [ ] Complete registration flow works
- [ ] Can navigate back through steps
- [ ] Can switch to sign in at any point
- [ ] Data persists between steps
- [ ] OTP resend works
- [ ] Timer countdown works

### Browser Testing
- [ ] Chrome
- [ ] Firefox
- [ ] Safari
- [ ] Edge
- [ ] Mobile browsers

### Edge Cases
- [ ] Very long names
- [ ] Special characters in name
- [ ] Complex passwords
- [ ] International phone numbers
- [ ] Network interruptions
- [ ] Multiple tabs/windows

## Performance Testing

- [ ] Page load times < 2s
- [ ] API response times < 1s
- [ ] No memory leaks
- [ ] Smooth transitions
- [ ] No unnecessary re-renders

## Security Testing

- [ ] Input validation prevents XSS
- [ ] API calls use HTTPS
- [ ] SessionStorage cleared on logout
- [ ] Rate limiting prevents abuse
- [ ] Password not logged/displayed

## Accessibility Testing

- [ ] Keyboard navigation works
- [ ] Screen reader compatible
- [ ] Focus indicators visible
- [ ] Color contrast sufficient
- [ ] Form labels associated

## Coverage Goals

- **Statements**: > 80%
- **Branches**: > 75%
- **Functions**: > 80%
- **Lines**: > 80%

## Continuous Integration

Tests should run:
- On every commit
- Before merging PRs
- On deployment

## Test Maintenance

- Update tests when features change
- Add tests for new bugs found
- Review coverage reports regularly
- Keep tests fast (< 30s total)

