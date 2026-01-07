import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Create books
  const books = await Promise.all([
    prisma.book.upsert({
      where: { isbn: '978-0-7432-7356-5' },
      update: {},
      create: {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        isbn: '978-0-7432-7356-5',
        description: 'A classic American novel set in the Jazz Age, following Nick Carraway\'s observations of his mysterious neighbor Jay Gatsby.',
        price: 12.99,
        condition: 'LIKE_NEW',
        category: 'Fiction, Classic',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-the-great-gatsby.jpg',
        stock: 3,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-06-112008-4' },
      update: {},
      create: {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        isbn: '978-0-06-112008-4',
        description: 'A gripping tale of racial injustice and childhood innocence in the American South.',
        price: 10.50,
        condition: 'VERY_GOOD',
        category: 'Fiction, Classic',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-to-kill-a-mocking-bird.jpg',
        stock: 2,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-452-28423-4' },
      update: {},
      create: {
        title: '1984',
        author: 'George Orwell',
        isbn: '978-0-452-28423-4',
        description: 'A dystopian social science fiction novel about totalitarian control and surveillance.',
        price: 9.99,
        condition: 'GOOD',
        category: 'Fiction, Dystopian',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-1984.jpg',
        stock: 5,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-14-143951-8' },
      update: {},
      create: {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        isbn: '978-0-14-143951-8',
        description: 'A romantic novel of manners that follows the character development of Elizabeth Bennet.',
        price: 11.25,
        condition: 'LIKE_NEW',
        category: 'Fiction, Romance',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-pride-and-prejudice.jpg',
        stock: 4,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-316-76948-0' },
      update: {},
      create: {
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        isbn: '978-0-316-76948-0',
        description: 'A controversial novel about teenage rebellion and alienation in post-war America.',
        price: 8.75,
        condition: 'ACCEPTABLE',
        category: 'Fiction, Coming-of-age',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-the-catcher-in-the-rye.jpg',
        stock: 1,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-439-55401-9' },
      update: {},
      create: {
        title: 'Harry Potter and the Sorcerer\'s Stone',
        author: 'J.K. Rowling',
        isbn: '978-0-439-55401-9',
        description: 'The first book in the beloved Harry Potter series about a young wizard\'s journey.',
        price: 13.50,
        condition: 'VERY_GOOD',
        category: 'Fiction, Fantasy',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-harry-potter.jpg',
        stock: 6,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-544-00020-0' },
      update: {},
      create: {
        title: 'The Lord of the Rings',
        author: 'J.R.R. Tolkien',
        isbn: '978-0-544-00020-0',
        description: 'An epic high fantasy novel about the quest to destroy the One Ring.',
        price: 15.99,
        condition: 'LIKE_NEW',
        category: 'Fiction, Fantasy',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-the-lord-of-the-rings.jpg',
        stock: 2,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-06-231609-7' },
      update: {},
      create: {
        title: 'Sapiens',
        author: 'Yuval Noah Harari',
        isbn: '978-0-06-231609-7',
        description: 'A brief history of humankind, exploring how Homo sapiens conquered the world.',
        price: 14.25,
        condition: 'VERY_GOOD',
        category: 'Non-fiction, History',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-sapiens.jpg',
        stock: 3,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-06-112241-5' },
      update: {},
      create: {
        title: 'The Alchemist',
        author: 'Paulo Coelho',
        isbn: '978-0-06-112241-5',
        description: 'A philosophical novel about a young Andalusian shepherd\'s journey to find treasure.',
        price: 9.50,
        condition: 'GOOD',
        category: 'Fiction, Philosophy',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-the-AIchemist.jpg',
        stock: 4,
      },
    }),
    prisma.book.upsert({
      where: { isbn: '978-0-399-59050-4' },
      update: {},
      create: {
        title: 'Educated',
        author: 'Tara Westover',
        isbn: '978-0-399-59050-4',
        description: 'A memoir about a woman who grows up in a survivalist Mormon family and eventually earns a PhD.',
        price: 12.99,
        condition: 'LIKE_NEW',
        category: 'Non-fiction, Memoir',
        imageUrl: 'https://project4-bookstore-books-images.s3.us-east-2.amazonaws.com/book-educated.jpg',
        stock: 3,
      },
    }),
  ])

  console.log(`Created ${books.length} books`)

  const storePolicyDelegate = (prisma as unknown as { storePolicy?: any }).storePolicy
  const defaultReturnPolicy = `Return Policy

We want you to be happy with your purchase. Since we sell second-hand books, please review the policy below carefully.

Returns Accepted If:

You received the wrong book

The book is significantly different from its description

The book arrives with unexpected major damage

Returns Not Accepted If:

You change your mind after delivery

The book shows normal signs of use consistent with second-hand items

The issue was clearly stated in the product description

How to Request a Return:

Contact us within 48 hours of delivery

Provide your order number and photos of the issue

Our team will review your request and guide you through the next steps

Approved returns may be eligible for:

a replacement (if available), or

a refund of the book price (delivery fee is non-refundable)

📌 Important Notes

All books are pre-owned, and minor wear is expected

Product descriptions aim to be accurate and transparent

Policies may be updated as our store grows`

  const defaultPaymentMethod = `Payment Method

We use a Pay on Delivery payment model to keep shopping simple and secure.

Accepted Payment Method:

Cash on Delivery (COD)

When to Pay:
Payment is made directly to the delivery person when your order arrives.

Why Pay on Delivery?
This allows you to:

inspect your order upon arrival

shop without sharing online payment details

pay only after receiving your books

Please ensure someone is available to receive and pay for the order at the delivery address.`

  const defaultDeliveryInformation = `Delivery Information

We currently offer home delivery for all orders placed on our website.

Delivery Fee:
A flat delivery fee of $5.99 CAD applies to all orders.

Payment on Delivery:
Customers pay only when they receive their books. No online payment is required at checkout.

Delivery Time:
Orders are typically delivered within 3–7 business days, depending on your location.

Delivery Area:
We currently deliver within Ontario, Canada.

If you have questions about delivery timing or coverage, please contact our support team before placing an order.`

  // Allow overrides via env vars (useful for staging/production), but seed defaults locally.
  const returnPolicy = process.env.SEED_RETURN_POLICY ?? defaultReturnPolicy
  const paymentMethod = process.env.SEED_PAYMENT_METHOD ?? defaultPaymentMethod
  const deliveryInformation =
    process.env.SEED_DELIVERY_INFORMATION ?? defaultDeliveryInformation

  if (storePolicyDelegate) {
    await Promise.all([
      storePolicyDelegate.upsert({
        where: { key: 'RETURN_POLICY' },
        update: { title: 'Return Policy', content: returnPolicy },
        create: { key: 'RETURN_POLICY', title: 'Return Policy', content: returnPolicy },
      }),
      storePolicyDelegate.upsert({
        where: { key: 'PAYMENT_METHOD' },
        update: { title: 'Payment Method', content: paymentMethod },
        create: { key: 'PAYMENT_METHOD', title: 'Payment Method', content: paymentMethod },
      }),
      storePolicyDelegate.upsert({
        where: { key: 'DELIVERY_INFORMATION' },
        update: { title: 'Delivery Information', content: deliveryInformation },
        create: {
          key: 'DELIVERY_INFORMATION',
          title: 'Delivery Information',
          content: deliveryInformation,
        },
      }),
    ])

    console.log('Seeded store policies')
  } else {
    console.log('Store policies not seeded (StorePolicy model not available in Prisma Client yet)')
  }

  console.log('Seeding completed!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

