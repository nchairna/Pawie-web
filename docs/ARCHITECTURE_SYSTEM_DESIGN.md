# Architecture & System Design Document

**Product:** Pawie 🐾  
**Phase:** Phase 1  
**Last updated:** *(you can edit)*

---

## Table of Contents

1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Technology Stack](#technology-stack)
4. [Project Structure](#project-structure)
5. [Code Organization](#code-organization)
6. [State Management](#state-management)
7. [Data Flow](#data-flow)
8. [Error Handling Strategy](#error-handling-strategy)
9. [Performance Considerations](#performance-considerations)
10. [Mobile-First Design](#mobile-first-design)

---

## Overview

This document defines the technical architecture and system design for Pawie Phase 1. The architecture is designed to:

- Support web (Next.js) as the first client
- Be mobile-ready for future Expo app
- Use shared backend APIs
- Enable rapid development and iteration
- Scale to Phase 2 features

**Key Principle:** Mobile-first architecture, web-first implementation.

**Architecture Philosophy:**

We build web first for speed, but architect everything as if the mobile app already exists.

- **Channel-agnostic backend:** All business logic lives in shared services, not in web-specific code
- **Mobile-ready APIs:** REST APIs designed for mobile consumption from day one
- **App-ready database:** Schema supports future mobile features (push notifications, offline sync, etc.)
- **No web coupling:** Web frontend is just one client consuming the same APIs mobile will use

---

## System Architecture

### High-Level Architecture

```
┌─────────────────┐         ┌─────────────────┐
│   Web Client    │         │  Mobile Client  │
│  (Next.js 14+)  │         │  (Expo/RN)      │
│  TypeScript     │         │  TypeScript     │
└────────┬────────┘         └────────┬────────┘
         │                           │
         │                           │
         └───────────┬───────────────┘
                     │
         ┌───────────▼───────────┐
         │   Shared Backend     │
         │   (Channel-Agnostic) │
         │                      │
         │  ┌────────────────┐ │
         │  │  API Routes     │ │  Next.js Route Handlers
         │  │  /api/v1/*      │ │  REST APIs (mobile-ready)
         │  └────────┬───────┘ │
         │           │          │
         │  ┌────────▼───────┐ │
         │  │  Services Layer │ │  Business Logic
         │  │  (Auth, Cart,   │ │  (No web assumptions)
         │  │   Orders, etc.) │ │
         │  └────────┬───────┘ │
         └───────────┼─────────┘
                     │
         ┌───────────▼───────────┐
         │   PostgreSQL         │
         │   (Drizzle ORM)       │
         │   App-ready schema    │
         └───────────────────────┘

External Services:
- OTP Service (SMS Gateway)
- WhatsApp (Deep Links)
- Image Storage (CDN/S3)
```

**Key Points:**
- Both web and mobile consume the same APIs
- Backend is completely channel-agnostic
- Database schema designed for mobile features (offline sync, push notifications, etc.)
- No web-specific logic in backend services

### Component Layers

1. **Presentation Layer:** Next.js pages and components (web) / React Native screens (mobile)
2. **API Layer:** Route handlers (`/app/api`) - Channel-agnostic REST APIs
3. **Business Logic Layer:** Services and utilities - **No web-specific logic**
4. **Data Access Layer:** Drizzle ORM queries - Mobile-optimized queries
5. **Database Layer:** PostgreSQL - App-ready schema

**Separation of Concerns:**
- Presentation layer is client-specific (web vs mobile)
- API, Business Logic, and Data layers are **completely channel-agnostic**
- Mobile app will consume the same APIs without any backend changes

---

## Technology Stack

### Frontend (Web)

- **Framework:** Next.js 14+ (App Router)
- **Language:** TypeScript
- **Styling:** Tailwind CSS
- **UI Components:** Custom components (mobile-first)
- **Forms:** React Hook Form + Zod validation
- **HTTP Client:** Native fetch (or axios if needed)
- **State Management:** React Server Components + Client Components
- **Authentication:** Cookie-based sessions

### Backend

- **Framework:** Next.js Route Handlers (`/app/api`)
- **Language:** TypeScript
- **ORM:** **Drizzle** (selected for mobile-ready architecture)
- **Database:** PostgreSQL
- **Validation:** Zod schemas
- **Authentication:** Session tokens (UUID) - works for both web (cookies) and mobile (headers)

**Why Drizzle:**
- Lightweight and performant (critical for mobile)
- Type-safe with excellent TypeScript support
- SQL-like syntax (easier to optimize for mobile queries)
- Flexible query building (supports complex personalization queries)
- Small bundle size (important for mobile apps)
- Channel-agnostic (works seamlessly for web and mobile)

### Infrastructure

- **Database:** PostgreSQL (Supabase, Neon, or self-hosted)
- **Hosting:** Vercel (recommended) or Railway
- **Image Storage:** Vercel Blob, Cloudinary, or S3
- **SMS/OTP:** Twilio, MessageBird, or local provider
- **Monitoring:** Vercel Analytics + Sentry (optional)

---

## Project Structure

### Directory Layout

```
pawie/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth route group
│   │   └── login/
│   │       └── page.tsx
│   ├── (shop)/                   # Shop route group
│   │   ├── shop/
│   │   │   └── page.tsx          # Shop catalog page
│   │   ├── shop/[id]/
│   │   │   └── page.tsx          # Product detail page
│   │   ├── bag/
│   │   │   └── page.tsx          # Cart/bag page
│   │   ├── orders/
│   │   │   └── page.tsx          # Orders history page
│   │   └── account/
│   │       └── page.tsx          # Account/profile page
│   ├── (admin)/                  # Admin route group (protected)
│   │   ├── admin/
│   │   │   └── page.tsx          # Admin dashboard overview
│   │   ├── admin/orders/
│   │   │   ├── page.tsx          # Orders management page
│   │   │   └── [id]/
│   │   │       └── page.tsx      # Order detail page
│   │   ├── admin/users/
│   │   │   ├── page.tsx          # Users list page
│   │   │   └── [id]/
│   │   │       └── page.tsx      # User detail page
│   │   └── admin/products/
│   │       ├── page.tsx          # Products list page
│   │       ├── new/
│   │       │   └── page.tsx      # Create product page
│   │       └── [id]/
│   │           ├── page.tsx      # Product detail page
│   │           └── edit/
│   │               └── page.tsx  # Edit product page
│   ├── api/
│   │   └── v1/
│   │       ├── auth/
│   │       │   ├── request-otp/
│   │       │   ├── verify-otp/
│   │       │   └── logout/
│   │       ├── me/
│   │       ├── pets/
│   │       ├── products/
│   │       ├── cart/
│   │       ├── checkout/
│   │       └── admin/
│   ├── layout.tsx                 # Root layout
│   └── page.tsx                  # Landing/home page
│
├── components/                    # React components
│   ├── ui/                       # Base UI components
│   │   ├── Button.tsx
│   │   ├── Input.tsx
│   │   ├── Card.tsx
│   │   └── ...
│   ├── shop/                     # Shop-specific components
│   │   ├── ProductCard.tsx
│   │   ├── ProductGrid.tsx
│   │   └── ProductDetail.tsx
│   ├── bag/                      # Bag/cart components
│   │   ├── CartItem.tsx
│   │   ├── CartSummary.tsx
│   │   └── WhatsAppCheckout.tsx
│   ├── orders/                   # Orders components
│   │   ├── OrderCard.tsx
│   │   └── OrderDetail.tsx
│   ├── account/                  # Account components
│   │   ├── ProfileForm.tsx
│   │   ├── PetList.tsx
│   │   └── PetForm.tsx
│   ├── admin/                    # Admin components
│   │   ├── DashboardStats.tsx
│   │   ├── OrdersTable.tsx
│   │   ├── OrderDetail.tsx
│   │   ├── OrderStatusBadge.tsx
│   │   ├── OrderStatusUpdate.tsx
│   │   ├── UsersTable.tsx
│   │   ├── UserDetail.tsx
│   │   ├── ProductsTable.tsx
│   │   ├── ProductForm.tsx
│   │   ├── VariantForm.tsx
│   │   ├── ImageUpload.tsx
│   │   └── ProductStatusToggle.tsx
│   └── layout/                   # Layout components
│       ├── Header.tsx
│       ├── Footer.tsx
│       ├── Navigation.tsx
│       └── AdminNav.tsx          # Admin navigation
│
├── lib/                          # Shared utilities
│   ├── db/                       # Database setup
│   │   ├── index.ts
│   │   └── schema.ts
│   ├── api/                      # API client utilities
│   │   ├── client.ts
│   │   └── types.ts
│   ├── auth/                     # Auth utilities
│   │   ├── session.ts
│   │   └── middleware.ts
│   ├── validations/              # Zod schemas
│   │   ├── auth.ts
│   │   ├── pets.ts
│   │   └── cart.ts
│   └── utils/                    # General utilities
│       ├── format.ts
│       └── constants.ts
│
├── hooks/                        # Custom React hooks
│   ├── useAuth.ts
│   ├── useCart.ts
│   └── usePets.ts
│
├── types/                        # TypeScript types
│   ├── api.ts
│   ├── database.ts
│   └── index.ts
│
├── public/                       # Static assets
│   ├── images/
│   └── icons/
│
├── drizzle/                      # Drizzle migrations
│   ├── migrations/
│   └── drizzle.config.ts
│
├── docs/                         # Documentation
│   ├── PRD.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_SPECIFICATION.md
│   ├── ARCHITECTURE_SYSTEM_DESIGN.md
│   ├── SECURITY.md
│   └── DEVELOPMENT_SETUP.md
│
├── .env.local                    # Environment variables
├── .env.example                  # Example env file
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── package.json
└── README.md
```

---

## Channel-Agnostic Architecture

### The Core Principle

**Web is just one client. Mobile will consume the same APIs.**

```
┌─────────────────────────────────────────────────────────┐
│              Channel-Agnostic Backend                    │
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │   Services   │  │   Database   │  │   Business    │ │
│  │   Layer      │  │   (Drizzle)  │  │   Logic      │ │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘ │
│         │                 │                 │          │
│  ┌──────▼─────────────────▼─────────────────▼───────┐ │
│  │         REST APIs (/api/v1/*)                     │ │
│  │         (Mobile-ready, JSON responses)            │ │
│  └──────┬──────────────────────────────────────────┘ │
└─────────┼──────────────────────────────────────────────┘
          │
    ┌─────┴─────┐
    │           │
┌───▼───┐  ┌───▼──────┐
│  Web  │  │  Mobile  │
│Client │  │  Client  │
│(Next) │  │  (Expo)  │
└───────┘  └──────────┘
```

### What "Channel-Agnostic" Means

**✅ DO:**
- Put business logic in `lib/services/` (channel-agnostic)
- APIs return plain JSON (works for web and mobile)
- Database schema supports mobile features (offline sync, push notifications)
- Authentication works for both web (cookies) and mobile (headers)

**❌ DON'T:**
- Put business logic in API routes (they're web-specific)
- Use Next.js-specific code in services
- Make assumptions about client type (web vs mobile)
- Create web-only shortcuts

### Example: Cart Service

```typescript
// ✅ lib/services/cart.ts - Channel-agnostic
export async function getCart(userId: string) {
  // Pure business logic - no web assumptions
  return await db.select().from(carts)
    .where(eq(carts.userId, userId))
    .where(eq(carts.status, 'active'))
}

// ✅ app/api/v1/cart/route.ts - Web-specific API route
export async function GET(request: NextRequest) {
  const user = await requireAuth(request) // Web auth (cookies)
  const cart = await getCart(user.id)     // Channel-agnostic service
  return NextResponse.json({ cart })       // JSON (mobile-ready)
}

// ✅ Future: Mobile app calls same API
// fetch('https://api.pawie.com/api/v1/cart', {
//   headers: { 'Authorization': 'Bearer <token>' } // Mobile auth
// })
```

### Directory Structure: lib/api vs lib/services

**`lib/services/`** - Channel-agnostic business logic
- Pure functions
- No Next.js imports
- Works for web and mobile
- Examples: `getCart()`, `createOrder()`, `validateOTP()`

**`lib/api/`** - Web-specific API client utilities
- Next.js fetch wrappers
- Cookie handling
- Web-specific error handling
- Examples: `fetchCart()`, `addCartItem()` (calls API routes)

**`app/api/`** - API route handlers
- Next.js Route Handlers
- Parse web requests
- Call services
- Return JSON responses

---

## Code Organization

### Page Structure (App Router)

Each page follows this pattern:

```typescript
// app/(shop)/shop/page.tsx
import { getProducts } from '@/lib/api/products'
import ProductGrid from '@/components/shop/ProductGrid'

export default async function ShopPage() {
  const products = await getProducts()
  
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-6">Shop</h1>
      <ProductGrid products={products} />
    </div>
  )
}
```

### API Route Structure

API routes are the **only** place where Next.js-specific code lives. They call channel-agnostic services.

```typescript
// app/api/v1/products/route.ts
// ✅ API route - web-specific (Next.js), but calls channel-agnostic service
import { NextRequest, NextResponse } from 'next/server'
import { getProducts } from '@/lib/services/products' // Channel-agnostic service
import { validateRequest } from '@/lib/api/middleware'

export async function GET(request: NextRequest) {
  try {
    // Parse web-specific request (query params, headers, etc.)
    const { searchParams } = new URL(request.url)
    const filters = {
      category: searchParams.get('category'),
      species: searchParams.get('species'),
      brand: searchParams.get('brand'),
      search: searchParams.get('search'),
    }
    
    // Call channel-agnostic service (works for web AND mobile)
    const products = await getProducts(filters)
    
    // Return web response (mobile will consume same data)
    return NextResponse.json({ products })
  } catch (error) {
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Failed to fetch products' } },
      { status: 500 }
    )
  }
}
```

**API Route Rules:**
- ✅ Handle Next.js-specific request/response
- ✅ Parse query params, headers, cookies
- ✅ Call channel-agnostic services
- ✅ Return JSON (mobile-ready format)
- ❌ Don't put business logic here (put in services)

### Service Layer

Business logic lives in services. **Critical:** Services are channel-agnostic - no web-specific code.

```typescript
// lib/services/products.ts
// ✅ Channel-agnostic service - works for web AND mobile
import { db } from '@/lib/db'
import { products, productVariants } from '@/lib/db/schema'
import { eq, and } from 'drizzle-orm'

export interface ProductFilters {
  category?: string
  species?: 'dog' | 'cat' | 'both'
  brand?: string
  search?: string
}

export async function getProducts(filters?: ProductFilters) {
  // Pure business logic - no web assumptions
  const query = db.select().from(products)
  
  if (filters?.category) {
    query.where(eq(products.category, filters.category))
  }
  
  if (filters?.species) {
    query.where(eq(products.species, filters.species))
  }
  
  // ... more filters
  
  return await query
}

// ❌ BAD - Web-specific code in service
export async function getProductsForWeb(filters?: ProductFilters) {
  // Don't do this - web-specific logic belongs in API route
}
```

**Service Layer Rules:**
- ✅ Pure business logic only
- ✅ No Next.js-specific imports
- ✅ No web-specific assumptions
- ✅ Works identically for web and mobile
- ✅ Returns plain data structures (JSON-serializable)

---

## State Management

### Server Components (Default)

Most data fetching happens in Server Components:

```typescript
// Server Component - fetches data on server
export default async function ShopPage() {
  const products = await getProducts() // Server-side fetch
  return <ProductGrid products={products} />
}
```

### Client Components (When Needed)

Use Client Components for:
- Interactive UI (forms, buttons)
- Real-time updates
- Browser APIs (localStorage, etc.)

```typescript
'use client'

import { useState } from 'react'
import { useCart } from '@/hooks/useCart'

export default function AddToCartButton({ variantId }: { variantId: string }) {
  const { addItem } = useCart()
  const [loading, setLoading] = useState(false)
  
  const handleClick = async () => {
    setLoading(true)
    await addItem(variantId, 1)
    setLoading(false)
  }
  
  return (
    <button onClick={handleClick} disabled={loading}>
      Add to Bag
    </button>
  )
}
```

### Custom Hooks

For shared client-side logic:

```typescript
// hooks/useCart.ts
'use client'

import { useState, useEffect } from 'react'
import { fetchCart, addCartItem } from '@/lib/api/cart'

export function useCart() {
  const [cart, setCart] = useState(null)
  const [loading, setLoading] = useState(true)
  
  useEffect(() => {
    fetchCart().then(setCart).finally(() => setLoading(false))
  }, [])
  
  const addItem = async (variantId: string, quantity: number) => {
    const updated = await addCartItem(variantId, quantity)
    setCart(updated)
  }
  
  return { cart, loading, addItem }
}
```

---

## Data Flow

### Page Load Flow

```
1. User navigates to /shop
2. Next.js Server Component renders
3. Server Component calls getProducts() service
4. Service queries database via Drizzle
5. Data returned to Server Component
6. Component renders HTML with data
7. HTML sent to client (hydrated)
```

### User Interaction Flow

```
1. User clicks "Add to Bag"
2. Client Component calls useCart().addItem()
3. Hook calls API endpoint POST /api/v1/cart/items
4. API Route Handler validates request
5. Handler calls cart service
6. Service updates database
7. Service returns updated cart
8. API returns JSON response
9. Hook updates local state
10. UI re-renders with new cart
```

### Authentication Flow

```
1. User enters phone number
2. POST /api/v1/auth/request-otp
3. Server generates OTP, stores in DB, sends SMS
4. User enters OTP
5. POST /api/v1/auth/verify-otp
6. Server validates OTP, creates session
7. Server sets HTTP-only cookie
8. Subsequent requests include cookie
9. Middleware validates session
10. Request proceeds if valid
```

---

## Error Handling Strategy

### API Error Handling

```typescript
// lib/api/errors.ts
export class APIError extends Error {
  constructor(
    public code: string,
    public message: string,
    public statusCode: number = 400
  ) {
    super(message)
  }
}

// Usage in API routes
export async function GET(request: NextRequest) {
  try {
    const data = await getData()
    return NextResponse.json({ data })
  } catch (error) {
    if (error instanceof APIError) {
      return NextResponse.json(
        { error: { code: error.code, message: error.message } },
        { status: error.statusCode }
      )
    }
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
```

### Client-Side Error Handling

```typescript
// components/ErrorBoundary.tsx
'use client'

import { Component, ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props)
    this.state = { hasError: false }
  }
  
  static getDerivedStateFromError() {
    return { hasError: true }
  }
  
  render() {
    if (this.state.hasError) {
      return <div>Something went wrong. Please try again.</div>
    }
    return this.props.children
  }
}
```

### Validation Errors

Use Zod for request validation:

```typescript
// lib/validations/cart.ts
import { z } from 'zod'

export const addCartItemSchema = z.object({
  variant_id: z.string().uuid(),
  quantity: z.number().int().positive()
})

// In API route
const body = await request.json()
const validated = addCartItemSchema.safeParse(body)

if (!validated.success) {
  return NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
    { status: 422 }
  )
}
```

---

## Performance Considerations

### Server-Side Rendering (SSR)

- Use Server Components for initial page loads
- Fetch data on server to reduce client requests
- Cache static data where possible

### Image Optimization

```typescript
import Image from 'next/image'

<Image
  src={product.imageUrl}
  alt={product.name}
  width={400}
  height={400}
  priority={isAboveFold}
/>
```

### Database Query Optimization

- Use indexes (defined in schema)
- Limit query results (pagination)
- Use `select()` to fetch only needed fields
- Avoid N+1 queries (use joins)

### Caching Strategy

- **Static Pages:** Cache product catalog pages (ISR)
- **API Responses:** Cache product data (5-10 minutes)
- **User Data:** No caching (always fresh)

```typescript
// Next.js ISR example
export const revalidate = 300 // Revalidate every 5 minutes

export default async function ShopPage() {
  const products = await getProducts()
  // ...
}
```

---

## Mobile-First Design

### Responsive Breakpoints

```typescript
// tailwind.config.js
module.exports = {
  theme: {
    screens: {
      'sm': '640px',   // Mobile landscape
      'md': '768px',   // Tablet
      'lg': '1024px',  // Desktop
      'xl': '1280px',  // Large desktop
    }
  }
}
```

### Mobile-First CSS

```css
/* Mobile-first approach */
.container {
  padding: 1rem;        /* Mobile */
}

@media (min-width: 768px) {
  .container {
    padding: 2rem;      /* Tablet+ */
  }
}
```

### Touch Targets

- Minimum touch target: 44x44px
- Adequate spacing between interactive elements
- Large, clear buttons for mobile

### Viewport Meta

```tsx
// app/layout.tsx
export const metadata = {
  viewport: {
    width: 'device-width',
    initialScale: 1,
    maximumScale: 5,
  }
}
```

### Progressive Web App (PWA)

Consider PWA features for mobile:
- Service worker for offline support
- App manifest for installability
- Push notifications (Phase 2)

---

## Future Architecture Considerations

### Phase 2: Mobile App

```
┌─────────────────┐
│  Expo App       │  React Native
│  (iOS/Android)  │  TypeScript
└────────┬────────┘
         │
         │ Same REST API
         │ (No changes needed)
         │
┌────────▼────────┐
│  API Routes     │  Shared backend
│  (Next.js)      │  (Already mobile-ready)
└─────────────────┘
```

**Key Advantage:**

Because we architected Phase 1 as mobile-ready:
- ✅ Mobile app consumes existing APIs (no backend changes)
- ✅ Same database schema (no migrations needed)
- ✅ Same authentication flow (works for mobile)
- ✅ Same business logic (no duplication)
- ✅ Faster mobile app development (backend already done)

### Microservices (Future)

If scaling beyond Phase 2:
- Separate auth service
- Separate product service
- Separate order service
- API Gateway

### Real-time Features (Phase 2+)

- WebSocket for order updates
- Server-Sent Events (SSE)
- Push notifications

---

**End of Architecture & System Design Document**

