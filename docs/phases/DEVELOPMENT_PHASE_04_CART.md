# Phase 4: Shopping Cart

**Product:** Pawie 🐾  
**Phase:** Phase 4 - Shopping Cart  
**Estimated Duration:** 2-3 days  
**Prerequisites:** Phase 3 completed

---

## Overview

Implement shopping cart functionality: add items, update quantities, remove items, and persist cart in database.

**Goal:** Users can add products to cart, manage cart items, and view cart on bag page.

---

## Prerequisites

- ✅ Phase 3 completed (products working)
- ✅ Database schema includes `carts`, `cart_items` tables
- ✅ Authentication working

---

## Tasks

### Task 4.1: Create Cart Service

**Objective:** Build channel-agnostic cart service

**Steps:**
1. Create `lib/services/cart.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { carts, cartItems, productVariants, products, productImages } from '@/lib/db/schema'
   import { eq, and } from 'drizzle-orm'

   export async function getOrCreateCart(userId: string) {
     // Find active cart
     const [existingCart] = await db.select()
       .from(carts)
       .where(and(
         eq(carts.user_id, userId),
         eq(carts.status, 'active')
       ))
       .limit(1)

     if (existingCart) {
       return existingCart
     }

     // Create new cart
     const [newCart] = await db.insert(carts).values({
       user_id: userId,
       status: 'active',
     }).returning()

     return newCart
   }

   export async function getCartWithItems(userId: string) {
     const cart = await getOrCreateCart(userId)

     const items = await db.select({
       id: cartItems.id,
       quantity: cartItems.quantity,
       variant: productVariants,
       product: products,
     })
       .from(cartItems)
       .innerJoin(productVariants, eq(cartItems.variant_id, productVariants.id))
       .innerJoin(products, eq(productVariants.product_id, products.id))
       .where(eq(cartItems.cart_id, cart.id))

     // Get images for each product
     const itemsWithImages = await Promise.all(
       items.map(async (item) => {
         const [primaryImage] = await db.select()
           .from(productImages)
           .where(and(
             eq(productImages.product_id, item.product.id),
             eq(productImages.is_primary, true)
           ))
           .limit(1)

         return {
           ...item,
           image: primaryImage,
         }
       })
     )

     return {
       ...cart,
       items: itemsWithImages,
     }
   }

   export async function addCartItem(userId: string, variantId: string, quantity: number) {
     const cart = await getOrCreateCart(userId)

     // Check if variant already in cart
     const [existingItem] = await db.select()
       .from(cartItems)
       .where(and(
         eq(cartItems.cart_id, cart.id),
         eq(cartItems.variant_id, variantId)
       ))
       .limit(1)

     if (existingItem) {
       // Update quantity
       await db.update(cartItems)
         .set({ quantity: existingItem.quantity + quantity })
         .where(eq(cartItems.id, existingItem.id))
     } else {
       // Add new item
       await db.insert(cartItems).values({
         cart_id: cart.id,
         variant_id: variantId,
         quantity,
       })
     }

     return await getCartWithItems(userId)
   }

   export async function updateCartItem(userId: string, itemId: string, quantity: number) {
     const cart = await getOrCreateCart(userId)

     await db.update(cartItems)
       .set({ quantity })
       .where(and(
         eq(cartItems.id, itemId),
         eq(cartItems.cart_id, cart.id)
       ))

     return await getCartWithItems(userId)
   }

   export async function removeCartItem(userId: string, itemId: string) {
     const cart = await getOrCreateCart(userId)

     await db.delete(cartItems)
       .where(and(
         eq(cartItems.id, itemId),
         eq(cartItems.cart_id, cart.id)
       ))

     return await getCartWithItems(userId)
   }
   ```

**Checklist:**
- [ ] getOrCreateCart function created
- [ ] getCartWithItems function created
- [ ] addCartItem function created
- [ ] updateCartItem function created
- [ ] removeCartItem function created
- [ ] Functions are channel-agnostic

---

### Task 4.2: Create Cart API Routes

**Objective:** Build cart API endpoints

**Steps:**
1. Create `app/api/v1/cart/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { getCartWithItems } from '@/lib/services/cart'

   export async function GET(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const cart = await getCartWithItems(user.id)

       return NextResponse.json(cart)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch cart' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/cart/items/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { addCartItem } from '@/lib/services/cart'
   import { z } from 'zod'

   const addItemSchema = z.object({
     variant_id: z.string().uuid(),
     quantity: z.number().int().positive(),
   })

   export async function POST(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const body = await request.json()
       const validated = addItemSchema.safeParse(body)

       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 422 }
         )
       }

       const cart = await addCartItem(
         user.id,
         validated.data.variant_id,
         validated.data.quantity
       )

       return NextResponse.json(cart)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to add item' } },
         { status: 500 }
       )
     }
   }
   ```

