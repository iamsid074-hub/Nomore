# NOMORE — Private Cloud Media Vault (PWA)

**Your gallery deserves a break.**  
*Everything personal. One private place.*

NOMORE is a production-ready Progressive Web Application that lets you transfer photos, videos, and personal documents from your phone or computer into your own private cloud vault — with direct-to-R2 presigned & multipart uploads, SHA-256 integrity verification, magic-byte file signature checks, PostgreSQL Row Level Security, albums, search, and 30-day recovery.

---

## Architecture & Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript (`strict: true`), Tailwind CSS v4, Framer Motion, Lucide Icons
- **Authentication & Database**: Supabase Auth + PostgreSQL + Row Level Security (RLS)
- **Cloud Storage**: Cloudflare R2 (private bucket, AWS S3-compatible SDK, short-lived presigned PUT/GET & multipart uploads)
- **PWA**: Web App Manifest (`/manifest.webmanifest`), Service Worker (`/sw.js` caching app shell only), offline fallback (`/offline`), Android install prompt & iOS Safari Add-to-Home-Screen guide

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_ENDPOINT=

NEXT_PUBLIC_APP_URL=http://localhost:3000

# Optional
NOMORE_TRASH_RETENTION_DAYS=30
NOMORE_DEFAULT_QUOTA_BYTES=5368709120
```

> **Security**: Never expose `SUPABASE_SERVICE_ROLE_KEY` or `R2_SECRET_ACCESS_KEY` to the browser or commit `.env.local`.

---

## 1. Supabase Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Copy your Project URL, `anon` public key, and `service_role` secret key into `.env.local`.
3. Apply the database migration in [`supabase/migrations/202612130001_initial_schema.sql`](supabase/migrations/202612130001_initial_schema.sql) via the Supabase SQL Editor or `supabase db push`.
4. In **Authentication → URL Configuration**:
   - Set **Site URL** to `http://localhost:3000` (or your production domain).
   - Add `http://localhost:3000/auth/callback` and `https://your-domain.com/auth/callback` to **Redirect URLs**.

---

## 2. Cloudflare R2 Configuration

1. Create a **private** R2 bucket in your Cloudflare dashboard (do **not** enable public access or r2.dev public URLs).
2. Create an R2 API Token with **Object Read & Write** permissions scoped to that bucket.
3. Configure **CORS Policy** on your R2 bucket so browsers can upload directly via presigned URLs:

```json
[
  {
    "AllowedOrigins": [
      "http://localhost:3000",
      "https://your-production-domain.com"
    ],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["Content-Type", "Content-Length", "ETag"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

> **Important**: `ExposeHeaders: ["ETag"]` is required for browser-to-R2 multipart uploads.

---

## 3. Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Scripts

- `npm run dev` — Start development server
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Build for production
- `npm run start` — Start production server
- `npx vitest run` — Run unit and API authorization tests

---

## 4. Production Deployment (Vercel)

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add all environment variables from `.env.example` in Vercel Project Settings (set `NEXT_PUBLIC_APP_URL` to your `https://` production URL).
4. Update your R2 CORS `AllowedOrigins` and Supabase Redirect URLs to include your production domain.
5. Deploy.
