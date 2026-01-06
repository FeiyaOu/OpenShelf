import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { CartProvider } from '@/context/CartContext'
import { AuthProvider } from '@/context/AuthContext'
import QueryProvider from '@/providers/queryProvider'
import { Suspense } from 'react'
import { ChatWidget } from '@/components/chat/ChatWidget'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'BookStore - Second Hand Books',
  description: 'Find your next great read at our online second-hand bookstore',
  icons: {
    icon: '/images/favicon.png',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <QueryProvider>
        <AuthProvider>
          {/* <CartProvider> */}
            <div className="min-h-screen flex flex-col">
              <Header />
              <main className="flex-grow">
                <Suspense fallback={null}>{children}</Suspense>
              </main>
              <Footer />
            </div>
            <ChatWidget />
          {/* </CartProvider> */}
        </AuthProvider>
       </QueryProvider>
      </body>
    </html>
  )
}

