# Online Second-Hand Bookstore

A full-stack e-commerce application for an online second-hand bookstore built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL.

## 🚀 Getting Started

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL database
- Git

### Installation

1. Clone the repository (or navigate to the project directory)

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
```

Edit `.env` and add your PostgreSQL connection string:
```
DATABASE_URL="postgresql://user:password@localhost:5432/bookstore?schema=public"
```

4. Set up the database:
```bash
# Generate Prisma client
npm run db:generate

# Run migrations
npm run db:migrate

# Seed the database with mock data
npm run db:seed
```

5. Start the development server:
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
src/
├── app/              # Next.js App Router pages
│   ├── api/         # API routes (TO BE IMPLEMENTED)
│   ├── admin/       # Admin panel pages
│   ├── books/       # Book listing and detail pages
│   ├── cart/        # Shopping cart page
│   ├── checkout/    # Checkout page
│   └── ...
├── components/      # React components
│   ├── ui/         # Reusable UI components
│   ├── books/      # Book-related components
│   ├── cart/       # Cart components
│   ├── admin/      # Admin components
│   └── ...
├── context/        # React Context providers
├── lib/            # Utility functions and Prisma client
└── styles/         # Global styles
```

## 🎯 Features

### Implemented (Frontend)
- ✅ Book listing page with search and filters
- ✅ Book detail page
- ✅ Shopping cart (client-side)
- ✅ Checkout page
- ✅ User authentication pages (login/register)
- ✅ User account page
- ✅ Admin panel UI
- ✅ Responsive design

### To Be Implemented (Backend)
- ⏳ Authentication API (login, register, logout)
- ⏳ Book CRUD APIs
- ⏳ Cart APIs
- ⏳ Order/Checkout API
- ⏳ Admin authentication middleware
- ⏳ Payment integration

## 📝 API Routes to Implement

All API routes are located in `src/app/api/` and contain detailed TODO comments explaining what needs to be implemented.

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `POST /api/auth/logout` - User logout

### Books
- `GET /api/books` - List books with filters
- `GET /api/books/[id]` - Get single book
- `POST /api/books` - Create book (Admin only)
- `PUT /api/books/[id]` - Update book (Admin only)
- `DELETE /api/books/[id]` - Delete book (Admin only)

### Cart
- `GET /api/cart` - Get user's cart
- `POST /api/cart` - Add item to cart
- `PUT /api/cart/[itemId]` - Update cart item quantity
- `DELETE /api/cart/[itemId]` - Remove item from cart

### Orders
- `POST /api/checkout` - Create order from cart
- `GET /api/orders` - Get user's orders (or all orders for admin)

## 🛠 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Run database migrations
- `npm run db:seed` - Seed database with mock data
- `npm run db:studio` - Open Prisma Studio

### Database Management

The project uses Prisma as the ORM. To make changes to the database schema:

1. Edit `prisma/schema.prisma`
2. Create a migration: `npm run db:migrate`
3. The Prisma client will be automatically regenerated

## 📚 Learning Resources

When implementing the backend APIs, refer to:

1. **Next.js API Routes**: https://nextjs.org/docs/app/building-your-application/routing/route-handlers
2. **Prisma Client**: https://www.prisma.io/docs/concepts/components/prisma-client
3. **JWT Authentication**: https://jwt.io/introduction
4. **bcrypt**: https://www.npmjs.com/package/bcryptjs
5. **HTTP Methods**: https://developer.mozilla.org/en-US/docs/Web/HTTP/Methods
6. **REST API Best Practices**: https://restfulapi.net/

## 🔐 Authentication Implementation Guide

1. **Choose an authentication method:**
   - JWT tokens (recommended for learning)
   - NextAuth.js (easier but less control)
   - Session-based with cookies

2. **Install required packages:**
   ```bash
   npm install bcryptjs jsonwebtoken
   npm install --save-dev @types/bcryptjs @types/jsonwebtoken
   ```

3. **Implement authentication utilities** in `src/lib/auth.ts`

4. **Implement API routes** following the TODO comments in each route file

5. **Add authentication middleware** to protect routes

## 🧪 Testing Your APIs

Use tools like:
- **Postman** - https://www.postman.com/
- **Thunder Client** (VS Code extension)
- **curl** - Command line tool

Example:
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'
```

## 📦 Mock Data

The database is seeded with 10 books including:
- The Great Gatsby
- To Kill a Mockingbird
- 1984
- Pride and Prejudice
- And more...

See `prisma/seed.ts` for the complete list.

## 🎨 Styling

The project uses Tailwind CSS for styling. All components are styled with utility classes.

## 📄 License

This project is for educational purposes.

## 🤝 Contributing

This is a practice project. Feel free to use it as a learning resource!

---

**Happy Coding!** 🚀

