# AI Placement Intelligence Platform

[![Live demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel)](https://ai-placement-intelligence-platform-dusky.vercel.app/)
[![CI](https://github.com/vivekaashyap/ai-placement-intelligence-platform/actions/workflows/backend-tests.yml/badge.svg)](https://github.com/vivekaashyap/ai-placement-intelligence-platform/actions)
[![Stack](https://img.shields.io/badge/Stack-MERN-149447)](https://github.com/vivekaashyap/ai-placement-intelligence-platform)
[![License](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

A full-stack placement management and interview preparation platform for students and placement teams. It combines campus and off-campus application tracking, eligibility validation, interview round management, placement analytics, and optional AI-assisted career preparation in one responsive workspace.

**[Live application](https://ai-placement-intelligence-platform-dusky.vercel.app/)** · **[API health](https://ai-placement-intelligence-platform-dusky.vercel.app/health)** · **[Deployment guide](DEPLOYMENT_PLAN.md)** · **[Source code](https://github.com/vivekaashyap/ai-placement-intelligence-platform)**

## Overview

Placement information is frequently distributed across spreadsheets, messages, and separate tools. Students need a consistent record of opportunities, applications, interview progress, and preparation tasks. Placement teams need a reliable way to publish opportunities, apply eligibility rules, monitor hiring progress, and understand campus outcomes.

The platform brings both workflows together using a React frontend, an Express REST API, MongoDB persistence, and a configurable AI service. Students can register through the live application. Admin access is provisioned securely by the project operator.

## Product preview

| Authentication | Admin analytics |
| --- | --- |
| ![Responsive sign-in screen](docs/sign-in.png) | ![Admin analytics dashboard using synthetic demo data](dashboard-preview.png) |

Screenshots use demonstration data.

## Key features

| Module | Student workspace | Admin workspace |
| --- | --- | --- |
| Authentication | Register, sign in, sign out, restore session | Sign in with an authorized admin account |
| Student profiles | Manage academic details, CGPA, branch, batch, backlogs, and skills | Use opportunity eligibility rules |
| Opportunities | Browse, search, filter, check eligibility, and apply | Create, edit, delete, and manage company openings |
| Campus applications | Track status, view interview rounds, withdraw own application | Review applications and update status |
| Off-campus tracker | Add, edit, track, and delete personal applications | Campus analytics exclude personal off-campus entries |
| Interview rounds | View round type and progress | Add and update interview rounds |
| Resume–JD matcher | Compare resume text against a job description, match score, skill gaps, and evidence | — |
| Interview coach | Generate role-specific technical and HR questions | — |
| Answer feedback | Get model-assisted feedback on a practice answer | — |
| Preparation planner | Generate, save, regenerate, and complete learning tasks | — |
| Placement analytics | — | Status distribution, selections, company statistics, monthly counts, and round pass rates |

The responsive interface supports light and dark themes, role-specific navigation, and loading, empty, and error states. Server-side validation and authorization enforce access even when requests originate outside the UI.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, React Router, Vite, Tailwind CSS, JavaScript |
| Backend | Node.js 24, Express 5, REST APIs |
| Database | MongoDB, Mongoose ODM, aggregation pipelines |
| Authentication | JWT sessions, HttpOnly cookies, bcryptjs password hashing |
| AI | Groq chat completions, Ollama, optional compatible cloud provider, deterministic fallback |
| Testing | Node.js test runner, Supertest, mongodb-memory-server |
| Quality and infrastructure | ESLint, GitHub Actions, Docker, Docker Compose |
| Hosting | Vercel, MongoDB Atlas; optional Render Blueprint or container deployment |

## Architecture

```mermaid
flowchart LR
    UI["React application"] -->|"Same-origin HTTP requests and cookies"| API["Express REST API"]
    API --> Guard["Authentication and validation"]
    Guard --> Services["Placement services"]
    Services --> DB[("MongoDB")]
    Services --> AI["AI provider adapter"]
    AI --> Providers["Groq / Ollama / cloud model"]
```

During local development, Vite proxies API requests to Express on port 5000. The Vercel deployment serves the React build and routes API requests to an Express-backed serverless handler. Docker deployments serve the compiled UI and API from one Express process. Both hosting approaches use the same backend business rules.

The backend separates routes, middleware, services and Mongoose models. Eligibility checks, ownership checks, AI integrations, and analytics calculations execute on the server.

### Data model

| Collection / model | Responsibility |
| --- | --- |
| User | Account identity, password hash and role |
| Student | Academic profile linked to a user |
| Company | Opportunity details, deadlines and eligibility criteria |
| Application | Campus application, hiring status, interview rounds |
| OffCampus | Private personal application tracking |
| PreparationPlan | Saved skill-based tasks and completion state |

## Getting started

### Prerequisites

- Node.js 24 and npm
- MongoDB 7 or later locally, or a MongoDB Atlas connection string
- Git
- Optional Groq API key or locally running Ollama

### 1. Clone and install dependencies

```bash
git clone https://github.com/vivekaashyap/ai-placement-intelligence-platform.git
cd ai-placement-intelligence-platform
npm ci --prefix backend
npm ci --prefix frontend
```

### 2. Configure the backend

Copy `backend/.env.example` to `backend/.env`. The following is a minimal local configuration.

```env
PORT=5000
HOST=127.0.0.1
MONGO_URI=mongodb://127.0.0.1:27017/placement
JWT_SECRET=replace_with_a_secure_random_secret
AI_PROVIDER=disabled
```

Generate a JWT secret with the following command and store it privately.

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

When using Atlas, replace `MONGO_URI` with its connection URI and explicitly select the application database. URL-encode reserved characters in database credentials. Never commit `.env`, database connection strings, API keys, or account passwords.

### 3. Start the application

Run the backend and frontend in separate terminals from the repository root.

```bash
npm run dev --prefix backend
```

```bash
npm run dev --prefix frontend
```

- Frontend — [http://localhost:5173](http://localhost:5173)
- API readiness — [http://127.0.0.1:5000/health](http://127.0.0.1:5000/health)

### 4. Create an admin account

Public registration creates student accounts. Use the admin seed command to provision an authorized admin. There are no public default admin credentials.

For Windows PowerShell, run from the repository root after configuring the correct database in `backend/.env`.

```powershell
$env:ADMIN_EMAIL = Read-Host "Admin email"
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Admin password" -AsSecureString)).Password

npm run seed:admin --prefix backend
$LASTEXITCODE

Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

Exit code `0` indicates a successful seed operation. The seed uses the backend database URI, requires a valid email and a password of at least eight characters, preserves an existing admin's password, and rejects an email already assigned to a student. When provisioning a production admin, point the seed process to the same Atlas database used by the live deployment.

## AI configuration

The AI provider is interchangeable. Core placement workflows remain available without a model.

| Provider | Configuration | Behavior |
| --- | --- | --- |
| Groq | `AI_PROVIDER=groq`, `GROQ_API_KEY`, `GROQ_MODEL` | Hosted chat completions |
| Ollama | `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Local model inference |
| Cloud | `AI_PROVIDER=cloud`, `CLOUD_AI_URL`, `CLOUD_AI_KEY`, `CLOUD_AI_MODEL` | Compatible HTTPS chat-completions endpoint |
| Disabled | `AI_PROVIDER=disabled` | Model calls disabled; supported offline fallbacks remain available |

Example Groq configuration:

```env
AI_PROVIDER=groq
GROQ_API_KEY=replace_with_your_private_key
GROQ_MODEL=openai/gpt-oss-20b
AI_TIMEOUT_MS=30000
```

For local Ollama, download a supported model such as `qwen3:1.7b` and ensure the Ollama server is running.

```bash
ollama pull qwen3:1.7b
```

Resume matching requires consent, removes basic email and phone patterns from both submitted texts, extracts technical skills, canonicalizes aliases, and calculates a match score from supported evidence. Interview coaching generates technical and HR questions for a target role. Answer feedback evaluates practice answers using the configured provider, while the preparation planner generates skill-focused tasks that students can track.

If the provider is unavailable or rate-limited, resume matching, interview questions and preparation planning can fall back to limited deterministic results. Answer feedback requires a working provider. AI-generated responses are advisory and should be reviewed by the student. Hosted inference submits content to the configured external provider, so avoid submitting sensitive data.

## REST API

All endpoints are relative to the API origin. Most require a valid session cookie; role and ownership restrictions are enforced server-side.

| Method | Endpoint | Access / purpose |
| --- | --- | --- |
| GET | `/health` | Public readiness |
| POST | `/api/auth/register` | Public student registration |
| POST | `/api/auth/login` | Public sign-in |
| GET | `/api/auth/me` | Restore authenticated session |
| POST | `/api/auth/logout` | Clear session cookie |
| GET, PUT | `/api/profile` | Student profile |
| GET | `/api/companies` | Authenticated opportunity list |
| POST | `/api/companies` | Admin create opportunity |
| PUT, DELETE | `/api/companies/:id` | Admin update or delete |
| POST | `/api/applications` | Student apply |
| GET | `/api/applications/my` | Student application tracker |
| POST | `/api/applications/off-campus` | Student add personal application |
| PATCH, DELETE | `/api/applications/off-campus/:id` | Personal application owner |
| GET | `/api/applications` | Admin list campus applications |
| PATCH | `/api/applications/:id/status` | Admin update status |
| DELETE | `/api/applications/:id` | Application owner withdraw |
| POST | `/api/applications/:id/rounds` | Admin add interview round |
| PATCH | `/api/applications/:id/rounds/:roundId` | Admin update round |
| POST | `/api/resume/match` | Student resume match |
| POST | `/api/interview-coach/questions` | Student interview questions |
| POST | `/api/answer-feedback` | Student answer feedback |
| GET, POST, DELETE | `/api/preparation-plan` | Student saved preparation plan |
| POST | `/api/preparation-plan/regenerate` | Student regenerate plan |
| PATCH | `/api/preparation-plan/tasks/:taskId` | Student task completion |
| GET | `/api/analytics` | Admin campus analytics |

Company and application lists support search (`q`), pagination (`page`, `limit`), and relevant status, availability, or source filters. The filtered total is returned in `X-Total-Count`. Page numbers start at 1; the default page size is 10 and maximum is 100.

## Matching and analytics

The company listing and application submission use shared eligibility rules for CGPA, branch, graduation batch, and active backlogs. Empty criteria are unrestricted. Submission rechecks eligibility, deadlines, and duplicates on the server.

```text
Match score (%) = Matched skills / Required skills × 100
Selection rate (%) = Selected applications / Total applications × 100
Round pass rate (%) = Passed rounds / (Passed + Failed rounds) × 100
```

MongoDB aggregation calculates campus application counts, selections and rejections, status breakdown, company-level performance, UTC monthly counts, and interview pass rates. Pending rounds are excluded from the pass-rate denominator. Personal off-campus records remain private to their owners.

## Security and reliability

- Password hashing with bcryptjs; JWT-backed one-hour HttpOnly session cookies with SameSite=Strict and Secure in production.
- Role-based authorization, student-only AI routes, resource ownership checks, and trusted-origin validation for state-changing requests.
- Eligibility and duplicate checks at application submission, input validation, and generic error responses for unexpected failures.
- Authentication and AI rate limiting; model-backed endpoints share a per-user budget of 20 requests per 15 minutes per API process.
- Defensive HTTP response headers, structured request logging, backend-only provider API keys, and explicit environment validation.
- Basic contact-information redaction for resume matching. This does not guarantee anonymization.

## Testing and CI

```bash
npm test --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
```

The backend suite uses isolated MongoDB instances and Supertest. Coverage includes student and admin placement workflows, eligibility, application ownership, invalid and missing tokens, unauthorized roles, trusted-origin checks, AI quotas, skill matching, provider fallback, and error handling. Provider calls are mocked where appropriate.

GitHub Actions runs backend tests, frontend lint and production build, Docker Compose configuration validation, and a container build. See [workflow history](https://github.com/vivekaashyap/ai-placement-intelligence-platform/actions).

A first test run may download a MongoDB binary. Set `MONGOMS_SYSTEM_BINARY` to a compatible local executable when needed.

## Deployment

### Vercel + MongoDB Atlas

The live application is hosted on Vercel with MongoDB Atlas. The Vercel-specific serverless handler and deployment configuration are on the [`vercel-production` branch](https://github.com/vivekaashyap/ai-placement-intelligence-platform/tree/vercel-production).

1. Import the repository into Vercel and choose the branch containing `vercel.json`.
2. Keep the repository root as the deployment root. The configuration defines frontend build and API rewrites.
3. Configure production environment variables through the hosting dashboard.
4. Deploy, use the stable production domain, and check `/health`.
5. Provision an admin in the same production database, then test student and admin workflows.

| Environment variable | Purpose |
| --- | --- |
| `MONGO_URI` | Atlas URI with the intended database name |
| `JWT_SECRET` | Private stable random secret of at least 32 bytes |
| `APP_ORIGIN` | Exact stable public HTTPS origin, without a route |
| `AI_PROVIDER` | Selected AI provider |
| `GROQ_API_KEY` | Backend-only key when using Groq |
| `GROQ_MODEL` | Groq model identifier |
| `AI_TIMEOUT_MS` | Optional provider timeout |

The production origin is the stable domain, not a deployment-specific preview URL. The live URL uses hash-based React routing. Set `APP_ORIGIN` to the host without the `/#/login` or `/#/register` fragment. Redeploy after editing environment variables. Restrict Atlas permissions to the application database and configure network access and backups for the deployment.

### Docker / alternative hosting

The repository includes a Dockerfile, Compose stack, and Render Blueprint for alternative hosting.

```bash
docker compose up --build -d
docker compose ps
```

Configure the required root `.env` first, including a strong `JWT_SECRET`. The container deployment serves the UI at `http://localhost:5000/dashboard/` and exposes `/health`. See [DEPLOYMENT_PLAN.md](DEPLOYMENT_PLAN.md) for Compose, optional Ollama, Render, verification and rollback steps.

### Deployment troubleshooting

| Symptom | Recommended check |
| --- | --- |
| `Invalid database URI` | Verify URI format, database name, credential encoding and environment selection |
| `Database authentication failed` | Check the Atlas database user and its current password; update dependent services after credential rotation |
| Local `querySrv ECONNREFUSED` | Check Node.js DNS resolution. Atlas can provide a standard non-SRV connection string for local use |
| `Trusted Origin required` | Open the stable production domain and verify exact `APP_ORIGIN` |
| Admin sign-in fails | Confirm the admin was seeded in the same application database and that the correct password and role are selected |
| AI endpoint unavailable | Check provider settings, quotas, network access and the configured model |

## Repository structure

```text
.github/workflows/       Automated quality checks
backend/
  middleware/          Authentication, authorization, rate limits
  models/              Mongoose schemas
  routes/              Express REST endpoints
  scripts/             Admin provisioning
  services/            Business rules, AI, analytics
  tests/               API and integration test suites
  utils/               Query and match-score helpers
  app.js               Express application
  config.js            Environment validation
  server.js            Native server entry point
frontend/
  src/                 React views, routing, UI and API client
  package.json         Frontend dependencies and scripts
docs/                  Project screenshots
Dockerfile             Production container image
compose.yaml           Local container stack
render.yaml            Alternative hosting Blueprint
DEPLOYMENT_PLAN.md     Deployment and operations guide
README.md              Project documentation
```

The Vercel production branch also contains `api/handler.js`, `backend/vercelHandler.js`, and `vercel.json`.

## Demo workflow

1. Register a student and complete the academic profile.
2. Seed and sign in as an admin, then publish an opportunity with eligibility criteria and a future deadline.
3. Sign in as the student in a separate browser profile, check eligibility, and apply.
4. Sign in as the admin, shortlist the application and add an interview round.
5. Review the updated student tracker, add a personal off-campus application, and inspect campus analytics as the admin.
6. Use synthetic resume and job-description text to evaluate matching, interview questions, feedback and preparation tasks.

## Scope and future improvements

This is a portfolio-oriented application with implemented placement workflows and deployed infrastructure. Known limitations include self-reported student data, limited offline AI fallback, process-local rate limits, one-hour JWT expiry without server-side token revocation, and the need for dedicated backups. AI accuracy and hosting quotas depend on the configured provider.

Potential next improvements include shared rate-limit storage, enhanced notification and account recovery flows, broader accessibility and end-to-end browser testing, monitoring, and data-retention controls.

## License

Licensed under the [MIT License](LICENSE).

## Author

**Vivek Kashyap**  
B.Tech Computer Science and Engineering, GLA University, Mathura  
[GitHub profile](https://github.com/vivekaashyap)
