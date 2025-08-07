'use server'

import { checkAndTriggerReminders } from './actions/events'

// This would typically be run as a cron job or background task
export async function startReminderScheduler() {
  // Check reminders every minute
  setInterval(async () => {
    await checkAndTriggerReminders()
  }, 60000) // 60 seconds
}

// For development, you can call this manually
export async function triggerReminderCheck() {
  await checkAndTriggerReminders()
  return { success: true, message: 'Reminder check completed' }
}
