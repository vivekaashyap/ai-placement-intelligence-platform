# Placement Tracker

Students track campus and off-campus applications, check eligibility, and prepare for interviews. Placement staff manage companies, application status, interview rounds, and campus analytics. AI assistance is optional.

## Screenshots

The production frontend, shown with synthetic demo data.

![Placement Tracker sign-in screen](docs/sign-in.png)

![Admin analytics showing status distribution, monthly counts and company performance](dashboard-preview.png)

## Architecture

```mermaid
flowchart LR
    Browser[React Router + Tailwind] -->|Same-origin cookie requests| API[Express API]
    API -->|Profiles, openings, applications and plans| DB[(MongoDB)]
    API -->|Student AI requests| Provider[AI provider adapter]
    Provider -->|Default| Ollama[Ollama]
    Provider -->|Optional HTTPS| Cloud[Compatible cloud model]
```

Vite proxies API requests in development. The production image serves the compiled dashboard and API from one Express process. Role and ownership checks run on the server. Both the company list and application submission use the same eligibility rules. MongoDB aggregation powers admin analytics.

## Local setup

1. Install Node.js 24 and start MongoDB 7 or later.
2. From the repository root run `npm ci --prefix backend` and `npm ci --prefix frontend`.
3. Copy `backend/.env.example` to `backend/.env`. Set the MongoDB URI and a generated JWT secret. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`.
4. In one terminal run `cd backend`, then `node server.js`. In another run `npm run dev --prefix frontend` from the repository root. Open [the student and admin UI](http://localhost:5173). Check [API readiness](http://127.0.0.1:5000/health).
5. For the admin demo, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the backend process environment, run `npm run seed:admin` from `backend`, then clear the seed credentials.
6. For local AI, serve Ollama and pull `qwen3:1.7b`. Set `AI_PROVIDER=disabled` to run without a model, or configure the optional cloud adapter using the deployment guide.

For the single-origin production build, run `npm run build --prefix frontend` and open [the dashboard served by Express](http://127.0.0.1:5000/dashboard/) with the backend running. Docker Compose, environment settings, hosted deployment, verification and rollback are covered in the [deployment guide](DEPLOYMENT_PLAN.md).

## Five-minute demo

1. Sign in as the seeded admin. Add a company with a future deadline, minimum CGPA 8, branch CSE, batch 2027, and maximum active backlogs 0.
2. In a separate browser profile, register a student. Save a CSE profile for batch 2027 with CGPA 7 and zero backlogs. Open Opportunities to see the CGPA requirement.
3. Change the student CGPA to 8, revisit Opportunities and apply. The opening should show **Already applied**.
4. In the admin workspace, change the status to **Shortlisted** and add a Technical interview round. Check the updated status and round in the student's application tracker.
5. Add an off-campus application as the student and change its status. View Analytics as the admin to see campus-only status distribution and monthly counts.

## Checks

```sh
npm test --prefix backend
npm run lint --prefix frontend
npm run build --prefix frontend
```

The backend tests use Supertest and a disposable MongoDB instance managed by mongodb-memory-server. The workflow exercises registration and cookie login, all eligibility criteria, duplicate applications, status changes, interview rounds and cross-student ownership. It also checks AI outage isolation. Model calls are stubbed. A compatible installed `mongod` can be selected with `MONGOMS_SYSTEM_BINARY` to avoid the binary download.

GitHub Actions runs the backend tests, frontend lint, production build, Compose validation and container image build on pushes and pull requests.

## API Endpoints

### Authentication

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |

### Student profiles and eligibility

Students read and replace their own profile at GET and PUT /api/profile. The profile includes name, rollNumber, branch, graduation batch, cgpa, activeBacklogs and skills. Profiles belong to User records. The previous /api/students directory is retired. Historical directory rows are left in MongoDB and are not automatically linked to an account.

Admins can set minCgpa, allowedBranches, batch and maxBacklogs on each opportunity. Empty criteria are unrestricted. Students need a complete profile for opportunities with criteria. The company list returns eligible, reason and alreadyApplied for each student. The application endpoint rechecks eligibility before saving.

### Company Management

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/companies` | Authenticated |
| POST | `/api/companies` | Admin |
| PUT | `/api/companies/:id` | Admin |
| DELETE | `/api/companies/:id` | Admin |

