# Online Second-Hand Bookstore - Project Plan

## 📋 Project Summary

This is a full-stack e-commerce application for an online second-hand bookstore built with Next.js, TypeScript, Tailwind CSS, Prisma, and PostgreSQL. The project will have a frontend with all UI components and pages, while the backend API routes and authentication logic will be left for you to implement as practice.

## 🛠 Tech Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database ORM**: Prisma
- **Database**: PostgreSQL
- **Linting**: ESLint
- **Authentication**: To be implemented by you (suggested: NextAuth.js or custom JWT)
- **Payment**: To be implemented by you (suggested: Stripe)

## ✨ Features

### Public Features
1. **Book Listing Page** (`/books`)
   - Display all books in a grid/list view
   - Search bar for book titles, authors, ISBN
   - Filter section (category, price range, condition, author)
   - Pagination

2. **Book Detail Page** (`/books/[id]`)
   - Full book information
   - Book images
   - Add to cart functionality
   - Related books section

3. **Shopping Cart** (`/cart`)
   - View cart items
   - Update quantities
   - Remove items
   - Calculate totals

4. **Checkout Page** (`/checkout`)
   - Shipping information form
   - Order summary
   - Payment integration (to be implemented)

5. **User Authentication**
   - Login page (`/login`)
   - Register page (`/register`)
   - User account page (`/account`)
   - Logout functionality

### Admin Features
6. **Admin Panel** (`/admin`)
   - Admin dashboard
   - Book management (CRUD operations)
   - Order management
   - User management (optional)
   - Admin authentication (separate from user auth)

## 📁 Project File Structure

```
Backend_practice1/
├── .env                    # Environment variables (not committed)
├── .env.example           # Example env file
├── .eslintrc.json         # ESLint configuration
├── .gitignore
├── next.config.js         # Next.js configuration
├── package.json
├── tsconfig.json          # TypeScript configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── postcss.config.js      # PostCSS configuration
├── prisma/
│   ├── schema.prisma      # Prisma schema definition
│   └── seed.ts            # Database seeding script
├── public/
│   ├── images/            # Book images
│   └── ...
├── src/
│   ├── app/               # Next.js App Router
│   │   ├── layout.tsx     # Root layout
│   │   ├── page.tsx       # Home page
│   │   ├── books/
│   │   │   ├── page.tsx   # Books listing page
│   │   │   └── [id]/
│   │   │       └── page.tsx # Book detail page
│   │   ├── cart/
│   │   │   └── page.tsx   # Shopping cart page
│   │   ├── checkout/
│   │   │   └── page.tsx   # Checkout page
│   │   ├── login/
│   │   │   └── page.tsx   # Login page
│   │   ├── register/
│   │   │   └── page.tsx   # Register page
│   │   ├── account/
│   │   │   └── page.tsx   # User account page
│   │   ├── admin/
│   │   │   ├── layout.tsx # Admin layout (with auth check)
│   │   │   ├── page.tsx   # Admin dashboard
│   │   │   ├── books/
│   │   │   │   ├── page.tsx      # List all books
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx  # Create new book
│   │   │   │   └── [id]/
│   │   │   │       └── page.tsx  # Edit book
│   │   │   └── orders/
│   │   │       └── page.tsx      # View orders
│   │   └── api/           # API routes (TO BE IMPLEMENTED BY YOU)
│   │       ├── auth/
│   │       │   ├── login/
│   │       │   │   └── route.ts  # POST /api/auth/login
│   │       │   ├── register/
│   │       │   │   └── route.ts  # POST /api/auth/register
│   │       │   └── logout/
│   │       │       └── route.ts  # POST /api/auth/logout
│   │       ├── books/
│   │       │   ├── route.ts      # GET /api/books, POST /api/books
│   │       │   └── [id]/
│   │       │       └── route.ts  # GET, PUT, DELETE /api/books/[id]
│   │       ├── cart/
│   │       │   └── route.ts      # GET, POST, PUT, DELETE /api/cart
│   │       ├── checkout/
│   │       │   └── route.ts      # POST /api/checkout
│   │       └── orders/
│   │           └── route.ts      # GET /api/orders
│   ├── components/        # React components
│   │   ├── ui/            # Reusable UI components
│   │   │   ├── Button.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Modal.tsx
│   │   │   └── ...
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── Navbar.tsx
│   │   ├── books/
│   │   │   ├── BookCard.tsx
│   │   │   ├── BookList.tsx
│   │   │   ├── BookFilters.tsx
│   │   │   ├── SearchBar.tsx
│   │   │   └── BookDetail.tsx
│   │   ├── cart/
│   │   │   ├── CartItem.tsx
│   │   │   └── CartSummary.tsx
│   │   ├── checkout/
│   │   │   ├── CheckoutForm.tsx
│   │   │   └── OrderSummary.tsx
│   │   ├── auth/
│   │   │   ├── LoginForm.tsx
│   │   │   └── RegisterForm.tsx
│   │   └── admin/
│   │       ├── AdminNavbar.tsx
│   │       ├── BookForm.tsx
│   │       └── BookTable.tsx
│   ├── lib/               # Utility functions
│   │   ├── prisma.ts      # Prisma client instance
│   │   ├── utils.ts       # Helper functions
│   │   └── types.ts       # TypeScript type definitions
│   ├── hooks/             # Custom React hooks
│   │   ├── useCart.ts
│   │   └── useAuth.ts
│   ├── context/           # React Context providers
│   │   ├── CartContext.tsx
│   │   └── AuthContext.tsx
│   └── styles/
│       └── globals.css    # Global styles
└── README.md
```

