# Development Setup & Workflow Document

**Product:** Pawie 🐾  
**Phase:** Phase 1  
**Last updated:** *(you can edit)*

---

## Table of Contents

1. [Overview](#overview)
2. [Prerequisites](#prerequisites)
3. [Initial Setup](#initial-setup)
4. [Environment Configuration](#environment-configuration)
5. [Database Setup](#database-setup)
6. [Development Workflow](#development-workflow)
7. [Git Workflow](#git-workflow)
8. [Testing](#testing)
9. [Code Quality](#code-quality)
10. [Troubleshooting](#troubleshooting)

---

## Overview

This document provides step-by-step instructions for setting up the Pawie development environment and establishing a productive workflow.

**Target Platforms:**
- macOS
- Windows
- Linux

---

## Prerequisites

### Required Software

1. **Node.js** (v18+ or v20+)
   - Download: https://nodejs.org/
   - Verify: `node --version`

2. **npm** or **yarn** or **pnpm**
   - Comes with Node.js
   - Verify: `npm --version`

3. **PostgreSQL** (v14+)
   - macOS: `brew install postgresql@14`
   - Windows: https://www.postgresql.org/download/windows/
   - Linux: `sudo apt-get install postgresql-14`

4. **Git**
   - Download: https://git-scm.com/
   - Verify: `git --version`

5. **Code Editor**
   - VS Code (recommended)
   - Cursor
   - WebStorm

### VS Code Extensions (Recommended)

- ESLint
- Prettier
- TypeScript and JavaScript Language Features
- Tailwind CSS IntelliSense
- Drizzle ORM

---

## Initial Setup

### 1. Clone Repository

```bash
git clone <repository-url>
cd pawie
```

### 2. Install Dependencies

```bash
npm install
# or
yarn install
# or
pnpm install
```

### 3. Copy Environment File

```bash
cp .env.example .env.local
```

### 4. Configure Environment Variables

Edit `.env.local` with your local settings (see [Environment Configuration](#environment-configuration)).

### 5. Set Up Database

```bash
# Create database
createdb pawie_dev

# Run migrations
npm run db:generate  # Generate migration
npm run db:migrate   # Run migration
# or for development
npm run db:push      # Push schema directly (dev only)
```

### 6. Seed Database (Optional)

```bash
npm run db:seed
```

### 7. Start Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

---

## Environment Configuration

### `.env.local` File

Create `.env.local` in the project root:

```bash
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/pawie_dev"

# Next.js
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Session
SESSION_SECRET="your-random-secret-key-here"

# OTP/SMS (Development - use mock service)
OTP_SMS_API_KEY="dev-key"
OTP_SMS_API_SECRET="dev-secret"
OTP_SMS_PROVIDER="mock" # or "twilio", "messagebird"

# CORS
ALLOWED_ORIGINS="http://localhost:3000"

# Admin (for initial admin user)
ADMIN_PHONE_NUMBER="+6281234567890"

# Image Storage (Development - use local)
IMAGE_STORAGE_PROVIDER="local" # or "cloudinary", "s3"
IMAGE_STORAGE_URL="http://localhost:3000/images"
```

### Environment Variables Reference

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Yes | - |
| `NEXT_PUBLIC_APP_URL` | Public app URL | Yes | `http://localhost:3000` |
| `SESSION_SECRET` | Secret for session signing | Yes | - |
| `OTP_SMS_API_KEY` | SMS provider API key | Yes | - |
| `OTP_SMS_API_SECRET` | SMS provider API secret | Yes | - |
| `OTP_SMS_PROVIDER` | SMS provider name | No | `mock` |
| `ALLOWED_ORIGINS` | CORS allowed origins | No | `*` |
| `ADMIN_PHONE_NUMBER` | Initial admin phone | No | - |
| `IMAGE_STORAGE_PROVIDER` | Image storage provider | No | `local` |
| `IMAGE_STORAGE_URL` | Image storage base URL | No | - |

### Generate Session Secret

```bash
# Generate random secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Database Setup

### 1. Create Database

```bash
# PostgreSQL CLI
createdb pawie_dev

# Or via psql
psql -U postgres
CREATE DATABASE pawie_dev;
\q
```

### 2. Run Migrations

**Drizzle:**
```bash
# Generate migration from schema changes
npm run db:generate

# Run migration
npm run db:migrate

# Or push schema directly (development only)
npm run db:push

# Open Drizzle Studio (database GUI)
npm run db:studio
```

### 3. Verify Database

```bash
# Connect to database
psql pawie_dev

# List tables
\dt

# Exit
\q
```

### 4. Seed Data (Optional)

Create seed script: `scripts/seed.ts`

```typescript
// scripts/seed.ts
import { db } from '@/lib/db'
import { users, products } from '@/lib/db/schema'

async function seed() {
  // Seed admin user
  await db.insert(users).values({
    phone_number: process.env.ADMIN_PHONE_NUMBER!,
    name: 'Admin',
    role: 'admin'
  })
  
  // Seed sample products
  // ...
}

seed()
```

Run:
```bash
npm run db:seed
```

---

## Development Workflow

### Project Structure

```
pawie/
├── app/              # Next.js App Router pages
├── components/       # React components
├── lib/             # Utilities and services
├── hooks/           # Custom React hooks
├── types/           # TypeScript types
├── public/          # Static assets
└── docs/            # Documentation
```

### Starting Development

```bash
# Terminal 1: Next.js dev server
npm run dev

# Terminal 2: Database (if needed)
npm run db:studio  # Drizzle Studio

# Terminal 3: Run tests (watch mode)
npm run test:watch
```

### Hot Reload

- Next.js automatically reloads on file changes
- React Fast Refresh preserves component state
- API routes reload automatically

### Debugging

**VS Code Launch Configuration:**

`.vscode/launch.json`:
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "Next.js: debug server-side",
      "type": "node-terminal",
      "request": "launch",
      "command": "npm run dev"
    },
    {
      "name": "Next.js: debug client-side",
      "type": "chrome",
      "request": "launch",
      "url": "http://localhost:3000"
    }
  ]
}
```

**Console Logging:**
- Use `console.log` for debugging (remove before commit)
- Use proper logging library for production

---

## Git Workflow

### Branch Strategy

**Main Branches:**
- `main`: Production-ready code
- `develop`: Development branch

**Feature Branches:**
- `feature/feature-name`: New features
- `fix/bug-name`: Bug fixes
- `docs/documentation`: Documentation updates

### Commit Convention

Use conventional commits:

```
feat: add WhatsApp checkout button
fix: resolve cart item quantity bug
docs: update API specification
refactor: reorganize component structure
test: add cart tests
chore: update dependencies
```

### Workflow Steps

1. **Create Feature Branch:**
   ```bash
   git checkout -b feature/whatsapp-checkout
   ```

2. **Make Changes:**
   - Write code
   - Write tests
   - Update documentation

3. **Commit Changes:**
   ```bash
   git add .
   git commit -m "feat: add WhatsApp checkout button"
   ```

4. **Push Branch:**
   ```bash
   git push origin feature/whatsapp-checkout
   ```

5. **Create Pull Request:**
   - Open PR on GitHub/GitLab
   - Request review
   - Address feedback

6. **Merge:**
   - Squash and merge (recommended)
   - Delete branch after merge

### Pre-commit Hooks

**Husky + lint-staged:**

```bash
npm install --save-dev husky lint-staged
npx husky install
```

`.husky/pre-commit`:
```bash
#!/bin/sh
. "$(dirname "$0")/_/husky.sh"
npx lint-staged
```

`package.json`:
```json
{
  "lint-staged": {
    "*.{ts,tsx}": ["eslint --fix", "prettier --write"],
    "*.{json,md}": ["prettier --write"]
  }
}
```

---

## Testing

### Test Setup

**Jest + React Testing Library:**

```bash
npm install --save-dev jest @testing-library/react @testing-library/jest-dom
```

**Jest Config:** `jest.config.js`
```javascript
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
}
```

### Running Tests

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage
npm run test:coverage
```

### Test Examples

**Component Test:**
```typescript
// components/__tests__/Button.test.tsx
import { render, screen } from '@testing-library/react'
import Button from '../Button'

test('renders button', () => {
  render(<Button>Click me</Button>)
  expect(screen.getByText('Click me')).toBeInTheDocument()
})
```

**API Test:**
```typescript
// app/api/__tests__/products.test.ts
import { GET } from '../products/route'

test('returns products', async () => {
  const response = await GET(new Request('http://localhost/api/v1/products'))
  const data = await response.json()
  expect(data.products).toBeDefined()
})
```

---

## Code Quality

### ESLint

**Configuration:** `.eslintrc.json`
```json
{
  "extends": [
    "next/core-web-vitals",
    "plugin:@typescript-eslint/recommended"
  ],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/no-explicit-any": "warn"
  }
}
```

**Run:**
```bash
npm run lint
npm run lint:fix
```

### Prettier

**Configuration:** `.prettierrc`
```json
{
  "semi": false,
  "singleQuote": true,
  "tabWidth": 2,
  "trailingComma": "es5"
}
```

**Run:**
```bash
npm run format
```

### TypeScript

**Configuration:** `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "preserve",
    "incremental": true,
    "paths": {
      "@/*": ["./*"]
    }
  }
}
```

**Type Check:**
```bash
npm run type-check
```

---

## Troubleshooting

### Common Issues

**1. Database Connection Error**
```
Error: connect ECONNREFUSED
```
**Solution:**
- Check PostgreSQL is running: `pg_isready`
- Verify `DATABASE_URL` in `.env.local`
- Check database exists: `psql -l`

**2. Port Already in Use**
```
Error: Port 3000 is already in use
```
**Solution:**
```bash
# Find process using port
lsof -i :3000
# Kill process
kill -9 <PID>
# Or use different port
PORT=3001 npm run dev
```

**3. Module Not Found**
```
Error: Cannot find module '@/lib/db'
```
**Solution:**
- Check `tsconfig.json` paths configuration
- Restart TypeScript server in VS Code
- Run `npm install`

**4. Migration Errors**
```
Error: Migration failed
```
**Solution:**
- Check database connection
- Verify schema changes are valid
- Reset database (dev only): `npm run db:reset`

**5. OTP Not Sending**
```
Error: SMS API error
```
**Solution:**
- Check `OTP_SMS_PROVIDER` is set to `mock` for development
- Verify API credentials (if using real provider)
- Check SMS provider logs

### Getting Help

1. Check documentation in `/docs`
2. Search existing issues
3. Ask team members
4. Check logs: `npm run dev` output

---

## Useful Commands

### Development

```bash
npm run dev          # Start dev server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run format       # Format with Prettier
npm run type-check   # TypeScript type check
```

### Database

```bash
npm run db:generate  # Generate migration (Drizzle)
npm run db:migrate   # Run migrations
npm run db:push      # Push schema (dev)
npm run db:studio    # Open database studio
npm run db:seed      # Seed database
npm run db:reset     # Reset database (dev)
```

### Testing

```bash
npm test             # Run tests
npm run test:watch   # Watch mode
npm run test:coverage # Coverage report
```

---

## Next Steps

After setup:

1. Read [PRD.md](../PRD.md) for product requirements
2. Review [API_SPECIFICATION.md](./API_SPECIFICATION.md) for API details
3. Check [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md) for data model
4. Review [SECURITY.md](./SECURITY.md) for security practices
5. Start building! 🚀

---

**End of Development Setup Document**

