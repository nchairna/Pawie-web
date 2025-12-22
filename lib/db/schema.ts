import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  boolean,
  integer,
  decimal,
  text,
  jsonb,
  pgEnum,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// Enums
export const userRoleEnum = pgEnum('user_role', ['customer', 'admin'])
export const petSpeciesEnum = pgEnum('pet_species', ['dog', 'cat'])
export const productCategoryEnum = pgEnum('product_category', [
  'dry_food',
  'wet_food',
  'treats',
  'supplements',
  'toys',
  'accessories',
  'other',
])
export const productSpeciesEnum = pgEnum('product_species', ['dog', 'cat', 'both'])
export const cartStatusEnum = pgEnum('cart_status', ['active', 'converted', 'abandoned'])
export const orderStatusEnum = pgEnum('order_status', [
  'new',
  'contacted',
  'paid',
  'fulfilled',
  'cancelled',
])

// Users Table
export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phoneNumber: varchar('phone_number', { length: 20 }).notNull().unique(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }),
    role: userRoleEnum('role').notNull().default('customer'),
    email: varchar('email', { length: 255 }),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    // Note: phoneNumber unique constraint already creates an index
    // Partial index for active users only (soft delete optimization)
    phoneNumberActiveIdx: index('idx_users_phone_number_active').on(
      table.phoneNumber
    ),
    roleIdx: index('idx_users_role').on(table.role),
    createdAtIdx: index('idx_users_created_at').on(table.createdAt),
  })
)

// OTP Codes Table
export const otpCodes = pgTable(
  'otp_codes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    phoneNumber: varchar('phone_number', { length: 20 }).notNull(),
    code: varchar('code', { length: 6 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    // Optimized composite index for OTP verification query
    // Covers: phone_number + code + expires_at WHERE verified_at IS NULL
    otpVerificationIdx: index('idx_otp_verification').on(
      table.phoneNumber,
      table.code,
      table.expiresAt
    ),
    // Index for cleanup jobs (expired OTPs)
    expiresIdx: index('idx_otp_expires').on(table.expiresAt),
    // Keep phone lookup index for request-otp flow
    phoneNumberIdx: index('idx_otp_phone_number').on(table.phoneNumber),
  })
)

// Sessions Table
export const sessions = pgTable(
  'sessions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    token: varchar('token', { length: 255 }).notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    ipAddress: varchar('ip_address', { length: 45 }),
    userAgent: text('user_agent'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_sessions_user_id').on(table.userId),
    // Optimized composite index for session validation
    // Covers: token + expires_at (most common query pattern)
    tokenExpiresIdx: index('idx_sessions_token_expires').on(
      table.token,
      table.expiresAt
    ),
    // Index for cleanup jobs (expired sessions)
    expiresIdx: index('idx_sessions_expires').on(table.expiresAt),
    // Index for session management queries
    lastUsedIdx: index('idx_sessions_last_used').on(table.lastUsedAt),
  })
)

// Pets Table
export const pets = pgTable(
  'pets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    species: petSpeciesEnum('species').notNull(),
    breed: varchar('breed', { length: 255 }),
    ageMonths: integer('age_months'),
    weightKg: decimal('weight_kg', { precision: 5, scale: 2 }),
    notes: text('notes'),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    userIdIdx: index('idx_pets_user_id').on(table.userId),
    speciesIdx: index('idx_pets_species').on(table.species),
    userActiveIdx: index('idx_pets_user_active').on(table.userId, table.isActive),
  })
)

// Products Table
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    brand: varchar('brand', { length: 255 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    category: productCategoryEnum('category').notNull(),
    species: productSpeciesEnum('species').notNull(),
    summary: text('summary'),
    fullDescription: text('full_description'),
    feedingGuidelines: text('feeding_guidelines'),
    portionReference: varchar('portion_reference', { length: 255 }),
    ingredients: text('ingredients'),
    nutritionalAnalysis: text('nutritional_analysis'),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    categoryIdx: index('idx_products_category').on(table.category),
    speciesIdx: index('idx_products_species').on(table.species),
    brandIdx: index('idx_products_brand').on(table.brand),
    activeIdx: index('idx_products_active').on(table.isActive),
  })
)

