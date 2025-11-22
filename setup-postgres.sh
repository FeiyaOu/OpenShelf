#!/bin/bash

echo "🚀 PostgreSQL Setup Script"
echo "=========================="
echo ""

# Check if PostgreSQL is installed
if command -v psql &> /dev/null; then
    echo "✅ PostgreSQL is already installed!"
    psql --version
else
    echo "❌ PostgreSQL not found. Installing via Homebrew..."
    echo ""
    echo "Please run this command manually:"
    echo "  brew install postgresql@16"
    echo ""
    echo "Then run this script again."
    exit 1
fi

echo ""
echo "📦 Starting PostgreSQL service..."
brew services start postgresql@16 2>/dev/null || brew services restart postgresql@16

echo ""
echo "⏳ Waiting for PostgreSQL to start..."
sleep 3

echo ""
echo "🗄️  Creating database 'bookstore'..."
createdb bookstore 2>/dev/null && echo "✅ Database 'bookstore' created!" || echo "⚠️  Database might already exist (that's okay)"

echo ""
echo "✅ Setup complete!"
echo ""
echo "📝 Next steps:"
echo "1. Update your .env file with the correct DATABASE_URL"
echo "2. Default connection string format:"
echo "   DATABASE_URL=\"postgresql://$(whoami):@localhost:5432/bookstore?schema=public\""
echo ""
echo "3. Then run:"
echo "   npm run db:generate"
echo "   npm run db:migrate"
echo "   npm run db:seed"