### Application Management

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/applications` | Student |
| GET | `/api/applications/my` | Student |
| POST | `/api/applications/off-campus` | Student |
| PATCH, DELETE | `/api/applications/off-campus/:id` | Student owner |
| GET | `/api/applications` | Admin |
| PATCH | `/api/applications/:id/status` | Admin |
| DELETE | `/api/applications/:id` | Application owner |

Company and application lists accept q, page (starting at 1) and limit (default 10, maximum 100). The response is an array with the filtered total in X-Total-Count. Use availability=open or closed for companies, status for applications, and source=campus or off-campus in the personal tracker.

### Interview Round Tracking

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/applications/:id/rounds` | Admin |
| PATCH | `/api/applications/:id/rounds/:roundId` | Admin |

### AI Features

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/resume/match` | Student |
| POST | `/api/interview-coach/questions` | Student |
| POST | `/api/answer-feedback` | Student |

### Preparation Plans

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/preparation-plan` | Student |
| GET | `/api/preparation-plan` | Student |
| DELETE | `/api/preparation-plan` | Student |
| POST | `/api/preparation-plan/regenerate` | Student |
| PATCH | `/api/preparation-plan/tasks/:taskId` | Student |

### Analytics

| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/analytics` | Admin |

Login sets a one-hour HttpOnly, SameSite=Strict session cookie. Use GET /api/auth/me to restore the role after a reload and POST /api/auth/logout to clear the cookie. State-changing API calls require the frontend Origin header. Vite proxies /api to port 5000 in development.

In production, set NODE_ENV=production and APP_ORIGIN to the public HTTPS origin. Production sessions use Secure cookies. Model-backed endpoints share a limit of 20 requests per user per 15 minutes per API process.

To seed an admin, set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD in the backend environment and run npm run seed:admin from backend. Re-running the command preserves an existing admin's password. An email already registered to a student causes the seed to fail.

## How AI Resume Matching Works

1. Student enters resume text and a job description.
2. Student provides consent for local AI processing.
3. Backend removes basic email and phone patterns.
4. The configured provider extracts technical skills.
5. The matching service compares extracted skills.
6. The platform returns a match score, matching skills, and missing skills with supporting text.

### Match Score Calculation

```text
Match Score = (Matched Skills / Required Skills) × 100
```

## Placement Analytics

Campus placement analytics use MongoDB aggregation. Monthly counts use the UTC creation month. Personal off-campus entries stay in the student tracker.

The admin dashboard displays

- Total applications
- Application status distribution
- Selected and rejected applications
- Selection rate
- Company-wise statistics
- Monthly application counts
- Interview round pass rates

### Selection Rate

```text
Selection Rate = (Selected Applications / Total Applications) × 100
```

### Round Pass Rate

```text
Pass Rate = (Passed Rounds / (Passed Rounds + Failed Rounds)) × 100
```

Pending rounds are excluded from the pass rate calculation.

## Limitations

- Student profile and off-campus details are self-reported. Admin analytics cover campus applications only.
- AI output needs human review. Keyword evidence and basic personal-data removal can miss context or identifiers. Cloud mode transfers submitted content to the configured operator-selected service.
- When the AI provider is unavailable or rate-limited, interview questions, skill matching and study plans use limited offline fallbacks. Existing plans remain readable and editable. Each student has one saved preparation plan.
- Rate limits live in each API process. Multi-instance deployment needs shared rate-limit state. JWT logout clears the browser cookie. An already copied token expires after one hour.
- MongoDB is required for placement workflows. The test MongoDB uses temporary storage. Local Compose data persists in a named volume and requires separate backups.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

## Author

**Vivek Kashyap**

B.Tech Computer Science and Engineering  
GLA University, Mathura

GitHub — [vivekaashyap](https://github.com/vivekaashyap)
## Groq setup

Set these variables in `backend/.env` or the hosting service's backend environment settings:

```env
AI_PROVIDER=groq
GROQ_API_KEY=your_key
GROQ_MODEL=openai/gpt-oss-20b
AI_TIMEOUT_MS=30000
```

Restart the backend after changing variables. Keep the key out of frontend variables and Git.
Groq receives submitted text for AI processing. Free-tier quotas and model availability can change.
On provider errors, the three main features use offline results. Resume fallback recognizes only
a fixed set of skills. Answer feedback requires the provider. No deployment was performed.
