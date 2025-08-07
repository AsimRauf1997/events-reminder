# Events App

A modern, full-stack event management application built with Next.js 15, featuring real-time reminders, authentication, and a responsive UI.

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone and install dependencies**
```bash
git clone <repository-url>
cd events-app
npm install
```

2. **Initialize shadcn/ui components**
```bash
npx shadcn@latest init
```
The project is already configured with shadcn/ui using the "new-york" style and Tailwind CSS.

3. **Database setup**
```bash
# Generate database migrations
npm run db:generate

# Run migrations
npm run db:migrate

# Seed the database with sample data
npm run db:seed

# Optional: Start Drizzle Studio for database management
npm run db:studio
```

4. **Environment variables**
Create a `.env.local` file:
```env
NEXTAUTH_SECRET=your-secret-key-here
DATABASE_FILE=sqlite.db
```

5. **Start development server**
```bash
npm run dev
```

The application will be available at `http://localhost:3000`

## 🏗️ Architecture Decisions

### Technology Stack
- **Next.js 15**: Chosen for its App Router, Server Components, and excellent developer experience
- **TypeScript**: For type safety and better developer experience
- **Drizzle ORM**: Lightweight, type-safe database ORM with excellent TypeScript support
- **SQLite**: Simple, file-based database perfect for development and small to medium applications
- **NextAuth.js**: Robust authentication solution with built-in session management
- **Tailwind CSS + shadcn/ui**: Modern, utility-first CSS framework with pre-built components
- **Radix UI**: Accessible, unstyled UI primitives for building custom components

### Database Design
The application uses a normalized schema with three main tables:
- **users**: User authentication and profile data
- **events**: Event details with status tracking (DRAFT, PUBLISHED, CANCELED)
- **reminders**: Reminder configurations linked to events

Key design decisions:
- Unique constraint on `(title, dateTime, userId)` prevents duplicate events
- Cascade deletes ensure data consistency
- Timestamp fields for audit trails

### Authentication Strategy
- **Credentials Provider**: Email/password authentication with bcrypt hashing
- **JWT Sessions**: 30-minute session timeout with 5-minute update age
- **Middleware Protection**: Route-level authentication using NextAuth middleware
- **Session Guards**: Component-level session validation

## ⚖️ Trade-off Analysis

### Server Actions vs API Routes
**Chosen: Server Actions**

**Pros:**
- Better TypeScript integration with form data
- Reduced boilerplate code
- Automatic error handling and revalidation
- Better performance (no additional API layer)

**Cons:**
- Less flexible for external integrations
- Harder to test in isolation
- Limited to Next.js ecosystem

**Alternative Considered:** API Routes would be better for external integrations or if we needed to support multiple frontend applications.

### Database Choice: SQLite vs PostgreSQL
**Chosen: SQLite**

**Pros:**
- Zero configuration setup
- File-based, perfect for development
- Excellent performance for small to medium datasets
- Built-in support in Drizzle ORM

**Cons:**
- Limited concurrent write operations
- Not suitable for distributed deployments
- No built-in replication

**Migration Path:** Can easily migrate to PostgreSQL by updating Drizzle config and connection string.

### State Management
**Chosen: React Server Components + Server Actions**

**Pros:**
- Reduced client-side JavaScript
- Better SEO and initial page load
- Automatic data synchronization
- Built-in caching with Next.js

**Cons:**
- Less interactive UI patterns
- Requires page refreshes for data updates

## �� Custom Constraints & Solutions

### Reminder Logic Implementation
The reminder system uses a polling-based approach with the following constraints:

```typescript
// Reminder validation logic
const reminderTime = new Date(eventDate.getTime() - (minutesBefore * 60 * 1000))
if (reminderTime <= new Date()) {
  // Skip creating past reminders
  return
}
```

**Key Features:**
- Automatic cleanup of invalid reminders
- Logging for debugging and monitoring
- Background job simulation for development

### Session Timeout Handling
```typescript
// 30-minute session timeout with 5-minute update age
session: {
  strategy: 'jwt',
  maxAge: 30 * 60, // 30 minutes
  updateAge: 5 * 60 // 5 minutes
}
```

**Implementation:**
- Automatic session refresh on activity
- Middleware redirects for expired sessions
- Graceful degradation to sign-in page

### Form Validation & Error Handling
- **Zod Schema Validation**: Type-safe form validation
- **Duplicate Event Prevention**: Unique constraint enforcement
- **Optimistic Updates**: Immediate UI feedback with rollback on errors

## 📈 Scalability Considerations

### Current Limitations
- **Single-instance deployment**: SQLite doesn't support multiple instances
- **Polling-based reminders**: Inefficient for large-scale deployments
- **No caching layer**: Database queries on every request

### Scalability Improvements

#### 1. Database Migration
```typescript
// Future PostgreSQL configuration
export default {
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
}
```

#### 2. Distributed Reminders
Replace polling with a proper job queue:

