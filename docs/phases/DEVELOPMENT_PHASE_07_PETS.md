# Phase 7: Pet Profiles

**Product:** Pawie 🐾  
**Phase:** Phase 7 - Pet Profiles  
**Estimated Duration:** 2 days  
**Prerequisites:** Phase 6 completed

---

## Overview

Implement pet profile management: users can add, edit, and delete pet profiles. Pets are included in WhatsApp checkout messages.

**Goal:** Users can manage their pet profiles, and pets appear in checkout.

---

## Prerequisites

- ✅ Phase 6 completed
- ✅ Database schema includes `pets` table
- ✅ Authentication working

---

## Tasks

### Task 7.1: Create Pet Service

**Objective:** Build channel-agnostic pet service

**Steps:**
1. Create `lib/services/pets.ts`:
   ```typescript
   import { db } from '@/lib/db'
   import { pets } from '@/lib/db/schema'
   import { eq, and, isNull } from 'drizzle-orm'

   export async function getUserPets(userId: string) {
     return await db.select()
       .from(pets)
       .where(and(
         eq(pets.user_id, userId),
         eq(pets.is_active, true),
         isNull(pets.deleted_at)
       ))
   }

   export async function getPetById(petId: string, userId?: string) {
     let query = db.select()
       .from(pets)
       .where(eq(pets.id, petId))
       .where(isNull(pets.deleted_at))

     if (userId) {
       query = query.where(eq(pets.user_id, userId))
     }

     const [pet] = await query.limit(1)
     return pet || null
   }

   export async function createPet(userId: string, data: {
     name: string
     species: 'dog' | 'cat'
     breed?: string
     age_months?: number
     weight_kg?: number
     notes?: string
   }) {
     const [pet] = await db.insert(pets).values({
       user_id: userId,
       ...data,
     }).returning()

     return pet
   }

   export async function updatePet(petId: string, userId: string, data: Partial<typeof pets.$inferInsert>) {
     const [pet] = await db.update(pets)
       .set({ ...data, updated_at: new Date() })
       .where(and(
         eq(pets.id, petId),
         eq(pets.user_id, userId)
       ))
       .returning()

     return pet
   }

   export async function deletePet(petId: string, userId: string) {
     await db.update(pets)
       .set({ deleted_at: new Date() })
       .where(and(
         eq(pets.id, petId),
         eq(pets.user_id, userId)
       ))
   }
   ```

**Checklist:**
- [ ] getUserPets function created
- [ ] getPetById function created
- [ ] createPet function created
- [ ] updatePet function created
- [ ] deletePet function created (soft delete)
- [ ] Functions are channel-agnostic

---

### Task 7.2: Create Pet Validation Schemas

**Objective:** Define Zod schemas for pet validation

**Steps:**
1. Create `lib/validations/pets.ts`:
   ```typescript
   import { z } from 'zod'

   export const createPetSchema = z.object({
     name: z.string().min(1).max(255),
     species: z.enum(['dog', 'cat']),
     breed: z.string().max(255).optional(),
     age_months: z.number().int().min(0).optional(),
     weight_kg: z.number().positive().optional(),
     notes: z.string().optional(),
   })

   export const updatePetSchema = createPetSchema.partial()
   ```

**Checklist:**
- [ ] createPetSchema created
- [ ] updatePetSchema created
- [ ] Validation rules correct

---

### Task 7.3: Create Pet API Routes

**Objective:** Build pet API endpoints

**Steps:**
1. Create `app/api/v1/pets/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { getUserPets, createPet } from '@/lib/services/pets'
   import { createPetSchema } from '@/lib/validations/pets'

   export async function GET(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const pets = await getUserPets(user.id)

       return NextResponse.json({ pets })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch pets' } },
         { status: 500 }
       )
     }
   }

   export async function POST(request: NextRequest) {
     try {
       const user = await requireAuth(request)
       const body = await request.json()
       const validated = createPetSchema.safeParse(body)

       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 422 }
         )
       }

       const pet = await createPet(user.id, validated.data)

       return NextResponse.json(pet, { status: 201 })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to create pet' } },
         { status: 500 }
       )
     }
   }
   ```