## 🗄 Database Schema (Prisma)

```prisma
// prisma/schema.prisma

model User {
  id        String   @id @default(cuid())
  email     String   @unique
  password  String   // Hashed password
  name      String?
  role      UserRole @default(USER)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  orders    Order[]
  cartItems CartItem[]
}

enum UserRole {
  USER
  ADMIN
}

model Book {
  id          String   @id @default(cuid())
  title       String
  author      String
  isbn        String?  @unique
  description String?
  price       Float
  condition   BookCondition
  category    String
  imageUrl    String?
  stock       Int      @default(1)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt
  
  cartItems   CartItem[]
  orderItems  OrderItem[]
}

enum BookCondition {
  NEW
  LIKE_NEW
  VERY_GOOD
  GOOD
  ACCEPTABLE
}

model CartItem {
  id        String   @id @default(cuid())
  userId    String
  bookId    String
  quantity  Int      @default(1)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  book      Book     @relation(fields: [bookId], references: [id], onDelete: Cascade)
  
  @@unique([userId, bookId])
}

model Order {
  id          String      @id @default(cuid())
  userId      String
  total       Float
  status      OrderStatus @default(PENDING)
  shippingAddress String
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
  
  user        User        @relation(fields: [userId], references: [id])
  items       OrderItem[]
}

enum OrderStatus {
  PENDING
  PROCESSING
  SHIPPED
  DELIVERED
  CANCELLED
}

model OrderItem {
  id        String   @id @default(cuid())
  orderId   String
  bookId    String
  quantity  Int
  price     Float    // Price at time of purchase
  createdAt DateTime @default(now())
  
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  book      Book     @relation(fields: [bookId], references: [id])
}
```

## 📊 Mock Data (10 Books)

The following books will be seeded into the database:

1. **"The Great Gatsby"** by F. Scott Fitzgerald
   - ISBN: 978-0-7432-7356-5
   - Category: Fiction, Classic
   - Condition: LIKE_NEW
   - Price: $12.99
   - Stock: 3

2. **"To Kill a Mockingbird"** by Harper Lee
   - ISBN: 978-0-06-112008-4
   - Category: Fiction, Classic
   - Condition: VERY_GOOD
   - Price: $10.50
   - Stock: 2

3. **"1984"** by George Orwell
   - ISBN: 978-0-452-28423-4
   - Category: Fiction, Dystopian
   - Condition: GOOD
   - Price: $9.99
   - Stock: 5