```typescript
// Using Bull/BullMQ for Redis-based job queues
import Queue from 'bull'

const reminderQueue = new Queue('reminders', {
  redis: process.env.REDIS_URL
})

// Schedule reminders as jobs
await reminderQueue.add('send-reminder', {
  eventId,
  userId,
  reminderTime
}, {
  delay: reminderTime.getTime() - Date.now()
})
```

#### 3. Caching Strategy
```typescript
// Redis caching for frequently accessed data
import { redis } from '@/lib/redis'

export async function getEventsWithCache(params) {
  const cacheKey = `events:${JSON.stringify(params)}`
  const cached = await redis.get(cacheKey)
  
  if (cached) {
    return JSON.parse(cached)
  }
  
  const events = await getEvents(params)
  await redis.setex(cacheKey, 300, JSON.stringify(events)) // 5 min cache
  
  return events
}
```

#### 4. CDN & Static Assets
- Implement Next.js Image optimization
- Use CDN for static assets
- Enable compression and caching headers

## 🌍 Multi-Region Deployment Strategy

### Database Replication
```typescript
// Primary-Secondary setup with read replicas
const dbConfig = {
  primary: process.env.DATABASE_URL,
  replicas: [
    process.env.DATABASE_REPLICA_1,
    process.env.DATABASE_REPLICA_2
  ]
}
```

### Edge Functions
```typescript
// Vercel Edge Functions for global deployment
export const config = {
  runtime: 'edge',
  regions: ['iad1', 'sfo1', 'hnd1']
}
```

### Session Management
- Use Redis for distributed session storage
- Implement sticky sessions for consistency
- Consider JWT with short expiration for stateless auth

## 🔄 Recurring Events Implementation

### Database Schema Extension
```sql
-- Add recurring event support
ALTER TABLE events ADD COLUMN recurrence_rule TEXT;
ALTER TABLE events ADD COLUMN parent_event_id TEXT REFERENCES events(id);
ALTER TABLE events ADD COLUMN is_recurring BOOLEAN DEFAULT FALSE;
```

### Recurrence Logic
```typescript
// RRULE implementation for recurring events
import { RRule } from 'rrule'

export function generateRecurringEvents(event: Event, rrule: string) {
  const rule = RRule.fromString(rrule)
  const dates = rule.between(startDate, endDate)
  
  return dates.map(date => ({
    ...event,
    id: crypto.randomUUID(),
    dateTime: date,
    parentEventId: event.id
  }))
}
```

### Reminder Handling
- Create reminders for each recurring instance
- Batch reminder creation for performance
- Implement reminder inheritance from parent events

## 👥 Shared Event Ownership

### Database Schema
```sql
-- Event sharing table
CREATE TABLE event_shares (
  id TEXT PRIMARY KEY,
  event_id TEXT REFERENCES events(id) ON DELETE CASCADE,
  owner_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  shared_with_id TEXT REFERENCES users(id) ON DELETE CASCADE,
  permission_level TEXT CHECK (permission_level IN ('read', 'write', 'admin')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Permission System
```typescript
enum PermissionLevel {
  READ = 'read',
  WRITE = 'write', 
  ADMIN = 'admin'
}

export async function checkEventPermission(
  eventId: string, 
  userId: string, 
  requiredPermission: PermissionLevel
): Promise<boolean> {
  // Check ownership
  const event = await db.query.events.findFirst({
    where: eq(events.id, eventId)
  })
  
  if (event?.userId === userId) return true
  
  // Check shared permissions
  const share = await db.query.eventShares.findFirst({
    where: and(
      eq(eventShares.eventId, eventId),
      eq(eventShares.sharedWithId, userId)
    )
  })
  
  return share && hasPermission(share.permissionLevel, requiredPermission)
}
```

### UI Implementation
- Share dialog with user search
- Permission level selection
- Shared events view with owner indicators
- Bulk operations for shared events

## �� Testing Strategy

### Current Test Coverage
```bash
# Run all tests
npm run test:all

# Run specific test suites
npm run test:actions    # Server actions tests
npm run test:components # Component tests
```

### Test Types
- **Unit Tests**: Server actions and utility functions
- **Component Tests**: React component behavior
- **Integration Tests**: Database operations and auth flows

### Testing Tools
- **Vitest**: Fast unit testing framework
- **React Testing Library**: Component testing utilities
- **jsdom**: DOM simulation for browser APIs

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
```env
# Production environment
NEXTAUTH_SECRET=your-production-secret
NEXTAUTH_URL=https://your-domain.com
DATABASE_URL=your-production-database-url
```

### Monitoring & Logging
- Implement structured logging with Winston
- Add performance monitoring with Next.js Analytics
- Set up error tracking with Sentry

## 📝 Development Workflow

### Code Quality
- ESLint configuration for code standards
- Pre-commit hooks for linting and testing
- TypeScript strict mode enabled

### Database Migrations
```bash
# Create new migration
npm run db:generate

# Apply migrations
npm run db:migrate

# Reset database (development only)
npm run db:reset
```

### Development Tools
- **Drizzle Studio**: Database management UI
- **Next.js DevTools**: Development debugging
- **Vitest UI**: Interactive test runner

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes with tests
4. Run the test suite
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.