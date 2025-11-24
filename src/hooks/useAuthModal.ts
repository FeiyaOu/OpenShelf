import { useState } from 'react'

export type AuthModalAction = 'cart' | 'add-to-cart'

export function useAuthModal() {
  const [isOpen, setIsOpen] = useState(false)
  const [action, setAction] = useState<AuthModalAction>('cart')
  const [bookTitle, setBookTitle] = useState<string>()

  const openModal = (modalAction: AuthModalAction, title?: string) => {
    setAction(modalAction)
    setBookTitle(title)
    setIsOpen(true)
  }

  const closeModal = () => {
    setIsOpen(false)
    setBookTitle(undefined)
  }

  return {
    isOpen,
    action,
    bookTitle,
    openModal,
    closeModal
  }
}