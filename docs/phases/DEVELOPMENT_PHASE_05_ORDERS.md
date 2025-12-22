# Phase 5: Orders & WhatsApp Checkout

**Product:** Pawie 🐾  
**Phase:** Phase 5 - Orders  
**Estimated Duration:** 2-3 days  
**Prerequisites:** Phase 4 completed

---

## Overview

Implement order creation, WhatsApp checkout message generation, and order history.

**Goal:** Users can checkout via WhatsApp, orders are created and tracked.

---

## Prerequisites

- ✅ Phase 4 completed (cart working)
- ✅ Database schema includes `orders` table
- ✅ Cart functionality working

---

## Tasks

### Task 5.1: Create Order Service

**Objective:** Build channel-agnostic order service

**Steps:**
1. Create `lib/services/orders.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { orders, carts, cartItems, productVariants, products, users, pets } from '@/lib/db/schema'
   import { eq, and, desc } from 'drizzle-orm'

   export async function createOrder(userId: string, notes?: string) {
     // Get active cart
     const [cart] = await db.select()
       .from(carts)
       .where(and(
         eq(carts.user_id, userId),
         eq(carts.status, 'active')
       ))
       .limit(1)

     if (!cart) {
       throw new Error('No active cart found')
     }

     // Get cart items with product details
     const items = await db.select({
       variant: productVariants,
       product: products,
       quantity: cartItems.quantity,
     })
       .from(cartItems)
       .innerJoin(productVariants, eq(cartItems.variant_id, productVariants.id))
       .innerJoin(products, eq(productVariants.product_id, products.id))
       .where(eq(cartItems.cart_id, cart.id))

     if (items.length === 0) {
       throw new Error('Cart is empty')
     }

     // Create cart snapshot
     const cartSnapshot = {
       items: items.map(item => ({
         variant_id: item.variant.id,
         product_id: item.product.id,
         product_name: `${item.product.brand} ${item.product.name}`,
         variant_label: `${item.variant.size_label}${item.variant.flavor ? ` - ${item.variant.flavor}` : ''}`,
         quantity: item.quantity,
         price_display: item.variant.price_display,
       })),
       snapshot_at: new Date().toISOString(),
     }

     // Generate order number
     const orderNumber = `PAW-${new Date().getFullYear()}-${String(Date.now()).slice(-6)}`

     // Get user and pets for WhatsApp message
     const [user] = await db.select()
       .from(users)
       .where(eq(users.id, userId))
       .limit(1)

     const userPets = await db.select()
       .from(pets)
       .where(and(
         eq(pets.user_id, userId),
         eq(pets.is_active, true),
         eq(pets.deleted_at, null)
       ))

     // Generate WhatsApp message
     const whatsappMessage = generateWhatsAppMessage(user, userPets, cartSnapshot, notes)

     // Create order
     const [order] = await db.insert(orders).values({
       user_id: userId,
       cart_id: cart.id,
       order_number: orderNumber,
       status: 'new',
       cart_snapshot: cartSnapshot as any,
       whatsapp_message: whatsappMessage,
       notes: notes || null,
     }).returning()

     // Mark cart as converted
     await db.update(carts)
       .set({ status: 'converted' })
       .where(eq(carts.id, cart.id))

     return order
   }

   function generateWhatsAppMessage(
     user: any,
     pets: any[],
     cartSnapshot: any,
     notes?: string
   ): string {
     let message = 'Hi Pawie 👋\n\n'
     message += `Nama: ${user.name || 'Customer'}\n`
     message += `No HP: ${user.phone_number}\n\n`

     if (pets.length > 0) {
       message += 'Pet:\n'
       pets.forEach(pet => {
         const age = pet.age_months ? `${Math.floor(pet.age_months / 12)} years` : 'Unknown age'
         message += `- ${pet.name} (${pet.species}, ${age}, ${pet.weight_kg || 'Unknown'}kg)\n`
       })
       message += '\n'
     }

     message += 'Order:\n'
     cartSnapshot.items.forEach((item: any) => {
       message += `- ${item.product_name} (${item.variant_label}) x${item.quantity}\n`
     })

     if (notes) {
       message += `\nNotes:\n${notes}\n`
     }

     message += '\nThank you 🐾'

     return message
   }

   export async function getUserOrders(userId: string, filters?: {
     status?: string
     page?: number
     limit?: number
   }) {
     const page = filters?.page || 1
     const limit = filters?.limit || 20
     const offset = (page - 1) * limit

     let query = db.select()
       .from(orders)
       .where(eq(orders.user_id, userId))

     if (filters?.status) {
       query = query.where(eq(orders.status, filters.status))
     }

     return await query
       .orderBy(desc(orders.created_at))
       .limit(limit)
       .offset(offset)
   }

   export async function getOrderById(orderId: string, userId?: string) {
     let query = db.select()
       .from(orders)
       .where(eq(orders.id, orderId))

     if (userId) {
       query = query.where(eq(orders.user_id, userId))
     }

     const [order] = await query.limit(1)

     return order || null
   }
   ```

