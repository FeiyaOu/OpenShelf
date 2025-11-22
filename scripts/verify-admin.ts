// Optional: Create a verify script - scripts/verify-admin.ts
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function verifyAdmin() {
  const admin = await prisma.user.findUnique({
    where: { email: process.env.ADMIN_EMAIL! }
  })
  
  if (admin) {
    console.log('✅ Admin found:', {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role
    })
  } else {
    console.log('❌ Admin not found')
  }
  
  await prisma.$disconnect()
}

verifyAdmin()