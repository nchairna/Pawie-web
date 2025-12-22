# Phase 6: Admin Dashboard

**Product:** Pawie 🐾  
**Phase:** Phase 6 - Admin Dashboard  
**Estimated Duration:** 3-4 days  
**Prerequisites:** Phase 5 completed

---

## Overview

Build admin dashboard for managing orders, users, and products. Admins can view orders, update statuses, and manage the catalog.

**Goal:** Admins have a functional dashboard to manage the business.

---

## Prerequisites

- ✅ Phase 5 completed (orders working)
- ✅ Admin user exists in database
- ✅ Admin authentication working

---

## Tasks

### Task 6.1: Create Admin Layout

**Objective:** Set up admin route protection and layout

**Steps:**
1. Create `app/(admin)/layout.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import AdminNav from '@/components/layout/AdminNav'

   export default async function AdminLayout({
     children,
   }: {
     children: React.ReactNode
   }) {
     await requireAdmin()

     return (
       <div>
         <AdminNav />
         {children}
       </div>
     )
   }
   ```

2. Create `components/layout/AdminNav.tsx`:
   ```typescript
   import Link from 'next/link'
   import { usePathname } from 'next/navigation'

   export default function AdminNav() {
     const pathname = usePathname()

     const links = [
       { href: '/admin', label: 'Dashboard' },
       { href: '/admin/orders', label: 'Orders' },
       { href: '/admin/users', label: 'Users' },
       { href: '/admin/products', label: 'Products' },
     ]

     return (
       <nav className="bg-gray-800 text-white p-4">
         <div className="container mx-auto flex gap-4">
           {links.map((link) => (
             <Link
               key={link.href}
               href={link.href}
               className={pathname === link.href ? 'font-bold' : ''}
             >
               {link.label}
             </Link>
           ))}
         </div>
       </nav>
     )
   }
   ```

**Checklist:**
- [ ] Admin layout created
- [ ] AdminNav component created
- [ ] Route protection implemented
- [ ] Navigation links working

---

### Task 6.2: Create Admin Dashboard Overview

**Objective:** Build admin dashboard home page with stats

**Steps:**
1. Create `app/(admin)/admin/page.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import DashboardStats from '@/components/admin/DashboardStats'

   export default async function AdminDashboardPage() {
     await requireAdmin()

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Admin Dashboard</h1>
         <DashboardStats />
       </div>
     )
   }
   ```

