import Link from 'next/link'
import { Button } from '@/components/ui/Button'

export default function Home() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <section
        className="relative overflow-hidden rounded-lg h-40 sm:h-64 "
        style={{
          backgroundImage:
            'url(https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/background9.png)',
          backgroundSize: 'contain',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      />
      
      {/* Hero Section */}
      <section
        className="relative overflow-hidden rounded-lg" 
      >
        <div className=" text-center pb-20">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            Great Books Wait. Find Your Shelf.
          </h1>

          <p className="text-xl text-gray-600 mb-8">
            Discover amazing second-hand books at great prices
          </p>
          <Link href="/books">
            <Button size="lg">Browse Books</Button>
          </Link>
        </div>
      </section>

      {/* Featured Categories */}
      {/* <section className="py-12">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          Shop by Category
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {['Fiction', 'Non-fiction', 'Fantasy', 'Classic'].map((category) => (
            <Link
              key={category}
              href={`/books?category=${category}`}
              className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow text-center"
            >
              <h3 className="text-xl font-semibold text-gray-900">{category}</h3>
            </Link>
          ))}
        </div>
      </section> */}

      {/* Features */}
      {/* <section className="py-12 bg-gray-50 rounded-lg mt-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-8">
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">Quality Books</h3>
            <p className="text-gray-600">
              All books are carefully inspected and graded for quality
            </p>
          </div>
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">Great Prices</h3>
            <p className="text-gray-600">
              Find amazing deals on your favorite books
            </p>
          </div>
          <div className="text-center">
            <h3 className="text-xl font-semibold mb-2">Fast Shipping</h3>
            <p className="text-gray-600">
              Quick and secure delivery to your door
            </p>
          </div>
        </div>
      </section> */}
    </div>
  )
}