**Checklist:**
- [ ] createOrder function created
- [ ] generateWhatsAppMessage function created
- [ ] getUserOrders function created
- [ ] getOrderById function created
- [ ] Cart snapshot created correctly
- [ ] Functions are channel-agnostic

---

### Task 5.2: Create Order API Routes

**Objective:** Build order API endpoints

**Steps:**
1. Create `app/api/v1/checkout/whatsapp/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { createOrder } from '@/lib/services/orders'

   export async function POST(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const body = await request.json()
       const notes = body.notes || ''

       const order = await createOrder(user.id, notes)

       // Generate WhatsApp URL
       const whatsappNumber = process.env.WHATSAPP_NUMBER || '6281234567890'
       const encodedMessage = encodeURIComponent(order.whatsapp_message)
       const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodedMessage}`

       return NextResponse.json({
         order: {
           id: order.id,
           order_number: order.order_number,
           status: order.status,
           created_at: order.created_at,
         },
         whatsapp: {
           message: order.whatsapp_message,
           url: whatsappUrl,
         },
       }, { status: 201 })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       if (error.message === 'No active cart found' || error.message === 'Cart is empty') {
         return NextResponse.json(
           { error: { code: 'CART_EMPTY', message: error.message } },
           { status: 400 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to create order' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/orders/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { getUserOrders } from '@/lib/services/orders'

   export async function GET(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const { searchParams } = new URL(request.url)

       const orders = await getUserOrders(user.id, {
         status: searchParams.get('status') || undefined,
         page: parseInt(searchParams.get('page') || '1'),
         limit: parseInt(searchParams.get('limit') || '20'),
       })

       return NextResponse.json({ orders })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch orders' } },
         { status: 500 }
       )
     }
   }
   ```

3. Create `app/api/v1/orders/[id]/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { getOrderById } from '@/lib/services/orders'

   export async function GET(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const user = await requireAuth(request)
       const order = await getOrderById(params.id, user.id)

       if (!order) {
         return NextResponse.json(
           { error: { code: 'NOT_FOUND', message: 'Order not found' } },
           { status: 404 }
         )
       }

       return NextResponse.json(order)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch order' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] POST /checkout/whatsapp endpoint created
- [ ] GET /orders endpoint created
- [ ] GET /orders/:id endpoint created
- [ ] WhatsApp URL generation implemented
- [ ] Error handling implemented

---

### Task 5.3: Create Checkout Page

**Objective:** Build checkout page with WhatsApp integration

**Steps:**
1. Create `app/(shop)/checkout/page.tsx`:
   ```typescript
   import { requireAuth } from '@/lib/auth/middleware'
   import CheckoutPageClient from '@/components/bag/CheckoutPageClient'

   export default async function CheckoutPage() {
     await requireAuth()
     return <CheckoutPageClient />
   }
   ```

2. Create `components/bag/CheckoutPageClient.tsx`:
   ```typescript
   'use client'

   import { useState } from 'react'
   import { useRouter } from 'next/navigation'
   import { useCart } from '@/hooks/useCart'

   export default function CheckoutPageClient() {
     const { cart } = useCart()
     const [notes, setNotes] = useState('')
     const [loading, setLoading] = useState(false)
     const router = useRouter()

     const handleCheckout = async () => {
       if (!cart || cart.items.length === 0) {
         alert('Your cart is empty')
         return
       }

       setLoading(true)

       try {
         const res = await fetch('/api/v1/checkout/whatsapp', {
           method: 'POST',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ notes }),
         })

         if (res.ok) {
           const data = await res.json()
           // Open WhatsApp
           window.open(data.whatsapp.url, '_blank')
           // Redirect to orders page
           router.push('/orders')
         } else {
           const error = await res.json()
           alert(error.error?.message || 'Failed to checkout')
         }
       } catch (error) {
         alert('Failed to checkout')
       } finally {
         setLoading(false)
       }
     }

     if (!cart || cart.items.length === 0) {
       return (
         <div className="container mx-auto px-4 py-6">
           <p>Your cart is empty</p>
         </div>
       )
     }

     return (
       <div className="container mx-auto px-4 py-6 max-w-2xl">
         <h1 className="text-2xl font-bold mb-6">Checkout</h1>

         <div className="mb-6">
           <label className="block mb-2">Notes (optional):</label>
           <textarea
             value={notes}
             onChange={(e) => setNotes(e.target.value)}
             className="w-full p-3 border rounded"
             rows={4}
             placeholder="Any special instructions or questions..."
           />
         </div>

         <button
           onClick={handleCheckout}
           disabled={loading}
           className="w-full bg-green-600 text-white p-4 rounded-lg text-lg font-semibold"
         >
           {loading ? 'Processing...' : 'Checkout via WhatsApp'}
         </button>

         <p className="mt-4 text-sm text-gray-600 text-center">
           You will be redirected to WhatsApp to complete your order
         </p>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Checkout page created
- [ ] CheckoutPageClient component created
- [ ] Notes input implemented
- [ ] WhatsApp integration working
- [ ] Redirect to orders after checkout

---

### Task 5.4: Create Orders Page

**Objective:** Build orders history page

**Steps:**
1. Create `app/(shop)/orders/page.tsx`:
   ```typescript
   import { requireAuth } from '@/lib/auth/middleware'
   import { getUserOrders } from '@/lib/services/orders'
   import OrdersList from '@/components/orders/OrdersList'

   export default async function OrdersPage() {
     const user = await requireAuth()
     const orders = await getUserOrders(user.id)

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Your Orders</h1>
         <OrdersList orders={orders} />
       </div>
     )
   }
   ```

2. Create `components/orders/OrdersList.tsx`:
   ```typescript
   import OrderCard from './OrderCard'
   import Link from 'next/link'

   interface Order {
     id: string
     order_number: string
     status: string
     created_at: string
     cart_snapshot: {
       items: Array<{
         product_name: string
         variant_label: string
         quantity: number
       }>
     }
   }

   export default function OrdersList({ orders }: { orders: Order[] }) {
     if (orders.length === 0) {
       return (
         <div>
           <p className="mb-4">You have no orders yet</p>
           <Link href="/shop" className="text-blue-600">
             Start Shopping
           </Link>
         </div>
       )
     }

     return (
       <div className="space-y-4">
         {orders.map((order) => (
           <OrderCard key={order.id} order={order} />
         ))}
       </div>
     )
   }
   ```

3. Create `components/orders/OrderCard.tsx`:
   ```typescript
   import Link from 'next/link'

   interface Order {
     id: string
     order_number: string
     status: string
     created_at: string
     cart_snapshot: {
       items: Array<{
         product_name: string
         variant_label: string
         quantity: number
       }>
     }
   }

   const statusColors: Record<string, string> = {
     new: 'bg-gray-200',
     contacted: 'bg-blue-200',
     paid: 'bg-green-200',
     fulfilled: 'bg-purple-200',
     cancelled: 'bg-red-200',
   }

   export default function OrderCard({ order }: { order: Order }) {
     return (
       <Link href={`/orders/${order.id}`}>
         <div className="border rounded-lg p-4 hover:shadow-lg transition">
           <div className="flex justify-between items-start mb-2">
             <div>
               <h3 className="font-semibold">{order.order_number}</h3>
               <p className="text-sm text-gray-600">
                 {new Date(order.created_at).toLocaleDateString()}
               </p>
             </div>
             <span className={`px-2 py-1 rounded text-sm ${statusColors[order.status] || 'bg-gray-200'}`}>
               {order.status}
             </span>
           </div>
           <div className="mt-2">
             <p className="text-sm">
               {order.cart_snapshot.items.length} item(s)
             </p>
           </div>
         </div>
       </Link>
     )
   }
   ```

**Checklist:**
- [ ] Orders page created
- [ ] OrdersList component created
- [ ] OrderCard component created
- [ ] Order status displayed
- [ ] Links to order detail pages

---

### Task 5.5: Create Order Detail Page

**Objective:** Build order detail page

**Steps:**
1. Create `app/(shop)/orders/[id]/page.tsx`:
   ```typescript
   import { requireAuth } from '@/lib/auth/middleware'
   import { getOrderById } from '@/lib/services/orders'
   import OrderDetail from '@/components/orders/OrderDetail'
   import { notFound } from 'next/navigation'

   export default async function OrderDetailPage({
     params,
   }: {
     params: { id: string }
   }) {
     const user = await requireAuth()
     const order = await getOrderById(params.id, user.id)

     if (!order) {
       notFound()
     }

     return <OrderDetail order={order} />
   }
   ```

2. Create `components/orders/OrderDetail.tsx`:
   ```typescript
   interface Order {
     id: string
     order_number: string
     status: string
     created_at: string
     cart_snapshot: {
       items: Array<{
         product_name: string
         variant_label: string
         quantity: number
         price_display: string
       }>
     }
     whatsapp_message: string
     notes: string | null
   }

   const statusColors: Record<string, string> = {
     new: 'bg-gray-200',
     contacted: 'bg-blue-200',
     paid: 'bg-green-200',
     fulfilled: 'bg-purple-200',
     cancelled: 'bg-red-200',
   }

   export default function OrderDetail({ order }: { order: Order }) {
     return (
       <div className="container mx-auto px-4 py-6 max-w-2xl">
         <h1 className="text-2xl font-bold mb-6">Order {order.order_number}</h1>

         <div className="mb-6">
           <span className={`px-3 py-1 rounded ${statusColors[order.status] || 'bg-gray-200'}`}>
             {order.status}
           </span>
           <p className="text-sm text-gray-600 mt-2">
             Placed on {new Date(order.created_at).toLocaleString()}
           </p>
         </div>

         <div className="border rounded-lg p-4 mb-6">
           <h2 className="font-semibold mb-4">Order Items</h2>
           {order.cart_snapshot.items.map((item, index) => (
             <div key={index} className="flex justify-between mb-2">
               <div>
                 <p>{item.product_name}</p>
                 <p className="text-sm text-gray-600">{item.variant_label} x{item.quantity}</p>
               </div>
               <p>{item.price_display}</p>
             </div>
           ))}
         </div>

         {order.notes && (
           <div className="mb-6">
             <h2 className="font-semibold mb-2">Notes</h2>
             <p className="text-gray-600">{order.notes}</p>
           </div>
         )}

         <div className="border rounded-lg p-4">
           <h2 className="font-semibold mb-2">WhatsApp Message</h2>
           <pre className="whitespace-pre-wrap text-sm">{order.whatsapp_message}</pre>
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Order detail page created
- [ ] OrderDetail component created
- [ ] Order items displayed
- [ ] Status displayed
- [ ] WhatsApp message displayed

---

### Task 5.6: Update Bag Page Checkout Button

**Objective:** Link checkout button to checkout page

**Steps:**
1. Update `components/bag/BagPageClient.tsx`:
   - Change checkout button link to `/checkout`
   - Ensure it works correctly

**Checklist:**
- [ ] Checkout button links to checkout page
- [ ] Button only shows when cart has items

---

## Testing

### Manual Testing

1. **Checkout Flow:**
   - Add items to cart
   - Go to bag page
   - Click "Checkout via WhatsApp"
   - Fill in notes (optional)
   - Click checkout button
   - WhatsApp should open with message
   - Should redirect to orders page

2. **Order Creation:**
   - Complete checkout
   - Check database for order
   - Verify cart snapshot is saved
   - Verify WhatsApp message is correct
   - Verify cart status changed to 'converted'

3. **Orders List:**
   - Navigate to `/orders`
   - Orders should display
   - Status should show correctly
   - Click order → should go to detail page

4. **Order Detail:**
   - View order detail
   - Items should display correctly
   - WhatsApp message should show
   - Notes should show if present

---

## Checklist Summary

### Services
- [ ] Order service created
- [ ] WhatsApp message generation implemented
- [ ] Cart snapshot creation implemented
- [ ] Functions are channel-agnostic

### API Routes
- [ ] POST /checkout/whatsapp created
- [ ] GET /orders created
- [ ] GET /orders/:id created

### UI Components
- [ ] Checkout page created
- [ ] CheckoutPageClient component created
- [ ] Orders page created
- [ ] OrdersList component created
- [ ] OrderCard component created
- [ ] Order detail page created
- [ ] OrderDetail component created

---

## Next Steps

**Before moving to Phase 6:**
1. ✅ Checkout flow working
2. ✅ Orders created correctly
3. ✅ Orders history displaying
4. ✅ WhatsApp integration working

**Ready for Phase 6?**  
Proceed to [Phase 6: Admin Dashboard](./DEVELOPMENT_PHASE_06_ADMIN.md)

---

## Notes

- WhatsApp number should be configured in environment variables
- Order numbers are auto-generated
- Cart is marked as converted after order creation
- Orders include full cart snapshot for historical accuracy

---

**End of Phase 5**

