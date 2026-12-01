# MoveSync Admin

Administrator web portal (Next.js 16 · Tailwind 4 · shadcn/ui · Clerk · TanStack Query · Axios · React Hook Form + Zod).

## Setup

```bash
pnpm install
cp .env.example .env.local   # fill in the Clerk keys and API URL
pnpm dev                     # http://localhost:3001
```

| Variable | Notes |
|---|---|
| `NEXT_PUBLIC_API_URL` | NestJS base including `/api`, e.g. `http://localhost:9000/api` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Same Clerk instance as the server |
| `CLERK_SECRET_KEY` | Server-only, used by `src/proxy.ts` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | `/sign-in` |

Add `http://localhost:3001` to `DEVELOPMENT_ORIGIN` in `server/.env` so CORS allows the portal.

## Administrator accounts

There is no sign-up. Admins are provisioned by the server seed:

```bash
cd server
# server/.env: ADMIN_SEED_EMAIL, ADMIN_SEED_PASSWORD, optional ADMIN_SEED_FULL_NAME
pnpm prisma:deploy
pnpm seed:admin
pnpm seed:dev-applications   # optional sample applications, refuses NODE_ENV=production
```

`seed:admin` creates the Clerk user only if it doesn't exist, never changes an existing password, and refuses to promote a non-admin account.

## Access model

- `src/proxy.ts` redirects signed-out visitors to `/sign-in` (optimistic check only).
- `AdminGate` calls `GET /api/v1/admins/me`; a non-admin or suspended account is signed out.
- Every `/api/v1/driver-applications` and `/api/v1/notifications` endpoint is enforced by the server's `RolesGuard` (`@Roles('admin')`).
- Drivers submit and resubmit from the mobile app (`/api/v1/drivers/me/application`); each submission notifies every active admin.

## Structure

```
src/app/(auth)        sign-in, forgot-password, reset-password
src/app/(admin)       dashboard, applications, applications/[id], placeholder modules
src/features/auth     Clerk flows, admin gate, admin session
src/features/applications   services, hooks, schemas, list + review UI
src/features/dashboard      stat cards, recent applications
src/features/notifications  header bell: polls GET /api/v1/notifications every 30 s
src/lib/api           Axios client, envelope parsing, ApiError
```
