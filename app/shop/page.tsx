import { requireAuth } from '@/lib/auth/middleware'
import { redirect } from 'next/navigation'

export default async function ShopPage() {
  try {
    const user = await requireAuth()
    
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold mb-4">Shop 🛒</h1>
        <p className="text-gray-600">
          Welcome, {user.name || user.phoneNumber}!
        </p>
        <p className="mt-4">Product catalog coming soon...</p>
      </div>
    )
  } catch (error) {
    redirect('/login')
  }
}


