# API Specification Document

**Product:** Pawie 🐾  
**Phase:** Phase 1  
**Last updated:** *(you can edit)*

---

## Table of Contents

1. [Overview](#overview)
2. [API Design Principles](#api-design-principles)
3. [Authentication](#authentication)
4. [Base URL & Versioning](#base-url--versioning)
5. [Error Handling](#error-handling)
6. [Endpoint Reference](#endpoint-reference)
7. [Request/Response Schemas](#requestresponse-schemas)
8. [Rate Limiting](#rate-limiting)

---

## Overview

This document defines the complete REST API specification for Pawie Phase 1. The API is designed to:

- Support web and future mobile clients (mobile-first architecture)
- Use RESTful conventions
- Provide clear error messages
- Handle authentication via phone OTP
- Support role-based access control
- Power 4 core pages: Shop, Bag, Orders, Account

**Base URL:** `/api/v1`  
**Content-Type:** `application/json`  
**Authentication:** Session token (cookie for web, Authorization header for mobile)

**Page-to-API Mapping:**

**Customer Pages:**
- **Shop Page:** `GET /products`, `GET /products/:id`
- **Bag Page:** `GET /cart`, `POST /cart/items`, `PUT /cart/items/:id`, `DELETE /cart/items/:id`, `POST /checkout/whatsapp`
- **Orders Page:** `GET /orders`, `GET /orders/:id`
- **Account Page:** `GET /me`, `PUT /me`, `GET /pets`, `POST /pets`, `PUT /pets/:id`, `DELETE /pets/:id`

**Admin Pages:**
- **Admin Dashboard:** `GET /admin/orders` (with stats)
- **Admin Orders Page:** `GET /admin/orders`, `PUT /admin/orders/:id/status`
- **Admin Order Detail:** `GET /admin/orders/:id`
- **Admin Users Page:** `GET /admin/users`
- **Admin User Detail:** `GET /admin/users/:id`, `GET /admin/users/:id/pets`
- **Admin Products Page:** `GET /admin/products`, `POST /admin/products`, `PUT /admin/products/:id`, `DELETE /admin/products/:id`
- **Admin Product Variants:** `POST /admin/products/:id/variants`, `PUT /admin/products/:id/variants/:variantId`, `DELETE /admin/products/:id/variants/:variantId`
- **Admin Product Images:** `POST /admin/products/:id/images`, `DELETE /admin/products/:id/images/:imageId`

---

## API Design Principles

1. **RESTful:** Use HTTP methods correctly (GET, POST, PUT, DELETE)
2. **Consistent:** Uniform response format across endpoints
3. **Secure:** Authentication required for protected routes
4. **Clear:** Descriptive error messages
5. **Versioned:** `/api/v1` prefix for future compatibility
6. **Idempotent:** PUT/DELETE operations are idempotent

---

## Authentication

### Flow

1. User requests OTP via `POST /auth/request-otp`
2. User verifies OTP via `POST /auth/verify-otp`
3. Server returns session token
4. Client includes token in subsequent requests

### Token Storage

- **Web:** HTTP-only cookie (recommended for security)
- **Mobile (future):** Authorization header (`Authorization: Bearer <token>`)
- **Mobile-first:** API supports both methods simultaneously

### Token Format

- UUID session token stored in database
- Sent via `Cookie: session_token=<uuid>` or `Authorization: Bearer <uuid>`

---

## Base URL & Versioning

**Base URL:** `https://api.pawie.com/api/v1` (production)  
**Local:** `http://localhost:3000/api/v1`

**Versioning Strategy:**
- Current: `/api/v1`
- Future breaking changes: `/api/v2`
- Deprecation: Announce 3 months before removal

---

## Error Handling

### Standard Error Response

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional context
  }
}
```

### HTTP Status Codes

- `200 OK`: Success
- `201 Created`: Resource created
- `400 Bad Request`: Invalid request data
- `401 Unauthorized`: Authentication required
- `403 Forbidden`: Insufficient permissions
- `404 Not Found`: Resource not found
- `409 Conflict`: Resource conflict (e.g., duplicate)
- `422 Unprocessable Entity`: Validation error
- `429 Too Many Requests`: Rate limit exceeded
- `500 Internal Server Error`: Server error

### Error Codes

| Code | Description |
|------|-------------|
| `INVALID_PHONE` | Phone number format invalid |
| `OTP_EXPIRED` | OTP code has expired |
| `OTP_INVALID` | OTP code is incorrect |
| `OTP_RATE_LIMIT` | Too many OTP requests |
| `UNAUTHORIZED` | Authentication required |
| `FORBIDDEN` | Insufficient permissions |
| `NOT_FOUND` | Resource not found |
| `VALIDATION_ERROR` | Request validation failed |
| `DUPLICATE_RESOURCE` | Resource already exists |
| `CART_NOT_FOUND` | User has no active cart |
| `VARIANT_NOT_FOUND` | Product variant not found |
| `INVALID_QUANTITY` | Quantity must be > 0 |

---

## Endpoint Reference

### Authentication Endpoints

#### POST /auth/request-otp

Request OTP code for phone number.

**Request:**
```json
{
  "phone_number": "+6281234567890"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "OTP sent successfully",
  "expires_in": 600 // seconds
}
```

**Errors:**
- `400`: Invalid phone number format
- `429`: Rate limit exceeded (max 3 per 15 minutes)

---

#### POST /auth/verify-otp

Verify OTP and create session.

**Request:**
```json
{
  "phone_number": "+6281234567890",
  "code": "123456"
}
```

**Response:** `200 OK`
```json
{
  "success": true,
  "user": {
    "id": "uuid",
    "phone_number": "+6281234567890",
    "name": "Nicholas",
    "role": "customer"
  },
  "session_token": "uuid",
  "expires_at": "2024-01-15T11:00:00Z"
}
```

**Errors:**
- `400`: Invalid phone number or code format
- `401`: Invalid or expired OTP
- `429`: Too many verification attempts

**Sets Cookie:** `session_token=<uuid>; HttpOnly; Secure; SameSite=Strict`

---

#### POST /auth/logout

Invalidate current session.

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### User Endpoints

#### GET /me

Get current user profile (account page).

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "phone_number": "+6281234567890",
  "name": "Nicholas",
  "role": "customer",
  "email": null,
  "created_at": "2024-01-01T10:00:00Z"
}
```

**Errors:**
- `401`: Authentication required

**Mobile Note:** This endpoint powers the "Account" page header/profile section.

---

#### PUT /me

Update current user profile.

**Request:** (authenticated)
```json
{
  "name": "Nicholas Chai",
  "email": "nicholas@example.com"
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "phone_number": "+6281234567890",
  "name": "Nicholas Chai",
  "email": "nicholas@example.com",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `422`: Validation error

---

### Pet Endpoints

#### GET /pets

Get all pets for current user (account page - pet profiles section).

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "pets": [
    {
      "id": "uuid",
      "name": "Milo",
      "species": "dog",
      "breed": "Golden Retriever",
      "age_months": 24,
      "weight_kg": 8.5,
      "notes": null,
      "created_at": "2024-01-01T10:00:00Z"
    }
  ]
}
```

**Errors:**
- `401`: Authentication required

---

#### POST /pets

Create a new pet profile.

**Request:** (authenticated)
```json
{
  "name": "Milo",
  "species": "dog",
  "breed": "Golden Retriever",
  "age_months": 24,
  "weight_kg": 8.5,
  "notes": "Loves treats"
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "name": "Milo",
  "species": "dog",
  "breed": "Golden Retriever",
  "age_months": 24,
  "weight_kg": 8.5,
  "notes": "Loves treats",
  "created_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `422`: Validation error (invalid species, negative age, etc.)

**Validation:**
- `name`: Required, max 255 chars
- `species`: Required, must be 'dog' or 'cat'
- `age_months`: Optional, must be >= 0
- `weight_kg`: Optional, must be > 0

---

#### GET /pets/:id

Get specific pet by ID.

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "Milo",
  "species": "dog",
  "breed": "Golden Retriever",
  "age_months": 24,
  "weight_kg": 8.5,
  "notes": null,
  "created_at": "2024-01-01T10:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Pet belongs to another user
- `404`: Pet not found

---

#### PUT /pets/:id

Update pet profile.

**Request:** (authenticated)
```json
{
  "name": "Milo Updated",
  "weight_kg": 9.0
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "Milo Updated",
  "weight_kg": 9.0,
  "updated_at": "2024-01-15T10:35:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Pet belongs to another user
- `404`: Pet not found
- `422`: Validation error

---

#### DELETE /pets/:id

Delete pet profile (soft delete).

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Pet deleted successfully"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Pet belongs to another user
- `404`: Pet not found

---

### Catalog Endpoints

#### GET /products

Get product catalog with filters (shop page).

**Query Parameters:**
- `category`: Filter by category (dry_food, wet_food, etc.)
- `species`: Filter by species (dog, cat, both)
- `brand`: Filter by brand name
- `search`: Full-text search query
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20, max: 100)

**Request:** (public, no auth required)

**Mobile Optimization:**
- Default limit: 20 items per page (mobile-friendly)
- Images optimized for mobile (responsive URLs)
- Lightweight payload (essential fields only)

**Response:** `200 OK`
```json
{
  "products": [
    {
      "id": "uuid",
      "brand": "Royal Canin",
      "name": "Mini Adult",
      "category": "dry_food",
      "species": "dog",
      "summary": "Premium nutrition for small adult dogs",
      "images": [
        {
          "url": "https://cdn.pawie.com/products/royal-canin-mini.jpg",
          "alt_text": "Royal Canin Mini Adult",
          "is_primary": true
        }
      ],
      "variants": [
        {
          "id": "uuid",
          "flavor": "Chicken",
          "size_label": "1kg",
          "weight_grams": 1000,
          "sku": "RC-MINI-1KG",
          "price_display": "Rp 150.000"
        }
      ]
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "total_pages": 3
  }
}
```

---

#### GET /products/:id

Get product details by ID.

**Request:** (public, no auth required)

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "brand": "Royal Canin",
  "name": "Mini Adult",
  "category": "dry_food",
  "species": "dog",
  "summary": "Premium nutrition for small adult dogs",
  "full_description": "Royal Canin Mini Adult is specially formulated...",
  "feeding_guidelines": "Feed 50-80g per day based on weight...",
  "portion_reference": "Based on 5kg adult dog",
  "ingredients": "Chicken meal, rice, corn gluten meal...",
  "nutritional_analysis": "Protein: 28%, Fat: 16%...",
  "images": [
    {
      "id": "uuid",
      "url": "https://cdn.pawie.com/products/royal-canin-mini.jpg",
      "alt_text": "Royal Canin Mini Adult",
      "is_primary": true,
      "sort_order": 0
    }
  ],
  "variants": [
    {
      "id": "uuid",
      "flavor": "Chicken",
      "size_label": "1kg",
      "weight_grams": 1000,
      "sku": "RC-MINI-1KG",
      "price_display": "Rp 150.000",
      "images": []
    },
    {
      "id": "uuid",
      "flavor": "Chicken",
      "size_label": "2.5kg",
      "weight_grams": 2500,
      "sku": "RC-MINI-2.5KG",
      "price_display": "Rp 350.000",
      "images": []
    }
  ]
}
```

**Errors:**
- `404`: Product not found or inactive

---

### Cart Endpoints

#### GET /cart

Get current user's active cart (bag page).

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "user_id": "uuid",
  "status": "active",
  "items": [
    {
      "id": "uuid",
      "variant": {
        "id": "uuid",
        "product": {
          "id": "uuid",
          "brand": "Royal Canin",
          "name": "Mini Adult",
          "images": [
            {
              "url": "https://cdn.pawie.com/products/royal-canin-mini.jpg",
              "alt_text": "Royal Canin Mini Adult",
              "is_primary": true
            }
          ]
        },
        "flavor": "Chicken",
        "size_label": "1kg",
        "sku": "RC-MINI-1KG",
        "price_display": "Rp 150.000"
      },
      "quantity": 2
    }
  ],
  "created_at": "2024-01-15T10:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `404`: No active cart (creates one automatically)

**Note:** If no active cart exists, endpoint creates one automatically.

**Mobile Note:** This endpoint powers the "Bag" page. Optimized for mobile with lightweight payloads and fast response times.

---

#### POST /cart/items

Add item to cart (or update quantity if exists).

**Request:** (authenticated)
```json
{
  "variant_id": "uuid",
  "quantity": 2
}
```

**Response:** `201 Created` or `200 OK`
```json
{
  "id": "uuid",
  "cart_id": "uuid",
  "variant_id": "uuid",
  "quantity": 2,
  "created_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `404`: Variant not found or inactive
- `422`: Invalid quantity (must be > 0)

**Business Logic:**
- If variant already in cart, updates quantity
- If variant not in cart, creates new cart item

---

#### PUT /cart/items/:id

Update cart item quantity.

**Request:** (authenticated)
```json
{
  "quantity": 3
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "cart_id": "uuid",
  "variant_id": "uuid",
  "quantity": 3,
  "updated_at": "2024-01-15T10:35:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Cart item belongs to another user
- `404`: Cart item not found
- `422`: Invalid quantity (must be > 0)

---

#### DELETE /cart/items/:id

Remove item from cart.

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Item removed from cart"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Cart item belongs to another user
- `404`: Cart item not found

---

### Orders Endpoints (Customer)

#### GET /orders

Get all orders for current user (orders history page).

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `status`: Filter by status (new, contacted, paid, fulfilled, cancelled)

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_number": "PAW-2024-001",
      "status": "paid",
      "cart_snapshot": {
        "items": [
          {
            "product_name": "Royal Canin Mini Adult",
            "variant_label": "1kg - Chicken",
            "quantity": 2,
            "price_display": "Rp 150.000"
          }
        ]
      },
      "created_at": "2024-01-15T10:40:00Z",
      "updated_at": "2024-01-15T11:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 5,
    "total_pages": 1
  }
}
```

**Errors:**
- `401`: Authentication required

**Mobile Note:** This endpoint powers the "Orders" page, showing order history with status tracking.

---

#### GET /orders/:id

Get specific order details by ID.

**Request:** (authenticated)

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "order_number": "PAW-2024-001",
  "status": "paid",
  "cart_snapshot": {
    "items": [
      {
        "product_name": "Royal Canin Mini Adult",
        "variant_label": "1kg - Chicken",
        "quantity": 2,
        "price_display": "Rp 150.000"
      },
      {
        "product_name": "Whiskas Wet Food",
        "variant_label": "400g - Salmon",
        "quantity": 4,
        "price_display": "Rp 25.000"
      }
    ],
    "snapshot_at": "2024-01-15T10:40:00Z"
  },
  "whatsapp_message": "Hi Pawie 👋...",
  "notes": "Customer confirmed via WhatsApp",
  "created_at": "2024-01-15T10:40:00Z",
  "updated_at": "2024-01-15T11:00:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Order belongs to another user
- `404`: Order not found

---

### Checkout Endpoints

#### POST /checkout/whatsapp

Generate WhatsApp checkout message and create order (from bag page).

**Request:** (authenticated)
```json
{
  "notes": "Please confirm availability & total price"
}
```

**Response:** `201 Created`
```json
{
  "order": {
    "id": "uuid",
    "order_number": "PAW-2024-001",
    "status": "new",
    "created_at": "2024-01-15T10:40:00Z"
  },
  "whatsapp": {
    "message": "Hi Pawie 👋\n\nNama: Nicholas\nNo HP: +6281234567890\n\nPet:\n- Milo (Dog, 2 years, 8kg)\n\nOrder:\n- Royal Canin Mini Adult (1kg - Chicken) x2\n- Whiskas Wet Food (400g - Salmon) x4\n\nNotes:\nPlease confirm availability & total price.\n\nThank you 🐾",
    "url": "https://wa.me/6281234567890?text=Hi%20Pawie%20👋%0A%0ANama%3A%20Nicholas..."
  }
}
```

**Errors:**
- `401`: Authentication required
- `400`: Cart is empty
- `404`: No active cart

**Business Logic:**
1. Validates cart has items
2. Creates order with cart snapshot
3. Marks cart as 'converted'
4. Generates formatted WhatsApp message
5. Returns WhatsApp deep link

**WhatsApp Message Format:**
```
Hi Pawie 👋

Nama: {user.name}
No HP: {user.phone_number}

Pet:
- {pet.name} ({pet.species}, {age}, {weight}kg)
[repeat for each pet]

Order:
- {product.brand} {product.name} ({variant.size_label} - {variant.flavor}) x{quantity}
[repeat for each item]

Notes:
{customer_notes}

Thank you 🐾
```

**Mobile Note:** This endpoint is called from the "Bag" page when user clicks "Checkout via WhatsApp". The WhatsApp deep link opens the native WhatsApp app on mobile.

---

### Admin Endpoints

**All admin endpoints require `role: 'admin'`**

#### GET /admin/users

Get all users (paginated).

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `role`: Filter by role (customer, admin)
- `search`: Search by name or phone

**Request:** (authenticated, admin)

**Response:** `200 OK`
```json
{
  "users": [
    {
      "id": "uuid",
      "phone_number": "+6281234567890",
      "name": "Nicholas",
      "role": "customer",
      "created_at": "2024-01-01T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150
  }
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required

---

#### GET /admin/users/:id/pets

Get pets for a specific user.

**Request:** (authenticated, admin)

**Response:** `200 OK`
```json
{
  "user": {
    "id": "uuid",
    "name": "Nicholas",
    "phone_number": "+6281234567890"
  },
  "pets": [
    {
      "id": "uuid",
      "name": "Milo",
      "species": "dog",
      "age_months": 24,
      "weight_kg": 8.5
    }
  ]
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: User not found

---

#### GET /admin/orders

Get all orders (paginated, filtered).

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `status`: Filter by status (new, contacted, paid, fulfilled, cancelled)
- `user_id`: Filter by user ID
- `date_from`: Filter orders from date (ISO 8601)
- `date_to`: Filter orders to date (ISO 8601)

**Request:** (authenticated, admin)

**Response:** `200 OK`
```json
{
  "orders": [
    {
      "id": "uuid",
      "order_number": "PAW-2024-001",
      "user": {
        "id": "uuid",
        "name": "Nicholas",
        "phone_number": "+6281234567890"
      },
      "status": "new",
      "cart_snapshot": {
        "items": [
          {
            "product_name": "Royal Canin Mini Adult",
            "variant_label": "1kg - Chicken",
            "quantity": 2,
            "price_display": "Rp 150.000"
          }
        ]
      },
      "whatsapp_message": "Hi Pawie 👋...",
      "created_at": "2024-01-15T10:40:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required

---

#### PUT /admin/orders/:id/status

Update order status.

**Request:** (authenticated, admin)
```json
{
  "status": "contacted",
  "notes": "Customer confirmed via WhatsApp"
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "order_number": "PAW-2024-001",
  "status": "contacted",
  "notes": "Customer confirmed via WhatsApp",
  "updated_at": "2024-01-15T11:00:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: Order not found
- `422`: Invalid status

**Valid Status Transitions:**
- `new` → `contacted`, `cancelled`
- `contacted` → `paid`, `cancelled`
- `paid` → `fulfilled`, `cancelled`
- `fulfilled` → (final state)
- `cancelled` → (final state)

---

#### GET /admin/products

Get all products for admin management (includes inactive products).

**Query Parameters:**
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 20)
- `category`: Filter by category
- `species`: Filter by species
- `is_active`: Filter by active status (true/false)
- `search`: Search by brand or name

**Request:** (authenticated, admin)

**Response:** `200 OK`
```json
{
  "products": [
    {
      "id": "uuid",
      "brand": "Royal Canin",
      "name": "Mini Adult",
      "category": "dry_food",
      "species": "dog",
      "is_active": true,
      "variants_count": 3,
      "images_count": 2,
      "created_at": "2024-01-01T10:00:00Z",
      "updated_at": "2024-01-15T10:00:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required

---

#### POST /admin/products

Create a new product.

**Request:** (authenticated, admin)
```json
{
  "brand": "Royal Canin",
  "name": "Mini Adult",
  "category": "dry_food",
  "species": "dog",
  "summary": "Premium nutrition for small adult dogs",
  "full_description": "Royal Canin Mini Adult is specially formulated...",
  "feeding_guidelines": "Feed 50-80g per day based on weight...",
  "portion_reference": "Based on 5kg adult dog",
  "ingredients": "Chicken meal, rice, corn gluten meal...",
  "nutritional_analysis": "Protein: 28%, Fat: 16%...",
  "is_active": true
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "brand": "Royal Canin",
  "name": "Mini Adult",
  "category": "dry_food",
  "species": "dog",
  "is_active": true,
  "created_at": "2024-01-15T10:00:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `422`: Validation error

---

#### PUT /admin/products/:id

Update a product.

**Request:** (authenticated, admin)
```json
{
  "name": "Mini Adult Updated",
  "summary": "Updated description",
  "is_active": false
}
```

**Response:** `200 OK`
```json
{
  "id": "uuid",
  "name": "Mini Adult Updated",
  "summary": "Updated description",
  "is_active": false,
  "updated_at": "2024-01-15T11:00:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: Product not found
- `422`: Validation error

---

#### DELETE /admin/products/:id

Delete a product (soft delete).

**Request:** (authenticated, admin)

**Response:** `200 OK`
```json
{
  "success": true,
  "message": "Product deleted successfully"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: Product not found

---

#### POST /admin/products/:id/variants

Create a product variant.

**Request:** (authenticated, admin)
```json
{
  "flavor": "Chicken",
  "size_label": "1kg",
  "weight_grams": 1000,
  "sku": "RC-MINI-1KG",
  "price_display": "Rp 150.000",
  "is_active": true
}
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "product_id": "uuid",
  "flavor": "Chicken",
  "size_label": "1kg",
  "weight_grams": 1000,
  "sku": "RC-MINI-1KG",
  "price_display": "Rp 150.000",
  "is_active": true,
  "created_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: Product not found
- `409`: SKU already exists
- `422`: Validation error

---

#### POST /admin/products/:id/images

Upload product image.

**Request:** (authenticated, admin, multipart/form-data)
```
image: [file]
alt_text: "Royal Canin Mini Adult"
is_primary: true
sort_order: 0
```

**Response:** `201 Created`
```json
{
  "id": "uuid",
  "product_id": "uuid",
  "image_url": "https://cdn.pawie.com/products/royal-canin-mini.jpg",
  "alt_text": "Royal Canin Mini Adult",
  "is_primary": true,
  "sort_order": 0,
  "created_at": "2024-01-15T10:30:00Z"
}
```

**Errors:**
- `401`: Authentication required
- `403`: Admin access required
- `404`: Product not found
- `422`: Validation error (file type, size)

---

## Request/Response Schemas

### Common Schemas

#### Pagination
```typescript
interface Pagination {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}
```

#### Error Response
```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: Record<string, any>;
  };
}
```

#### User (Public)
```typescript
interface User {
  id: string;
  phone_number: string;
  name: string | null;
  role: 'customer' | 'admin';
  email: string | null;
  created_at: string;
}
```

#### Pet
```typescript
interface Pet {
  id: string;
  user_id: string;
  name: string;
  species: 'dog' | 'cat';
  breed: string | null;
  age_months: number | null;
  weight_kg: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
```

#### Product Variant
```typescript
interface ProductVariant {
  id: string;
  product_id: string;
  flavor: string | null;
  size_label: string;
  weight_grams: number;
  sku: string;
  price_display: string;
  is_active: boolean;
}
```

#### Order
```typescript
interface Order {
  id: string;
  order_number: string;
  status: 'new' | 'contacted' | 'paid' | 'fulfilled' | 'cancelled';
  cart_snapshot: {
    items: Array<{
      product_name: string;
      variant_label: string;
      quantity: number;
      price_display: string;
    }>;
    snapshot_at: string;
  };
  whatsapp_message: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
}
```

---

## Rate Limiting

### Limits

- **OTP Request:** 3 requests per phone number per 15 minutes
- **OTP Verify:** 5 attempts per phone number per 15 minutes
- **General API:** 100 requests per minute per IP
- **Admin Endpoints:** 200 requests per minute per user

### Headers

Rate limit information in response headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1642248000
```

### 429 Response

```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests. Please try again later.",
    "retry_after": 60
  }
}
```

---

**End of API Specification Document**

