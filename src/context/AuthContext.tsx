'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'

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
  logout: () => void
  isLoading: boolean
  isAuthenticated: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  // Load user from localStorage on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    if (savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (error) {
        console.error('Error loading user from localStorage:', error)
      }
    }
    setIsLoading(false)
  }, [])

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

  const logout = () => {
    setUser(null)
    localStorage.removeItem('user')
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        register,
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

