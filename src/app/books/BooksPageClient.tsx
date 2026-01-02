'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { Book } from '@prisma/client'
import { BookList } from '@/components/books/BookList'
import { SearchBar } from '@/components/books/SearchBar'
import { BookFilters, type FilterState } from '@/components/books/BookFilters'

export default function BooksPageClient() {
  const searchParams = useSearchParams()
  const category = searchParams.get('category') || 'All'

  const [books, setBooks] = useState<Book[]>([])
  const [filteredBooks, setFilteredBooks] = useState<Book[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filters, setFilters] = useState<FilterState>({
    category,
    condition: [],
    minPrice: '',
    maxPrice: '',
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Keep filters in sync when the URL category changes.
    setFilters((prev) => ({ ...prev, category }))
  }, [category])

  useEffect(() => {
    fetchBooks(category)
  }, [category])

  const fetchBooks = async (categoryValue: string) => {
    try {
      const response = await fetch(`/api/books?category=${encodeURIComponent(categoryValue)}`)
      if (response.ok) {
        const data = await response.json()
        setBooks(data)
        setFilteredBooks(data)
      } else {
        setBooks([])
        setFilteredBooks([])
      }
    } catch (error) {
      console.error('Error fetching books:', error)
      setBooks([])
      setFilteredBooks([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    let filtered = [...books]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (book) =>
          book.title.toLowerCase().includes(query) ||
          book.author.toLowerCase().includes(query) ||
          book.isbn?.toLowerCase().includes(query)
      )
    }

    if (filters.category && filters.category !== 'All') {
      filtered = filtered.filter((book) => book.category.includes(filters.category))
    }

    if (filters.condition.length > 0) {
      filtered = filtered.filter((book) => filters.condition.includes(book.condition))
    }

    if (filters.minPrice) {
      filtered = filtered.filter((book) => book.price >= parseFloat(filters.minPrice))
    }

    if (filters.maxPrice) {
      filtered = filtered.filter((book) => book.price <= parseFloat(filters.maxPrice))
    }

    setFilteredBooks(filtered)
  }, [books, searchQuery, filters])

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading books...</div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Browse Books</h1>

      <div className="mb-6">
        <SearchBar onSearch={setSearchQuery} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-1">
          <BookFilters onFilterChange={setFilters} />
        </div>

        <div className="lg:col-span-3">
          <div className="mb-4">
            <p className="text-gray-600">Showing {filteredBooks.length} of {books.length} books</p>
          </div>
          <BookList books={filteredBooks} />
        </div>
      </div>
    </div>
  )
}
