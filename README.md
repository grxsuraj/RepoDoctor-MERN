<div align="center">

# 🩺 RepoDoctor

### Know what's inside before you run it.

**A MERN-powered readiness inspector for public GitHub repositories.**  
Understand setup gaps, dependency freshness and practical next steps — without executing repository code.

[![Launch live demo](https://img.shields.io/badge/LAUNCH_LIVE_DEMO-8B5CF6?style=for-the-badge&logo=vercel&logoColor=white)](https://repo-doctor-mern.vercel.app/)
[![API health](https://img.shields.io/badge/API_HEALTH-059669?style=for-the-badge&logo=render&logoColor=white)](https://repodoctor-api-ruze.onrender.com/api/health)
[![Development worklog](https://img.shields.io/badge/DEVELOPMENT_WORKLOG-313244?style=for-the-badge&logo=github&logoColor=white)](CODEZERO-WORKLOG.md)

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-API-161B22?style=flat-square&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-00684A?style=flat-square&logo=mongodb&logoColor=white)
![CodeZero](https://img.shields.io/badge/AI_assisted-CodeZero-8B5CF6?style=flat-square)

<table>
<tr>
<td align="center"><h2>10</h2>Readiness checks</td>
<td align="center"><h2>15/15</h2>Scanner tests passed*</td>
<td align="center"><h2>5</h2>Code0 activities documented</td>
<td align="center"><h2>0</h2>Repository code execution</td>
</tr>
</table>

<sub>*Recorded scanner regression run, 20 December 2026. See the test evidence below.</sub>

[Product preview](#-product-preview) · [Overview](#-overview) · [Architecture](#architecture) · [Quick start](#local-setup-windows-powershell) · [Testing](#tests-and-final-verification) · [Code0 worklog](#codezero-documentation) · [Author](#-author)

</div>

---

## 🚀 Live deployment

- **Application:** [Open RepoDoctor](https://repo-doctor-mern.vercel.app/)
- **Backend health:** [Render API status](https://repodoctor-api-ruze.onrender.com/api/health)
- **Hosting:** Vercel (React frontend), Render (Express API), MongoDB Atlas (database).

Register or sign in using your own test account, enter a public GitHub repository URL, and inspect the report and saved scan history. The developer confirmed that the deployed scan works after configuring the backend's read-only GitHub API token. The free backend may take a minute to wake after inactivity.

## ✨ Product preview

> [!TIP]
> Try the live inspector with a small public repository such as [ServerPulse](https://github.com/grxsuraj/ServerPulse). The scan is read-only and its recommendations include supporting evidence.

### 01 · Inspect a repository

Enter a public GitHub repository URL to start a read-only inspection.

![RepoDoctor inspector dashboard](docs/screenshots/inspector.webp)

### 02 · Understand the results

A saved ServerPulse inspection displayed in the redesigned dashboard: a weighted score, evidence-based checks, project statistics and actionable recommendations.

![RepoDoctor ServerPulse readiness report](docs/screenshots/report.webp)

> Real application screenshots, not design mockups. The account email is concealed in the inspector image. The report was originally scanned on 20 December 2026.

## 🎯 Overview

Cloning an unfamiliar repository can be frustrating when setup instructions, configuration files or dependency information are missing. RepoDoctor gives developers a concise, evidence-based view of setup readiness **before cloning, installing, or running repository code**.

Built as an independent MERN application for the Frigga Cloud software developer internship assessment. ChatGPT assisted with the initial implementation; CodeZero helped explore the codebase, debug startup, improve scanner correctness, verify API workflows and redesign the frontend.

## Features

| Capability | What it delivers |
|---|---|
| 🔍 Static repository inspection | Setup checks without cloning, installing or running external code |
| 📦 Dependency intelligence | Compare direct, resolvable npm package versions with the registry |
| 📊 Weighted readiness score | Transparent scoring with evidence and actionable suggestions |
| 🗂️ Personal scan history | Retrieve previous reports belonging to the signed-in user |
| 🎨 Interactive dashboard | Animated metrics, expandable evidence, search and status filters |

<details>
<summary><b>Explore the implementation details</b></summary>

- Email registration and sign-in, using salted scrypt password hashes and short-lived JWTs.
- Public GitHub repository URL validation and static inspection.
- Nested npm manifest discovery, excluding generated directories.
- Weighted setup readiness score, per-check explanations and action recommendations.
- Direct dependency version comparisons from npm lockfiles or exact declared versions. Missing evidence stays unavailable rather than being guessed.
- One retry for transient npm registry failures; rate limit and timeout handling.
- MongoDB history, scoped to the signed-in user.
- Responsive dark-violet React dashboard with animated readiness score, loading skeletons, expandable check evidence, dependency search/status filters and scan history.
- Framer Motion transitions, Lucide icons, ambient gradient and spotlight effects with reduced-motion support.

</details>

## Technology stack

- **Frontend:** React 19, Vite, JavaScript, CSS, Framer Motion and Lucide React.
- **Backend:** Node.js, Express and JavaScript.
- **Database:** MongoDB Atlas / MongoDB with Mongoose.
- **Authentication:** salted scrypt password hashing and HS256 JWT.
- **External data:** GitHub REST API and npm Registry API.
- **Testing:** Node.js built-in test runner with mocked external responses.

## Architecture

The backend fetches only metadata and relevant repository content. The frontend presents the computed result; MongoDB persists users and reports by owner.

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

## Inspection workflow

```mermaid
flowchart TD
    A[Sign in or register] --> B[Submit public GitHub URL]
    B --> C{Valid repository URL?}
    C -->|No| D[Return validation error]
    C -->|Yes| E[Fetch GitHub metadata and file tree]
    E --> F[Discover npm manifests and lockfiles]
    F --> G[Compare versions with npm registry]
    G --> H[Evaluate weighted readiness rules]
    H --> I[Save owner-scoped report in MongoDB]
    I --> J[Render report and recommendations]
    J --> K[Open saved scan history]
    classDef accent fill:#2e2150,stroke:#a78bfa,color:#fff;
    class A,B,J,K accent;
```

## Local setup (Windows PowerShell)

Requirements: Node 22.12+ (or Node 20.19+), npm, MongoDB Atlas or local MongoDB. If PowerShell blocks npm.ps1, use npm.cmd instead.

Clone this repository and enter the project folder:

```powershell
git clone https://github.com/grxsuraj/RepoDoctor-MERN.git
cd RepoDoctor-MERN
```

Start the backend:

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

| Setup check | Weight |
|---|---:|
| README | 10 |
| License | 8 |
| Git ignore rules | 8 |
| npm manifests | 12 |
| Lockfiles | 12 |
| Launch commands | 12 |
| Frontend build | 10 |
| Test commands | 10 |
| Environment template | 8 |
| Dependency freshness | 10 |
| **Total potential points** | **100** |

Passed checks earn their full weight. Warnings earn zero. Unavailable and non-applicable checks are excluded from the denominator. The result is round(earned / applicable weight × 100). There is no score if no checks are assessable. A warning is a setup suggestion, not a proof of a bug or security vulnerability.

## Tests and final verification

```powershell
npm.cmd test --prefix server
npm.cmd run build --prefix client
```

Automated scanner tests use mocked network responses, not live external services. The final scanner test suite was run independently against the source retrieved from GitHub on 20 December 2026: **15 passed, 0 failed**. See [TEST-RESULTS.txt](TEST-RESULTS.txt).

The developer confirmed MongoDB Atlas connection and a live scan of ServerPulse through the web interface. CodeZero also reported a live five-workflow integration check using two temporary accounts against the running API and MongoDB: invalid URL (400), unauthenticated requests (401), scan creation (201), owner retrieval/history, and cross-user report denial (404). The integration run was reported by CodeZero; it is not a separately rerun independent integration test.

## Example report

| Recorded repository | Setup readiness | Applicable points | npm projects | Direct dependencies compared |
|---|---:|---:|---:|---:|
| [ServerPulse](https://github.com/grxsuraj/ServerPulse) | **61/100** | 56/92 | 1 | 5 |

A local scan of [ServerPulse](https://github.com/grxsuraj/ServerPulse) on 20 December 2026 produced **61/100** (56 of 92 applicable points), discovered one nested npm manifest and compared five direct dependencies. The README, npm manifest, lockfile, launch and build checks passed; license, root ignore rules, test command and dependency freshness needed attention. The environment template check was not applicable. Version comparisons are a point-in-time observation and may change. The readiness score is not a security or runtime audit.

The screenshots above show this saved report in the redesigned UI. Start a fresh scan locally to get current data.

## Known limitations

- Public GitHub repositories only; GitHub/npm network availability and rate limits affect results.
- Static readiness heuristics, not a vulnerability scanner or a guarantee an application builds or runs.
- Checks are limited to twelve npm manifests, eighty direct dependency entries and 1.5 MB per manifest or lockfile. Truncated or incomplete evidence is reported.
- No execution of source code; no Python/pip version comparison, transitive dependency audit, yarn/pnpm lockfile parsing, or complex semver/workspace range resolution. Stable exact versions only; unresolvable ranges and prereleases are unavailable. Nested manifests without their own adjacent lockfile are not associated with a root workspace lockfile.
- The latest registry release may include breaking changes; upgrades require independent compatibility testing.
- In a multi-instance production deployment, replace the in-memory rate limiter, add operational monitoring and consider stronger authentication/session management.
- Local development needs a reachable MongoDB server; live integration must be checked with your own configuration.

## CodeZero documentation

[![Open full Code0 worklog](https://img.shields.io/badge/READ_FULL_CODE0_WORKLOG-7C3AED?style=for-the-badge&logo=github&logoColor=white)](CODEZERO-WORKLOG.md)

| Development activity | Contribution | Evidence / outcome |
|---|---|---|
| Architecture inspection | Traced React, Express, authentication and scan flow | Source review and architecture documentation |
| Startup debugging | Diagnosed JWT validation and MongoDB connectivity | Developer observed successful startup |
| Scanner correctness | Fixed version precision and validation edge cases | Independently run scanner tests: 15/15 |
| Integration verification | Checked API validation, auth, persistence and user isolation | Code0-reported live tests; separate developer scan |
| Dashboard redesign | Added responsive layout, animation and filtering | Real screenshots; Code0-reported production build |

Five actual CodeZero activities are documented in [CODEZERO-WORKLOG.md](CODEZERO-WORKLOG.md): architecture inspection, JWT/MongoDB startup debugging, version comparison fixes and regression tests, live API integration checks, and responsive frontend redesign. The worklog distinguishes developer observations and independent test verification from CodeZero-reported results.

For the frontend redesign, CodeZero reported a successful production build and 15/15 backend tests. The developer supplied actual inspector and saved-report screenshots after the redesign. Full browser-based regression testing of every animation, filter and mobile layout was not independently performed.

## 👨‍💻 Author

<table><tr><td align="center"><a href="https://github.com/grxsuraj"><img src="https://github.com/grxsuraj.png?size=120" width="96" alt="Suraj Pathan GitHub profile"/></a></td><td><b>Suraj Pathan</b><br/>Final-year B.E. — Artificial Intelligence &amp; Data Science<br/>Dr. D. Y. Patil College of Engineering, Pune<br/><a href="https://github.com/grxsuraj">GitHub · @grxsuraj</a></td></tr></table>

Developed for the Frigga Cloud software developer internship assessment, with transparent AI-assisted development evidence.

---

<div align="center">

Built to make repository setup easier to understand. **Inspect first. Run with context.**

</div>