2. Create `app/api/v1/pets/[id]/route.ts`:
   ```typescript
   import { NextRequest, NextResponse } from 'next/server'
   import { requireAuth } from '@/lib/auth/middleware'
   import { getPetById, updatePet, deletePet } from '@/lib/services/pets'
   import { updatePetSchema } from '@/lib/validations/pets'

   export async function GET(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const user = await requireAuth(request)
       const pet = await getPetById(params.id, user.id)

       if (!pet) {
         return NextResponse.json(
           { error: { code: 'NOT_FOUND', message: 'Pet not found' } },
           { status: 404 }
         )
       }

       return NextResponse.json(pet)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to fetch pet' } },
         { status: 500 }
       )
     }
   }

   export async function PUT(
     request: NextRequest,
     { params }: { params: { id: string } }
   ) {
     try {
       const user = await requireAuth(request)
       const body = await request.json()
       const validated = updatePetSchema.safeParse(body)

       if (!validated.success) {
         return NextResponse.json(
           { error: { code: 'VALIDATION_ERROR', message: validated.error.message } },
           { status: 422 }
         )
       }

       const pet = await updatePet(params.id, user.id, validated.data)

       if (!pet) {
         return NextResponse.json(
           { error: { code: 'NOT_FOUND', message: 'Pet not found' } },
           { status: 404 }
         )
       }

       return NextResponse.json(pet)
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to update pet' } },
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
       await deletePet(params.id, user.id)

       return NextResponse.json({ success: true })
     } catch (error: any) {
       if (error.message === 'UNAUTHORIZED') {
         return NextResponse.json(
           { error: { code: 'UNAUTHORIZED', message: 'Authentication required' } },
           { status: 401 }
         )
       }
       return NextResponse.json(
         { error: { code: 'SERVER_ERROR', message: 'Failed to delete pet' } },
         { status: 500 }
       )
     }
   }
   ```

**Checklist:**
- [ ] GET /pets endpoint created
- [ ] POST /pets endpoint created
- [ ] GET /pets/:id endpoint created
- [ ] PUT /pets/:id endpoint created
- [ ] DELETE /pets/:id endpoint created
- [ ] Validation implemented
- [ ] Ownership check implemented

---

### Task 7.4: Create Account Page with Pets

**Objective:** Build account page showing user profile and pets

**Steps:**
1. Create `app/(shop)/account/page.tsx`:
   ```typescript
   import { requireAuth } from '@/lib/auth/middleware'
   import { getUserPets } from '@/lib/services/pets'
   import AccountPageClient from '@/components/account/AccountPageClient'

   export default async function AccountPage() {
     const user = await requireAuth()
     const pets = await getUserPets(user.id)

     return <AccountPageClient user={user} pets={pets} />
   }
   ```

2. Create `components/account/AccountPageClient.tsx`:
   ```typescript
   'use client'

   import { useState } from 'react'
   import PetList from './PetList'
   import PetForm from './PetForm'

   interface User {
     id: string
     name: string | null
     phone_number: string
   }

   interface Pet {
     id: string
     name: string
     species: 'dog' | 'cat'
     breed: string | null
     age_months: number | null
     weight_kg: number | null
   }

   export default function AccountPageClient({
     user,
     pets: initialPets,
   }: {
     user: User
     pets: Pet[]
   }) {
     const [pets, setPets] = useState(initialPets)
     const [showForm, setShowForm] = useState(false)
     const [editingPet, setEditingPet] = useState<Pet | null>(null)

     const handlePetAdded = (pet: Pet) => {
       setPets([...pets, pet])
       setShowForm(false)
     }

     const handlePetUpdated = (pet: Pet) => {
       setPets(pets.map(p => p.id === pet.id ? pet : p))
       setEditingPet(null)
     }

     const handlePetDeleted = (petId: string) => {
       setPets(pets.filter(p => p.id !== petId))
     }

     return (
       <div className="container mx-auto px-4 py-6">
         <h1 className="text-2xl font-bold mb-6">Account</h1>

         <div className="mb-8">
           <h2 className="text-xl font-semibold mb-2">Profile</h2>
           <div className="border rounded-lg p-4">
             <p><strong>Name:</strong> {user.name || 'Not set'}</p>
             <p><strong>Phone:</strong> {user.phone_number}</p>
           </div>
         </div>

         <div>
           <div className="flex justify-between items-center mb-4">
             <h2 className="text-xl font-semibold">Pets</h2>
             {!showForm && (
               <button
                 onClick={() => setShowForm(true)}
                 className="bg-blue-600 text-white px-4 py-2 rounded"
               >
                 Add Pet
               </button>
             )}
           </div>

           {showForm && (
             <PetForm
               onSave={handlePetAdded}
               onCancel={() => setShowForm(false)}
             />
           )}

           {editingPet && (
             <PetForm
               pet={editingPet}
               onSave={handlePetUpdated}
               onCancel={() => setEditingPet(null)}
             />
           )}

           <PetList
             pets={pets}
             onEdit={setEditingPet}
             onDelete={handlePetDeleted}
           />
         </div>
       </div>
     )
   }
   ```