3. Create `app/api/v1/cart/items/[id]/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { updateCartItem, removeCartItem } from '@/lib/services/cart'
   import { z } from 'zod'

   const updateItemSchema = z.object({
     quantity: z.number().int().positive(),
   })

   export async function PUT(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const user = await requireAuth(request)
       const body = await request.json()
       const validated = updateItemSchema.safeParse(body)

       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 422 }
         )
       }

       const cart = await updateCartItem(
         user.id,
         params.id,
         validated.data.quantity
       )

       return NextResponse.json(cart)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to update item' } },
         { status: 500 }
       )
     }
   }

   export async function DELETE(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const user = await requireAuth(request)
       const cart = await removeCartItem(user.id, params.id)

       return NextResponse.json(cart)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to remove item' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] GET /cart endpoint created
- [ ] POST /cart/items endpoint created
- [ ] PUT /cart/items/:id endpoint created
- [ ] DELETE /cart/items/:id endpoint created
- [ ] Validation implemented
- [ ] Error handling implemented

---

### Task 4.3: Create useCart Hook

**Objective:** Build React hook for cart management

**Steps:**
1. Create `hooks/useCart.ts`:
   ```typescript
   'use client'

   import { useState, useEffect } from 'react'

   interface CartItem {
     id: string
     quantity: number
     variant: {
       id: string
       size_label: string
       flavor: string | null
       price_display: string
     }
     product: {
       id: string
       brand: string
       name: string
     }
     image: {
       url: string
     } | null
   }

   interface Cart {
     id: string
     items: CartItem[]
   }

   export function useCart() {
     const [cart, setCart] = useState<Cart | null>(null)
     const [loading, setLoading] = useState(true)

     useEffect(() => {
       fetchCart()
     }, [])

     const fetchCart = async () => {
       try {
         const res = await fetch('/api/v1/cart')
         if (res.ok) {
           const data = await res.json()
           setCart(data)
         }
       } catch (error) {
         console.error('Failed to fetch cart:', error)
       } finally {
         setLoading(false)
       }
     }

     const addItem = async (variantId: string, quantity: number) => {
       const res = await fetch('/api/v1/cart/items', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ variant_id: variantId, quantity }),
       })

       if (res.ok) {
         const data = await res.json()
         setCart(data)
       }
     }

     const updateItem = async (itemId: string, quantity: number) => {
       const res = await fetch(`/api/v1/cart/items/${itemId}`, {
         method: 'PUT',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ quantity }),
       })

       if (res.ok) {
         const data = await res.json()
         setCart(data)
       }
     }

     const removeItem = async (itemId: string) => {
       const res = await fetch(`/api/v1/cart/items/${itemId}`, {
         method: 'DELETE',
       })

       if (res.ok) {
         const data = await res.json()
         setCart(data)
       }
     }

     return {
       cart,
       loading,
       addItem,
       updateItem,
       removeItem,
       refresh: fetchCart,
     }
   }
   ```

**Checklist:**
- [ ] useCart hook created
- [ ] fetchCart function implemented
- [ ] addItem function implemented
- [ ] updateItem function implemented
- [ ] removeItem function implemented
- [ ] Loading state managed

---

### Task 4.4: Create Bag Page

**Objective:** Build cart/bag page UI

**Steps:**
1. Create `app/(shop)/bag/page.tsx`:
   ```typescript
   import { requireAuth } from '@/lib/auth/middleware'
   import BagPageClient from '@/components/bag/BagPageClient'

   export default async function BagPage() {
     await requireAuth()
     return <BagPageClient />
   }
   ```

2. Create `components/bag/BagPageClient.tsx`:
   ```typescript
   'use client'

   import { useCart } from '@/hooks/useCart'
   import CartItem from './CartItem'
   import Link from 'next/link'

   export default function BagPageClient() {
     const { cart, loading, updateItem, removeItem } = useCart()

     if (loading) {
       return <div className="container mx-auto px-4 py-6">Loading...</div>
     }

     if (!cart || cart.items.length === 0) {
       return (
         <div className="container mx-auto px-4 py-6">
           <h1 className="text-2xl font-bold mb-6">Your Bag</h1>
           <p className="mb-4">Your bag is empty</p>
           <Link href="/shop" className="text-blue-600">
             Continue Shopping
           </Link>
         </div>
       )
     }

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Your Bag</h1>
         
         <div className="grid md:grid-cols-3 gap-6">
           <div className="md:col-span-2">
             {cart.items.map((item) => (
               <CartItem
                 key={item.id}
                 item={item}
                 onUpdate={(quantity) => updateItem(item.id, quantity)}
                 onRemove={() => removeItem(item.id)}
               />
             ))}
           </div>
           
           <div className="md:col-span-1">
             <div className="border rounded-lg p-4">
               <h2 className="text-xl font-bold mb-4">Order Summary</h2>
               <div className="space-y-2 mb-4">
                 <div className="flex justify-between">
                   <span>Items:</span>
                   <span>{cart.items.length}</span>
                 </div>
               </div>
               <Link
                 href="/checkout"
                 className="w-full bg-blue-600 text-white p-3 rounded-lg block text-center"
               >
                 Checkout via WhatsApp
               </Link>
             </div>
           </div>
         </div>
       </div>
     )
   }
   ```

3. Create `components/bag/CartItem.tsx`:
   ```typescript
   'use client'

   import Image from 'next/image'
   import { useState } from 'react'

   interface CartItem {
     id: string
     quantity: number
     variant: {
       size_label: string
       flavor: string | null
       price_display: string
     }
     product: {
       brand: string
       name: string
     }
     image: {
       url: string
     } | null
   }

   export default function CartItem({
     item,
     onUpdate,
     onRemove,
   }: {
     item: CartItem
     onUpdate: (quantity: number) => void
     onRemove: () => void
   }) {
     const [quantity, setQuantity] = useState(item.quantity)

     const handleQuantityChange = (newQuantity: number) => {
       if (newQuantity < 1) {
         onRemove()
         return
       }
       setQuantity(newQuantity)
       onUpdate(newQuantity)
     }

     return (
       <div className="border rounded-lg p-4 mb-4 flex gap-4">
         {item.image && (
           <div className="relative w-24 h-24 flex-shrink-0">
             <Image
               src={item.image.url}
               alt={item.product.name}
               fill
               className="object-cover rounded"
             />
           </div>
         )}
         <div className="flex-1">
           <h3 className="font-semibold">{item.product.brand}</h3>
           <p>{item.product.name}</p>
           <p className="text-sm text-gray-600">
             {item.variant.size_label} {item.variant.flavor && `- ${item.variant.flavor}`}
           </p>
           <p className="font-bold mt-2">{item.variant.price_display}</p>
           
           <div className="flex items-center gap-2 mt-4">
             <button
               onClick={() => handleQuantityChange(quantity - 1)}
               className="w-8 h-8 border rounded"
             >
               -
             </button>
             <span>{quantity}</span>
             <button
               onClick={() => handleQuantityChange(quantity + 1)}
               className="w-8 h-8 border rounded"
             >
               +
             </button>
             <button
               onClick={onRemove}
               className="ml-4 text-red-600 text-sm"
             >
               Remove
             </button>
           </div>
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Bag page created
- [ ] BagPageClient component created
- [ ] CartItem component created
- [ ] Quantity update working
- [ ] Remove item working
- [ ] Empty cart state handled
- [ ] Checkout button present (functionality in Phase 5)

---

### Task 4.5: Update Product Detail to Use Cart Hook

**Objective:** Connect add to cart button to cart service

**Steps:**
1. Update `components/shop/ProductDetail.tsx`:
   - Import `useCart` hook
   - Replace placeholder add to cart with actual functionality
   - Show success message after adding

**Checklist:**
- [ ] Add to cart button connected
- [ ] Success feedback shown
- [ ] Cart updates after adding item

---

## Testing

### Manual Testing

1. **Add to Cart:**
   - Navigate to product detail page
   - Select variant
   - Click "Add to Bag"
   - Should add item to cart
   - Should show success message

2. **View Cart:**
   - Navigate to `/bag`
   - Cart items should display
   - Images should show
   - Quantities should be correct

3. **Update Quantity:**
   - On bag page, change quantity
   - Cart should update
   - Database should reflect changes

4. **Remove Item:**
   - Click remove on cart item
   - Item should disappear
   - Cart should update

5. **Empty Cart:**
   - Remove all items
   - Should show empty state
   - Should have link to shop

---

## Checklist Summary

### Services
- [ ] Cart service created
- [ ] All cart operations implemented
- [ ] Functions are channel-agnostic

### API Routes
- [ ] GET /cart created
- [ ] POST /cart/items created
- [ ] PUT /cart/items/:id created
- [ ] DELETE /cart/items/:id created

### Hooks
- [ ] useCart hook created
- [ ] All cart operations exposed

### UI Components
- [ ] Bag page created
- [ ] BagPageClient component created
- [ ] CartItem component created
- [ ] Product detail updated to use cart

---

## Next Steps

**Before moving to Phase 5:**
1. ✅ Cart functionality working
2. ✅ Add/update/remove items working
3. ✅ Cart persists in database
4. ✅ Bag page displays cart correctly

**Ready for Phase 5?**  
Proceed to [Phase 5: Orders & WhatsApp Checkout](./DEVELOPMENT_PHASE_05_ORDERS.md)

---

## Notes

- Cart is automatically created when user adds first item
- Only one active cart per user
- Cart items include product and variant details
- Cart persists across sessions

---

**End of Phase 4**

