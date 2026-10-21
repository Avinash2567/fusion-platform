# FUSION Platform

FUSION is organized as a monorepo containing the Spring Boot backend and React frontend.

## Repository structure

```text
fusion-platform/
├── backend/   # Spring Boot application; Maven
├── frontend/  # React, Vite, TypeScript, Tailwind CSS, React Router
├── .gitignore
└── README.md
```

The backend and frontend retain their own module-level configuration files.

## Prerequisites

- Java 17 or later
- Node.js and npm
- Network access may be needed for Maven or npm to download uncached dependencies.

The backend includes Maven Wrapper scripts, so a separate Maven installation is not required.

## Frontend

From the repository root, in PowerShell:

```powershell
Set-Location frontend
Copy-Item .env.example .env
npm ci
npm run dev
```

The example environment file configures `VITE_API_BASE_URL` and `VITE_CURRENCY`. Review and adjust local values if needed; do not put secrets in frontend variables because Vite-exposed variables are available to client-side code.

The development server is configured for `http://localhost:5173`.

Available checks:

```powershell
npm run typecheck
npm run build
```

There is no test script defined in the frontend package configuration.

## Backend

Set `JWT_SECRET` in the local process environment before starting the backend. Set `GEMINI_API_KEY` as well when using backend functionality that requires the Gemini API. Keep these values out of tracked files and source control.

From the repository root, in PowerShell:

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

The frontend documentation expects the backend at `http://localhost:8080`.

Run backend tests:

```powershell
.\mvnw.cmd test
```

Build/package the backend:

```powershell
.\mvnw.cmd package
```

The Maven Wrapper may need network access to obtain Maven or project dependencies that are not already cached.

### JWT test configuration

The reviewed test run reported application-context errors because the effective JWT signing key was empty or too short. JJWT requires an HMAC key of at least 256 bits. Before running tests, configure `JWT_SECRET` locally with a test-only value that meets the requirement as interpreted by the application. Do not reuse a production secret or commit the test value.

## Build verification status

Build and test results depend on the local environment. No successful build is implied by these instructions.
