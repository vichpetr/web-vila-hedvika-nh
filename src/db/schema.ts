import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name'),
  role: text('role').default('user').notNull(), // 'admin' or 'user'
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  expiresAt: integer('expires_at').notNull(),
});

export const reservations = sqliteTable('reservations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  dateFrom: text('date_from').notNull(), // ISO string
  dateTo: text('date_to').notNull(),     // ISO string
  status: text('status').default('pending').notNull(), // 'pending', 'confirmed', 'cancelled'
  createdAt: text('created_at').default(new Date().toISOString()).notNull(),
});
