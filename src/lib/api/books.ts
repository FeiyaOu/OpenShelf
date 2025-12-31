import { Book } from '@prisma/client'
import type { BookCondition } from '@prisma/client'

export type BookUpsertPayload = {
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

async function getErrorMessage(response: Response): Promise<string> {
  try {
    const data = await response.json()
    if (data && typeof data === 'object' && 'error' in data && typeof data.error === 'string') {
      return data.error
    }
  } catch {
    // ignore
  }

  return `${response.status} ${response.statusText}`.trim()
}

async function assertOk(response: Response): Promise<void> {
  if (response.ok) return
  const message = await getErrorMessage(response)
  throw new Error(message || 'Request failed')
}

export async function listBooks(): Promise<Book[]> {
  const response = await fetch('/api/books', {
    method: 'GET',
    credentials: 'include',
  })
  await assertOk(response)
  return response.json()
}

export async function getBook(bookId: string): Promise<Book> {
  const response = await fetch(`/api/books/${bookId}`, {
    method: 'GET',
    credentials: 'include',
  })
  await assertOk(response)
  return response.json()
}

export async function createBook(payload: BookUpsertPayload): Promise<Book> {
  const response = await fetch('/api/books', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  await assertOk(response)
  return response.json()
}

export async function updateBook(bookId: string, payload: BookUpsertPayload): Promise<Book> {
  const response = await fetch(`/api/books/${bookId}`, {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  await assertOk(response)
  return response.json()
}

export async function deleteBook(bookId: string): Promise<void> {
  const response = await fetch(`/api/books/${bookId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  await assertOk(response)
}
