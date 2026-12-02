# Secret Santa — Mobile-First Gift Exchange Platform

A playful, mobile-first Secret Santa web application built with **Next.js App Router**, **TypeScript**, **Tailwind CSS**, **Prisma ORM (SQLite locally)**, **Framer Motion**, **React Hook Form + Zod**, and **Zustand**.

## Features

- **Festive Claymorphism UI**: Coral, warm blush, snow blue, mint, and gift gold palette with **DM Serif Display** & **Nunito** typography and bespoke 3D clay-style Christmas illustrations.
- **Multi-Step Event Creation (`/create`)**: Set event name, organiser, date, budget, capacity, and wishlist toggle with unique slug generation.
- **Event Dashboard (`/event/[slug]`)**: Copy invitation link, WhatsApp share, manage participants & exclusions, edit event details before drawing, and trigger or reset the Secret Santa draw.
- **Secret Santa Assignment Engine**: Randomized backtracking derangement solver with exclusion support and strict validation.
- **One-Time Secret Code Reveal (`/reveal`)**:
  - Cryptographically generated 4-digit reveal codes stored only as HMAC-SHA256 hashes.
  - Ownership verified against the participant's access pass.
  - Atomic Prisma `$transaction` + conditional `updateMany` ensures each code can only be redeemed once, even under concurrent requests.
  - Animated gift opening + confetti celebration.
- **Code-Protected Join Links**: Hosts can optionally protect an event invite with a 4-digit join code.
- **Host Privacy Until Event Ends**: Admins cannot view who is gifting whom until they explicitly click **End Event**.
- **Private Wishlists (`/wishlist`)**: Participants add gift ideas, links, and priorities; only their assigned Secret Santa can view their wishlist after revealing.

---

## Local Development Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (already pre-configured for local SQLite):

```bash
cp .env.example .env
```

`.env`:
```env
DATABASE_URL="file:./dev.db"
APP_SECRET="secret-santa-local-dev-hmac-secret-change-in-prod"
```

### 3. Run Prisma migrations and generate client

```bash
npx prisma migrate dev
npx prisma generate
```

### 4. Seed sample events (optional)

```bash
npx prisma db seed
```

This creates two demo events:
- **Open Event**: `http://localhost:3000/event/office-secret-santa-2026` (Organiser token: `demo-organiser-office-2026`)
- **Drawn Event**: `http://localhost:3000/event/cozy-family-exchange-2026`
  - Sample Participant Pass (Hannah): `pass-family-hannah-2026`
  - Sample One-Time Reveal Code (Hannah): `2026`

### 5. Start the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Architecture Overview

- `src/repositories/` — Pure Prisma data-access layer (`event.repository.ts`, `participant.repository.ts`, `assignment.repository.ts`). No UI or route directly calls Prisma.
- `src/services/` — Business logic (`event.service.ts`, `participant.service.ts`, `draw.service.ts`, `reveal.service.ts`, `wishlist.service.ts`).
- `src/lib/security/tokens.ts` — Cryptographic token/code generation and HMAC-SHA256 hashing.
- `src/lib/validations/schemas.ts` — Shared Zod validation schemas.

---

## Migrating to Supabase PostgreSQL

The Prisma schema (`prisma/schema.prisma`) uses 100% PostgreSQL-compatible column types (`String`, `Int`, `Boolean`, `DateTime`, `cuid()`) and contains zero SQLite-specific SQL.

To switch from local SQLite to Supabase PostgreSQL later:

1. **Create a Supabase project** and copy the **Connection Pooling (Transaction)** URI and **Direct Connection** URI from *Project Settings → Database*.
2. **Update `.env`**:
   ```env
   DATABASE_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
   DIRECT_URL="postgresql://postgres.[PROJECT-REF]:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"
   APP_SECRET="your-production-64-char-random-secret"
   ```
3. **Update `prisma/schema.prisma` datasource**:
   ```prisma
   datasource db {
     provider  = "postgresql"
     url       = env("DATABASE_URL")
     directUrl = env("DIRECT_URL")
   }
   ```
4. **Reset local SQLite migration history & create a PostgreSQL migration**:
   ```bash
   rm -rf prisma/migrations
   npx prisma migrate dev --name init_postgres
   npx prisma generate
   ```
5. **Deploy**: Run `npx prisma migrate deploy` in your production CI/CD pipeline before starting Next.js.
