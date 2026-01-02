# Q&A: Migrate Neon shared DB order

## User question
so now, with our discussion, give me the exact order of how to migrate to Neon DB in which dev and deploy share the same DB

## Assistant answer (exact)
**Exact order (Neon DB is shared for dev + deploy)**  
Goal: create migration files safely, apply them to Neon, then deploy to Vercel.

**A. One-time initial setup (recommended safest path)**  
1) Set `DATABASE_URL` locally to the Neon connection string (the *same* one you’ll use on Vercel).  
2) Generate Prisma client (optional but good hygiene):  
- `npm run db:generate`  
3) Create migration files **without applying anything yet** (safe when DB is “prod-like”):  
- `npx prisma migrate dev --create-only --name init`  
   - This creates `prisma/migrations/**` in your repo.  
4) Commit migration files + schema:  
- `git add prisma/schema.prisma prisma/migrations`  
- `git commit -m "Add initial Prisma migration"`  
- `git push`  

5) Apply those committed migrations to Neon (do this once):  
- `npx prisma migrate deploy`  
   - This reads the migrations folder and updates Neon schema.

6) (Optional but recommended) Seed admin into Neon:  
- `ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="yourpassword" npm run seed:admin`  
7) Verify admin exists:  
- `ADMIN_EMAIL="admin@example.com" npm run verify:admin`

**B. Configure Vercel (so future deploys keep schema in sync)**  
8) In Vercel → Project → Env Vars, set:  
- `DATABASE_URL` = Neon URL  
- `JWT_SECRET` = your secret  
(and any others you need)

9) Ensure build runs migrations before building Next:  
- `build`: `prisma migrate deploy && prisma generate && next build`

**C. From now on (when you change schema again)**  
10) When you modify `prisma/schema.prisma`, create a new migration file locally (still “create-only”):  
- `npx prisma migrate dev --create-only --name <meaningful_name>`  
11) Commit + push migrations.  
12) Deploy to Vercel → Vercel runs `prisma migrate deploy` automatically during build and updates Neon.

**Key rule for shared DB**  
- Use `migrate dev --create-only` to *generate* migrations.  
- Use `migrate deploy` to *apply* migrations to the shared Neon DB (locally once, and/or on Vercel every deploy).
