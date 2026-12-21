<div align="center">

# Code0 Development Journal

### From debugging to a deployed MERN application

**RepoDoctor · Suraj Pathan · Frigga Cloud Technical Assessment**

[![AI assisted](https://img.shields.io/badge/AI_ASSISTED-Code0-8B5CF6?style=for-the-badge)](https://marketplace.visualstudio.com/items?itemName=frigga.code0)
[![Live demo](https://img.shields.io/badge/LIVE_DEMO-RepoDoctor-059669?style=for-the-badge&logo=vercel)](https://repo-doctor-mern.vercel.app/)
[![Back to project](https://img.shields.io/badge/PROJECT-README-313244?style=for-the-badge&logo=github)](README.md)

<table>
<tr>
<td align="center"><h2>5</h2>Development activities</td>
<td align="center"><h2>15/15</h2>Recorded scanner tests</td>
<td align="center"><h2>4</h2>MERN technologies</td>
</tr>
</table>

<sub>Activities recorded on 20 December 2026. Test count refers to the independently run scanner regression suite, not the entire application.</sub>

</div>

---

## Development approach

The initial independent RepoDoctor implementation was developed with ChatGPT assistance. Code0 (CodeZero in the IDE) was then used to inspect, debug, improve and test that implementation, rather than the earlier RepoScope prototype.

**The approach:** understand the code, propose a focused change, review the result, verify with evidence, and document the outcome.

```mermaid
flowchart LR
    A[Understand] --> B[Debug]
    B --> C[Improve]
    C --> D[Verify]
    D --> E[Refine UI]
    classDef accent fill:#2e2150,stroke:#a78bfa,color:#fff;
    class A,B,C,D,E accent;
```

| Activity | Focus | Verification evidence |
|---|---|---|
| [01 · Architecture](#01--repository-architecture-inspection) | Understand the MERN codebase | Source review |
| [02 · Startup](#02--backend-startup-and-environment-debugging) | Diagnose JWT and MongoDB failures | Developer-observed startup and scan |
| [03 · Scanner](#03--scanner-correctness-and-regression-tests) | Improve version comparison | **15/15 independent scanner tests** |
| [04 · API](#04--api-integration-and-data-isolation) | Validate major workflows | Code0-reported integration checks; separate developer scan |
| [05 · Interface](#05--frontend-redesign-and-interactions) | Improve report presentation | Source review, actual screenshots, reported build |

---

## 01 · Repository architecture inspection

![Category](https://img.shields.io/badge/ACTIVITY-UNDERSTAND-8B5CF6?style=flat-square) ![Evidence](https://img.shields.io/badge/EVIDENCE-SOURCE_REVIEW-22C55E?style=flat-square)

**Task:** Inspect the tracked local repository and trace the frontend, backend, database, authentication and scanning flow.

| | Details |
|---|---|
| **How Code0 helped** | Identified React/Vite, Node/Express, Mongoose, JWT, salted scrypt password hashing, API routes and scanner limits. It did not modify files or read private environment values. |
| **Independent verification** | Compared the description with the tracked source and observed a successful frontend report after connecting the API to MongoDB. |
| **Final outcome** | Clear understanding of the application's architecture and the responsibilities of each layer. |

**Relevant source:** [React client](client/src/main.jsx) · [Express API](server/src/index.js) · [Scan engine](server/src/scan.js)

## 02 · Backend startup and environment debugging

![Category](https://img.shields.io/badge/ACTIVITY-DEBUG-F59E0B?style=flat-square) ![Evidence](https://img.shields.io/badge/EVIDENCE-DEVELOPER_OBSERVATION-22C55E?style=flat-square)

**Problem:** The backend rejected a JWT secret placeholder and subsequently could not connect to local MongoDB.

| | Details |
|---|---|
| **How Code0 helped** | Located the startup validation, generated a random local secret without weakening validation, checked that the local environment file was ignored and replaced non-placeholder configuration in the example file. It also reported the refused loopback database connection. |
| **Independent verification** | The developer configured MongoDB Atlas, observed successful database connection and API startup, then completed a frontend scan. The tracked environment example was checked for placeholders and the local environment file was not tracked at the examined commits. |
| **Final outcome** | The API started and reports could be persisted. Real secrets remain in local or hosting environment settings. |

Observed startup output:

```text
MongoDB connected
RepoDoctor API listening on port 5000
```

**Files affected:** `server/.env.example` (tracked); `server/.env` (local only).

## 03 · Scanner correctness and regression tests

![Category](https://img.shields.io/badge/ACTIVITY-REFACTOR-6366F1?style=flat-square) ![Tests](https://img.shields.io/badge/TESTS-15%2F15_PASSED-22C55E?style=flat-square)

**Problem:** Version comparisons could lose numeric precision, and malformed version strings could produce misleading results.

| | Details |
|---|---|
| **How Code0 helped** | Replaced precision-losing numeric conversions with exact numeric component comparisons and stricter stable-version validation. Added regression coverage for leading zeros, large values, npm v1/v2 lockfiles, unavailable score exclusion and counting multiple outdated packages as one freshness warning. |
| **Independent verification** | Retrieved the revised scanner and tests from GitHub and ran the Node test suite separately on 20 December 2026. Also checked the developer's actual ServerPulse readiness report: 56 of 92 applicable points rounds to 61/100, with one nested manifest and five outdated direct dependencies. |
| **Final outcome** | More reliable dependency comparisons and reproducible scoring. Nested workspace manifests without their own lockfile remain a limitation. |

<table>
<tr><td align="center"><h2>15</h2>Passed</td><td align="center"><h2>0</h2>Failed</td><td align="center"><h2>61/100</h2>Recorded example score</td></tr>
</table>

**Evidence:** [TEST-RESULTS.txt](TEST-RESULTS.txt) · [Scanner implementation](server/src/scan.js) · [Regression tests](server/test/scan.test.js)

## 04 · API integration and data isolation

![Category](https://img.shields.io/badge/ACTIVITY-TEST-0EA5E9?style=flat-square) ![Evidence](https://img.shields.io/badge/EVIDENCE-CODE0_REPORTED-64748B?style=flat-square)

**Task:** Test real API requests and persistence against the running backend and connected MongoDB.

| Workflow | Reported result |
|---|---|
| Invalid repository URL | HTTP **400** — rejected |
| Unauthenticated scan and history | HTTP **401** — denied |
| Public repository scan | HTTP **201** — report created and stored |
| Report owner retrieval and history | Successful |
| Cross-user report access | HTTP **404** — denied; report absent from other user's history |

Code0 reported these results using two temporary accounts and a public `expressjs/express` scan. It also reported removing only the temporary accounts and their reports. No repository files were changed.

**Independent verification:** The developer separately completed a live ServerPulse scan and observed the report displayed in the application. The independent scanner suite passed 15/15. The individual live HTTP and cross-user checks listed above were reported by Code0 and were not independently rerun here.

**Final outcome:** The live integration evidence complements mocked unit tests; it is not exhaustive coverage.

## 05 · Frontend redesign and interactions

![Category](https://img.shields.io/badge/ACTIVITY-UI_DEVELOPMENT-DB2777?style=flat-square) ![Evidence](https://img.shields.io/badge/EVIDENCE-SOURCE_AND_SCREENSHOTS-22C55E?style=flat-square)

**Task:** Improve the React dashboard while preserving the existing backend API contracts and scanner behavior.

| | Details |
|---|---|
| **How Code0 helped** | Introduced Framer Motion and Lucide React; redesigned authentication, inspector, report and history. Added animated counters, spotlight cards, skeleton loading, expandable evidence and dependency search/status filters. |
| **Independent verification** | Inspected the final pushed client source for animation, filtering and expandable checks. The developer supplied actual inspector and saved-report screenshots. Code0 reported a successful production build and 15/15 backend tests after the initial redesign. Full browser regression testing of all animations, filters and responsive layouts was not independently performed. |
| **Final outcome** | A more polished, responsive dashboard with clearer report presentation and preserved backend behavior. |

<table>
<tr>
<td width="50%"><img src="docs/screenshots/inspector.webp" alt="Actual RepoDoctor inspector"/><br/><sub>Repository inspector</sub></td>
<td width="50%"><img src="docs/screenshots/report.webp" alt="Actual RepoDoctor saved report"/><br/><sub>Saved readiness report</sub></td>
</tr>
</table>

The report screenshot shows the previously saved ServerPulse result, not a new scan executed after the UI changes.

**Updated files:** [main.jsx](client/src/main.jsx) · [style.css](client/src/style.css) · [package.json](client/package.json) · [package-lock.json](client/package-lock.json)

---

## What I learned

- AI assistance is most useful when grounded in the actual codebase and a specific engineering problem.
- Database connectivity and authentication should be diagnosed separately instead of weakening validation to bypass errors.
- Edge cases deserve regression tests, especially version comparison and scoring rules.
- A successful build is different from a full end-to-end test.
- AI-reported results must be distinguished from independently observed outcomes.

**Code0 was a development tool, not a runtime dependency.** RepoDoctor performs deterministic static inspection without executing repository code or requiring an AI API at runtime.

## Reproduce the verification

From the project root:

```powershell
npm.cmd test --prefix server
npm.cmd run build --prefix client
```

Recorded test details: [TEST-RESULTS.txt](TEST-RESULTS.txt). Setup instructions and known limitations: [README.md](README.md).

<div align="center">

**Suraj Pathan · RepoDoctor-MERN**

[View source](README.md) · [Launch application](https://repo-doctor-mern.vercel.app/) · [Check API health](https://repodoctor-api-ruze.onrender.com/api/health)

</div>
