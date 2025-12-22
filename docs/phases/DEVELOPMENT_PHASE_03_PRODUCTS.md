# Phase 3: Product Catalog

**Product:** Pawie 🐾  
**Phase:** Phase 3 - Products  
**Estimated Duration:** 3-4 days  
**Prerequisites:** Phase 2 completed

---

## Overview

Build the product catalog system: public product listing, product detail pages, and admin product management.

**Goal:** Customers can browse products, and admins can manage the catalog.

---

## Prerequisites

- ✅ Phase 2 completed (authentication working)
- ✅ Database schema includes `products`, `product_variants`, `product_images` tables
- ✅ Admin user created

---

## Tasks

### Task 3.1: Create Product Service

**Objective:** Build channel-agnostic product service

**Steps:**
1. Create `lib/services/products.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { products, productVariants, productImages } from '@/lib/db/schema'
   import { eq, and, or, like, desc } from 'drizzle-orm'

   export interface ProductFilters {
     category?: string
     species?: 'dog' | 'cat' | 'both'
     brand?: string
     search?: string
     page?: number
     limit?: number
   }

   export async function getProducts(filters?: ProductFilters) {
     const page = filters?.page || 1
     const limit = filters?.limit || 20
     const offset = (page - 1) * limit

     let query = db.select().from(products)
       .where(eq(products.is_active, true))
       .where(eq(products.deleted_at, null))

     if (filters?.category) {
       query = query.where(eq(products.category, filters.category))
     }

     if (filters?.species) {
       query = query.where(
         or(
           eq(products.species, filters.species),
           eq(products.species, 'both')
         )
      )
     }

     if (filters?.brand) {
       query = query.where(like(products.brand, `%${filters.brand}%`))
     }

     if (filters?.search) {
       query = query.where(
         or(
           like(products.name, `%${filters.search}%`),
           like(products.brand, `%${filters.search}%`)
         )
       )
     }

     const results = await query
       .limit(limit)
       .offset(offset)
       .orderBy(desc(products.created_at))

     // Get variants and images for each product
     const productsWithDetails = await Promise.all(
       results.map(async (product) => {
         const variants = await db.select()
           .from(productVariants)
           .where(and(
             eq(productVariants.product_id, product.id),
             eq(productVariants.is_active, true)
           ))

         const images = await db.select()
           .from(productImages)
           .where(eq(productImages.product_id, product.id))
           .orderBy(productImages.sort_order)

         return {
           ...product,
           variants,
           images,
         }
       })
     )

     return productsWithDetails
   }

   export async function getProductById(productId: string) {
     const [product] = await db.select()
       .from(products)
       .where(and(
         eq(products.id, productId),
         eq(products.is_active, true),
         eq(products.deleted_at, null)
       ))
       .limit(1)

     if (!product) return null

     const variants = await db.select()
       .from(productVariants)
       .where(and(
         eq(productVariants.product_id, product.id),
         eq(productVariants.is_active, true)
       ))

     const images = await db.select()
       .from(productImages)
       .where(eq(productImages.product_id, product.id))
       .orderBy(productImages.sort_order)

     return {
       ...product,
       variants,
       images,
     }
   }
   ```

**Checklist:**
- [ ] getProducts function created
- [ ] getProductById function created
- [ ] Filtering implemented
- [ ] Variants and images included
- [ ] Functions are channel-agnostic

---

### Task 3.2: Create Product API Routes (Public)

**Objective:** Build public product endpoints

