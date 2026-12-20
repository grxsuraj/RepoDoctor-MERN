# RepoDoctor — Repository Readiness Inspector

A MERN application that helps developers inspect public GitHub repositories before attempting local setup. It reads repository metadata, file paths, npm manifests and lockfiles, then compares direct dependency versions with the npm registry. It never clones, installs or executes code from an inspected repository.

This is an independently implemented, AI-assisted MERN project for the Frigga Cloud Labs software developer internship assessment, developed by Suraj Pathan. ChatGPT assisted with the initial implementation; CodeZero was used for codebase exploration, startup debugging, scanner improvements, and integration verification.

## Features

- Email registration and sign-in, using salted scrypt password hashes and short-lived JWTs.
- Public GitHub repository URL validation and static inspection.
- Nested npm manifest discovery, excluding generated directories.
- Weighted setup readiness score, per-check explanations and action recommendations.
- Direct dependency version comparisons from npm lockfiles or exact declared versions. Missing evidence stays unavailable rather than being guessed.
- One retry for transient npm registry failures; rate limit and timeout handling.
- MongoDB history, scoped to the signed-in user.
- Responsive React dashboard with scan history and individual reports.

## Technology stack

- **Frontend:** React, Vite, JavaScript and CSS.
- **Backend:** Node.js, Express and JavaScript.
- **Database:** MongoDB Atlas / MongoDB with Mongoose.
- **Authentication:** salted scrypt password hashing and HS256 JWT.
- **External data:** GitHub REST API and npm Registry API.
- **Testing:** Node.js built-in test runner with mocked external responses.

## Architecture

```mermaid
flowchart LR
    U[Browser - React / Vite] -->|JSON API + JWT| S[Node / Express]
    S --> M[(MongoDB: users and reports)]
    S --> C[Static scan service]
    C --> G[GitHub REST API]
    C --> N[npm Registry API]
    C --> R[Weighted checks and recommendations]
    R --> S
```

| Location | Responsibility |
|---|---|
| server/src/index.js | API routes, auth, validation, MongoDB, app startup |
| server/src/scan.js | GitHub fetching, manifest discovery, npm comparison, scoring |
| server/test/scan.test.js | Unit and mocked scan regression tests |
| client/src/main.jsx | React authentication, inspector, report and history |
| client/src/style.css | Responsive styling |

## Local setup (Windows PowerShell)

Requirements: Node 22.12+ (or Node 20.19+), npm, MongoDB Atlas or local MongoDB. If PowerShell blocks npm.ps1, use npm.cmd instead.

Clone this repository, then run the following from the project root:

```powershell
cd server
Copy-Item .env.example .env
notepad .env
npm.cmd ci
npm.cmd run dev
```

Use your own MongoDB connection URI. Prefer a separate database such as repodoctor_independent. Never paste credentials into the README or commit .env. If credentials were previously shared, rotate them first. Generate a JWT secret locally (do not share its output):

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Set JWT_SECRET to that value. Keep CLIENT_ORIGIN=http://localhost:5173 and PORT=5000 for the default Vite proxy. Ensure your current IP is authorized in Atlas. If Atlas SRV lookups fail on your network and you have confirmed alternate DNS works, optionally set MONGO_DNS_SERVERS=8.8.8.8,8.8.4.4 (or your trusted permitted resolvers); leave it empty otherwise.

GITHUB_TOKEN is optional for public repositories; a minimally scoped token increases API limits. No Gemini key is needed.

Open a second terminal at the project root:

```powershell
cd client
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173. For a deployed frontend set VITE_API_URL to the backend API base (including /api) at build time, and configure CLIENT_ORIGIN on the server. Serve production traffic over HTTPS.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | /api/health | Service and database status |
| POST | /api/auth/register | Register {email,password} |
| POST | /api/auth/login | Authenticate {email,password} |
| POST | /api/scans | Authenticated scan {url} |
| GET | /api/scans | Most recent 50 reports belonging to user |
| GET | /api/scans/:id | Retrieve saved report belonging to user |

Protected routes require Authorization: Bearer TOKEN. The demo holds the token in sessionStorage and expires tokens after two hours.

## Scoring

Each check has a published weight, totaling 100 potential points: README (10), license (8), ignore rules (8), npm manifests (12), lockfiles (12), launch commands (12), frontend build (10), test scripts (10), environment templates (8), dependency freshness (10).

Passed checks earn their full weight. Warnings earn zero. Unavailable and non-applicable checks are excluded from the denominator. The result is round(earned / applicable weight × 100). There is no score if no checks are assessable. A warning is a setup suggestion, not a proof of a bug or security vulnerability.

## Tests and final verification

```powershell
npm.cmd test --prefix server
npm.cmd run build --prefix client
```

Automated scanner tests use mocked network responses, not live external services. The final scanner test suite was run independently against the source retrieved from GitHub on 20 December 2026: **15 passed, 0 failed**. See [TEST-RESULTS.txt](TEST-RESULTS.txt).

The developer confirmed MongoDB Atlas connection and a live scan of ServerPulse through the web interface. CodeZero also reported a live five-workflow integration check using two temporary accounts against the running API and MongoDB: invalid URL (400), unauthenticated requests (401), scan creation (201), owner retrieval/history, and cross-user report denial (404). The integration run was reported by CodeZero; it is not a separately rerun independent integration test.

## Example report

A local scan of [ServerPulse](https://github.com/grxsuraj/ServerPulse) on 20 December 2026 produced **61/100** (56 of 92 applicable points), discovered one nested npm manifest and compared five direct dependencies. The README, npm manifest, lockfile, launch and build checks passed; license, root ignore rules, test command and dependency freshness needed attention. The environment template check was not applicable. Version comparisons are a point-in-time observation and may change. The readiness score is not a security or runtime audit.

The repository can be demonstrated locally using the setup steps above.

## Known limitations

- Public GitHub repositories only; GitHub/npm network availability and rate limits affect results.
- Static readiness heuristics, not a vulnerability scanner or a guarantee an application builds or runs.
- Checks are limited to twelve npm manifests, eighty direct dependency entries and 1.5 MB per manifest or lockfile. Truncated or incomplete evidence is reported.
- No execution of source code; no Python/pip version comparison, transitive dependency audit, yarn/pnpm lockfile parsing, or complex semver/workspace range resolution. Stable exact versions only; unresolvable ranges and prereleases are unavailable. Nested manifests without their own adjacent lockfile are not associated with a root workspace lockfile.
- The latest registry release may include breaking changes; upgrades require independent compatibility testing.
- In a multi-instance production deployment, replace the in-memory rate limiter, add operational monitoring and consider stronger authentication/session management.
- Local development needs a reachable MongoDB server; live integration must be checked with your own configuration.

## CodeZero documentation

Four actual CodeZero activities are documented in [CODEZERO-WORKLOG.md](CODEZERO-WORKLOG.md): architecture inspection, JWT/MongoDB startup debugging, version comparison fixes and regression tests, and live API integration checks. The worklog distinguishes the developer's and independent test verification from CodeZero-reported results.
