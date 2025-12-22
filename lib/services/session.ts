import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import { randomUUID } from 'crypto'

export async function createSession(
  userId: string,
  ipAddress?: string,
  userAgent?: string
) {
  const token = randomUUID()
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days

  await db.insert(sessions).values({
    userId,
    token,
    expiresAt,
    ipAddress,
    userAgent,
    createdAt: new Date(),
    lastUsedAt: new Date(),
  })

  return { token, expiresAt }
}

export async function validateSession(token: string) {
  const session = await db
    .select()
    .from(sessions)
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1)

  if (!session.length) return null

  // Update last_used_at
  await db
    .update(sessions)
    .set({ lastUsedAt: new Date() })
    .where(eq(sessions.id, session[0].id))

  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, session[0].userId))
    .limit(1)

  return user[0] || null
}

export async function invalidateSession(token: string) {
  await db.delete(sessions).where(eq(sessions.token, token))
}


