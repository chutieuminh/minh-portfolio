# Trần Ngọc Minh — Portfolio & CRM Frontend (Next.js App Router)

Production-ready Frontend for **tranngocminh.com**, built according to `BA_Portfolio_Tran_Ngoc_Minh.docx` (BRD & SRS v1.0).

## Technology Stack

- **Next.js 15 (App Router)** + **React 19** + **TypeScript (strict)**
- **Tailwind CSS** with monochrome Design Tokens (`src/styles/tokens.css`)
- **GSAP + ScrollTrigger + Flip** for purposeful editorial motion with `prefers-reduced-motion` and cleanup
- **React Hook Form + Zod** for type-safe validation and attachment upload progress
- **Recharts** for first-party Admin Dashboard analytics
- **Lucide React** for unified iconography
- **Bilingual EN / VI** (`en` default, persisted in localStorage + cookie) & **Light / Dark Mode** (zero-FOUC init script)

## Running Locally

```powershell
cd frontend
copy .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3001` after starting the API using the [workspace README](../README.md).

### Environment Variables

| Variable | Description |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public canonical domain (e.g. `https://tranngocminh.com`) |
| `NEXT_PUBLIC_API_BASE_URL` | Browser API base URL. The default `/api/v1` shares the site origin. |
| `INTERNAL_API_BASE_URL` | Next.js server API URL for metadata, sitemap and the dev rewrite. |
| `NEXT_PUBLIC_USE_MOCK_API` | `true` for local dev preview without Backend; **ignored in production builds** |

## Route Map

### Public Routes
- `/` — Home (Hero Timeline, Bento Grid, Technical Stack, Featured Projects, Experience Timeline, Services, GitHub Activity, CTA)
- `/about` — About, Engineering Principles, Skills, Education, Certifications
- `/projects` — Search, Category/Tech/Featured filters, GSAP Flip Grid/List switcher
- `/projects/[slug]` — Full 11-section Case Study + Related Projects
- `/experience` — Career Timeline, Education, Certifications
- `/services` — Website Design, Web Development, Website Deployment, Website Maintenance
- `/contact` — Project Brief & General Contact form with private attachment upload progress
- `/resume` — Bilingual Online CV, PDF download tracking, Print view

### Admin Routes (`noindex, nofollow`)
- `/admin/login`
- `/admin/dashboard`
- `/admin/profile`
- `/admin/projects`
- `/admin/skills`
- `/admin/experience`
- `/admin/education`
- `/admin/certifications`
- `/admin/services`
- `/admin/resume`
- `/admin/customers`
- `/admin/inquiries` (6-stage CRM: New → Consulting → Quoted → In Progress → Completed / Cancelled)
- `/admin/media`
- `/admin/seo`
- `/admin/settings`

## Express.js REST API Contract

Browser requests use [the shared API client](src/lib/api/client.ts) and include the owner cookie for authenticated requests. Next.js uses the internal API origin for server-side SEO, canonical redirects and the sitemap. Contacts use multipart `files` and an `Idempotency-Key` that is reused on a retry. CV and media forms send actual file bytes.

See the [REST contract](../docs/API.md) or open `/api/v1/docs` when Express is running.

## Verification Commands

```powershell
npm run typecheck
npm run lint
npm run build
```
