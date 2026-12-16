# FUSION

FUSION is an artisan and worker co-op marketplace with 90/10 co-op escrow allocation. It provides role-based Customer, Worker, and Admin portals, dispute resolution, welfare claims, skill certificates, a service catalog, booking chat, and a Gemini AI Copilot.

## Tech stack

| Area | Technologies |
| --- | --- |
| Backend | Java 17, Spring Boot, Spring Security (JWT), H2, JPA |
| AI | LangChain4j (Gemini) |
| Frontend | React, TypeScript, Vite, Tailwind CSS |

## Repository structure

```text
fusion-platform/
├── backend/   # Spring Boot application and Maven Wrapper
└── frontend/  # React application, TypeScript, Vite, and Tailwind CSS
```

## Quick start

Prerequisites: Java 17, Node.js 20 or later, and npm.

Set the backend environment variables locally. Replace the placeholders with your own values; do not commit secrets. `GEMINI_API_KEY` is needed for Gemini features.

PowerShell:

```powershell
$env:GEMINI_API_KEY = "<your-gemini-api-key>"
$env:JWT_SECRET = "<your-local-jwt-secret>"
```

Start the backend from the `backend/` directory:

```bash
./mvnw spring-boot:run
```

In another terminal, start the frontend from the `frontend/` directory:

```bash
npm install && npm run dev
```

## Seeded demo accounts

The backend seeds the following demo users when the database is empty:

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@fusion.coop` | `Admin@123` |
| Worker | `krish@fusion.coop` | `Worker@123` |
| Worker | `pavan@fusion.coop` | `Worker@123` |
| Worker | `rishi@fusion.coop` | `Worker@123` |
| Customer | `customer1@fusion.coop` | `Customer@123` |
| Customer | `customer2@fusion.coop` | `Customer@123` |

These are development demo credentials; change or disable seed data before deploying to a shared or production environment.