**Steps:**
1. Create `app/api/v1/products/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { getProducts } from '@/lib/services/products'

   export async function GET(request: NextRequest) {
     try {
       const { searchParams } = new URL(request.url)
       const filters = {
         category: searchParams.get('category') || undefined,
         species: searchParams.get('species') as any,
         brand: searchParams.get('brand') || undefined,
         search: searchParams.get('search') || undefined,
         page: parseInt(searchParams.get('page') || '1'),
         limit: parseInt(searchParams.get('limit') || '20'),
       }

       const products = await getProducts(filters)

       return NextResponse.json({ products })
     } catch (error) {
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch products' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/products/[id]/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { getProductById } from '@/lib/services/products'

   export async function GET(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const product = await getProductById(params.id)

       if (!product) {
         return NextResponse.json(
           { error: { code: 'NOT_FOUND', message: 'Product not found' } },
           { status: 404 }
         )
       }

       return NextResponse.json(product)
     } catch (error) {
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch product' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] GET /products endpoint created
- [ ] GET /products/:id endpoint created
- [ ] Query parameters handled
- [ ] Error handling implemented

---

### Task 3.3: Create Shop Page

**Objective:** Build customer-facing shop page

**Steps:**
1. Create `app/(shop)/shop/page.tsx`:
   ```typescript
   import { getProducts } from '@/lib/services/products'
   import ProductGrid from '@/components/shop/ProductGrid'

   export default async function ShopPage({
     searchParams,
   }: {
     searchParams: { category?: string; species?: string; search?: string }
   }) {
     const products = await getProducts({
       category: searchParams.category,
       species: searchParams.species as any,
       search: searchParams.search,
     })

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Shop</h1>
         <ProductGrid products={products} />
       </div>
     )
   }
   ```

2. Create `components/shop/ProductGrid.tsx`:
   ```typescript
   import ProductCard from './ProductCard'

   interface Product {
     id: string
     brand: string
     name: string
     summary: string
     images: Array<{ url: string; is_primary: boolean }>
     variants: Array<{ price_display: string }>
   }

   export default function ProductGrid({ products }: { products: Product[] }) {
     return (
       <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
         {products.map((product) => (
           <ProductCard key={product.id} product={product} />
         ))}
       </div>
     )
   }
   ```

3. Create `components/shop/ProductCard.tsx`:
   ```typescript
   import Image from 'next/image'
   import Link from 'next/link'

   interface Product {
     id: string
     brand: string
     name: string
     summary: string
     images: Array<{ url: string; is_primary: boolean }>
     variants: Array<{ price_display: string }>
   }

   export default function ProductCard({ product }: { product: Product }) {
     const primaryImage = product.images.find(img => img.is_primary) || product.images[0]
     const minPrice = Math.min(...product.variants.map(v => parseFloat(v.price_display.replace(/[^\d]/g, ''))))

     return (
       <Link href={`/shop/${product.id}`}>
         <div className="border rounded-lg overflow-hidden hover:shadow-lg transition">
           {primaryImage && (
             <div className="relative h-48 w-full">
               <Image
                 src={primaryImage.url}
                 alt={product.name}
                 fill
                 className="object-cover"
               />
             </div>
           )}
           <div className="p-4">
             <h3 className="font-semibold">{product.brand}</h3>
             <h4 className="text-lg">{product.name}</h4>
             <p className="text-sm text-gray-600 mt-2">{product.summary}</p>
             <p className="text-lg font-bold mt-2">From Rp {minPrice.toLocaleString()}</p>
           </div>
         </div>
       </Link>
     )
   }
   ```

**Checklist:**
- [ ] Shop page created
- [ ] ProductGrid component created
- [ ] ProductCard component created
- [ ] Images displayed correctly
- [ ] Links to product detail pages

---

### Task 3.4: Create Product Detail Page

**Objective:** Build product detail page

**Steps:**
1. Create `app/(shop)/shop/[id]/page.tsx`:
   ```typescript
   import { getProductById } from '@/lib/services/products'
   import ProductDetail from '@/components/shop/ProductDetail'
   import { notFound } from 'next/navigation'

   export default async function ProductDetailPage({
     params,
   }: {
     params: { id: string }
   }) {
     const product = await getProductById(params.id)

     if (!product) {
       notFound()
     }

     return <ProductDetail product={product} />
   }
   ```

2. Create `components/shop/ProductDetail.tsx`:
   ```typescript
   'use client'

   import Image from 'next/image'
   import { useState } from 'react'
   import { useCart } from '@/hooks/useCart'

   interface Product {
     id: string
     brand: string
     name: string
     summary: string
     full_description: string
     variants: Array<{
       id: string
       flavor: string | null
       size_label: string
       price_display: string
     }>
     images: Array<{ url: string; alt_text: string }>
   }

   export default function ProductDetail({ product }: { product: Product }) {
     const [selectedVariant, setSelectedVariant] = useState(product.variants[0])
     const { addItem } = useCart()

     const handleAddToCart = async () => {
       await addItem(selectedVariant.id, 1)
     }

     return (
       <div className="container mx-auto px-4 py-6">
         <div className="grid md:grid-cols-2 gap-8">
           <div>
             {product.images[0] && (
               <Image
                 src={product.images[0].url}
                 alt={product.images[0].alt_text}
                 width={500}
                 height={500}
                 className="rounded-lg"
               />
             )}
           </div>
           <div>
             <h1 className="text-3xl font-bold">{product.brand}</h1>
             <h2 className="text-2xl mb-4">{product.name}</h2>
             <p className="text-lg mb-6">{product.summary}</p>

             <div className="mb-6">
               <label className="block mb-2">Select Variant:</label>
               <select
                 value={selectedVariant.id}
                 onChange={(e) => {
                   const variant = product.variants.find(v => v.id === e.target.value)
                   if (variant) setSelectedVariant(variant)
                 }}
                 className="w-full p-2 border rounded"
               >
                 {product.variants.map((variant) => (
                   <option key={variant.id} value={variant.id}>
                     {variant.size_label} {variant.flavor && `- ${variant.flavor}`} - {variant.price_display}
                   </option>
                 ))}
               </select>
             </div>

             <button
               onClick={handleAddToCart}
               className="w-full bg-blue-600 text-white p-3 rounded-lg"
             >
               Add to Bag
             </button>

             <div className="mt-8">
               <h3 className="text-xl font-bold mb-4">Description</h3>
               <p className="whitespace-pre-line">{product.full_description}</p>
             </div>
           </div>
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Product detail page created
- [ ] ProductDetail component created
- [ ] Variant selection implemented
- [ ] Add to cart button working
- [ ] Images displayed
- [ ] Description displayed

---

### Task 3.5: Create Admin Product Service

**Objective:** Build admin product management service

**Steps:**
1. Create `lib/services/admin/products.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { products, productVariants, productImages } from '@/lib/db/schema'
   import { eq, and, or, like } from 'drizzle-orm'

   export async function getAdminProducts(filters?: {
     category?: string
     is_active?: boolean
     search?: string
     page?: number
     limit?: number
   }) {
     const page = filters?.page || 1
     const limit = filters?.limit || 20
     const offset = (page - 1) * limit

     let query = db.select().from(products)
       .where(eq(products.deleted_at, null))

     if (filters?.category) {
       query = query.where(eq(products.category, filters.category))
     }

     if (filters?.is_active !== undefined) {
       query = query.where(eq(products.is_active, filters.is_active))
     }

     if (filters?.search) {
       query = query.where(
         or(
           like(products.name, `%${filters.search}%`),
           like(products.brand, `%${filters.search}%`)
         )
       )
     }

     return await query
       .limit(limit)
       .offset(offset)
   }

   export async function createProduct(data: {
     brand: string
     name: string
     category: string
     species: 'dog' | 'cat' | 'both'
     summary?: string
     full_description?: string
     is_active?: boolean
   }) {
     const [product] = await db.insert(products).values({
       ...data,
       is_active: data.is_active ?? true,
     }).returning()

     return product
   }

   export async function updateProduct(productId: string, data: Partial<typeof products.$inferInsert>) {
     const [product] = await db.update(products)
       .set({ ...data, updated_at: new Date() })
       .where(eq(products.id, productId))
       .returning()

     return product
   }

   export async function deleteProduct(productId: string) {
     await db.update(products)
       .set({ deleted_at: new Date() })
       .where(eq(products.id, productId))
   }
   ```

**Checklist:**
- [ ] getAdminProducts function created
- [ ] createProduct function created
- [ ] updateProduct function created
- [ ] deleteProduct function created (soft delete)
- [ ] Functions are channel-agnostic

---

### Task 3.6: Create Admin Product API Routes

**Objective:** Build admin product management endpoints

**Steps:**
1. Create `app/api/v1/admin/products/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminProducts, createProduct } from '@/lib/services/admin/products'

   export async function GET(request: NextRequest) {
     try {
       await requireAdmin()
       
       const { searchParams } = new URL(request.url)
       const products = await getAdminProducts({
         category: searchParams.get('category') || undefined,
         is_active: searchParams.get('is_active') === 'true' ? true : undefined,
         search: searchParams.get('search') || undefined,
         page: parseInt(searchParams.get('page') || '1'),
         limit: parseInt(searchParams.get('limit') || '20'),
       })

       return NextResponse.json({ products })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch products' } },
         { status: 500 }
       )
     }
   }

   export async function POST(request: NextRequest) {
     try {
       await requireAdmin()
       
       const body = await request.json()
       const product = await createProduct(body)

       return NextResponse.json(product, { status: 201 })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to create product' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/admin/products/[id]/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { updateProduct, deleteProduct } from '@/lib/services/admin/products'

   export async function PUT(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       await requireAdmin()
       
       const body = await request.json()
       const product = await updateProduct(params.id, body)

       return NextResponse.json(product)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to update product' } },
         { status: 500 }
       )
     }
   }

   export async function DELETE(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       await requireAdmin()
       
       await deleteProduct(params.id)

       return NextResponse.json({ success: true })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED' || error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to delete product' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] GET /admin/products endpoint created
- [ ] POST /admin/products endpoint created
- [ ] PUT /admin/products/:id endpoint created
- [ ] DELETE /admin/products/:id endpoint created
- [ ] Admin authentication checked

---

### Task 3.7: Create Admin Products Page

**Objective:** Build admin product management UI

**Steps:**
1. Create `app/(admin)/admin/products/page.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminProducts } from '@/lib/services/admin/products'
   import ProductsTable from '@/components/admin/ProductsTable'
   import Link from 'next/link'

   export default async function AdminProductsPage() {
     await requireAdmin()
     
     const products = await getAdminProducts()

     return (
       <div className="container mx-auto px-4 py-6">
         <div className="flex justify-between items-center mb-6">
           <h1 className="text-2xl font-bold">Products</h1>
           <Link
             href="/admin/products/new"
             className="bg-blue-600 text-white px-4 py-2 rounded"
           >
             Add Product
           </Link>
         </div>
         <ProductsTable products={products} />
       </div>
     )
   }
   ```

2. Create `components/admin/ProductsTable.tsx`:
   ```typescript
   'use client'

   import Link from 'next/link'

   interface Product {
     id: string
     brand: string
     name: string
     category: string
     is_active: boolean
   }

   export default function ProductsTable({ products }: { products: Product[] }) {
     return (
       <table className="w-full border-collapse">
         <thead>
           <tr className="border-b">
             <th className="text-left p-2">Brand</th>
             <th className="text-left p-2">Name</th>
             <th className="text-left p-2">Category</th>
             <th className="text-left p-2">Status</th>
             <th className="text-left p-2">Actions</th>
           </tr>
         </thead>
         <tbody>
           {products.map((product) => (
             <tr key={product.id} className="border-b">
               <td className="p-2">{product.brand}</td>
               <td className="p-2">{product.name}</td>
               <td className="p-2">{product.category}</td>
               <td className="p-2">
                 <span className={product.is_active ? 'text-green-600' : 'text-gray-400'}>
                   {product.is_active ? 'Active' : 'Inactive'}
                 </span>
               </td>
               <td className="p-2">
                 <Link href={`/admin/products/${product.id}/edit`} className="text-blue-600">
                   Edit
                 </Link>
               </td>
             </tr>
           ))}
         </tbody>
       </table>
     )
   }
   ```

**Checklist:**
- [ ] Admin products page created
- [ ] ProductsTable component created
- [ ] Product list displayed
- [ ] Edit links working
- [ ] Add product button working

---

## Testing

### Manual Testing

1. **Public Product Listing:**
   - Navigate to `/shop`
   - Products should display
   - Test filters (category, species, search)
   - Click product card → should go to detail page

2. **Product Detail:**
   - Navigate to `/shop/[id]`
   - Product details should display
   - Variants should be selectable
   - Add to cart should work (will test in Phase 4)

3. **Admin Product Management:**
   - Login as admin
   - Navigate to `/admin/products`
   - Products should list
   - Create new product
   - Edit existing product
   - Toggle active/inactive
   - Delete product (soft delete)

---

## Checklist Summary

### Services
- [ ] Product service created (public)
- [ ] Admin product service created
- [ ] All services are channel-agnostic

### API Routes
- [ ] GET /products created
- [ ] GET /products/:id created
- [ ] GET /admin/products created
- [ ] POST /admin/products created
- [ ] PUT /admin/products/:id created
- [ ] DELETE /admin/products/:id created

### UI Components
- [ ] Shop page created
- [ ] ProductGrid component created
- [ ] ProductCard component created
- [ ] Product detail page created
- [ ] ProductDetail component created
- [ ] Admin products page created
- [ ] ProductsTable component created

---

## Next Steps

**Before moving to Phase 4:**
1. ✅ Products display in shop
2. ✅ Product detail pages working
3. ✅ Admin can manage products
4. ✅ Add to cart button present (functionality in Phase 4)

**Ready for Phase 4?**  
Proceed to [Phase 4: Shopping Cart](./DEVELOPMENT_PHASE_04_CART.md)

---

## Notes

- Product images: Use placeholder images for now, implement upload in Phase 6
- Variants: Ensure at least one variant per product
- Soft delete: Products are soft-deleted, not hard-deleted

---

**End of Phase 3**

