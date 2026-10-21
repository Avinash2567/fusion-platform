# FUSION frontend

React 19 + Vite + TypeScript + Tailwind CSS 4 + React Router 7.

## Run

```bash
cp .env.example .env     # optional, defaults shown inside
npm install
npm run dev              # http://localhost:5173  (must be 5173 or 3000: backend CORS)
```

Backend: start the Spring Boot app on `http://localhost:8080` with `JWT_SECRET` and
`GEMINI_API_KEY` set. In development, `/_ui` shows the component library.

## Structure

```
src/
  api/          types.ts (mirrors DTOs) · client.ts (fetch, JWT, errors) · one module per controller
  auth/         session.ts (storage + JWT expiry) · AuthContext.tsx · RouteGuards.tsx
  components/
    ui/         Button, Input, Select, Textarea, Card, Badge, StatusBadge, Modal, Feedback
    layout/     Navbar, Sidebar, UserMenu, Footer, Layouts (PublicLayout, AppShell), navConfig
  pages/        Home, Login, Register, Placeholder, Forbidden, NotFound, DesignSystem (dev only)
  lib/          cn, format (money/date), labels
```

## Conventions

- Every request goes through `api/client.ts`; pages never call `fetch`.
- A 401 on an authenticated call signs the user out. Login/register 401s do not.
- Spring's `message` is often blank (no global exception handler), so `ApiError` falls back to
  readable text per status code.
- AI endpoints return HTTP 200 on failure; check for empty `matches`, a rate of 0, or a null `issue`.
- Currency is not stored by the backend. Display currency comes from `VITE_CURRENCY`.
