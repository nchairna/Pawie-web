# Pawie – Web & Backend PRD (Phase 1)

**Product:** Pawie 🐾

**Phase:** Phase 1 – Web-first, WhatsApp Checkout

**Last updated:** *(you can edit)*

**Owner:** Nicholas Chai

---

## 0. Product Overview – What is Pawie?

**Pawie** is a pet‑care commerce platform built for pet parents who treat their pets like family.

The product philosophy is built on two core pillars:

### 🧠 Personalization

Pawie aims to understand each pet individually — not just the owner. Food, portions, and future recommendations are designed around:

* Species (dog / cat)

* Age & life stage

* Weight

* Preferences

* Health context (future phases)

Even in Phase 1, Pawie starts collecting the right data (pet profiles) to enable deep personalization later.

### ✨ Simplicity

Pet parents should never feel overwhelmed when buying food.

* No complex checkout flows

* No forced payment steps

* No confusing product pages

Pawie deliberately uses **WhatsApp as the checkout & payment layer** in Phase 1, allowing users to:

* Ask questions

* Confirm availability

* Pay manually

This builds trust early while Pawie learns how customers buy.

Pawie's long‑term vision is to evolve into a **high‑trust, recommendation‑driven pet commerce app**, where ordering food for a loved pet feels safe, informed, and effortless.

---

## 1. Purpose & Scope

This document defines the **Phase 1 implementation plan** for Pawie's:

* Next.js web application (customer-facing + internal admin)

* Shared backend & database

The goal of Phase 1 is to:

* Validate demand

* Operate manually through WhatsApp checkout

* Build correct data foundations (accounts, pets, carts, orders)

**Out of scope (Phase 1):**

* In-app payments

* Payment gateway integration

* Native mobile apps (Expo comes later)

* Fully automated fulfillment

---

## 2. Core Principles

1. **App-first architecture** – Web is only the first client

2. **Shared backend from day one** – No web-only shortcuts

3. **Manual-first operations** – Optimize for speed + learning

4. **Low friction for users** – Minimal signup, optional pet info

5. **WhatsApp as checkout & payment layer**

---

## 2.1 Architecture Context / Product Direction

We are intentionally building Pawie as a **web product first**, but **mobile app (iOS & Android) is the long-term priority**.

The web version is used to:

* Validate demand
* Operate manually (WhatsApp checkout & payments)
* Learn customer behavior

Because of this, the system must **not be web-coupled**.

All core logic (auth, users, pets, products, carts, orders) must live in a **shared backend and database**, exposed via clean, mobile-ready APIs.

The web frontend should be treated as **just one client** of the system.

Later, a React Native (Expo) app will consume the same APIs and data models without refactoring or duplication.

**Key architectural requirements:**

* Backend is channel-agnostic (web + mobile)
* Database schema is app-ready from day one
* No web-only assumptions in business logic
* Authentication must work for both web and mobile
* Product, pet, and order models must support future personalization and subscriptions

**Short version:**

We build web first for speed, but architect everything as if the mobile app already exists.

---

## 3. Target Users

### 3.1 Customer (Pet Parent)

* Wants trusted recommendations

* Buys pet food repeatedly

* Comfortable ordering via WhatsApp

### 3.2 Admin (Internal Pawie Team)

* Manages products

* Reviews carts & orders

* Fulfills manually

* Communicates with customers via WhatsApp

---

## 4. High-Level Architecture

### 4.1 Tech Stack (Phase 1)

**Frontend (Web)**

* Next.js (App Router)

* TypeScript

* Tailwind CSS

**Backend**

* Next.js Route Handlers (initially)

* REST-style APIs (mobile-ready)

**Database**

* PostgreSQL

* ORM: **Drizzle** (selected for mobile-ready architecture, performance, and flexibility)

**Auth**

* **Registration:** Phone number + Password + OTP (verify phone ownership)
* **Login:** Phone number + Password (industry-standard web authentication)
* **Phone Format:** Indonesian (+62XXXXXXXXXX) with automatic normalization

**Messaging / Checkout**

* WhatsApp (manual payment & confirmation)

---

## 5. User Flows (Phase 1)

### 5.1 Account Registration

1. User enters phone number (+62XXXXXXXXXX), password, and optional name

2. Account created with hashed password

3. OTP sent to phone number (via WhatsApp/SMS)

4. User verifies OTP code

5. Account activated and user logged in

6. Optional: add pet profile

**Note:** OTP is only required during registration to verify phone ownership. Login uses phone + password only (industry standard).

### 5.1.1 Login (Returning Users)

1. User enters phone number (+62XXXXXXXXXX) and password

2. System verifies credentials

3. User logged in immediately (no OTP required)

4. Session created (30-day expiration)

*Password required for security*

---

### 5.2 Browsing & Catalog

1. User lands on storefront

2. Browses categories

3. Views product detail page

4. Adds product to cart

---

### 5.3 Cart → WhatsApp Checkout

1. User opens cart

2. Clicks **"Checkout via WhatsApp"**

3. System generates formatted WhatsApp message:

   * Customer name

   * Phone number

   * Pet (if exists)

   * Cart items

   * Quantity

   * Notes

4. WhatsApp opens with pre-filled message

5. User sends message

**Payment & confirmation handled manually via WhatsApp**

---

### 5.4 Pet Profile (Optional)

* Name

* Species (Dog / Cat)

* Breed (optional)

* Age (months / years)

* Weight (kg)

Used later for:

* Recommendations

* Subscriptions

* App personalization

---

## 6. Feature Breakdown

