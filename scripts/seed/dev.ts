
import { db } from '@/lib/db/index'
import { users, events, reminders } from '../../lib/db/schema'
import { hash } from 'bcryptjs'
import { randomUUID } from 'crypto'

async function seedDev() {
  console.log('🌱 Starting development database seeding...')

  try {
    // Create a single test user for development
    console.log('👤 Creating development user...')
    const hashedPassword = await hash('dev123', 12)
    
    const devUser = await db.insert(users).values({
      id: randomUUID(),
      name: 'Dev User',
      email: 'dev@example.com',
      password: hashedPassword,
      image: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face',
    }).returning()

    console.log(`✅ Created development user: ${devUser[0].email}`)

    // Create a few sample events
    console.log('📅 Creating sample events...')
    const sampleEvents = await db.insert(events).values([
      {
        id: randomUUID(),
        title: 'Sample Event 1',
        description: 'This is a sample event for development testing.',
        dateTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
        location: 'Sample Location',
        status: 'PUBLISHED',
        userId: devUser[0].id,
      },
      {
        id: randomUUID(),
        title: 'Sample Event 2',
        description: 'Another sample event for testing purposes.',
        dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // Next week
        location: 'Another Location',
        status: 'DRAFT',
        userId: devUser[0].id,
      },
    ]).returning()

    console.log(`✅ Created ${sampleEvents.length} sample events`)

    // Create sample reminders
    console.log('⏰ Creating sample reminders...')
    const sampleReminders = await db.insert(reminders).values([
      {
        id: randomUUID(),
        eventId: sampleEvents[0].id,
        userId: devUser[0].id,
        minutesBefore: 30,
        isTriggered: false,
      },
      {
        id: randomUUID(),
        eventId: sampleEvents[1].id,
        userId: devUser[0].id,
        minutesBefore: 60,
        isTriggered: false,
      },
    ]).returning()

    console.log(`✅ Created ${sampleReminders.length} sample reminders`)

    console.log('🎉 Development seeding completed!')
    console.log('\n🔑 Development credentials:')
    console.log('   Email: dev@example.com')
    console.log('   Password: dev123')

  } catch (error) {
    console.error('❌ Error seeding development database:', error)
    process.exit(1)
  }
}

seedDev()