2. Create `components/admin/DashboardStats.tsx`:
   ```typescript
   import { db } from '@/lib/db'
   import { orders, users, products } from '@/lib/db/schema'
   import { eq, and, isNull, count } from 'drizzle-orm'

   export default async function DashboardStats() {
     const [newOrdersCount] = await db.select({ count: count() })
       .from(orders)
       .where(eq(orders.status, 'new'))

     const [totalUsers] = await db.select({ count: count() })
       .from(users)
       .where(and(
         eq(users.role, 'customer'),
         isNull(users.deleted_at)
       ))

     const [activeProducts] = await db.select({ count: count() })
       .from(products)
       .where(and(
         eq(products.is_active, true),
         isNull(products.deleted_at)
       ))

     return (
       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="border rounded-lg p-6">
           <h2 className="text-xl font-semibold mb-2">New Orders</h2>
           <p className="text-3xl font-bold">{newOrdersCount.count}</p>
         </div>
         <div className="border rounded-lg p-6">
           <h2 className="text-xl font-semibold mb-2">Total Users</h2>
           <p className="text-3xl font-bold">{totalUsers.count}</p>
         </div>
         <div className="border rounded-lg p-6">
           <h2 className="text-xl font-semibold mb-2">Active Products</h2>
           <p className="text-3xl font-bold">{activeProducts.count}</p>
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Admin dashboard page created
- [ ] DashboardStats component created
- [ ] Stats displayed correctly

---

### Task 6.3: Create Admin Orders Management

**Objective:** Build admin orders list and detail pages

**Steps:**
1. Create `lib/services/admin/orders.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { orders, users } from '@/lib/db/schema'
   import { eq, and, desc } from 'drizzle-orm'

   export async function getAdminOrders(filters?: {
     status?: string
     user_id?: string
     page?: number
     limit?: number
   }) {
     const page = filters?.page || 1
     const limit = filters?.limit || 20
     const offset = (page - 1) * limit

     let query = db.select({
       order: orders,
       user: users,
     })
       .from(orders)
       .innerJoin(users, eq(orders.user_id, users.id))

     if (filters?.status) {
       query = query.where(eq(orders.status, filters.status))
     }

     if (filters?.user_id) {
       query = query.where(eq(orders.user_id, filters.user_id))
     }

     return await query
       .orderBy(desc(orders.created_at))
       .limit(limit)
       .offset(offset)
   }

   export async function updateOrderStatus(orderId: string, status: string, notes?: string) {
     const [order] = await db.update(orders)
       .set({
         status,
         notes: notes || null,
         updated_at: new Date(),
       })
       .where(eq(orders.id, orderId))
       .returning()

     return order
   }
   ```

2. Create `app/api/v1/admin/orders/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminOrders } from '@/lib/services/admin/orders'

   export async function GET(request: NextRequest) {
     try {
       await requireAdmin()
       
       const { searchParams } = new URL(request.url)
       const orders = await getAdminOrders({
         status: searchParams.get('status') || undefined,
         user_id: searchParams.get('user_id') || undefined,
         page: parseInt(searchParams.get('page') || '1'),
         limit: parseInt(searchParams.get('limit') || '20'),
       })

       return NextResponse.json({ orders })
     } catch (error: any) {
       if (error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch orders' } },
         { status: 500 }
       )
     }
   }
   ```

3. Create `app/api/v1/admin/orders/[id]/status/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { updateOrderStatus } from '@/lib/services/admin/orders'
   import { z } from 'zod'

   const updateStatusSchema = z.object({
     status: z.enum(['new', 'contacted', 'paid', 'fulfilled', 'cancelled']),
     notes: z.string().optional(),
   })

   export async function PUT(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       await requireAdmin()
       
       const body = await request.json()
       const validated = updateStatusSchema.safeParse(body)

       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 422 }
         )
       }

       const order = await updateOrderStatus(
         params.id,
         validated.data.status,
         validated.data.notes
       )

       return NextResponse.json(order)
     } catch (error: any) {
       if (error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to update order' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] Admin orders service created
- [ ] GET /admin/orders endpoint created
- [ ] PUT /admin/orders/:id/status endpoint created
- [ ] Status update validation implemented

---

### Task 6.4: Create Admin Orders Pages

**Objective:** Build admin orders UI

**Steps:**
1. Create `app/(admin)/admin/orders/page.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminOrders } from '@/lib/services/admin/orders'
   import AdminOrdersTable from '@/components/admin/AdminOrdersTable'

   export default async function AdminOrdersPage() {
     await requireAdmin()
     const orders = await getAdminOrders()

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Orders</h1>
         <AdminOrdersTable orders={orders} />
       </div>
     )
   }
   ```

2. Create `components/admin/AdminOrdersTable.tsx`:
   ```typescript
   'use client'

   import Link from 'next/link'
   import { useState } from 'react'

   interface Order {
     order: {
       id: string
       order_number: string
       status: string
       created_at: string
     }
     user: {
       name: string | null
       phone_number: string
     }
   }

   export default function AdminOrdersTable({ orders }: { orders: Order[] }) {
     return (
       <div className="overflow-x-auto">
         <table className="w-full border-collapse">
           <thead>
             <tr className="border-b">
               <th className="text-left p-2">Order #</th>
               <th className="text-left p-2">Customer</th>
               <th className="text-left p-2">Status</th>
               <th className="text-left p-2">Date</th>
               <th className="text-left p-2">Actions</th>
             </tr>
           </thead>
           <tbody>
             {orders.map(({ order, user }) => (
               <tr key={order.id} className="border-b">
                 <td className="p-2">{order.order_number}</td>
                 <td className="p-2">
                   {user.name || 'N/A'}
                   <br />
                   <span className="text-sm text-gray-600">{user.phone_number}</span>
                 </td>
                 <td className="p-2">
                   <span className={`px-2 py-1 rounded text-sm ${
                     order.status === 'new' ? 'bg-gray-200' :
                     order.status === 'paid' ? 'bg-green-200' :
                     order.status === 'fulfilled' ? 'bg-purple-200' :
                     'bg-gray-200'
                   }`}>
                     {order.status}
                   </span>
                 </td>
                 <td className="p-2">{new Date(order.created_at).toLocaleDateString()}</td>
                 <td className="p-2">
                   <Link href={`/admin/orders/${order.id}`} className="text-blue-600">
                     View
                   </Link>
                 </td>
               </tr>
             ))}
           </tbody>
         </table>
       </div>
     )
   }
   ```

3. Create `app/(admin)/admin/orders/[id]/page.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getOrderById } from '@/lib/services/orders'
   import AdminOrderDetail from '@/components/admin/AdminOrderDetail'
   import { notFound } from 'next/navigation'

   export default async function AdminOrderDetailPage({
     params,
   }: {
     params: { id: string }
   }) {
     await requireAdmin()
     const order = await getOrderById(params.id)

     if (!order) {
       notFound()
     }

     return <AdminOrderDetail order={order} />
   }
   ```

4. Create `components/admin/AdminOrderDetail.tsx`:
   ```typescript
   'use client'

   import { useState } from 'react'
   import { useRouter } from 'next/navigation'

   interface Order {
     id: string
     order_number: string
     status: string
     cart_snapshot: any
     whatsapp_message: string
     notes: string | null
     user: any
   }

   export default function AdminOrderDetail({ order }: { order: Order }) {
     const [status, setStatus] = useState(order.status)
     const [notes, setNotes] = useState(order.notes || '')
     const [loading, setLoading] = useState(false)
     const router = useRouter()

     const handleStatusUpdate = async () => {
       setLoading(true)
       try {
         const res = await fetch(`/api/v1/admin/orders/${order.id}/status`, {
           method: 'PUT',
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({ status, notes }),
         })

         if (res.ok) {
           router.refresh()
         }
       } catch (error) {
         alert('Failed to update order')
       } finally {
         setLoading(false)
       }
     }

     return (
       <div className="container mx-auto px-4 py-6 max-w-4xl">
         <h1 className="text-2xl font-bold mb-6">Order {order.order_number}</h1>

         <div className="grid md:grid-cols-2 gap-6">
           <div>
             <h2 className="font-semibold mb-4">Order Details</h2>
             <div className="border rounded-lg p-4 mb-4">
               <p><strong>Status:</strong> {order.status}</p>
               <p><strong>Customer:</strong> {order.user?.name || 'N/A'}</p>
               <p><strong>Phone:</strong> {order.user?.phone_number}</p>
             </div>

             <h2 className="font-semibold mb-4">Update Status</h2>
             <div className="border rounded-lg p-4">
               <select
                 value={status}
                 onChange={(e) => setStatus(e.target.value)}
                 className="w-full p-2 border rounded mb-4"
               >
                 <option value="new">New</option>
                 <option value="contacted">Contacted</option>
                 <option value="paid">Paid</option>
                 <option value="fulfilled">Fulfilled</option>
                 <option value="cancelled">Cancelled</option>
               </select>
               <textarea
                 value={notes}
                 onChange={(e) => setNotes(e.target.value)}
                 className="w-full p-2 border rounded mb-4"
                 rows={3}
                 placeholder="Add notes..."
               />
               <button
                 onClick={handleStatusUpdate}
                 disabled={loading}
                 className="w-full bg-blue-600 text-white p-2 rounded"
               >
                 {loading ? 'Updating...' : 'Update Status'}
               </button>
             </div>
           </div>

           <div>
             <h2 className="font-semibold mb-4">Order Items</h2>
             <div className="border rounded-lg p-4">
               {order.cart_snapshot.items.map((item: any, index: number) => (
                 <div key={index} className="mb-2">
                   <p>{item.product_name}</p>
                   <p className="text-sm text-gray-600">
                     {item.variant_label} x{item.quantity}
                   </p>
                 </div>
               ))}
             </div>

             <h2 className="font-semibold mb-4 mt-6">WhatsApp Message</h2>
             <div className="border rounded-lg p-4">
               <pre className="whitespace-pre-wrap text-sm">{order.whatsapp_message}</pre>
             </div>
           </div>
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Admin orders page created
- [ ] AdminOrdersTable component created
- [ ] Admin order detail page created
- [ ] AdminOrderDetail component created
- [ ] Status update working

---

### Task 6.5: Create Admin Users Management

**Objective:** Build admin users list and detail pages

**Steps:**
1. Create `lib/services/admin/users.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { users, pets } from '@/lib/db/schema'
   import { eq, and, isNull, like, or } from 'drizzle-orm'

   export async function getAdminUsers(filters?: {
     role?: string
     search?: string
     page?: number
     limit?: number
   }) {
     const page = filters?.page || 1
     const limit = filters?.limit || 20
     const offset = (page - 1) * limit

     let query = db.select()
       .from(users)
       .where(isNull(users.deleted_at))

     if (filters?.role) {
       query = query.where(eq(users.role, filters.role))
     }

     if (filters?.search) {
       query = query.where(
         or(
           like(users.name, `%${filters.search}%`),
           like(users.phone_number, `%${filters.search}%`)
         )
       )
     }

     return await query
       .limit(limit)
       .offset(offset)
   }

   export async function getUserWithPets(userId: string) {
     const [user] = await db.select()
       .from(users)
       .where(eq(users.id, userId))
       .limit(1)

     if (!user) return null

     const userPets = await db.select()
       .from(pets)
       .where(and(
         eq(pets.user_id, userId),
         isNull(pets.deleted_at)
       ))

     return {
       user,
       pets: userPets,
     }
   }
   ```

2. Create `app/api/v1/admin/users/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminUsers } from '@/lib/services/admin/users'

   export async function GET(request: NextRequest) {
     try {
       await requireAdmin()
       
       const { searchParams } = new URL(request.url)
       const users = await getAdminUsers({
         role: searchParams.get('role') || undefined,
         search: searchParams.get('search') || undefined,
         page: parseInt(searchParams.get('page') || '1'),
         limit: parseInt(searchParams.get('limit') || '20'),
       })

       return NextResponse.json({ users })
     } catch (error: any) {
       if (error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch users' } },
         { status: 500 }
       )
     }
   }
   ```

3. Create `app/api/v1/admin/users/[id]/pets/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getUserWithPets } from '@/lib/services/admin/users'

   export async function GET(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       await requireAdmin()
       
       const result = await getUserWithPets(params.id)

       if (!result) {
         return NextResponse.json(
           { error: { code: 'NOT_FOUND', message: 'User not found' } },
           { status: 404 }
         )
       }

       return NextResponse.json(result)
     } catch (error: any) {
       if (error.message === 'FORBIDDEN') {
         return NextResponse.json(
           { error: { code: 'FORBIDDEN', message: 'Admin access required' } },
           { status: 403 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch user' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] Admin users service created
- [ ] GET /admin/users endpoint created
- [ ] GET /admin/users/:id/pets endpoint created

---

### Task 6.6: Create Admin Users Pages

**Objective:** Build admin users UI

**Steps:**
1. Create `app/(admin)/admin/users/page.tsx`:
   ```typescript
   import { requireAdmin } from '@/lib/auth/middleware'
   import { getAdminUsers } from '@/lib/services/admin/users'
   import AdminUsersTable from '@/components/admin/AdminUsersTable'

   export default async function AdminUsersPage() {
     await requireAdmin()
     const users = await getAdminUsers()

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Users</h1>
         <AdminUsersTable users={users} />
       </div>
     )
   }
   ```

2. Create `components/admin/AdminUsersTable.tsx`:
   ```typescript
   import Link from 'next/link'

   interface User {
     id: string
     name: string | null
     phone_number: string
     role: string
     created_at: string
   }

   export default function AdminUsersTable({ users }: { users: User[] }) {
     return (
       <div className="overflow-x-auto">
         <table className="w-full border-collapse">
           <thead>
             <tr className="border-b">
               <th className="text-left p-2">Name</th>
               <th className="text-left p-2">Phone</th>
               <th className="text-left p-2">Role</th>
               <th className="text-left p-2">Joined</th>
               <th className="text-left p-2">Actions</th>
             </tr>
           </thead>
           <tbody>
             {users.map((user) => (
               <tr key={user.id} className="border-b">
                 <td className="p-2">{user.name || 'N/A'}</td>
                 <td className="p-2">{user.phone_number}</td>
                 <td className="p-2">{user.role}</td>
                 <td className="p-2">{new Date(user.created_at).toLocaleDateString()}</td>
                 <td className="p-2">
                   <Link href={`/admin/users/${user.id}`} className="text-blue-600">
                     View
                   </Link>
                 </td>
               </tr>
             ))}
           </tbody>
         </table>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Admin users page created
- [ ] AdminUsersTable component created
- [ ] User list displays correctly

---

## Testing

### Manual Testing

1. **Admin Access:**
   - Login as admin
   - Should access `/admin` routes
   - Non-admin users should be blocked

2. **Dashboard:**
   - View admin dashboard
   - Stats should display correctly

3. **Orders Management:**
   - View orders list
   - Filter by status
   - View order detail
   - Update order status
   - Add notes

4. **Users Management:**
   - View users list
   - Search users
   - View user detail with pets

---

## Checklist Summary

### Services
- [ ] Admin orders service created
- [ ] Admin users service created
- [ ] All services are channel-agnostic

### API Routes
- [ ] GET /admin/orders created
- [ ] PUT /admin/orders/:id/status created
- [ ] GET /admin/users created
- [ ] GET /admin/users/:id/pets created

### UI Components
- [ ] Admin layout created
- [ ] AdminNav component created
- [ ] Admin dashboard page created
- [ ] DashboardStats component created
- [ ] Admin orders page created
- [ ] AdminOrdersTable component created
- [ ] Admin order detail page created
- [ ] AdminOrderDetail component created
- [ ] Admin users page created
- [ ] AdminUsersTable component created

---

## Next Steps

**Before moving to Phase 7:**
1. ✅ Admin dashboard functional
2. ✅ Orders management working
3. ✅ Users management working
4. ✅ Status updates working

**Ready for Phase 7?**  
Proceed to [Phase 7: Pet Profiles](./DEVELOPMENT_PHASE_07_PETS.md)

---

## Notes

- Admin routes are protected by middleware
- Only users with `role: 'admin'` can access
- Product management UI was created in Phase 3

---

**End of Phase 6**