**Checklist:**
- [ ] Account page created
- [ ] AccountPageClient component created
- [ ] Pet list displayed
- [ ] Add pet button working

---

### Task 7.5: Create Pet Components

**Objective:** Build pet list and form components

**Steps:**
1. Create `components/account/PetList.tsx`:
   ```typescript
   interface Pet {
     id: string
     name: string
     species: 'dog' | 'cat'
     breed: string | null
     age_months: number | null
     weight_kg: number | null
   }

   export default function PetList({
     pets,
     onEdit,
     onDelete,
   }: {
     pets: Pet[]
     onEdit: (pet: Pet) => void
     onDelete: (petId: string) => void
   }) {
     if (pets.length === 0) {
       return <p className="text-gray-600">No pets added yet</p>
     }

     return (
       <div className="grid md:grid-cols-2 gap-4">
         {pets.map((pet) => (
           <div key={pet.id} className="border rounded-lg p-4">
             <div className="flex justify-between items-start mb-2">
               <h3 className="text-lg font-semibold">{pet.name}</h3>
               <div className="flex gap-2">
                 <button
                   onClick={() => onEdit(pet)}
                   className="text-blue-600 text-sm"
                 >
                   Edit
                 </button>
                 <button
                   onClick={() => {
                     if (confirm('Delete this pet?')) {
                       onDelete(pet.id)
                     }
                   }}
                   className="text-red-600 text-sm"
                 >
                   Delete
                 </button>
               </div>
             </div>
             <p className="text-sm text-gray-600 capitalize">{pet.species}</p>
             {pet.breed && <p className="text-sm text-gray-600">{pet.breed}</p>}
             {pet.age_months && (
               <p className="text-sm text-gray-600">
                 Age: {Math.floor(pet.age_months / 12)} years {pet.age_months % 12} months
               </p>
             )}
             {pet.weight_kg && (
               <p className="text-sm text-gray-600">Weight: {pet.weight_kg}kg</p>
             )}
           </div>
         ))}
       </div>
     )
   }
   ```

