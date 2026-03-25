# EMS Frontend

Next.js frontend for the Employee Management System.

## Current Scope

- Email/password login with backend session restore
- Google sign-in entry flow
- Admin dashboard with user lifecycle controls
- Manager and employee dashboards with protected access shells

## Commands

```bash
npm run dev
npm run lint
npm run build
```

## Environment

Create `.env.local` with the values used by your backend environment:

```bash
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_GOOGLE_SSO_START_URL=http://localhost:8080/oauth2/authorization/google
```

## Notes

- Access tokens stay in memory and refresh through the backend refresh cookie.
- Protected pages use a shared role guard to avoid duplicating auth redirect logic.
