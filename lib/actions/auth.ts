'use server'

import bcrypt from 'bcryptjs'
import { db } from '@/lib/db/index'
import { users } from '@/lib/db/schema'

import { eq } from 'drizzle-orm'
import { signUpSchema } from '@/utils/validations'

export async function signUpAction(formData: FormData) {
  try {
    const validatedFields = signUpSchema.safeParse({
      name: formData.get('name'),
      email: formData.get('email'),
      password: formData.get('password'),
    })
    if (!validatedFields.success) {
      return {
        error: validatedFields.error.issues[0].message,
      }
    }

    const { name, email, password } = validatedFields.data

    // Check if user already exists
    const existingUser = await db.select().from(users).where(eq(users.email, email)).get()

    if (existingUser) {
      return {
        error: 'User with this email already exists',
      }
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12)

    // Create user
    await db.insert(users).values({
      id: crypto.randomUUID(),
      name,
      email,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    })
      return {
        success: 'User created successfully',
      }
  } catch (error) {
    console.error('Sign up error:', error)
    return {
      error: 'Something went wrong. Please try again.',
    }
  }
}