2. Create `components/account/PetForm.tsx`:
   ```typescript
   'use client'

   import { useState, useEffect } from 'react'

   interface Pet {
     id: string
     name: string
     species: 'dog' | 'cat'
     breed?: string | null
     age_months?: number | null
     weight_kg?: number | null
     notes?: string | null
   }

   export default function PetForm({
     pet,
     onSave,
     onCancel,
   }: {
     pet?: Pet
     onSave: (pet: Pet) => void
     onCancel: () => void
   }) {
     const [name, setName] = useState(pet?.name || '')
     const [species, setSpecies] = useState<'dog' | 'cat'>(pet?.species || 'dog')
     const [breed, setBreed] = useState(pet?.breed || '')
     const [ageMonths, setAgeMonths] = useState(pet?.age_months?.toString() || '')
     const [weightKg, setWeightKg] = useState(pet?.weight_kg?.toString() || '')
     const [loading, setLoading] = useState(false)

     const handleSubmit = async (e: React.FormEvent) => {
       e.preventDefault()
       setLoading(true)

       try {
         const url = pet ? `/api/v1/pets/${pet.id}` : '/api/v1/pets'
         const method = pet ? 'PUT' : 'POST'

         const res = await fetch(url, {
           method,
           headers: { 'Content-Type': 'application/json' },
           body: JSON.stringify({
             name,
             species,
             breed: breed || undefined,
             age_months: ageMonths ? parseInt(ageMonths) : undefined,
             weight_kg: weightKg ? parseFloat(weightKg) : undefined,
           }),
         })

         if (res.ok) {
           const data = await res.json()
           onSave(data)
         }
       } catch (error) {
         alert('Failed to save pet')
       } finally {
         setLoading(false)
       }
     }

     return (
       <form onSubmit={handleSubmit} className="border rounded-lg p-4 mb-4">
         <h3 className="font-semibold mb-4">{pet ? 'Edit Pet' : 'Add Pet'}</h3>
         
         <div className="space-y-4">
           <div>
             <label className="block mb-1">Name *</label>
             <input
               type="text"
               value={name}
               onChange={(e) => setName(e.target.value)}
               className="w-full p-2 border rounded"
               required
             />
           </div>

           <div>
             <label className="block mb-1">Species *</label>
             <select
               value={species}
               onChange={(e) => setSpecies(e.target.value as 'dog' | 'cat')}
               className="w-full p-2 border rounded"
               required
             >
               <option value="dog">Dog</option>
               <option value="cat">Cat</option>
             </select>
           </div>

           <div>
             <label className="block mb-1">Breed</label>
             <input
               type="text"
               value={breed}
               onChange={(e) => setBreed(e.target.value)}
               className="w-full p-2 border rounded"
             />
           </div>

           <div>
             <label className="block mb-1">Age (months)</label>
             <input
               type="number"
               value={ageMonths}
               onChange={(e) => setAgeMonths(e.target.value)}
               className="w-full p-2 border rounded"
               min="0"
             />
           </div>

           <div>
             <label className="block mb-1">Weight (kg)</label>
             <input
               type="number"
               value={weightKg}
               onChange={(e) => setWeightKg(e.target.value)}
               className="w-full p-2 border rounded"
               min="0"
               step="0.1"
             />
           </div>
         </div>

         <div className="flex gap-2 mt-4">
           <button
             type="submit"
             disabled={loading}
             className="bg-blue-600 text-white px-4 py-2 rounded"
           >
             {loading ? 'Saving...' : 'Save'}
           </button>
           <button
             type="button"
             onClick={onCancel}
             className="border px-4 py-2 rounded"
           >
             Cancel
           </button>
         </div>
       </form>
     )
   }
   ```

**Checklist:**
- [ ] PetList component created
- [ ] PetForm component created
- [ ] Form validation working
- [ ] Edit functionality working
- [ ] Delete functionality working

---

### Task 7.6: Update Order Service to Include Pets

**Objective:** Ensure pets are included in WhatsApp messages

**Steps:**
1. Verify `lib/services/orders.ts` includes pets in WhatsApp message generation
2. Test that pets appear in checkout messages

**Checklist:**
- [ ] Pets included in WhatsApp messages
- [ ] Pet information formatted correctly

---

## Testing

### Manual Testing

1. **Add Pet:**
   - Navigate to `/account`
   - Click "Add Pet"
   - Fill in form
   - Submit
   - Pet should appear in list

2. **Edit Pet:**
   - Click "Edit" on pet
   - Update information
   - Save
   - Changes should reflect

3. **Delete Pet:**
   - Click "Delete" on pet
   - Confirm deletion
   - Pet should be removed

4. **Checkout with Pets:**
   - Add pet to account
   - Add items to cart
   - Checkout
   - WhatsApp message should include pet information

---

## Checklist Summary

### Services
- [ ] Pet service created
- [ ] All pet operations implemented
- [ ] Functions are channel-agnostic

### API Routes
- [ ] GET /pets created
- [ ] POST /pets created
- [ ] GET /pets/:id created
- [ ] PUT /pets/:id created
- [ ] DELETE /pets/:id created

### UI Components
- [ ] Account page created
- [ ] AccountPageClient component created
- [ ] PetList component created
- [ ] PetForm component created
- [ ] Pet CRUD working

---

## Next Steps

**Before moving to Phase 8:**
1. ✅ Pet profiles working
2. ✅ CRUD operations functional
3. ✅ Pets included in checkout
4. ✅ Account page complete

**Ready for Phase 8?**  
Proceed to [Phase 8: Polish & Testing](./DEVELOPMENT_PHASE_08_POLISH.md)

---

## Notes

- Pets are optional (users can checkout without pets)
- Pet information helps with personalization (future)
- Soft delete used for pets

---

**End of Phase 7**