// Product Variants Table
export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    flavor: varchar('flavor', { length: 255 }),
    sizeLabel: varchar('size_label', { length: 50 }).notNull(),
    weightGrams: integer('weight_grams'),
    sku: varchar('sku', { length: 100 }).unique(),
    priceDisplay: varchar('price_display', { length: 50 }),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (table) => ({
    productIdIdx: index('idx_variants_product_id').on(table.productId),
    skuIdx: index('idx_variants_sku').on(table.sku),
    activeIdx: index('idx_variants_active').on(table.isActive),
  })
)

// Product Images Table
export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id').references(() => productVariants.id, {
      onDelete: 'cascade',
    }),
    imageUrl: text('image_url').notNull(),
    altText: varchar('alt_text', { length: 255 }),
    sortOrder: integer('sort_order').default(0),
    isPrimary: boolean('is_primary').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    productIdIdx: index('idx_images_product_id').on(table.productId),
    variantIdIdx: index('idx_images_variant_id').on(table.variantId),
    sortIdx: index('idx_images_sort').on(table.productId, table.sortOrder),
  })
)

// Carts Table
export const carts = pgTable(
  'carts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: cartStatusEnum('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_carts_user_id').on(table.userId),
    statusIdx: index('idx_carts_status').on(table.status),
    // Composite index for active cart lookup
    userActiveIdx: index('idx_carts_user_active').on(
      table.userId,
      table.status
    ),
    // Note: Unique constraint for one active cart per user would require
    // partial unique index, but Drizzle doesn't support WHERE clauses in uniqueIndex
    // This should be enforced at application level or via database trigger
  })
)

// Cart Items Table
export const cartItems = pgTable(
  'cart_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    cartId: uuid('cart_id')
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'restrict' }),
    quantity: integer('quantity').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    cartIdIdx: index('idx_cart_items_cart_id').on(table.cartId),
    variantIdIdx: index('idx_cart_items_variant_id').on(table.variantId),
    uniqueIdx: uniqueIndex('idx_cart_items_unique').on(table.cartId, table.variantId),
  })
)

// Orders Table
export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    cartId: uuid('cart_id').references(() => carts.id),
    orderNumber: varchar('order_number', { length: 50 }).notNull().unique(),
    status: orderStatusEnum('status').notNull().default('new'),
    cartSnapshot: jsonb('cart_snapshot').notNull(),
    whatsappMessage: text('whatsapp_message').notNull(),
    whatsappSentAt: timestamp('whatsapp_sent_at', { withTimezone: true }),
    notes: text('notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    userIdIdx: index('idx_orders_user_id').on(table.userId),
    statusIdx: index('idx_orders_status').on(table.status),
    orderNumberIdx: index('idx_orders_order_number').on(table.orderNumber),
    createdAtIdx: index('idx_orders_created_at').on(table.createdAt),
    userStatusIdx: index('idx_orders_user_status').on(table.userId, table.status),
  })
)

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  pets: many(pets),
  carts: many(carts),
  orders: many(orders),
  sessions: many(sessions),
}))

export const petsRelations = relations(pets, ({ one }) => ({
  user: one(users, {
    fields: [pets.userId],
    references: [users.id],
  }),
}))

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}))

export const productsRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
  images: many(productImages),
}))

export const productVariantsRelations = relations(productVariants, ({ one, many }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
  images: many(productImages),
  cartItems: many(cartItems),
}))

export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, {
    fields: [productImages.productId],
    references: [products.id],
  }),
  variant: one(productVariants, {
    fields: [productImages.variantId],
    references: [productVariants.id],
  }),
}))

export const cartsRelations = relations(carts, ({ one, many }) => ({
  user: one(users, {
    fields: [carts.userId],
    references: [users.id],
  }),
  items: many(cartItems),
}))

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, {
    fields: [cartItems.cartId],
    references: [carts.id],
  }),
  variant: one(productVariants, {
    fields: [cartItems.variantId],
    references: [productVariants.id],
  }),
}))

export const ordersRelations = relations(orders, ({ one }) => ({
  user: one(users, {
    fields: [orders.userId],
    references: [users.id],
  }),
  cart: one(carts, {
    fields: [orders.cartId],
    references: [carts.id],
  }),
}))

