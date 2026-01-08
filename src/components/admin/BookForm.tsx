'use client'

import { useState, useEffect } from 'react'
import { Book, BookCondition } from '@prisma/client'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { Card, CardContent } from '@/components/ui/Card'

interface BookFormProps {
  book?: Book | null
  onSubmit: (data: BookFormData) => void
  onCancel: () => void
}

export interface BookFormData {
  title: string
  author: string
  isbn: string
  description: string
  price: string
  condition: BookCondition
  category: string
  imageUrl: string
  stock: string
}

const conditions: BookCondition[] = ['NEW', 'LIKE_NEW', 'VERY_GOOD', 'GOOD', 'ACCEPTABLE']
const categories = [
  'Fiction',
  'Non-fiction',
  'Fantasy',
  'Classic',
  'Romance',
  'Dystopian',
  'History',
  'Philosophy',
  'Memoir',
  'Coming-of-age',
]

function splitCategoryTags(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

export function BookForm({ book, onSubmit, onCancel }: BookFormProps) {
  const [formData, setFormData] = useState<BookFormData>({
    title: '',
    author: '',
    isbn: '',
    description: '',
    price: '',
    condition: 'GOOD',
    category: '',
    imageUrl: '',
    stock: '1',
  })

  const [selectedCategories, setSelectedCategories] = useState<string[]>([])

  useEffect(() => {
    if (book) {
      setFormData({
        title: book.title,
        author: book.author,
        isbn: book.isbn || '',
        description: book.description || '',
        price: book.price.toString(),
        condition: book.condition,
        category: book.category,
        imageUrl: book.imageUrl || '',
        stock: book.stock.toString(),
      })

      setSelectedCategories(splitCategoryTags(book.category))
    }
  }, [book])

  const handleChange = (field: keyof BookFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    // Persist multiple categories by joining them into the existing `category` string field.
    const category = selectedCategories.join(', ')
    onSubmit({ ...formData, category })
  }

  return (
    <Card>
      <CardContent className="p-6">
        <h2 className="text-2xl font-bold mb-6">
          {book ? 'Edit Book' : 'Create New Book'}
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Title"
            value={formData.title}
            onChange={(e) => handleChange('title', e.target.value)}
            required
          />
          <Input
            label="Author"
            value={formData.author}
            onChange={(e) => handleChange('author', e.target.value)}
            required
          />
          <Input
            label="ISBN"
            value={formData.isbn}
            onChange={(e) => handleChange('isbn', e.target.value)}
          />
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleChange('description', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              rows={4}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => handleChange('price', e.target.value)}
              required
            />
            <Input
              label="Stock"
              type="number"
              value={formData.stock}
              onChange={(e) => handleChange('stock', e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Condition
            </label>
            <select
              value={formData.condition}
              onChange={(e) => handleChange('condition', e.target.value as BookCondition)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {conditions.map((condition) => (
                <option key={condition} value={condition}>
                  {condition.split('_').map((w) => w.charAt(0) + w.slice(1).toLowerCase()).join(' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Categories
            </label>
            <select
              multiple
              value={selectedCategories}
              onChange={(e) => {
                const next = Array.from(e.target.selectedOptions).map((opt) => opt.value)
                setSelectedCategories(next)
                handleChange('category', next.join(', '))
              }}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50"
              required
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Hold Cmd (Mac) / Ctrl (Windows) to select multiple.</p>
          </div>
          <Input
            label="Image URL"
            value={formData.imageUrl}
            onChange={(e) => handleChange('imageUrl', e.target.value)}
            placeholder="https://example.com/image.jpg"
          />
          <div className="flex gap-4">
            <Button type="submit" className="flex-1">
              {book ? 'Update Book' : 'Create Book'}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1">
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}

