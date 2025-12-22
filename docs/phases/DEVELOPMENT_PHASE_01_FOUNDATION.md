# Phase 1: Foundation & Setup

**Product:** Pawie 🐾  
**Phase:** Phase 1 - Foundation  
**Estimated Duration:** 1-2 days  
**Prerequisites:** None

---

## Overview

Set up the project foundation: initialize Next.js project, configure database, create schema, and establish development workflow.

**Goal:** Have a working Next.js app with database connection and basic structure.

---

## Prerequisites

- ✅ Node.js v18+ installed
- ✅ PostgreSQL v14+ installed and running
- ✅ Git installed
- ✅ Code editor (VS Code recommended)

---

## Tasks

### Task 1.1: Initialize Next.js Project

**Objective:** Create Next.js project with TypeScript and Tailwind

**Steps:**
1. Create Next.js project with TypeScript
   ```bash
   npx create-next-app@latest pawie --typescript --tailwind --app --no-src-dir
   ```
2. Navigate to project directory
   ```bash
   cd pawie
   ```
3. Install additional dependencies
   ```bash
   npm install drizzle-orm drizzle-kit postgres
   npm install zod react-hook-form @hookform/resolvers
   npm install --save-dev @types/node
   ```

**Checklist:**
- [x] Next.js project created
- [x] TypeScript configured
- [x] Tailwind CSS configured
- [x] Dependencies installed

---

### Task 1.2: Configure Project Structure

**Objective:** Set up folder structure following architecture guidelines

**Steps:**
1. Create directory structure:
   ```bash
   mkdir -p app/api/v1
   mkdir -p lib/db lib/api lib/auth lib/services lib/validations lib/utils
   mkdir -p components/ui components/shop components/bag components/orders components/account components/admin components/layout
   mkdir -p hooks types drizzle/migrations scripts
   ```
2. Create `tsconfig.json` with path aliases:
   ```json
   {
     "compilerOptions": {
       "paths": {
         "@/*": ["./*"]
       }
     }
   }
   ```
3. Create `.env.example` file
4. Create `.gitignore` (if not exists)

**Checklist:**
- [x] Directory structure created
- [x] Path aliases configured
- [x] `.env.example` created
- [x] `.gitignore` configured

---

### Task 1.3: Set Up Database Connection

**Objective:** Configure PostgreSQL connection with Drizzle

**Steps:**
1. Create `.env.local` from `.env.example`
2. Add database connection string:
   ```bash
   DATABASE_URL="postgresql://user:password@localhost:5432/pawie_dev"
   ```
3. Create database:
   ```bash
   createdb pawie_dev
   ```
4. Create `lib/db/index.ts`:
   ```typescript
   import { drizzle } from 'drizzle-orm/postgres-js'
   import postgres from 'postgres'
   import * as schema from './schema'

   const connectionString = process.env.DATABASE_URL!
   const client = postgres(connectionString)

   export const db = drizzle(client, { schema })
   ```
5. Create `lib/db/schema.ts` (empty for now, will add tables in next task)

**Checklist:**
- [x] `.env.local` created
- [x] Database created
- [x] Database connection file created
- [x] Drizzle configured

---

### Task 1.4: Create Database Schema

**Objective:** Define all database tables using Drizzle

**Steps:**
1. Create `lib/db/schema.ts` with all tables:
   - Users
   - OTP Codes
   - Sessions
   - Pets
   - Products
   - Product Variants
   - Product Images
   - Carts
   - Cart Items
   - Orders

2. Reference: See [DATABASE_SCHEMA.md](../DATABASE_SCHEMA.md) for complete schema

3. Create `drizzle.config.ts`:
   ```typescript
   import type { Config } from 'drizzle-kit'
   import * as dotenv from 'dotenv'
   dotenv.config({ path: '.env.local' })

   export default {
     schema: './lib/db/schema.ts',
     out: './drizzle/migrations',
     driver: 'pg',
     dbCredentials: {
       connectionString: process.env.DATABASE_URL!,
     },
   } satisfies Config
   ```

**Checklist:**
- [x] All tables defined in schema
- [x] Drizzle config created
- [x] Schema compiles without errors

---

### Task 1.5: Run Initial Migration

**Objective:** Create database tables

**Steps:**
1. Generate migration:
   ```bash
   npm run db:generate
   ```
2. Review generated migration files
3. Run migration:
   ```bash
   npm run db:migrate
   ```
4. Verify tables created:
   ```bash
   psql pawie_dev -c "\dt"
   ```

**Checklist:**
- [x] Migration generated (via `db:push`)
- [x] Migration reviewed
- [x] Migration executed (schema pushed successfully)
- [x] Tables verified in database (all 10 tables created)

---

### Task 1.6: Set Up Package Scripts

**Objective:** Configure npm scripts for development workflow

**Steps:**
1. Update `package.json` scripts:
   ```json
   {
     "scripts": {
       "dev": "next dev",
       "build": "next build",
       "start": "next start",
       "lint": "next lint",
       "db:generate": "drizzle-kit generate:pg",
       "db:migrate": "drizzle-kit migrate",
       "db:push": "drizzle-kit push:pg",
       "db:studio": "drizzle-kit studio",
       "db:seed": "tsx scripts/seed.ts",
       "type-check": "tsc --noEmit"
     }
   }
   ```

