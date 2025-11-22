import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function seedAdmin() {
  try {
    console.log('🌱 Seeding admin user...')

    // Check if admin already exists
    const existingAdmin = await prisma.user.findUnique({
      where: { email: process.env.ADMIN_EMAIL! }
    })

    if (existingAdmin) {
      console.log('✅ Admin user already exists:', existingAdmin.email)
      console.log('🔑 Role:', existingAdmin.role)
      return
    }

    // Hash the admin password
    console.log('🔐 Hashing password...')
    const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD!, 12)
    
    // Create admin user
    console.log('👤 Creating admin user...')
    const admin = await prisma.user.create({
      data: {
        email: process.env.ADMIN_EMAIL!,
        password: hashedPassword,
        name: 'Admin User',
        role: 'ADMIN'
      }
    })

    console.log('✅ Admin user created successfully!')
    console.log('📧 Email:', admin.email)
    console.log('👤 Name:', admin.name)
    console.log('🔑 Role:', admin.role)
    console.log('🆔 ID:', admin.id)
    console.log('📅 Created:', admin.createdAt)
    
  } catch (error) {
    console.error('❌ Error creating admin user:', error)
    process.exit(1)
  } finally {
    await prisma.$disconnect()
  }
}

// Run the seed function
seedAdmin()