4. **"Pride and Prejudice"** by Jane Austen
   - ISBN: 978-0-14-143951-8
   - Category: Fiction, Romance
   - Condition: LIKE_NEW
   - Price: $11.25
   - Stock: 4

5. **"The Catcher in the Rye"** by J.D. Salinger
   - ISBN: 978-0-316-76948-0
   - Category: Fiction, Coming-of-age
   - Condition: ACCEPTABLE
   - Price: $8.75
   - Stock: 1

6. **"Harry Potter and the Sorcerer's Stone"** by J.K. Rowling
   - ISBN: 978-0-439-55401-9
   - Category: Fiction, Fantasy
   - Condition: VERY_GOOD
   - Price: $13.50
   - Stock: 6

7. **"The Lord of the Rings"** by J.R.R. Tolkien
   - ISBN: 978-0-544-00020-0
   - Category: Fiction, Fantasy
   - Condition: LIKE_NEW
   - Price: $15.99
   - Stock: 2

8. **"Sapiens"** by Yuval Noah Harari
   - ISBN: 978-0-06-231609-7
   - Category: Non-fiction, History
   - Condition: VERY_GOOD
   - Price: $14.25
   - Stock: 3

9. **"The Alchemist"** by Paulo Coelho
   - ISBN: 978-0-06-112241-5
   - Category: Fiction, Philosophy
   - Condition: GOOD
   - Price: $9.50
   - Stock: 4

10. **"Educated"** by Tara Westover
    - ISBN: 978-0-399-59050-4
    - Category: Non-fiction, Memoir
    - Condition: LIKE_NEW
    - Price: $12.99
    - Stock: 3

## 🎨 Wireframe Descriptions

### Home Page (`/`)
- Header with logo, navigation (Books, Cart, Login/Account)
- Hero section with featured books
- Categories section
- Footer with contact info

### Books Listing Page (`/books`)
- Header with search bar (prominent)
- Left sidebar with filters:
  - Category dropdown
  - Price range slider
  - Condition checkboxes
  - Author filter
- Main content area:
  - Grid/List view toggle
  - Book cards in grid layout
  - Each card: image, title, author, price, condition badge
  - Pagination at bottom

### Book Detail Page (`/books/[id]`)
- Breadcrumb navigation
- Two-column layout:
  - Left: Book image (large)
  - Right: Title, author, price, condition, description, stock status, "Add to Cart" button
- Related books section below

### Shopping Cart (`/cart`)
- Table/list of cart items:
  - Book image thumbnail
  - Title and author
  - Quantity selector
  - Price per item
  - Subtotal
  - Remove button
- Cart summary sidebar:
  - Subtotal
  - Shipping (calculated)
  - Total
  - "Proceed to Checkout" button

### Checkout Page (`/checkout`)
- Two-column layout:
  - Left: Shipping form (name, address, city, zip, phone)
  - Right: Order summary (items, totals)
- Payment section (to be implemented)
- "Place Order" button

### Login Page (`/login`)
- Centered card with:
  - Email input
  - Password input
  - "Login" button
  - Link to register page
  - "Forgot password?" link (optional)

### Register Page (`/register`)
- Centered card with:
  - Name input
  - Email input
  - Password input
  - Confirm password input
  - "Register" button
  - Link to login page

### User Account Page (`/account`)
- Tabs or sections:
  - Profile information
  - Order history
  - Addresses
  - Settings

### Admin Dashboard (`/admin`)
- Sidebar navigation:
  - Dashboard
  - Books
  - Orders
  - Settings
- Main content area shows selected section

### Admin Books Management (`/admin/books`)
- Table view of all books
- "Add New Book" button
- Each row: title, author, price, stock, actions (Edit, Delete)
- Search and filter options

### Admin Book Form (`/admin/books/new` and `/admin/books/[id]`)
- Form with fields:
  - Title (required)
  - Author (required)
  - ISBN (optional)
  - Description (textarea)
  - Category (dropdown)
  - Price (number input)
  - Condition (dropdown)
  - Stock (number input)
  - Image URL (text input or file upload)
- Save/Cancel buttons

## 🔄 Workflow & Implementation Steps

