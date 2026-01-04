import { Card, CardContent } from '@/components/ui/Card'
import Image from 'next/image'

export default function AboutPage() {
  return (
    <div className="relative max-w-3xl mx-auto px-4 py-12 sm:pl-6 sm:pr-24 lg:pl-8 lg:pr-32">
      {/* Decorative side image (sits in the padding area behind the Card) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden sm:block w-40 sm:w-44 lg:w-52 z-20"
      >
        <div className="absolute right-4 top-6 sm:right-6 lg:right-8">
          <Image
            src="https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/about2.png"
            alt=""
            width={260}
            height={520}
            className="h-auto w-full object-contain"
            priority
          />
        </div>
      </div>

      <header className="relative z-10 text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-bold text-gray-900">About Us</h1>
        <p className="mt-3 text-lg text-gray-600">
          Welcome to the second life of great stories.
        </p>
      </header>

      <Card className="relative z-10">
        <CardContent className="p-8 sm:p-10">
          <div className="space-y-6 text-gray-700 leading-relaxed">
            <p>
              OpenShelf started the way many good stories do:
              <br />
              with two friends, a shared love of books, and shelves that were already full.
            </p>

            <p>
              We met through swapping dog-eared paperbacks, arguing over endings, and insisting
              “you have to read this” more times than we can count. Somewhere between lending
              books we never got back and rescuing forgotten novels from second-hand shops, we
              realized something—great books don’t lose their power once they’ve been read. If
              anything, they’re better for it.
            </p>

            <p>So we built OpenShelf.</p>

            <p>
              This is our way of keeping stories in motion. A place where classics are kept
              alive, modern voices are rediscovered, and books find their next reader instead of
              gathering dust. Every title here has been chosen because it moved us, challenged
              us, or refused to be forgotten.
            </p>

            <p>
              We’re not collectors chasing perfection. We’re readers who believe that bent
              corners, underlined sentences, and cracked spines are proof of a life well read.
              Each book on our shelves has already lived once—and now it’s waiting to begin
              again with you.
            </p>

            <p className="font-medium text-gray-900">
              If you’re here, you’re one of us.
              <br />
              Welcome to the second life of great stories.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
