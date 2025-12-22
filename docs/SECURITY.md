# Security Document

**Product:** Pawie 🐾  
**Phase:** Phase 1  
**Last updated:** *(you can edit)*

---

## Table of Contents

1. [Overview](#overview)
2. [Security Principles](#security-principles)
3. [Authentication & Authorization](#authentication--authorization)
4. [Data Protection](#data-protection)
5. [API Security](#api-security)
6. [Input Validation & Sanitization](#input-validation--sanitization)
7. [Session Management](#session-management)
8. [OTP Security](#otp-security)
9. [Database Security](#database-security)
10. [Infrastructure Security](#infrastructure-security)
11. [Compliance & Privacy](#compliance--privacy)
12. [Security Checklist](#security-checklist)

---

## Overview

This document defines security practices and requirements for Pawie Phase 1. Security is critical for:

- Protecting user data (phone numbers, pet information)
- Securing payment information (via WhatsApp)
- Preventing unauthorized access
- Ensuring data privacy
- Building user trust

**Security Principle:** Defense in depth - multiple layers of security.

---

## Security Principles

1. **Least Privilege:** Users and services have minimum required permissions
2. **Defense in Depth:** Multiple security layers
3. **Fail Secure:** Default to deny access
4. **Input Validation:** Validate and sanitize all inputs
5. **Secure by Default:** Secure configurations out of the box
6. **Regular Updates:** Keep dependencies updated
7. **Audit Logging:** Log security-relevant events

---

## Authentication & Authorization

### Phone Number Authentication

**Flow:**
1. User provides phone number
2. System sends OTP via SMS
3. User verifies OTP
4. System creates session

**Security Measures:**
- Phone number normalization (remove spaces, dashes)
- Rate limiting on OTP requests (3 per 15 minutes)
- OTP expiration (10 minutes)
- Single-use OTP codes
- Case-insensitive OTP verification

### Session Management

**Session Token:**
- UUID v4 (random, non-guessable)
- Stored in database (`sessions` table)
- Sent via HTTP-only cookie (web) or Authorization header (mobile)

**Cookie Configuration:**
```typescript
// Secure cookie settings
{
  httpOnly: true,        // Prevents JavaScript access
  secure: true,          // HTTPS only (production)
  sameSite: 'strict',    // CSRF protection
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  path: '/'
}
```

**Session Expiration:**
- Default: 30 days
- Refresh on activity (update `last_used_at`)
- Invalidate on logout
- Invalidate all sessions on password change (future)

### Authorization

**Role-Based Access Control (RBAC):**

```typescript
// Roles
- 'customer': Can access own data, shop, cart
- 'admin': Can access all data, admin endpoints

// Authorization check
function requireRole(user: User, requiredRole: 'admin') {
  if (user.role !== requiredRole) {
    throw new APIError('FORBIDDEN', 'Insufficient permissions', 403)
  }
}
```

**Resource Ownership:**
- Users can only access their own pets, carts, orders
- Admin can access all resources
- Validate ownership in API handlers

```typescript
// Example: Ensure user owns pet
const pet = await getPetById(petId)
if (pet.user_id !== user.id && user.role !== 'admin') {
  throw new APIError('FORBIDDEN', 'Pet not found', 403)
}
```

---

## Data Protection

### Sensitive Data

**What to Protect:**
- Phone numbers
- User names
- Pet information
- Order details
- Session tokens

**Protection Methods:**
- Encryption at rest (database)
- Encryption in transit (HTTPS/TLS)
- No sensitive data in logs
- No sensitive data in URLs

### Phone Number Protection

- Store normalized format
- Don't expose full number in API responses (mask: `+62****7890`)
- Use phone number only for authentication
- Don't log full phone numbers

### Data Encryption

**At Rest:**
- Database encryption (PostgreSQL encryption)
- Environment variables encrypted
- Backup encryption

**In Transit:**
- HTTPS/TLS 1.2+ for all connections
- Database connections over SSL
- No HTTP in production

### Data Minimization

- Only collect necessary data
- Don't store payment details (handled via WhatsApp)
- Delete unused data (soft delete)
- Purge old OTP codes

---

## API Security

### Rate Limiting

**Endpoints:**
- OTP Request: 3 per phone per 15 minutes
- OTP Verify: 5 attempts per phone per 15 minutes
- General API: 100 requests per minute per IP
- Admin API: 200 requests per minute per user

**Implementation:**
```typescript
// Use middleware or library (e.g., rate-limiter-flexible)
import rateLimit from 'express-rate-limit'

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 3,
  keyGenerator: (req) => req.body.phone_number
})
```

### CORS Configuration

```typescript
// Only allow trusted origins
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS?.split(',') || [],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}
```

### API Authentication Middleware

```typescript
// lib/auth/middleware.ts
export async function requireAuth(request: NextRequest) {
  const sessionToken = request.cookies.get('session_token')?.value
  
  if (!sessionToken) {
    throw new APIError('UNAUTHORIZED', 'Authentication required', 401)
  }
  
  const session = await getSession(sessionToken)
  
  if (!session || session.expires_at < new Date()) {
    throw new APIError('UNAUTHORIZED', 'Session expired', 401)
  }
  
  const user = await getUserById(session.user_id)
  
  if (!user || !user.is_active) {
    throw new APIError('UNAUTHORIZED', 'Account inactive', 401)
  }
  
  return user
}
```

### Request Validation

- Validate all request bodies with Zod
- Validate query parameters
- Validate path parameters (UUIDs)
- Reject malformed requests

```typescript
// Example validation
const schema = z.object({
  phone_number: z.string().regex(/^\+?[1-9]\d{1,14}$/),
  code: z.string().length(6).regex(/^\d+$/)
})

const validated = schema.safeParse(body)
if (!validated.success) {
  throw new APIError('VALIDATION_ERROR', 'Invalid request', 400)
}
```

---

## Input Validation & Sanitization

### Validation Rules

**Phone Numbers:**
- Format: E.164 format (`+6281234567890`)
- Normalize on input (remove spaces, dashes)
- Validate with regex: `/^\+?[1-9]\d{1,14}$/`

**OTP Codes:**
- Exactly 6 digits
- Numeric only
- Case-insensitive comparison

**UUIDs:**
- Validate UUID v4 format
- Reject invalid UUIDs

**Text Fields:**
- Max length limits
- Sanitize HTML (prevent XSS)
- Trim whitespace

**Numeric Fields:**
- Type validation (number, integer)
- Range validation (age >= 0, weight > 0)
- Decimal precision limits

### SQL Injection Prevention

**Use Parameterized Queries:**
```typescript
// ✅ Safe - Drizzle uses parameterized queries
const user = await db.select().from(users)
  .where(eq(users.id, userId))

// ❌ Never do this
const query = `SELECT * FROM users WHERE id = '${userId}'`
```

**Drizzle Benefits:**
- Drizzle automatically parameterizes all queries
- No manual SQL string concatenation
- Type-safe queries (prevents SQL injection at compile time)
- Works identically for web and mobile

### XSS Prevention

**Output Encoding:**
- React automatically escapes content
- Use `dangerouslySetInnerHTML` only when necessary (and sanitize)
- Sanitize user-generated content

**Content Security Policy (CSP):**
```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Content-Security-Policy',
    value: "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline';"
  }
]
```

---

## Session Management

### Session Creation

```typescript
// Create session after OTP verification
async function createSession(userId: string, ipAddress?: string) {
  const token = crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days
  
  await db.insert(sessions).values({
    id: crypto.randomUUID(),
    user_id: userId,
    token,
    expires_at: expiresAt,
    ip_address: ipAddress,
    created_at: new Date()
  })
  
  return { token, expiresAt }
}
```

### Session Validation

```typescript
async function validateSession(token: string): Promise<User | null> {
  const session = await db.select()
    .from(sessions)
    .where(and(
      eq(sessions.token, token),
      gt(sessions.expires_at, new Date())
    ))
    .limit(1)
  
  if (!session.length) {
    return null
  }
  
  // Update last_used_at
  await db.update(sessions)
    .set({ last_used_at: new Date() })
    .where(eq(sessions.id, session[0].id))
  
  const user = await getUserById(session[0].user_id)
  return user
}
```

### Session Invalidation

**On Logout:**
```typescript
async function invalidateSession(token: string) {
  await db.delete(sessions)
    .where(eq(sessions.token, token))
}
```

**On Security Event:**
- Invalidate all sessions for user
- Log security event
- Notify user (if applicable)

---

## OTP Security

### OTP Generation

```typescript
// Generate 6-digit numeric OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}
```

**Requirements:**
- Cryptographically random
- 6 digits
- Numeric only

### OTP Storage

```typescript
// Store OTP in database
async function createOTP(phoneNumber: string) {
  const code = generateOTP()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes
  
  await db.insert(otpCodes).values({
    id: crypto.randomUUID(),
    phone_number: phoneNumber,
    code: code, // Store hashed in production
    expires_at: expiresAt,
    created_at: new Date()
  })
  
  // Send SMS (don't log code)
  await sendSMS(phoneNumber, `Your Pawie verification code is: ${code}`)
  
  return { expiresIn: 600 } // seconds
}
```

**Security Measures:**
- Expire after 10 minutes
- Single-use (set `verified_at` on use)
- Rate limit requests
- Don't log OTP codes
- Hash OTP codes in production (optional, but recommended)

### OTP Verification

```typescript
async function verifyOTP(phoneNumber: string, code: string): Promise<boolean> {
  const otp = await db.select()
    .from(otpCodes)
    .where(and(
      eq(otpCodes.phone_number, phoneNumber),
      eq(otpCodes.code, code),
      isNull(otpCodes.verified_at),
      gt(otpCodes.expires_at, new Date())
    ))
    .limit(1)
  
  if (!otp.length) {
    return false
  }
  
  // Mark as verified
  await db.update(otpCodes)
    .set({ verified_at: new Date() })
    .where(eq(otpCodes.id, otp[0].id))
  
  return true
}
```

**Rate Limiting:**
- Max 5 verification attempts per phone per 15 minutes
- Lock account after failed attempts (future)

---

## Database Security

### Connection Security

- Use SSL/TLS for database connections
- Store credentials in environment variables
- Use connection pooling
- Limit database user permissions

### Database User Permissions

**Application User:**
- SELECT, INSERT, UPDATE, DELETE on application tables
- No DROP, CREATE, ALTER permissions
- No access to system tables

**Migration User (separate):**
- Full permissions for migrations
- Used only during deployments

### Backup Security

- Encrypt backups
- Store backups securely
- Test backup restoration
- Regular backup schedule

### Data Retention

- Soft delete (don't hard delete user data)
- Purge old OTP codes (older than 24 hours)
- Archive old orders (after 1 year)
- Comply with data retention policies

---

## Infrastructure Security

### Environment Variables

**Never commit secrets:**
- Use `.env.local` (gitignored)
- Use `.env.example` (without secrets)
- Use secure secret management (Vercel, Railway)

**Required Secrets:**
```
DATABASE_URL=
SESSION_SECRET=
OTP_SMS_API_KEY=
OTP_SMS_API_SECRET=
ALLOWED_ORIGINS=
```

### HTTPS/TLS

- Force HTTPS in production
- Use valid SSL certificates
- TLS 1.2+ only
- HSTS header

```typescript
// next.config.js
const securityHeaders = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=31536000; includeSubDomains'
  }
]
```

### Dependency Security

- Regularly update dependencies
- Use `npm audit` or `yarn audit`
- Use Dependabot or similar
- Review security advisories

### Server Security

- Keep server OS updated
- Use firewall rules
- Limit SSH access (if applicable)
- Monitor for suspicious activity

---

## Compliance & Privacy

### Data Privacy

**User Rights:**
- Right to access data
- Right to delete data
- Right to export data
- Right to correct data

**Implementation:**
- Provide account deletion endpoint
- Provide data export endpoint
- Allow profile updates

### GDPR Considerations (if applicable)

- Privacy policy
- Cookie consent (if using analytics)
- Data processing agreements
- Right to be forgotten

### Data Breach Response

**If breach occurs:**
1. Identify scope of breach
2. Contain breach immediately
3. Notify affected users
4. Report to authorities (if required)
5. Document incident
6. Implement fixes

---

## Security Checklist

### Development

- [ ] All API endpoints require authentication (except public)
- [ ] Input validation on all endpoints
- [ ] Rate limiting implemented
- [ ] SQL injection prevention (parameterized queries)
- [ ] XSS prevention (output encoding)
- [ ] CSRF protection (SameSite cookies)
- [ ] Secure session management
- [ ] OTP security (expiration, rate limiting)
- [ ] Error messages don't leak sensitive info
- [ ] Secrets in environment variables

### Deployment

- [ ] HTTPS enforced
- [ ] Secure cookies (HttpOnly, Secure, SameSite)
- [ ] Database SSL enabled
- [ ] Environment variables secured
- [ ] Dependencies updated
- [ ] Security headers configured
- [ ] Logging configured (no sensitive data)
- [ ] Monitoring enabled

### Ongoing

- [ ] Regular security audits
- [ ] Dependency updates
- [ ] Security monitoring
- [ ] Incident response plan
- [ ] User data retention policy
- [ ] Backup encryption

---

## Security Best Practices

### Code Review

- Review all security-sensitive code
- Check authentication/authorization
- Verify input validation
- Ensure no secrets in code

### Testing

- Test authentication flows
- Test authorization (access control)
- Test input validation
- Test rate limiting
- Test error handling

### Monitoring

- Monitor failed login attempts
- Monitor rate limit violations
- Monitor suspicious API activity
- Alert on security events

---

**End of Security Document**