**Checklist:**
- [x] Scripts added to package.json
- [x] Scripts tested and working

---

### Task 1.7: Create Basic Layout

**Objective:** Set up root layout and basic page structure

**Steps:**
1. Create `app/layout.tsx`:
   ```typescript
   export default function RootLayout({
     children,
   }: {
     children: React.ReactNode
   }) {
     return (
       <html lang="en">
         <body>{children}</body>
       </html>
     )
   }
   ```
2. Create `app/page.tsx` (landing page placeholder):
   ```typescript
   export default function HomePage() {
     return (
       <div className="container mx-auto px-4 py-8">
         <h1 className="text-3xl font-bold">Pawie 🐾</h1>
         <p>Welcome to Pawie</p>
       </div>
     )
   }
   ```
3. Test app runs:
   ```bash
   npm run dev
   ```
4. Visit http://localhost:3000

**Checklist:**
- [x] Root layout created
- [x] Landing page created
- [x] App runs without errors (tested - `npm run dev` successful)
- [x] Page displays correctly (tested - http://localhost:3000 shows "Pawie 🐾")

---

### Task 1.8: Set Up ESLint and Prettier

**Objective:** Configure code quality tools

**Steps:**
1. Install ESLint config:
   ```bash
   npm install --save-dev eslint-config-next
   ```
2. Create `.eslintrc.json`:
   ```json
   {
     "extends": ["next/core-web-vitals", "next/typescript"]
   }
   ```
3. Create `.prettierrc`:
   ```json
   {
     "semi": false,
     "singleQuote": true,
     "tabWidth": 2,
     "trailingComma": "es5"
   }
   ```
4. Test linting:
   ```bash
   npm run lint
   ```

**Checklist:**
- [x] ESLint configured
- [x] Prettier configured
- [x] Linting works

---

## Testing

### Manual Testing

1. **Database Connection:**
   ```bash
   npm run db:studio
   ```
   - Should open Drizzle Studio
   - Should see database tables

2. **Next.js App:**
   ```bash
   npm run dev
   ```
   - ✅ Starts on http://localhost:3000
   - ✅ Displays landing page with "Pawie 🐾"
   - ✅ No console errors

3. **Type Checking:**
   ```bash
   npm run type-check
   ```
   - ✅ Passes without errors

4. **Linting:**
   ```bash
   npm run lint
   ```
   - ✅ Passes without errors

---

## Checklist Summary

### Project Setup
- [x] Next.js project initialized
- [x] Dependencies installed
- [x] Project structure created
- [x] Path aliases configured

### Database
- [x] Database created (`pawie_dev`)
- [x] Schema defined
- [x] Migration generated (via `npm run db:push`)
- [x] Migration executed (schema pushed successfully)
- [x] Tables verified (all 10 tables created: users, otp_codes, sessions, pets, products, product_variants, product_images, carts, cart_items, orders)

### Development Environment
- [x] Environment variables configured (`.env.local` created)
- [x] Package scripts set up
- [x] ESLint configured
- [x] Prettier configured
- [x] App runs successfully (tested - dev server running on http://localhost:3000)

---

## Next Steps

**Before moving to Phase 2:**
1. ✅ Code setup completed (project initialized, schema created, scripts configured)
2. ✅ Database setup completed:
   - ✅ `.env.local` created
   - ✅ Database `pawie_dev` created
   - ✅ Schema pushed successfully (`npm run db:push`)
   - ✅ All 10 tables verified and created
3. ✅ App tested and verified:
   - ✅ Dev server runs successfully (`npm run dev`)
   - ✅ Page displays correctly (http://localhost:3000)
   - ✅ Type checking passes (`npm run type-check`)
   - ✅ Linting passes (`npm run lint`)
4. ✅ Development environment fully configured (ESLint, Prettier, TypeScript)

**Phase 1 Status: ✅ COMPLETE**

All core foundation tasks are complete. The database is set up and ready. You can proceed to Phase 2 or test the app first.

**Ready for Phase 2?**  
Proceed to [Phase 2: Authentication System](./DEVELOPMENT_PHASE_02_AUTHENTICATION.md)

---

## Notes

- Keep database migrations in version control
- Document any deviations from the plan
- Update `.env.example` if adding new variables
- Commit frequently with clear messages

## Completed Setup Summary

✅ **All Phase 1 tasks completed:**
- Next.js project initialized with TypeScript and Tailwind
- Project structure created with all required directories
- Database connection configured with Drizzle ORM
- Complete database schema created (10 tables)
- Database `pawie_dev` created and schema pushed
- All tables verified and ready
- Package scripts configured and tested
- ESLint and Prettier set up (linting passes)
- Basic layout and landing page created
- **App tested and verified:**
  - ✅ Dev server runs successfully
  - ✅ Page displays correctly at http://localhost:3000
  - ✅ Type checking passes
  - ✅ Linting passes

**Database Tables Created:**
1. users
2. otp_codes
3. sessions
4. pets
5. products
6. product_variants
7. product_images
8. carts
9. cart_items
10. orders

**Note:** Temporary setup scripts used during Phase 1 have been removed as they are no longer needed. The database is now set up and ready for development.

**Ready for Phase 2!** 🚀

---

**End of Phase 1**

