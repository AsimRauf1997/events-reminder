# Database Seeding Scripts

This folder contains scripts for seeding the database with test data.

## Scripts

### `index.ts` - Full Database Seed
Populates the database with comprehensive test data including:
- 3 test users with different profiles
- 5 sample events with various statuses and dates
- Multiple reminders for each event

**Usage:**
```bash
npm run db:seed
```

### `dev.ts` - Development Seed
Creates minimal test data for development:
- 1 development user
- 2 sample events
- 2 sample reminders

**Usage:**
```bash
npm run db:seed:dev
```

### `clear.ts` - Clear Database
Removes all data from the database tables.

**Usage:**
```bash
npm run db:clear
```

## Available Commands

| Command | Description |
|---------|-------------|
| `npm run db:seed` | Seed database with full test data |
| `npm run db:seed:dev` | Seed database with minimal dev data |
| `npm run db:clear` | Clear all data from database |
| `npm run db:reset` | Clear and reseed database |

## Test Credentials

### Full Seed
- **john@example.com** / password123
- **jane@example.com** / password123  
- **bob@example.com** / password123

### Development Seed
- **dev@example.com** / dev123

## Data Structure

The seeding scripts create realistic test data with:
- Users with profile images and proper authentication
- Events with various statuses (DRAFT, PUBLISHED, CANCELED)
- Events scheduled at different times (tomorrow, next week, etc.)
- Multiple reminders per event with different timing
- Proper foreign key relationships maintained

## Customization

You can modify the seeding scripts to:
- Add more test users
- Create different types of events
- Adjust reminder timing
- Add more realistic data based on your use case

## Notes

- All passwords are hashed using bcryptjs
- UUIDs are generated for all primary keys
- Timestamps are set to realistic future dates
- Foreign key relationships are properly maintained 