### Phase 1: Project Setup
1. Initialize Next.js project with TypeScript
2. Install and configure Tailwind CSS
3. Set up ESLint
4. Install Prisma and set up PostgreSQL connection
5. Create Prisma schema
6. Set up environment variables
7. Generate Prisma client
8. Create seed script with mock data
9. Run migrations and seed database

### Phase 2: Core UI Components
1. Create base UI components (Button, Input, Card, etc.)
2. Create layout components (Header, Footer, Navbar)
3. Set up global styles and Tailwind configuration
4. Create responsive design system

### Phase 3: Pages & Features (Frontend Only)
1. **Home Page**
   - Create layout and hero section
   - Add navigation

2. **Books Listing Page**
   - Create BookCard component
   - Create SearchBar component
   - Create BookFilters component
   - Implement client-side filtering and search (mock for now)

3. **Book Detail Page**
   - Create BookDetail component
   - Add to cart functionality (client-side state)

4. **Shopping Cart**
   - Create CartContext for state management
   - Create CartItem component
   - Implement cart operations (add, remove, update quantity)

5. **Checkout Page**
   - Create CheckoutForm component
   - Create OrderSummary component
   - Form validation

6. **Authentication Pages**
   - Create LoginForm component
   - Create RegisterForm component
   - Create AuthContext for state management
   - Create user account page

7. **Admin Panel**
   - Create admin layout with navigation
   - Create admin dashboard
   - Create BookForm component
   - Create BookTable component
   - Implement admin book management UI

### Phase 4: Backend Implementation (YOUR PRACTICE)
The following API routes need to be implemented:

#### Authentication APIs
- `POST /api/auth/register`
  - Validate input (email, password)
  - Hash password (use bcrypt)
  - Create user in database
  - Return success/error response

- `POST /api/auth/login`
  - Validate credentials
  - Compare password hash
  - Generate JWT token or session
  - Return token/user data

- `POST /api/auth/logout`
  - Invalidate session/token
  - Clear cookies if using sessions

#### Book APIs
- `GET /api/books`
  - Query parameters: search, category, condition, minPrice, maxPrice
  - Return filtered books
  - Implement pagination

- `GET /api/books/[id]`
  - Return single book by ID
  - Include error handling for not found

- `POST /api/books` (Admin only)
  - Validate admin authentication
  - Validate book data
  - Create new book
  - Return created book

- `PUT /api/books/[id]` (Admin only)
  - Validate admin authentication
  - Update book data
  - Return updated book

- `DELETE /api/books/[id]` (Admin only)
  - Validate admin authentication
  - Delete book
  - Return success response

#### Cart APIs
- `GET /api/cart`
  - Get user's cart items (requires authentication)
  - Return cart with book details

- `POST /api/cart`
  - Add item to cart (requires authentication)
  - Validate book exists and in stock
  - Create or update cart item

- `PUT /api/cart/[itemId]`
  - Update cart item quantity (requires authentication)
  - Validate ownership

- `DELETE /api/cart/[itemId]`
  - Remove item from cart (requires authentication)
  - Validate ownership

#### Order APIs
- `POST /api/checkout`
  - Validate cart and user authentication
  - Create order from cart items
  - Clear cart
  - Return order details

- `GET /api/orders`
  - Get user's orders (requires authentication)
  - For admin: get all orders
  - Return order list

#### Payment Integration (Optional)
- Integrate Stripe or similar payment gateway
- Create payment intent
- Handle webhooks for payment confirmation

## 📝 Instructions for Backend Implementation

### Step 1: Authentication Setup
1. Choose authentication method:
   - **Option A**: NextAuth.js (recommended for beginners)
   - **Option B**: Custom JWT implementation
   - **Option C**: Session-based with cookies

2. Install necessary packages:
   ```bash
   npm install bcryptjs jsonwebtoken
   # or
   npm install next-auth
   ```

3. Create middleware for protected routes:
   - Check authentication token/session
   - Verify admin role for admin routes

### Step 2: API Route Structure
Each API route should follow this pattern:

```typescript
// Example: src/app/api/books/route.ts
import { NextRequest, NextResponse } from 'next/
