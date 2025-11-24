'use client'

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Book } from '@prisma/client'
import { useAuth } from '@/context/AuthContext' // Assuming you have auth context

interface CartItem {
  id: string
  bookId: string  // Add bookId field
  book: Book
  quantity: number
  userId: string
}

interface CartQueryType {
  items: CartItem[]
  isLoading: boolean
  error: Error | null
  addItem: (book: Book, quantity?: number) => void
  removeItem: (bookId: string) => void
  updateQuantity: (bookId: string, quantity: number) => void
  clearCart: () => void
  getTotalPrice: () => number
  getTotalItems: () => number
  isAddingItem: boolean
  isRemovingItem: boolean
  isUpdatingQuantity: boolean
  isClearingCart: boolean
}

// API functions
const cartAPI = {
  fetchCart: async (): Promise<CartItem[]> => {
    const response = await fetch('/api/cart', { credentials: 'include' })
    if (!response.ok) {
      throw new Error('Failed to fetch cart')
    }
    return response.json()
  },

  addToCart: async ({ bookId, quantity }: { bookId: string; quantity: number }): Promise<CartItem> => {
    const response = await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId, quantity }),
      credentials: 'include',
    })
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to add item to cart')
    }
    return response.json()
  },

  removeFromCart: async (bookId: string): Promise<void> => {
    const response = await fetch(`/api/cart/${bookId}`, {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('Failed to remove item from cart')
    }
  },

  updateCartQuantity: async ({ bookId, quantity }: { bookId: string; quantity: number }): Promise<CartItem> => {
    const response = await fetch(`/api/cart/${bookId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity }),
      credentials: 'include',
    })
    if (!response.ok) {
      const errorData = await response.json()
      throw new Error(errorData.error || 'Failed to update item quantity')
    }
    return response.json()
  },

  clearCart: async (): Promise<void> => {
    const response = await fetch('/api/cart', {
      method: 'DELETE',
      credentials: 'include',
    })
    if (!response.ok) {
      throw new Error('Failed to clear cart')
    }
  },
}

export function useCartQuery(): CartQueryType {
  const queryClient = useQueryClient()
  const { isAuthenticated } = useAuth() // Get auth status

  // Fetch cart data
  const {
    data: items = [],
    isLoading,
    error
  } = useQuery<CartItem[]>({
    queryKey: ['cart'],
    queryFn: cartAPI.fetchCart,
    enabled: isAuthenticated, // Only fetch if authenticated
    staleTime: 1000 * 60 * 2, // 2 minutes
    retry: 1,
    refetchOnWindowFocus: false, // Prevent automatic refetching that could cause race conditions
  })

  // Add item mutation - no optimistic updates
  const addItemMutation = useMutation({
    mutationFn: cartAPI.addToCart,
    onSuccess: () => {
      console.log('Add item successful - refetching cart')
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
    onError: (err) => {
      console.error('Add item error:', err)
    },
  })

  // Remove item mutation - update cache directly
  const removeItemMutation = useMutation({
    mutationFn: (bookId: string) => {
      console.log('REMOVE MUTATION CALLED - bookId:', bookId)
      return cartAPI.removeFromCart(bookId)
    },
    onSuccess: (_, bookId) => {
      console.log('Remove item successful - updating cache directly')
      
      // Update cache directly instead of invalidating
      queryClient.setQueryData<CartItem[]>(['cart'], (oldCart = []) => {
        return oldCart.filter(item => item.bookId !== bookId)
      })
    },
    onError: (err) => {
      console.error('Remove error:', err)
      // On error, refetch to get correct state
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  // Update quantity mutation - update cache directly
  const updateQuantityMutation = useMutation({
    mutationFn: ({ bookId, quantity }: { bookId: string; quantity: number }) => {
      console.log('UPDATE MUTATION CALLED - bookId:', bookId, 'quantity:', quantity)
      return cartAPI.updateCartQuantity({ bookId, quantity })
    },
    onSuccess: (updatedItem, { bookId, quantity }) => {
      console.log('Update quantity successful - updating cache directly')
      
      // Update cache directly instead of invalidating
      queryClient.setQueryData<CartItem[]>(['cart'], (oldCart = []) => {
        if (quantity <= 0) {
          // Remove item if quantity is 0
          return oldCart.filter(item => item.bookId !== bookId)
        } else {
          // Update or add item
          const existingIndex = oldCart.findIndex(item => item.bookId === bookId)
          if (existingIndex >= 0) {
            const newCart = [...oldCart]
            newCart[existingIndex] = { ...newCart[existingIndex], quantity }
            return newCart
          }
          return oldCart
        }
      })
    },
    onError: (err) => {
      console.error('Update quantity error:', err)
      // On error, refetch to get correct state
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
  })

  // Clear cart mutation - no optimistic updates
  const clearCartMutation = useMutation({
    mutationFn: cartAPI.clearCart,
    onSuccess: () => {
      console.log('Clear cart successful - refetching cart')
      queryClient.invalidateQueries({ queryKey: ['cart'] })
    },
    onError: (err) => {
      console.error('Clear cart error:', err)
    },
  })

  // Utility functions
  const getTotalPrice = () => {
    return items.reduce((total, item) => total + (item.book.price * item.quantity), 0)
  }

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  return {
    items: isAuthenticated ? items : [], // Return empty if not authenticated
    isLoading: isAuthenticated ? isLoading : false,
    error: isAuthenticated ? error : null,
    addItem: isAuthenticated ? async (book: Book, quantity: number = 1) => {
      try {
        await addItemMutation.mutateAsync({ bookId: book.id, quantity })
      } catch (error: any) {
        throw error // Re-throw so components can handle it
      }
    } : () => {},
    removeItem: isAuthenticated ? (bookId: string) => removeItemMutation.mutate(bookId) : () => {},
    updateQuantity: isAuthenticated ? async (bookId: string, quantity: number) => {
      try {
        await updateQuantityMutation.mutateAsync({ bookId, quantity })
      } catch (error: any) {
        throw error // Re-throw so components can handle it
      }
    } : () => {},
    clearCart: isAuthenticated ? () => clearCartMutation.mutate() : () => {},
    getTotalPrice,
    getTotalItems,
    isAddingItem: isAuthenticated ? addItemMutation.isPending : false,
    isRemovingItem: isAuthenticated ? removeItemMutation.isPending : false,
    isUpdatingQuantity: isAuthenticated ? updateQuantityMutation.isPending : false,
    isClearingCart: isAuthenticated ? clearCartMutation.isPending : false,
  }
}