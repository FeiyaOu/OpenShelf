'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/Button'

interface AuthModalProps {
  isOpen: boolean
  onClose: () => void
  action: 'cart' | 'add-to-cart'
  bookTitle?: string
}

export function AuthModal({ isOpen, onClose, action, bookTitle }: AuthModalProps) {
  if (!isOpen) return null

  const getModalContent = () => {
    switch (action) {
      case 'cart':
        return {
          title: 'Login Required',
          message: 'You need to be logged in to view your cart.',
          icon: '🛒'
        }
      case 'add-to-cart':
        return {
          title: 'Login to Add Items',
          message: bookTitle 
            ? `Please log in to add "${bookTitle}" to your cart.`
            : 'Please log in to add items to your cart.',
          icon: '📚'
        }
      default:
        return {
          title: 'Login Required',
          message: 'Please log in to continue.',
          icon: '🔐'
        }
    }
  }

  const { title, message, icon } = getModalContent()

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative transform overflow-hidden rounded-lg bg-white px-6 py-6 shadow-xl transition-all w-full max-w-md">
          {/* Close Button */}
          <button
            type="button"
            className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 transition-colors"
            onClick={onClose}
          >
            <X size={20} />
          </button>

          {/* Content */}
          <div className="text-center">
            {/* Icon */}
            <div className="text-4xl mb-4">{icon}</div>
            
            {/* Title */}
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {title}
            </h3>
            
            {/* Message */}
            <p className="text-gray-600 mb-6">
              {message}
            </p>
            
            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/login" className="flex-1" onClick={onClose}>
                <Button className="w-full bg-primary hover:bg-primary/90 text-white">
                  Log In
                </Button>
              </Link>
              
              <Link href="/register" className="flex-1" onClick={onClose}>
                <Button 
                  variant="outline" 
                  className="w-full border-gray-300 text-gray-700 hover:bg-gray-50"
                >
                  Sign Up
                </Button>
              </Link>
            </div>
            
            {/* Additional Info */}
            <p className="text-xs text-gray-500 mt-4">
              Don&apos;t have an account? Sign up to start building your library!
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}