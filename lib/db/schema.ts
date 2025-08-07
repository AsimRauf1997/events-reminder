import { sqliteTable, text, integer, uniqueIndex} from 'drizzle-orm/sqlite-core'
import { relations } from 'drizzle-orm'

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  name: text('name'),
  email: text('email').notNull().unique(),
  emailVerified: integer('email_verified', { mode: 'timestamp' }),
  image: text('image'),
  password: text('password'),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})

export const events = sqliteTable('events', {
  id: text('id').primaryKey(),
  title: text('title', { length: 100 }).notNull(),
  description: text('description', { length: 500 }),
  dateTime: integer('date_time', { mode: 'timestamp' }).notNull(),
  location: text('location').notNull(),
  status: text('status', { enum: ['DRAFT', 'PUBLISHED', 'CANCELED'] }).notNull(),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
}, (table) => ({
  titleDateTimeUserIdIdx: uniqueIndex('title_date_time_user_id_idx').on(table.title, table.dateTime, table.userId),
}))

export const reminders = sqliteTable('reminders', {
  id: text('id').primaryKey(),
  eventId: text('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  minutesBefore: integer('minutes_before').notNull(),
  isTriggered: integer('is_triggered', { mode: 'boolean' }).notNull().default(false),
  createdAt: integer('created_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
  updatedAt: integer('updated_at', { mode: 'timestamp' }).notNull().$defaultFn(() => new Date()),
})


// Relations
export const usersRelations = relations(users, ({ many }) => ({
  events: many(events),
  reminders: many(reminders),
}))

export const eventsRelations = relations(events, ({ one, many }) => ({
  user: one(users, {
    fields: [events.userId],
    references: [users.id],
  }),
  reminders: many(reminders),
}))

export const remindersRelations = relations(reminders, ({ one }) => ({
  event: one(events, {
    fields: [reminders.eventId],
    references: [events.id],
  }),
  user: one(users, {
    fields: [reminders.userId],
    references: [users.id],
  }),
}))





export type User = typeof users.$inferSelect
export type Event = typeof events.$inferSelect
export type Reminder = typeof reminders.$inferSelect
export type EventWithReminder = Event & {
  reminders: Reminder[]
  isOptimistic?:boolean
}
