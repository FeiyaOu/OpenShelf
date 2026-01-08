'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/Button'
import { useCartQuery } from '@/hooks/useCart'
import { useAuthModal } from '@/hooks/useAuthModal'
import { AuthModal } from '@/components/auth/AuthModal'
import { ShoppingCart, User, LogOut } from 'lucide-react'

export function Navbar() {
  const pathname = usePathname()
  const { user, isAuthenticated, isAdmin, logout } = useAuth()
  const { getTotalItems } = useCartQuery()
  const { isOpen, action, bookTitle, openModal, closeModal } = useAuthModal()

  const navLinkBaseClassName = 'font-medium transition-colors'
  const navLinkInactiveClassName = 'text-gray-700 hover:text-primary'
  const navLinkActiveClassName = 'text-primary'

  const getNavLinkClassName = (href: string) => {
    const isActive =
      href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)

    if (isActive) {
      return `${navLinkBaseClassName} ${navLinkActiveClassName}`
    }

    return `${navLinkBaseClassName} ${navLinkInactiveClassName}`
  }

  const handleCartClick = (e: React.MouseEvent) => {
    if (!isAuthenticated) {
      e.preventDefault()
      openModal('cart')
    }
  }

  const handleLogout = async () => {
    await logout()
  }

  const totalItems = isAuthenticated ? getTotalItems() : 0

  return (
    <>
      <nav className="bg-white shadow-lg border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link href="/" className="flex items-center">
              <span className="text-xl font-bold text-gray-900">OpenShelf</span>
            </Link>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center space-x-8">
              <Link href="/" className={getNavLinkClassName('/')}> 
                Home
              </Link>
              <Link href="/books" className={getNavLinkClassName('/books')}>
                Books
              </Link>
              {isAuthenticated && (
                <Link href="/orders" className={getNavLinkClassName('/orders')}>
                  Orders
                </Link>
              )}
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center space-x-4">
              {/* Cart */}
              {isAuthenticated ? (
                <Link href="/cart" className="relative p-2 text-gray-700 hover:text-gray-900">
                  <ShoppingCart size={24} />
                  {totalItems > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                      {totalItems}
                    </span>
                  )}
                </Link>
              ) : (
                <button 
                  onClick={handleCartClick}
                  className="relative p-2 text-gray-700 hover:text-gray-900"
                >
                  <ShoppingCart size={24} />
                </button>
              )}

              {/* User Actions */}
              {isAuthenticated ? (
                <div className="flex items-center space-x-2">
                  {isAdmin && (
                    <Link href="/admin">
                      <Button variant="outline" size="sm">Admin</Button>
                    </Link>
                  )}
                  <Link href="/account" className="p-2 text-gray-700 hover:text-gray-900">
                    <User size={24} />
                  </Link>
                  <Button
                    variant="ghost"
                    onClick={handleLogout}
                    className="p-2 text-gray-700 hover:text-gray-900"
                  >
                    <LogOut size={20} />
                  </Button>
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <Link href="/login">
                    <Button variant="ghost">Log In</Button>
                  </Link>
                  <Link href="/register">
                    <Button>Sign Up</Button>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Auth Modal */}
      <AuthModal
        isOpen={isOpen}
        onClose={closeModal}
        action={action}
        bookTitle={bookTitle}
      />
    </>
  )
}

