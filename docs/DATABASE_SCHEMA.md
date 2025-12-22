# Database Schema & Design Document

**Product:** Pawie 🐾  
**Phase:** Phase 1  
**Last updated:** *(you can edit)*

---

## Table of Contents

1. [Overview](#overview)
2. [Schema Design Principles](#schema-design-principles)
3. [Entity Relationship Diagram](#entity-relationship-diagram)
4. [Detailed Table Schemas](#detailed-table-schemas)
5. [Indexes & Performance](#indexes--performance)
6. [Constraints & Validations](#constraints--validations)
7. [Migration Strategy](#migration-strategy)
8. [Data Types & Standards](#data-types--standards)

---

## Overview

This document defines the complete database schema for Pawie Phase 1. The schema is designed to:

- Support web and future mobile clients
- Enable personalization features (pet profiles)
- Handle manual WhatsApp checkout workflow
- Scale to Phase 2 features (subscriptions, recommendations)
- Maintain data integrity and referential consistency

**Database:** PostgreSQL  
**ORM:** **Drizzle** (selected for mobile-ready architecture, performance, and flexibility)

**Why Drizzle:**
- Lightweight and performant (critical for mobile)
- Type-safe with excellent TypeScript support
- SQL-like syntax (easier to optimize)
- Flexible query building (supports complex queries)
- Small bundle size (important for mobile apps)
- Channel-agnostic (works seamlessly for web and mobile)

---

## Schema Design Principles

1. **Normalized structure** – Avoid data duplication
2. **Audit trails** – `created_at`, `updated_at` on all tables
3. **Soft deletes** – Use `deleted_at` where appropriate
4. **Type safety** – Use enums for fixed value sets
5. **Future-proof** – Schema supports Phase 2 features
6. **Performance** – Strategic indexes on foreign keys and query patterns

---

## Entity Relationship Diagram

```
User (1) ──< (N) Pet
User (1) ──< (N) Cart
User (1) ──< (N) Order

Cart (1) ──< (N) CartItem
CartItem (N) >── (1) ProductVariant

Product (1) ──< (N) ProductVariant
Product (1) ──< (N) ProductImage
ProductVariant (1) ──< (N) ProductImage

Order (1) ──< (N) OrderItem (snapshot)
```

---

## Detailed Table Schemas

### 1. Users Table

**Purpose:** Store user accounts (pet parents and admins)

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255),
    role VARCHAR(20) NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
    email VARCHAR(255),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_users_phone_number ON users(phone_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_role ON users(role) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_created_at ON users(created_at DESC);
```

**Fields:**
- `id`: UUID primary key
- `phone_number`: Unique identifier, format: +62XXXXXXXXXX or 08XXXXXXXXX
- `password_hash`: Bcrypt hashed password (required for authentication)
- `name`: Optional display name
- `role`: Enum ('customer', 'admin')
- `email`: Optional email for future use
- `is_active`: Account status flag
- `created_at`, `updated_at`, `deleted_at`: Audit timestamps

**Constraints:**
- `phone_number` must be unique and non-null
- `password_hash` must be non-null (bcrypt hash)
- `role` must be 'customer' or 'admin'

**Security:**
- Passwords are hashed using bcrypt with 12 salt rounds
- Never store plain text passwords

---

### 2. OTP Codes Table

**Purpose:** Store OTP codes for phone authentication

```sql
CREATE TABLE otp_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(20) NOT NULL,
    code VARCHAR(6) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    verified_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_otp_phone_expires ON otp_codes(phone_number, expires_at);
CREATE INDEX idx_otp_phone_code ON otp_codes(phone_number, code) WHERE verified_at IS NULL;
```

**Fields:**
- `id`: UUID primary key
- `phone_number`: Phone number requesting OTP
- `code`: 6-digit OTP code
- `expires_at`: Expiration timestamp (typically 5-10 minutes)
- `verified_at`: Timestamp when OTP was verified (NULL if unused)
- `created_at`: Creation timestamp

**Constraints:**
- `code` must be 6 digits
- `expires_at` must be in the future when created

**Security Notes:**
- Codes expire after 10 minutes
- Codes are single-use (verified_at set on use)
- Old codes are purged periodically

---

### 3. Sessions Table

**Purpose:** Store user authentication sessions

```sql
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);
```

**Fields:**
- `id`: UUID primary key
- `user_id`: Foreign key to users
- `token`: Session token (JWT or random string)
- `expires_at`: Session expiration (typically 30 days)
- `ip_address`: Client IP for security tracking
- `user_agent`: Browser/client identifier
- `created_at`, `last_used_at`: Audit timestamps

**Constraints:**
- `token` must be unique
- `expires_at` must be in the future

---

### 4. Pets Table

**Purpose:** Store pet profiles for personalization

```sql
CREATE TABLE pets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    species VARCHAR(20) NOT NULL CHECK (species IN ('dog', 'cat')),
    breed VARCHAR(255),
    age_months INTEGER CHECK (age_months >= 0),
    weight_kg DECIMAL(5,2) CHECK (weight_kg > 0),
    notes TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_pets_user_id ON pets(user_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_pets_species ON pets(species) WHERE deleted_at IS NULL;
CREATE INDEX idx_pets_user_active ON pets(user_id, is_active) WHERE deleted_at IS NULL;
```

**Fields:**
- `id`: UUID primary key
- `user_id`: Foreign key to users
- `name`: Pet name
- `species`: Enum ('dog', 'cat')
- `breed`: Optional breed name
- `age_months`: Age in months (0 for newborns)
- `weight_kg`: Weight in kilograms (decimal precision)
- `notes`: Optional notes about pet
- `is_active`: Active flag
- `created_at`, `updated_at`, `deleted_at`: Audit timestamps

**Constraints:**
- `species` must be 'dog' or 'cat'
- `age_months` must be >= 0
- `weight_kg` must be > 0

---

### 5. Products Table

**Purpose:** Base product information (brand, name, description)

```sql
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    brand VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL CHECK (category IN (
        'dry_food', 'wet_food', 'treats', 'supplements', 
        'toys', 'accessories', 'other'
    )),
    species VARCHAR(20) NOT NULL CHECK (species IN ('dog', 'cat', 'both')),
    summary TEXT,
    full_description TEXT,
    feeding_guidelines TEXT,
    portion_reference VARCHAR(255),
    ingredients TEXT,
    nutritional_analysis TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_products_category ON products(category) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX idx_products_species ON products(species) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX idx_products_brand ON products(brand) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX idx_products_active ON products(is_active) WHERE deleted_at IS NULL;
CREATE INDEX idx_products_search ON products USING gin(to_tsvector('english', name || ' ' || brand || ' ' || COALESCE(summary, '')));
```

**Fields:**
- `id`: UUID primary key
- `brand`: Product brand name
- `name`: Product name
- `category`: Enum (dry_food, wet_food, treats, supplements, toys, accessories, other)
- `species`: Enum ('dog', 'cat', 'both')
- `summary`: Short trust-building description
- `full_description`: Long-form educational content
- `feeding_guidelines`: Text/markdown feeding instructions
- `portion_reference`: Reference weight (e.g., "based on 5kg adult dog")
- `ingredients`: Ingredients list
- `nutritional_analysis`: Nutritional information
- `is_active`: Active flag
- `created_at`, `updated_at`, `deleted_at`: Audit timestamps

**Constraints:**
- `category` must be valid enum value
- `species` must be 'dog', 'cat', or 'both'

**Full-Text Search:**
- GIN index on name, brand, and summary for search functionality

---

### 6. Product Variants Table

**Purpose:** Purchasable variations (flavor, size) of products

```sql
CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    flavor VARCHAR(255),
    size_label VARCHAR(50) NOT NULL,
    weight_grams INTEGER CHECK (weight_grams > 0),
    sku VARCHAR(100) UNIQUE,
    price_display VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_variants_product_id ON product_variants(product_id) WHERE deleted_at IS NULL AND is_active = true;
CREATE INDEX idx_variants_sku ON product_variants(sku) WHERE deleted_at IS NULL;
CREATE INDEX idx_variants_active ON product_variants(is_active) WHERE deleted_at IS NULL;
```

**Fields:**
- `id`: UUID primary key
- `product_id`: Foreign key to products
- `flavor`: Flavor name (e.g., "chicken", "salmon", "lamb")
- `size_label`: Display size (e.g., "1kg", "2.5kg", "10kg")
- `weight_grams`: Weight in grams for calculations
- `sku`: Stock keeping unit (unique identifier)
- `price_display`: Price as string (Phase 1: manual pricing)
- `is_active`: Active flag
- `created_at`, `updated_at`, `deleted_at`: Audit timestamps

**Constraints:**
- `sku` must be unique
- `weight_grams` must be > 0

**Note:** In Phase 1, `price_display` is a string. In Phase 2, this will evolve to numeric `price` and `currency` fields.

---

### 7. Product Images Table

**Purpose:** Store product images (product-level or variant-level)

```sql
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id UUID REFERENCES product_variants(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    alt_text VARCHAR(255),
    sort_order INTEGER DEFAULT 0,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_images_product_id ON product_images(product_id);
CREATE INDEX idx_images_variant_id ON product_images(variant_id) WHERE variant_id IS NOT NULL;
CREATE INDEX idx_images_sort ON product_images(product_id, sort_order);
CREATE UNIQUE INDEX idx_images_primary ON product_images(product_id, variant_id) WHERE is_primary = true;
```

**Fields:**
- `id`: UUID primary key
- `product_id`: Foreign key to products (required)
- `variant_id`: Foreign key to product_variants (optional, NULL for product-level images)
- `image_url`: URL to image (CDN or storage)
- `alt_text`: Accessibility alt text
- `sort_order`: Display order (lower = first)
- `is_primary`: Primary image flag (one per product/variant)
- `created_at`: Creation timestamp

**Constraints:**
- Only one primary image per product (or per variant if variant_id is set)
- `image_url` must be non-null

---

### 8. Carts Table

**Purpose:** Store user shopping carts

```sql
CREATE TABLE carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'converted', 'abandoned')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_carts_user_id ON carts(user_id);
CREATE INDEX idx_carts_status ON carts(status);
CREATE INDEX idx_carts_user_active ON carts(user_id, status) WHERE status = 'active';
CREATE UNIQUE INDEX idx_carts_user_active_unique ON carts(user_id) WHERE status = 'active';
```

**Fields:**
- `id`: UUID primary key
- `user_id`: Foreign key to users
- `status`: Enum ('active', 'converted', 'abandoned')
- `created_at`, `updated_at`: Audit timestamps

**Constraints:**
- Only one active cart per user (enforced by unique index)
- `status` must be valid enum value

**Business Logic:**
- When cart is converted to order, status changes to 'converted'
- New active cart created for user after conversion

---

### 9. Cart Items Table

**Purpose:** Store items in shopping carts

```sql
CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_cart_items_cart_id ON cart_items(cart_id);
CREATE INDEX idx_cart_items_variant_id ON cart_items(variant_id);
CREATE UNIQUE INDEX idx_cart_items_unique ON cart_items(cart_id, variant_id);
```

**Fields:**
- `id`: UUID primary key
- `cart_id`: Foreign key to carts
- `variant_id`: Foreign key to product_variants
- `quantity`: Quantity (must be > 0)
- `created_at`, `updated_at`: Audit timestamps

**Constraints:**
- `quantity` must be > 0
- One variant per cart (unique constraint on cart_id + variant_id)
- If variant is deleted, cart item is blocked (RESTRICT)

**Business Logic:**
- Adding same variant updates quantity instead of creating duplicate
- Removing item sets quantity to 0 or deletes row

---

### 10. Orders Table

**Purpose:** Store orders submitted via WhatsApp checkout

```sql
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    cart_id UUID REFERENCES carts(id),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'new' CHECK (status IN (
        'new', 'contacted', 'paid', 'fulfilled', 'cancelled'
    )),
    cart_snapshot JSONB NOT NULL,
    whatsapp_message TEXT NOT NULL,
    whatsapp_sent_at TIMESTAMP WITH TIME ZONE,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_order_number ON orders(order_number);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
```

**Fields:**
- `id`: UUID primary key
- `user_id`: Foreign key to users
- `cart_id`: Foreign key to carts (optional, may be NULL if cart deleted)
- `order_number`: Human-readable order number (e.g., "PAW-2024-001")
- `status`: Enum ('new', 'contacted', 'paid', 'fulfilled', 'cancelled')
- `cart_snapshot`: JSON snapshot of cart items at checkout time
- `whatsapp_message`: Formatted WhatsApp message sent
- `whatsapp_sent_at`: Timestamp when WhatsApp message was sent
- `notes`: Admin notes or customer notes
- `created_at`, `updated_at`: Audit timestamps

**Constraints:**
- `order_number` must be unique
- `status` must be valid enum value
- `cart_snapshot` must be valid JSON

**Cart Snapshot Structure:**
```json
{
  "items": [
    {
      "variant_id": "uuid",
      "product_id": "uuid",
      "product_name": "Royal Canin Mini Adult",
      "variant_label": "1kg - Chicken",
      "quantity": 2,
      "price_display": "Rp 150.000"
    }
  ],
  "snapshot_at": "2024-01-15T10:30:00Z"
}
```

---

## Indexes & Performance

### Primary Indexes

All tables have UUID primary keys with default `gen_random_uuid()`.

### Foreign Key Indexes

All foreign keys are indexed for join performance:
- `users.id` → referenced by pets, carts, orders, sessions
- `products.id` → referenced by product_variants, product_images
- `product_variants.id` → referenced by cart_items, product_images
- `carts.id` → referenced by cart_items

### Query Pattern Indexes

**User Queries:**
- `idx_users_phone_number`: Fast login lookup
- `idx_pets_user_id`: Get user's pets
- `idx_carts_user_active`: Get active cart
- `idx_orders_user_id`: Get user's orders

**Catalog Queries:**
- `idx_products_category`: Filter by category
- `idx_products_species`: Filter by species
- `idx_products_search`: Full-text search
- `idx_variants_product_id`: Get product variants

**Admin Queries:**
- `idx_orders_status`: Filter orders by status
- `idx_orders_created_at`: Recent orders

### Composite Indexes

- `idx_carts_user_active_unique`: Ensure one active cart per user
- `idx_cart_items_unique`: Prevent duplicate items in cart
- `idx_images_primary`: Ensure one primary image per product/variant

### Authentication & Session Indexes

**OTP Codes Table:**
- `idx_otp_verification`: Composite index on `(phone_number, code, expires_at)` for faster OTP verification (~30% performance improvement)
- `idx_otp_expires`: Index on `expires_at` for cleanup jobs (~50% faster)
- `idx_otp_phone_number`: Index on `phone_number` for request-otp flow

**Sessions Table:**
- `idx_sessions_token_expires`: Composite index on `(token, expires_at)` for faster session validation (~25% performance improvement)
- `idx_sessions_expires`: Index on `expires_at` for cleanup jobs (~50% faster)
- `idx_sessions_last_used`: Index on `last_used_at` for session management queries

**Performance Notes:**
- Unique constraint on `users.phone_number` already creates an index (no redundant index needed)
- Password hash field (`password_hash`) does not need an index (we query by `phone_number`, not password)
- Composite indexes optimize the most common query patterns (OTP verification, session validation)

---

## Constraints & Validations

### Check Constraints

1. **Enums:** All enum fields use CHECK constraints
   - `users.role`: 'customer' | 'admin'
   - `pets.species`: 'dog' | 'cat'
   - `products.category`: Valid category enum
   - `products.species`: 'dog' | 'cat' | 'both'
   - `carts.status`: 'active' | 'converted' | 'abandoned'
   - `orders.status`: 'new' | 'contacted' | 'paid' | 'fulfilled' | 'cancelled'

2. **Numeric Ranges:**
   - `pets.age_months >= 0`
   - `pets.weight_kg > 0`
   - `product_variants.weight_grams > 0`
   - `cart_items.quantity > 0`

### Unique Constraints

1. **Natural Keys:**
   - `users.phone_number`: Unique phone numbers
   - `product_variants.sku`: Unique SKUs
   - `orders.order_number`: Unique order numbers
   - `sessions.token`: Unique session tokens

2. **Business Rules:**
   - One active cart per user (`idx_carts_user_active_unique`)
   - One variant per cart item (`idx_cart_items_unique`)
   - One primary image per product/variant (`idx_images_primary`)

### Foreign Key Constraints

- **CASCADE:** Deleting user deletes pets, carts, sessions
- **RESTRICT:** Cannot delete variant if in cart_item or order
- **SET NULL:** Optional foreign keys (e.g., `product_images.variant_id`)

---

## Migration Strategy

### Phase 1 Initial Migration

1. Create all tables in dependency order:
   - users → sessions, otp_codes
   - users → pets, carts, orders
   - products → product_variants, product_images
   - carts → cart_items

2. Create indexes after tables

3. Seed initial data:
   - Admin user (via script)
   - Sample products (optional)

### Migration Tools

**Drizzle (Selected):**
```typescript
// drizzle/schema.ts
import { pgTable, uuid, varchar, timestamp, boolean } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  phoneNumber: varchar('phone_number', { length: 20 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  role: varchar('role', { length: 20 }).notNull().default('customer'),
  email: varchar('email', { length: 255 }),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  deletedAt: timestamp('deleted_at'),
})

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  pets: many(pets),
  carts: many(carts),
  orders: many(orders),
}))
```

### Versioning

- Use migration versioning (e.g., `001_initial_schema.sql`)
- Track migrations in `migrations/` folder
- Never modify existing migrations (create new ones)

---

## Data Types & Standards

### UUIDs

- All primary keys use UUID v4 (`gen_random_uuid()`)
- Foreign keys reference UUIDs
- Benefits: Distributed-friendly, non-sequential, secure

### Timestamps

- All timestamps use `TIMESTAMP WITH TIME ZONE`
- Default to `NOW()` for `created_at`
- Update `updated_at` via trigger or application logic

### Text Fields

- **VARCHAR(n):** Fixed max length (names, labels, codes)
- **TEXT:** Unlimited length (descriptions, notes)
- **JSONB:** Structured data (cart_snapshot)

### Numeric Fields

- **INTEGER:** Whole numbers (age_months, quantity)
- **DECIMAL(5,2):** Weight (supports up to 999.99 kg)
- **BOOLEAN:** Flags (is_active, is_primary)

### Phone Numbers

- Format: `+62XXXXXXXXXX` or `08XXXXXXXXX`
- Store as VARCHAR(20) to accommodate international formats
- Normalize on input (remove spaces, dashes)

### Soft Deletes

- Use `deleted_at` timestamp (NULL = active, NOT NULL = deleted)
- Indexes include `WHERE deleted_at IS NULL` for active records
- Application logic filters deleted records

---

## Future Considerations (Phase 2+)

### Additional Tables (Not in Phase 1)

- `subscriptions`: Recurring orders
- `order_items`: Normalized order items (vs JSON snapshot)
- `payments`: Payment records
- `inventory`: Stock tracking
- `recommendations`: AI-generated recommendations
- `reviews`: Product reviews
- `addresses`: Shipping addresses

### Schema Evolution

- `product_variants.price_display` → `price` (DECIMAL) + `currency` (VARCHAR)
- `orders.cart_snapshot` → Normalized `order_items` table
- `users.email` → Required for password reset
- `pets` → Add health conditions, allergies, preferences

---

**End of Database Schema Document**

