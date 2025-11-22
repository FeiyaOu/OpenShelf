# PostgreSQL Setup Guide

## Installation Options

### Option 1: Homebrew (Recommended for macOS)

1. **Install PostgreSQL:**
   ```bash
   brew install postgresql@16
   ```

2. **Start PostgreSQL service:**
   ```bash
   brew services start postgresql@16
   ```

3. **Create the database:**
   ```bash
   createdb bookstore
   ```

4. **Update your `.env` file:**
   ```env
   DATABASE_URL="postgresql://YOUR_USERNAME:@localhost:5432/bookstore?schema=public"
   ```
   
   Replace `YOUR_USERNAME` with your macOS username (run `whoami` to find it).
   
   If you set a password for PostgreSQL, use:
   ```env
   DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/bookstore?schema=public"
   ```

### Option 2: PostgreSQL.app (GUI Application)

1. Download from: https://postgresapp.com/
2. Install and launch the app
3. Click "Initialize" to create a new server
4. The default connection will be:
   ```env
   DATABASE_URL="postgresql://postgres:@localhost:5432/bookstore?schema=public"
   ```

### Option 3: Docker (If you have Docker installed)

```bash
docker run --name bookstore-postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=bookstore \
  -p 5432:5432 \
  -d postgres:16

# Then use this connection string:
# DATABASE_URL="postgresql://postgres:postgres@localhost:5432/bookstore?schema=public"
```

## After Installation

Once PostgreSQL is installed and running:

1. **Generate Prisma Client:**
   ```bash
   npm run db:generate
   ```

2. **Create database tables:**
   ```bash
   npm run db:migrate
   ```

3. **Seed the database with 10 books:**
   ```bash
   npm run db:seed
   ```

## Verify Installation

Test your connection:
```bash
psql bookstore -c "SELECT version();"
```

## Troubleshooting

### PostgreSQL not starting?
```bash
brew services list
brew services restart postgresql@16
```

### Can't connect to database?
- Check if PostgreSQL is running: `brew services list`
- Verify database exists: `psql -l`
- Check your `.env` file has the correct connection string

### Permission denied?
- Make sure your user has access to PostgreSQL
- Try: `psql postgres` to test connection
- You might need to create a PostgreSQL user

## Quick Setup Script

You can also use the provided script:
```bash
./setup-postgres.sh
```

This script will:
- Check if PostgreSQL is installed
- Start the PostgreSQL service
- Create the `bookstore` database
- Show you the connection string to use

