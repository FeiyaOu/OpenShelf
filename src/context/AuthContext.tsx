'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'

interface User {
  id: string
  email: string
  name: string | null
  role: 'USER' | 'ADMIN'
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  register: (email: string, password: string, name: string) => Promise<void>
  refreshMe: () => Promise<void>
  updateProfile: (updates: {
    name?: string
    email?: string
    currentPassword?: string
    newPassword?: string
  }) => Promise<void>
  logout: () => Promise<void>
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const router = useRouter()
  const queryClient = useQueryClient()

  const refreshMe = async () => {
    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
      })

      if (response.status === 401) {
        setUser(null)
        localStorage.removeItem('user')
        return
      }

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(data?.error || 'Failed to refresh session')
      }

      const nextUser = data?.user
      if (nextUser && typeof nextUser === 'object') {
        setUser(nextUser)
        localStorage.setItem('user', JSON.stringify(nextUser))
      }
    } catch (error) {
      console.error('refreshMe error:', error)
    }
  }

  // Load a cached user quickly, then sync from server to reduce reliance on localStorage.
  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (error) {
        console.error('Error loading user from localStorage:', error)
      }
    }

    ;(async () => {
      await refreshMe()
      setIsLoading(false)
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const updateProfile: AuthContextType['updateProfile'] = async (updates) => {
    const response = await fetch('/api/users/me', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    })

    const data = await response.json().catch(() => null)
    if (!response.ok) {
      throw new Error(data?.error || 'Failed to update profile')
    }

    const nextUser = data?.user
    if (nextUser && typeof nextUser === 'object') {
      setUser(nextUser)
      localStorage.setItem('user', JSON.stringify(nextUser))
    }
  }

  const login = async (email: string, password: string) => {
    // TODO: Replace with actual API call
    // const response = await fetch('/api/auth/login', { ... })

    /////////
    // For now, using mock authentication
    // const mockUser: User = {
    //   id: '1',
    //   email,
    //   name: 'Test User',
    //   role: email.includes('admin') ? 'ADMIN' : 'USER',
    // }
    /////////
    const response=await fetch("/api/auth/login",{
      method:"POST",
      headers:{"content-type":"application/json"},
      credentials: 'include',
      body:JSON.stringify({email,password})
    })

    const data=await response.json();
    if(!response.ok) throw new Error(data.error || 'Login failed');
    
    console.log("Logged in user:",data.user);

    setUser(data.user)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  const register = async (email: string, password: string, name: string) => {
    // TODO: Replace with actual API call
     const response = await fetch('/api/auth/register', { 
      method:"POST",
      headers:{"Content-Type":"application/json"},
      credentials: 'include',
      body:JSON.stringify({email,password,name})

      })

      const data=await response.json();//check data structure from API routes
      if(!response.ok) throw new Error(data.error || 'Registration failed');

    // const mockUser: User = {
    //   id: '1',
    //   email,
    //   name,
    //   role: 'USER',
    // }
    console.log("Registered user:",data.user);
    setUser(data.user)
    localStorage.setItem('user', JSON.stringify(data.user))
  }

  const logout = async () => {
    try {
      // 1. Call logout API to clear server-side session
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })

      // 2. Clear client-side user state
      setUser(null)

      // 3. Clear all React Query cache (including cart)
      queryClient.clear()

      // 4. Clear any localStorage data
      localStorage.removeItem('user')
      localStorage.removeItem('cart_guest')
      // Clear any other cart-related storage
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('cart_')) {
          localStorage.removeItem(key)
        }
      })

      // 5. Redirect to home page
      router.push('/')
      
    } catch (error) {
      console.error('Logout error:', error)
      // Even if API call fails, clear client state
      setUser(null)
      queryClient.clear()
      localStorage.removeItem('user')
      router.push('/')
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
        refreshMe,
        updateProfile,
        logout,
        isLoading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

