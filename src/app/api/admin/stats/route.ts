import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'


export async function GET(request: NextRequest) {
  try {
    const totalUsers = await prisma.user.count()
    const totalOrders = await prisma.order.count()
    const totalBooks = await prisma.book.count()

    const totalRevenueResult = await prisma.order.aggregate({
      _sum: {
        total: true,
      },
      where: {
        status: 'DELIVERED',
      },
    })

    const totalRevenue = totalRevenueResult._sum.totalAmount || 0

    return NextResponse.json({
      totalUsers,
      totalOrders,
      totalBooks,
      totalRevenue,
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    )
  }
} 