### 6.1 Customer Web App (Next.js)

#### Pages

* Landing page

* Catalog page

* Product detail page

* Cart page

* Login / OTP page

* Account page

* Pet profile page

#### Core Capabilities

* Phone OTP login

* Persistent cart (DB-backed)

* WhatsApp checkout button

* Pet profile CRUD

---

### 6.2 Admin Dashboard (Internal)

**Access:** Protected (admin role)  
**URL:** `/admin/*` (admin-only routes)

#### Pages

* **Dashboard Overview** (`/admin`) - Stats, recent orders, quick actions
* **Orders Management** (`/admin/orders`) - View and manage all orders
* **Order Detail** (`/admin/orders/:id`) - View order details, update status
* **Users** (`/admin/users`) - View all users
* **User Detail** (`/admin/users/:id`) - View user profile and pets
* **Products** (`/admin/products`) - Manage product catalog (CRUD)
* **Product Create/Edit** (`/admin/products/new`, `/admin/products/:id/edit`) - Create/edit products and variants

#### Features

**Orders Management:**
* View all orders (filtered by status, date, user)
* View order details (cart snapshot, WhatsApp message, customer info)
* Update order status manually:
  * New → Contacted
  * Contacted → Paid
  * Paid → Fulfilled
  * Any status → Cancelled
* Add notes to orders
* View order history and timeline

**Users Management:**
* View all users (paginated, searchable)
* View pets per user
* View user order history

**Product Catalog Management:**
* View all products (paginated, searchable, filter by category/species)
* Create new products (with variants, images, descriptions)
* Edit products (update details, variants, images)
* Activate/deactivate products (control visibility in store)
* Manage product variants (flavors, sizes, prices)
* Upload product images
* Set primary images
* Bulk operations (future)

*No automation in Phase 1*

**URL Structure:**
* **Customer Store:** `/shop`, `/bag`, `/orders`, `/account` (public/customer routes)
* **Admin Dashboard:** `/admin/*` (admin-only routes, same domain)
* Same domain, different paths - simpler for Phase 1
* Can move to subdomain (`admin.pawie.com`) later if needed

#### Authentication

* Admins log in via same OTP flow as customers
* System checks `role: 'admin'` to grant access
* Admin routes protected by middleware

---

## 7. Data Model (Initial)

### 7.1 User

* id

* phone_number

* name

* role (customer / admin)

* created_at

### 7.2 Pet

* id

* user_id

* name

* species

* breed

* age_months

* weight_kg

### 7.3 Product

The product system is designed to support **high‑trust, highly descriptive pet food listings**, similar to premium global pet‑care brands.

#### Product (Base)

* id

* brand

* name

* category (dry food, wet food, treats, supplements, etc.)

* species (dog / cat / both)

* summary (short trust‑building description)

* full_description (long‑form, educational)

* feeding_guidelines (text / markdown)

* portion_reference (e.g. "based on 5kg adult dog")

* ingredients (text)

* nutritional_analysis (text)

* is_active

* created_at

#### ProductVariant

Represents purchasable variations of the same product.

* id

* product_id

* flavor (e.g. chicken, salmon, lamb)

* size_label (e.g. 1kg, 2.5kg, 10kg)

* weight_grams

* sku

* price_display (string, Phase 1)

* is_active

#### ProductImage

* id

* product_id

* variant_id (nullable)

* image_url

* alt_text

* sort_order

This structure allows:

* Multiple flavors per product

* Multiple sizes per flavor

* Rich product storytelling

* Clean evolution to subscriptions later

---

### 7.4 Cart

* id

* user_id

* status (active / converted)

### 7.5 CartItem

* id

* cart_id

* product_id

* quantity

### 7.6 Order (Manual)

* id

* user_id

* cart_snapshot (JSON)

* whatsapp_message

* status

* created_at

---

## 8. API Design (Shared Backend)

### Auth

* POST /auth/request-otp

* POST /auth/verify-otp

### User & Pet

* GET /me

* POST /pets

* PUT /pets/:id

* DELETE /pets/:id

### Catalog

* GET /products

* GET /products/:id

### Cart

* GET /cart

* POST /cart/items

* PUT /cart/items/:id

* DELETE /cart/items/:id

### Checkout

* POST /checkout/whatsapp

  * Returns formatted WhatsApp message + deep link

---

## 9. WhatsApp Checkout Format (Example)

```
Hi Pawie 👋

Nama: Nicholas

No HP: 08xxxxxxxx

Pet:

- Milo (Dog, 2 years, 8kg)

Order:

- Royal Canin Mini Adult x2

- Whiskas Wet Food x4

Notes:

Please confirm availability & total price.

Thank you 🐾
```

---

## 10. Non-Functional Requirements

* Mobile-first responsive UI

* Fast initial load

* Secure OTP handling

* Data validation on backend

* Role-based access (admin vs user)

---

## 11. Phase 1 Success Metrics

* Accounts created

* WhatsApp checkout initiated

* Repeat customers

* Orders per week

* Time to fulfillment

---

## 12. Phase 2 (Preview – Not Implemented Yet)

* Expo mobile app

* Subscription / autoship

* Payment gateway

* AI-based recommendations

* Push notifications

---

## 13. Open Questions (For You to Adjust)

* Required pet fields?

* Multiple pets per user?

* Price visibility or "ask via WhatsApp"?

* Admin roles granularity?

* Inventory tracking needed in Phase 1?

---

**This PRD is intentionally manual-first and app-ready.**

You can now safely evolve Pawie without re-architecting later.

