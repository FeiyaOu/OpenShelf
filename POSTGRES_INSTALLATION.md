# PostgreSQL Installation & Setup for This Project

This document details the step-by-step process used to install and configure PostgreSQL for the Bookstore project.

## Installation Steps

### Step 1: Install PostgreSQL via Homebrew

```bash
brew install postgresql@16
```

**What happened:**
- Homebrew downloaded and compiled PostgreSQL version 16.10 from source
- This process took several minutes as it compiled all dependencies
- PostgreSQL was installed to `/opt/homebrew/Cellar/postgresql@16/`

**Note:** The installation was already in progress from a previous attempt, so we waited for it to complete.

### Step 2: Link PostgreSQL to System PATH

```bash
brew link postgresql@16
```

**What happened:**
- Created 1685 symlinks to make PostgreSQL commands available system-wide
- PostgreSQL binaries are now accessible at `/opt/homebrew/opt/postgresql@16/bin/`

**To make it permanent, add to `~/.zshrc`:**
```bash
export PATH="/opt/homebrew/opt/postgresql@16/bin:$PATH"
```

### Step 3: Initialize the Database Cluster

```bash
initdb /opt/homebrew/var/postgresql@16
```

**What happened:**
- Created a new PostgreSQL database cluster (a collection of databases)
- Set up the data directory at `/opt/homebrew/var/postgresql@16`
- Created default configuration files and system tables

### Step 4: Start PostgreSQL Service

```bash
brew services start postgresql@16
```

**What happened:**
- Started PostgreSQL as a background service using macOS LaunchAgent
- PostgreSQL server is now running and listening on port 5432
- The service will automatically start on system boot

**Service management commands:**
- Start: `brew services start postgresql@16`
- Stop: `brew services stop postgresql@16`
- Restart: `brew services restart postgresql@16`
- Check status: `brew services list | grep postgresql`

### Step 5: Create the Bookstore Database

```bash
createdb bookstore
```

**What happened:**
- Created a new database named `bookstore`
- This database will store all our application data (books, users, orders, etc.)
- The database is empty until we run migrations

**Note:** The default PostgreSQL user is your macOS username (`oufeiya` in this case).

### Step 6: Configure Environment Variables

Updated `.env` file with PostgreSQL connection string:

```env
DATABASE_URL="postgresql://oufeiya:@localhost:5432/bookstore?schema=public"
```

**Connection string breakdown:**
- `postgresql://` - Protocol
- `oufeiya` - Username (your macOS username)
- `@` - No password (empty password)
- `localhost:5432` - Host and port
- `bookstore` - Database name
- `?schema=public` - Default schema name

### Step 7: Generate Prisma Client

```bash
npm run db:generate
```

**What happened:**
- Prisma read the `schema.prisma` file
- Generated TypeScript types and client code based on our database schema
- Created Prisma Client in `node_modules/@prisma/client`

### Step 8: Create Database Tables

```bash
npx prisma db push
```

**What happened:**
- Prisma analyzed the schema and created all tables in PostgreSQL:
  - `User` - User accounts
  - `Book` - Book inventory
  - `CartItem` - Shopping cart items
  - `Order` - Customer orders
  - `OrderItem` - Items in each order
- Created relationships, indexes, and constraints
- Set up foreign keys between tables

**Alternative method (migrations):**
```bash
npx prisma migrate dev --name init
```
(We used `db push` instead because it's simpler for initial setup)

### Step 9: Seed the Database

```bash
npm run db:seed
```

**What happened:**
- Ran the seed script (`prisma/seed.ts`)
- Inserted 10 books into the `Book` table:
  1. The Great Gatsby
  2. To Kill a Mockingbird
  3. 1984
  4. Pride and Prejudice
  5. The Catcher in the Rye
  6. Harry Potter and the Sorcerer's Stone
  7. The Lord of the Rings
  8. Sapiens
  9. The Alchemist
  10. Educated

## Verification

To verify everything is working:

```bash
# Check PostgreSQL is running
pg_isready

# Connect to database
psql bookstore

# View books
psql bookstore -c "SELECT title, author, price FROM \"Book\";"
```

## Project Structure

After setup, the following was created:

```
Backend_practice1/
├── .env                    # Database connection string
├── prisma/
│   ├── schema.prisma       # Database schema definition
│   ├── seed.ts             # Seed script with 10 books
│   └── migrations/         # Migration history (if using migrations)
└── node_modules/
    └── @prisma/
        └── client/          # Generated Prisma Client
```

## Troubleshooting

### PostgreSQL not starting?
```bash
brew services restart postgresql@16
```

### Can't connect to database?
- Check if PostgreSQL is running: `brew services list`
- Verify database exists: `psql -l`
- Check connection string in `.env`

### Permission denied?
- Make sure you're using your macOS username in the connection string
- Try: `psql postgres` to test basic connection

## Next Steps

1. **Start development server:**
   ```bash
   npm run dev
   ```

2. **View your books:**
   - Visit http://localhost:3000/books
   - You should see all 10 seeded books

3. **Implement backend APIs:**
   - All API routes in `/src/app/api/` are ready
   - Follow the TODO comments to implement each endpoint

4. **Use Prisma Studio (GUI for database):**
   ```bash
   npm run db:studio
   ```
   Opens a web interface to view and edit your database.

## Summary

✅ PostgreSQL 16.10 installed  
✅ Database cluster initialized  
✅ Service running on port 5432  
✅ `bookstore` database created  
✅ All tables created via Prisma  
✅ 10 books seeded  
✅ Ready for development!


