# PostgreSQL Tutorial for Beginners

A comprehensive guide to understanding and using PostgreSQL, written for CS students with no prior database experience.

## Table of Contents

1. [What is PostgreSQL?](#what-is-postgresql)
2. [Core Concepts](#core-concepts)
3. [Basic Commands](#basic-commands)
4. [SQL Basics](#sql-basics)
5. [Working with Tables](#working-with-tables)
6. [Relationships and Joins](#relationships-and-joins)
7. [Common Operations](#common-operations)
8. [Best Practices](#best-practices)

---

## What is PostgreSQL?

**PostgreSQL** (often called "Postgres") is a **relational database management system (RDBMS)**. Think of it as a highly organized filing cabinet for your application's data.

### Why Use a Database?

Instead of storing data in files or variables, databases provide:
- **Persistence**: Data survives application restarts
- **Organization**: Structured storage with relationships
- **Efficiency**: Fast queries even with millions of records
- **Concurrency**: Multiple users can access data simultaneously
- **Data Integrity**: Rules ensure data is valid and consistent

### Key Terms

- **Database**: A collection of related data (like "bookstore")
- **Table**: A structured collection of rows and columns (like "Book", "User")
- **Row**: A single record (one book, one user)
- **Column**: A field/attribute (title, price, email)
- **Schema**: A namespace that contains tables (usually "public")

---

## Core Concepts

### 1. Relational Database

Data is organized in **tables** that can be **related** to each other.

**Example:**
```
Book Table              Order Table
-----------             -----------
id | title              id | userId | total
1  | "1984"             1  | 5      | 29.98
2  | "Gatsby"            2  | 5      | 15.99

OrderItem Table (links orders to books)
-----------------
orderId | bookId | quantity
1       | 1      | 2
1       | 2      | 1
```

### 2. SQL (Structured Query Language)

SQL is the language used to interact with PostgreSQL. It's like English but for databases.

**Basic SQL Operations:**
- **SELECT**: Read/query data
- **INSERT**: Add new data
- **UPDATE**: Modify existing data
- **DELETE**: Remove data
- **CREATE**: Create tables/databases

### 3. Data Types

PostgreSQL supports many data types:

| Type | Example | Use Case |
|------|---------|----------|
| `VARCHAR(n)` | "Hello" | Text with max length |
| `TEXT` | "Long text..." | Unlimited text |
| `INTEGER` | 42 | Whole numbers |
| `FLOAT` | 19.99 | Decimal numbers |
| `BOOLEAN` | true/false | Yes/no values |
| `DATE` | 2024-01-15 | Dates |
| `TIMESTAMP` | 2024-01-15 10:30:00 | Date and time |

---

## Basic Commands

### Connecting to PostgreSQL

```bash
# Connect to a specific database
psql bookstore

# Connect with username
psql -U oufeiya bookstore

# Connect to default database
psql postgres
```

### Useful psql Commands

Once inside `psql`, these commands help you navigate:

```sql
-- List all databases
\l

-- Connect to a different database
\c bookstore

-- List all tables in current database
\dt

-- Describe a table structure
\d "Book"

-- List all columns in a table
\d+ "Book"

-- Show all users
\du

-- Exit psql
\q
```

### Getting Help

```sql
-- General help
\?

-- SQL command help
\h SELECT
\h INSERT
\h UPDATE
```

---

## SQL Basics

### SELECT - Reading Data

**Basic SELECT:**
```sql
-- Get all books
SELECT * FROM "Book";

-- Get specific columns
SELECT title, author, price FROM "Book";

-- Get first 5 books
SELECT * FROM "Book" LIMIT 5;
```

**Filtering with WHERE:**
```sql
-- Books under $12
SELECT * FROM "Book" WHERE price < 12;

-- Books by specific author
SELECT * FROM "Book" WHERE author = 'George Orwell';

-- Multiple conditions (AND)
SELECT * FROM "Book" 
WHERE price < 15 AND condition = 'LIKE_NEW';

-- Multiple conditions (OR)
SELECT * FROM "Book" 
WHERE category LIKE '%Fiction%' OR category LIKE '%Fantasy%';
```

**Sorting:**
```sql
-- Sort by price (ascending)
SELECT * FROM "Book" ORDER BY price;

-- Sort by price (descending)
SELECT * FROM "Book" ORDER BY price DESC;

-- Sort by multiple columns
SELECT * FROM "Book" ORDER BY category, price DESC;
```

**Searching:**
```sql
-- Find books with "Gatsby" in title
SELECT * FROM "Book" WHERE title LIKE '%Gatsby%';

-- Case-insensitive search
SELECT * FROM "Book" WHERE LOWER(title) LIKE '%gatsby%';
```

### INSERT - Adding Data

```sql
-- Insert a single book
INSERT INTO "Book" (title, author, price, condition, category, stock)
VALUES ('The Hobbit', 'J.R.R. Tolkien', 11.99, 'VERY_GOOD', 'Fiction, Fantasy', 3);

-- Insert multiple books
INSERT INTO "Book" (title, author, price, condition, category, stock)
VALUES 
  ('Book 1', 'Author 1', 10.99, 'GOOD', 'Fiction', 2),
  ('Book 2', 'Author 2', 12.99, 'LIKE_NEW', 'Non-fiction', 5);
```

### UPDATE - Modifying Data

```sql
-- Update price of a specific book
UPDATE "Book" 
SET price = 14.99 
WHERE id = 'some-book-id';

-- Update multiple fields
UPDATE "Book" 
SET price = 12.50, stock = 10 
WHERE title = '1984';

-- Update all books in a category
UPDATE "Book" 
SET stock = stock + 5 
WHERE category LIKE '%Fiction%';
```

**⚠️ Always use WHERE!** Without WHERE, UPDATE affects ALL rows:
```sql
-- DANGEROUS: Updates ALL books!
UPDATE "Book" SET price = 0;  -- Don't do this!
```

### DELETE - Removing Data

```sql
-- Delete a specific book
DELETE FROM "Book" WHERE id = 'some-book-id';

-- Delete books with no stock
DELETE FROM "Book" WHERE stock = 0;

-- Delete all books (DANGEROUS!)
DELETE FROM "Book";  -- Don't do this!
```

---

## Working with Tables

### Understanding Table Structure

Let's look at our Book table:

```sql
\d "Book"
```

**Output:**
```
Column      | Type    | Constraints
------------|---------|------------
id          | text    | PRIMARY KEY (unique identifier)
title       | text    | NOT NULL (required)
author      | text    | NOT NULL
price       | double  | NOT NULL
condition   | enum    | NOT NULL
stock       | integer | DEFAULT 1
createdAt   | timestamp | DEFAULT now()
```

**Key Concepts:**
- **PRIMARY KEY**: Unique identifier for each row (like a social security number)
- **NOT NULL**: Field must have a value
- **DEFAULT**: Value used if not specified
- **UNIQUE**: No two rows can have the same value

### Creating Tables (Understanding Prisma Schema)

In our project, we use Prisma to define tables. Here's what it means:

```prisma
model Book {
  id        String   @id @default(cuid())
  title     String
  price     Float
  stock     Int      @default(1)
}
```

**Translation to SQL:**
- `@id` = PRIMARY KEY
- `@default(cuid())` = Auto-generate unique ID
- `@default(1)` = Default value is 1
- `String` = TEXT/VARCHAR
- `Float` = DOUBLE PRECISION
- `Int` = INTEGER

### Indexes (Performance)

Indexes make queries faster:

```sql
-- Create index on title (makes title searches faster)
CREATE INDEX idx_book_title ON "Book"(title);

-- Create index on price (makes price filtering faster)
CREATE INDEX idx_book_price ON "Book"(price);
```

**When to use indexes:**
- Columns used in WHERE clauses
- Columns used for sorting (ORDER BY)
- Foreign keys

---

## Relationships and Joins

### Understanding Relationships

**One-to-Many:** One user can have many orders
```
User (1) ──→ (Many) Order
```

**Many-to-Many:** One order can have many books, one book can be in many orders
```
Order (Many) ──→ (Many) Book
(connected through OrderItem)
```

### JOIN - Combining Tables

**INNER JOIN** - Only matching rows:
```sql
-- Get orders with user information
SELECT o.id, o.total, u.email, u.name
FROM "Order" o
INNER JOIN "User" u ON o."userId" = u.id;
```

**LEFT JOIN** - All rows from left table, matching from right:
```sql
-- Get all books, even if not in any cart
SELECT b.title, c.quantity
FROM "Book" b
LEFT JOIN "CartItem" c ON b.id = c."bookId";
```

**Example: Get order details:**
```sql
SELECT 
  o.id AS order_id,
  o.total,
  o.status,
  b.title,
  oi.quantity,
  oi.price
FROM "Order" o
INNER JOIN "OrderItem" oi ON o.id = oi."orderId"
INNER JOIN "Book" b ON oi."bookId" = b.id
WHERE o.id = 'some-order-id';
```

---

## Common Operations

### Aggregations

**COUNT:**
```sql
-- Total number of books
SELECT COUNT(*) FROM "Book";

-- Books in each category
SELECT category, COUNT(*) 
FROM "Book" 
GROUP BY category;
```

**SUM, AVG, MIN, MAX:**
```sql
-- Total value of inventory
SELECT SUM(price * stock) FROM "Book";

-- Average book price
SELECT AVG(price) FROM "Book";

-- Most expensive book
SELECT MAX(price) FROM "Book";

-- Cheapest book
SELECT MIN(price) FROM "Book";
```

**GROUP BY:**
```sql
-- Average price by category
SELECT category, AVG(price) as avg_price
FROM "Book"
GROUP BY category;

-- Total stock by condition
SELECT condition, SUM(stock) as total_stock
FROM "Book"
GROUP BY condition;
```

### Subqueries

**Books more expensive than average:**
```sql
SELECT * FROM "Book"
WHERE price > (SELECT AVG(price) FROM "Book");
```

**Books that have never been ordered:**
```sql
SELECT * FROM "Book"
WHERE id NOT IN (SELECT DISTINCT "bookId" FROM "OrderItem");
```

### Transactions

Transactions ensure multiple operations succeed or fail together:

```sql
BEGIN;  -- Start transaction

UPDATE "Book" SET stock = stock - 1 WHERE id = 'book-1';
INSERT INTO "OrderItem" (orderId, bookId, quantity, price)
VALUES ('order-1', 'book-1', 1, 12.99);

COMMIT;  -- Save changes
-- OR
ROLLBACK;  -- Undo all changes
```

**Why use transactions?**
- Prevents partial updates
- Ensures data consistency
- Can undo if something goes wrong

---

## Best Practices

### 1. Always Use WHERE in UPDATE/DELETE

```sql
-- ✅ GOOD
UPDATE "Book" SET price = 10 WHERE id = 'book-1';

-- ❌ BAD (updates ALL books!)
UPDATE "Book" SET price = 10;
```

### 2. Use Parameterized Queries (Prevent SQL Injection)

**❌ BAD (vulnerable to SQL injection):**
```javascript
const query = `SELECT * FROM "Book" WHERE title = '${userInput}'`;
```

**✅ GOOD (using Prisma):**
```typescript
const books = await prisma.book.findMany({
  where: { title: userInput }
});
```

### 3. Index Frequently Queried Columns

```sql
-- If you often search by author
CREATE INDEX idx_book_author ON "Book"(author);
```

### 4. Use Appropriate Data Types

```sql
-- ✅ GOOD
price FLOAT
stock INTEGER
email VARCHAR(255)

-- ❌ BAD
price TEXT  -- Should be FLOAT
stock TEXT  -- Should be INTEGER
```

### 5. Normalize Your Data

**❌ BAD (redundant data):**
```
Order Table
-----------
id | bookTitle | bookAuthor | bookPrice | quantity
1  | "1984"    | "Orwell"   | 9.99      | 2
```

**✅ GOOD (normalized):**
```
Order Table          Book Table
-----------          -----------
id | userId          id | title | author | price
1  | 5               1  | "1984" | "Orwell" | 9.99

OrderItem Table
--------------
orderId | bookId | quantity
1       | 1      | 2
```

### 6. Use Foreign Keys

Foreign keys ensure data integrity:

```sql
-- Ensures orderId exists in Order table
ALTER TABLE "OrderItem" 
ADD CONSTRAINT fk_order 
FOREIGN KEY ("orderId") REFERENCES "Order"(id);
```

---

## Practical Exercises

### Exercise 1: Basic Queries
```sql
-- 1. Find all books under $12
-- 2. Find books by "George Orwell"
-- 3. Count books in "Fiction" category
-- 4. Find the most expensive book
```

### Exercise 2: Aggregations
```sql
-- 1. Average price by category
-- 2. Total inventory value (sum of price * stock)
-- 3. Number of books in each condition
```

### Exercise 3: Joins
```sql
-- 1. Get all orders with user emails
-- 2. Get all cart items with book details
-- 3. Get order history for a specific user
```

---

## Using Prisma (Our Project)

In this project, we use **Prisma** instead of writing raw SQL. Prisma provides:

1. **Type Safety**: TypeScript knows your data structure
2. **Auto-completion**: IDE suggests available fields
3. **Migrations**: Version control for database changes
4. **Relations**: Easy joins between tables

### Prisma vs Raw SQL

**Raw SQL:**
```sql
SELECT * FROM "Book" WHERE price < 12;
```

**Prisma:**
```typescript
const books = await prisma.book.findMany({
  where: { price: { lt: 12 } }
});
```

**Both do the same thing, but Prisma is:**
- Type-safe
- Less error-prone
- Easier to maintain
- Better for TypeScript projects

### Common Prisma Operations

```typescript
// Find all
const books = await prisma.book.findMany();

// Find one
const book = await prisma.book.findUnique({
  where: { id: 'book-id' }
});

// Create
const newBook = await prisma.book.create({
  data: {
    title: 'New Book',
    author: 'Author Name',
    price: 10.99,
    condition: 'GOOD',
    category: 'Fiction',
    stock: 5
  }
});

// Update
const updated = await prisma.book.update({
  where: { id: 'book-id' },
  data: { price: 12.99 }
});

// Delete
await prisma.book.delete({
  where: { id: 'book-id' }
});

// With relations (JOIN)
const order = await prisma.order.findUnique({
  where: { id: 'order-id' },
  include: {
    items: {
      include: {
        book: true  // Includes book details
      }
    }
  }
});
```

---

## Resources for Learning More

1. **PostgreSQL Official Docs**: https://www.postgresql.org/docs/
2. **SQL Tutorial**: https://www.w3schools.com/sql/
3. **Prisma Docs**: https://www.prisma.io/docs
4. **PostgreSQL Exercises**: https://pgexercises.com/

---

## Quick Reference Card

```sql
-- Connect
psql bookstore

-- List tables
\dt

-- Describe table
\d "TableName"

-- Select all
SELECT * FROM "Book";

-- Select with filter
SELECT * FROM "Book" WHERE price < 12;

-- Insert
INSERT INTO "Book" (title, price) VALUES ('Title', 10.99);

-- Update
UPDATE "Book" SET price = 12.99 WHERE id = 'book-id';

-- Delete
DELETE FROM "Book" WHERE id = 'book-id';

-- Count
SELECT COUNT(*) FROM "Book";

-- Join
SELECT * FROM "Order" o 
JOIN "User" u ON o."userId" = u.id;

-- Exit
\q
```

---

**Remember:** Practice makes perfect! Start with simple queries and gradually work your way up to more complex operations. The best way to learn is by doing! 🚀


