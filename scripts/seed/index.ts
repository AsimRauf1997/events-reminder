
import { db } from '@/lib/db/index'
import { users, events, reminders } from '../../lib/db/schema'
import { hash } from 'bcryptjs'
import { randomUUID } from 'crypto'

async function seed() {
  console.log('🌱 Starting database seeding...')

  try {
    // Clear existing data
    console.log('��️ Clearing existing data...')
    await db.delete(reminders)
    await db.delete(events)
    await db.delete(users)

    // Create test users
    console.log('👥 Creating test users...')
    const hashedPassword = await hash('password123', 12)
    
    const testUsers = await db.insert(users).values([
      {
        id: randomUUID(),
        name: 'John Doe',
        email: 'john@example.com',
        password: hashedPassword,
        image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
      },
      {
        id: randomUUID(),
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: hashedPassword,
        image: 'https://images.unsplash.com/photo-1494790108755-2616b612b786?w=150&h=150&fit=crop&crop=face',
      },
      {
        id: randomUUID(),
        name: 'Bob Johnson',
        email: 'bob@example.com',
        password: hashedPassword,
        image: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face',
      },
    ]).returning()

    console.log(`✅ Created ${testUsers.length} users`)

    // Create test events
    console.log('📅 Creating test events...')
    const testEvents = await db.insert(events).values([
      {
        id: randomUUID(),
        title: 'Team Meeting',
        description: 'Weekly team sync to discuss project progress and upcoming tasks.',
        dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
        location: 'Conference Room A',
        status: 'PUBLISHED',
        userId: testUsers[0].id,
      },
      {
        id: randomUUID(),
        title: 'Product Launch',
        description: 'Launch of our new product features and marketing campaign.',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
        location: 'Main Auditorium',
        status: 'PUBLISHED',
        userId: testUsers[0].id,
      },
      {
        id: randomUUID(),
        title: 'Client Presentation',
        description: 'Present quarterly results to key clients.',
        dateTime: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000), // 3 days from now
        location: 'Client Office',
        status: 'DRAFT',
        userId: testUsers[1].id,
      },
      {
        id: randomUUID(),
        title: 'Hackathon',
        description: '24-hour coding challenge for the development team.',
        dateTime: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 2 weeks from now
        location: 'Office',
        status: 'PUBLISHED',
        userId: testUsers[2].id,
      },
      {
        id: randomUUID(),
        title: 'Board Meeting',
        description: 'Quarterly board meeting to review company performance.',
        dateTime: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 1 month from now
        location: 'Board Room',
        status: 'PUBLISHED',
        userId: testUsers[0].id,
      },
    ]).returning()

    console.log(`✅ Created ${testEvents.length} events`)

    // Create test reminders
    console.log('⏰ Creating test reminders...')
    const testReminders = await db.insert(reminders).values([
      {
        id: randomUUID(),
        eventId: testEvents[0].id,
        userId: testUsers[0].id,
        minutesBefore: 15,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[0].id,
        userId: testUsers[0].id,
        minutesBefore: 60,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[1].id,
        userId: testUsers[0].id,
        minutesBefore: 30,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[1].id,
        userId: testUsers[0].id,
        minutesBefore: 1440, // 24 hours
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[2].id,
        userId: testUsers[1].id,
        minutesBefore: 60,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[3].id,
        userId: testUsers[2].id,
        minutesBefore: 120,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: testEvents[4].id,
        userId: testUsers[0].id,
        minutesBefore: 1440, // 24 hours
        isTriggered: false,
      },
    ]).returning()

    console.log(`✅ Created ${testReminders.length} reminders`)

    console.log('🎉 Database seeding completed successfully!')
    console.log('\n📊 Summary:')
    console.log(`   Users: ${testUsers.length}`)
    console.log(`   Events: ${testEvents.length}`)
    console.log(`   Reminders: ${testReminders.length}`)
    console.log('\n🔑 Test credentials:')
    console.log('   Email: john@example.com, jane@example.com, bob@example.com')
    console.log('   Password: password123')

  } catch (error) {
    console.error('❌ Error seeding database:', error)
    process.exit(1)
  }
}

seed() 