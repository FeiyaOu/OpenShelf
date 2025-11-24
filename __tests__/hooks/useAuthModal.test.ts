/**
 * @jest-environment jsdom
 */

import { renderHook, act } from '@testing-library/react'
import { useAuthModal, AuthModalAction } from '@/hooks/useAuthModal'

describe('useAuthModal Hook', () => {
  describe('Initial State', () => {
    test('should have correct initial state', () => {
      const { result } = renderHook(() => useAuthModal())

      expect(result.current.isOpen).toBe(false)
      expect(result.current.action).toBe('cart')
      expect(result.current.bookTitle).toBeUndefined()
    })

    test('should provide all required functions', () => {
      const { result } = renderHook(() => useAuthModal())

      expect(typeof result.current.openModal).toBe('function')
      expect(typeof result.current.closeModal).toBe('function')
    })
  })

  describe('openModal Function', () => {
    test('should open modal with cart action', () => {
      const { result } = renderHook(() => useAuthModal())

      act(() => {
        result.current.openModal('cart')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('cart')
      expect(result.current.bookTitle).toBeUndefined()
    })

    test('should open modal with add-to-cart action', () => {
      const { result } = renderHook(() => useAuthModal())

      act(() => {
        result.current.openModal('add-to-cart')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBeUndefined()
    })

    test('should open modal with add-to-cart action and book title', () => {
      const { result } = renderHook(() => useAuthModal())
      const bookTitle = 'The Great Gatsby'

      act(() => {
        result.current.openModal('add-to-cart', bookTitle)
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBe(bookTitle)
    })

    test('should update action when opening modal multiple times', () => {
      const { result } = renderHook(() => useAuthModal())

      // First open with cart action
      act(() => {
        result.current.openModal('cart')
      })

      expect(result.current.action).toBe('cart')

      // Then open with add-to-cart action
      act(() => {
        result.current.openModal('add-to-cart', 'Test Book')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBe('Test Book')
    })
  })

  describe('closeModal Function', () => {
    test('should close modal and reset state', () => {
      const { result } = renderHook(() => useAuthModal())

      // First open the modal
      act(() => {
        result.current.openModal('add-to-cart', 'Test Book')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.bookTitle).toBe('Test Book')

      // Then close it
      act(() => {
        result.current.closeModal()
      })

      expect(result.current.isOpen).toBe(false)
      expect(result.current.bookTitle).toBeUndefined()
      // Action should remain the same
      expect(result.current.action).toBe('add-to-cart')
    })

    test('should handle closing modal when already closed', () => {
      const { result } = renderHook(() => useAuthModal())

      // Modal is already closed initially
      expect(result.current.isOpen).toBe(false)

      // Try to close it again
      act(() => {
        result.current.closeModal()
      })

      expect(result.current.isOpen).toBe(false)
      expect(result.current.bookTitle).toBeUndefined()
    })
  })

  describe('State Transitions', () => {
    test('should handle complete open/close cycle', () => {
      const { result } = renderHook(() => useAuthModal())

      // Initial state
      expect(result.current.isOpen).toBe(false)
      expect(result.current.action).toBe('cart')
      expect(result.current.bookTitle).toBeUndefined()

      // Open modal
      act(() => {
        result.current.openModal('add-to-cart', 'Book Title')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBe('Book Title')

      // Close modal
      act(() => {
        result.current.closeModal()
      })

      expect(result.current.isOpen).toBe(false)
      expect(result.current.action).toBe('add-to-cart') // Action persists
      expect(result.current.bookTitle).toBeUndefined() // BookTitle is cleared
    })

    test('should handle multiple open/close cycles', () => {
      const { result } = renderHook(() => useAuthModal())

      // First cycle
      act(() => {
        result.current.openModal('cart')
      })
      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('cart')

      act(() => {
        result.current.closeModal()
      })
      expect(result.current.isOpen).toBe(false)

      // Second cycle with different action
      act(() => {
        result.current.openModal('add-to-cart', 'Another Book')
      })
      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBe('Another Book')

      act(() => {
        result.current.closeModal()
      })
      expect(result.current.isOpen).toBe(false)
      expect(result.current.bookTitle).toBeUndefined()
    })
  })

  describe('Edge Cases', () => {
    test('should handle empty string as book title', () => {
      const { result } = renderHook(() => useAuthModal())

      act(() => {
        result.current.openModal('add-to-cart', '')
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBe('')
    })

    test('should handle undefined as book title explicitly', () => {
      const { result } = renderHook(() => useAuthModal())

      act(() => {
        result.current.openModal('add-to-cart', undefined)
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.action).toBe('add-to-cart')
      expect(result.current.bookTitle).toBeUndefined()
    })

    test('should handle very long book titles', () => {
      const { result } = renderHook(() => useAuthModal())
      const longTitle = 'A'.repeat(1000)

      act(() => {
        result.current.openModal('add-to-cart', longTitle)
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.bookTitle).toBe(longTitle)
    })

    test('should handle special characters in book titles', () => {
      const { result } = renderHook(() => useAuthModal())
      const specialTitle = 'Book & Title: "The Sequel" (2023) - édition française'

      act(() => {
        result.current.openModal('add-to-cart', specialTitle)
      })

      expect(result.current.isOpen).toBe(true)
      expect(result.current.bookTitle).toBe(specialTitle)
    })
  })

  describe('Type Safety', () => {
    test('should accept valid AuthModalAction types', () => {
      const { result } = renderHook(() => useAuthModal())

      // These should not cause TypeScript errors
      act(() => {
        result.current.openModal('cart')
      })

      act(() => {
        result.current.openModal('add-to-cart')
      })

      expect(result.current.isOpen).toBe(true)
    })

    test('should maintain consistent return types', () => {
      const { result } = renderHook(() => useAuthModal())

      // Verify return types
      expect(typeof result.current.isOpen).toBe('boolean')
      expect(typeof result.current.action).toBe('string')
      expect(['string', 'undefined']).toContain(typeof result.current.bookTitle)
      expect(typeof result.current.openModal).toBe('function')
      expect(typeof result.current.closeModal).toBe('function')
    })
  })

  describe('Performance', () => {
    test('should not recreate functions on re-renders', () => {
      const { result, rerender } = renderHook(() => useAuthModal())

      const firstOpenModal = result.current.openModal
      const firstCloseModal = result.current.closeModal

      // Force re-render
      rerender()

      expect(result.current.openModal).toBe(firstOpenModal)
      expect(result.current.closeModal).toBe(firstCloseModal)
    })

    test('should handle rapid state changes', () => {
      const { result } = renderHook(() => useAuthModal())

      // Rapid open/close cycles
      act(() => {
        result.current.openModal('cart')
        result.current.closeModal()
        result.current.openModal('add-to-cart', 'Book 1')
        result.current.openModal('cart')
        result.current.closeModal()
      })

      expect(result.current.isOpen).toBe(false)
      expect(result.current.action).toBe('cart')
      expect(result.current.bookTitle).toBeUndefined()
    })
  })
})