import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { hashPassword } from './password'

export async function findUserByPhone(phoneNumber: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.phoneNumber, phoneNumber))
    .limit(1)

  return user || null
}

export async function createUser(
  phoneNumber: string,
  password: string,
  name?: string
) {
  const passwordHash = await hashPassword(password)

  const [newUser] = await db
    .insert(users)
    .values({
      phoneNumber,
      passwordHash,
      name: name || null,
      role: 'customer',
    })
    .returning()

  return newUser
}

export async function findOrCreateUser(
  phoneNumber: string,
  password: string,
  name?: string
) {
  const existing = await findUserByPhone(phoneNumber)

  if (existing) {
    return existing
  }

  return createUser(phoneNumber, password, name)
}

export async function getUserById(userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  return user || null
}

