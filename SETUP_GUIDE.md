# Quick Setup Guide - Phase 1 Completion

## ✅ Already Completed
- [x] Next.js project initialized
- [x] Dependencies installed
- [x] Database schema created
- [x] `.env.local` file created

## 🔧 Remaining Steps

### Step 1: Update Database Connection

Edit `.env.local` and update the `DATABASE_URL` with your PostgreSQL credentials:

```bash
DATABASE_URL="postgresql://username:password@localhost:5432/pawie_dev"
```

**Common PostgreSQL defaults:**
- Username: `postgres`
- Password: (your PostgreSQL password, or empty if not set)
- Port: `5432`
- Database: `pawie_dev` (we'll create this)

### Step 2: Create Database

**Option A: Using PostgreSQL command line (if in PATH)**
```bash
createdb -U postgres pawie_dev
```

**Option B: Using psql**
```bash
psql -U postgres
CREATE DATABASE pawie_dev;
\q
```

**Option C: Using pgAdmin or another GUI tool**
- Open pgAdmin
- Right-click "Databases" → Create → Database
- Name: `pawie_dev`
- Click Save

### Step 3: Push Database Schema

Once the database exists, push the schema:

```bash
npm run db:push
```

This will create all tables in your database.

### Step 4: Verify Setup

**Check database tables:**
```bash
npm run db:studio
```
This opens Drizzle Studio in your browser where you can see all tables.

**Start development server:**
```bash
npm run dev
```

Visit http://localhost:3000 - you should see "Pawie 🐾 Welcome to Pawie"

## Troubleshooting

### PostgreSQL not found
If `createdb` or `psql` commands don't work:
1. Make sure PostgreSQL is installed
2. Add PostgreSQL bin directory to PATH:
   - Windows: `C:\Program Files\PostgreSQL\14\bin` (or your version)
   - Add to System Environment Variables → Path

### Database connection error
- Check PostgreSQL is running (Windows: Services → PostgreSQL)
- Verify credentials in `.env.local`
- Try connecting manually: `psql -U postgres -d pawie_dev`

### Schema push fails
- Make sure database exists first
- Check `DATABASE_URL` is correct
- Ensure PostgreSQL user has CREATE TABLE permissions

## Quick Commands Reference

```bash
# Setup environment (already done)
npm install

# Create database (choose one method above)

# Push schema
npm run db:push

# View database
npm run db:studio

# Start dev server
npm run dev

# Type check
npm run type-check

# Lint
npm run lint
```

## Next Phase

Once all steps are complete, you're ready for [Phase 2: Authentication](./docs/phases/DEVELOPMENT_PHASE_02_AUTHENTICATION.md)!


