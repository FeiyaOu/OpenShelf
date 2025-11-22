import { Book, BookCondition, User, UserRole, CartItem, Order, OrderStatus } from '@prisma/client'

export type { Book, BookCondition, User, UserRole, CartItem, Order, OrderStatus }

export interface BookWithDetails extends Book {
  cartItems?: CartItem[]
  orderItems?: any[]
}

export interface CartItemWithBook extends CartItem {
  book: Book
}

export interface OrderWithItems extends Order {
  items: Array<{
    id: string
    bookId: string
    quantity: number
    price: number
    book: Book
  }>
}

