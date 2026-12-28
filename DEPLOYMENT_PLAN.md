# Deployment and Operations Guide

This guide covers the live Vercel + MongoDB Atlas deployment, local development, Docker Compose, and optional Render hosting. All instructions assume Node.js 24 and a repository checkout of the `main` branch.

**Production URL:** [Placement Tracker](https://ai-placement-intelligence-platform-dusky.vercel.app/)  
**Health check:** [GET /health](https://ai-placement-intelligence-platform-dusky.vercel.app/health)

## 1. Architecture and deployment files

| File | Purpose |
| --- | --- |
| `vercel.json` | Defines install/build commands, frontend output and API rewrites |
| `api/handler.js` | Vercel function entry point |
| `backend/vercelHandler.js` | Validates environment and manages the MongoDB connection |
| `backend/app.js` | Shared Express API and middleware |
| `backend/server.js` | Native Node.js server entry point |
| `Dockerfile` | Alternative single-origin container build |
| `compose.yaml` | Local application, database and optional Ollama services |
| `render.yaml` | Optional Render Blueprint |
| `.github/workflows/backend-tests.yml` | Automated tests, lint, build and container checks |

Keep all three Vercel configuration/handler files in the production branch. A static frontend deployment without these files may load the UI but return HTTP 404 on `/health` and `/api/*`. Do not remove Docker or Compose configuration while CI still validates and builds the container.

## 2. Quality checks before deployment

Run from the repository root.

```bash
npm ci --prefix backend
npm test --prefix backend
npm ci --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
```

The integration suite starts an isolated MongoDB process and stubs model calls. It does not require production database credentials, a hosted model key, or a real admin account. The first test run may download a MongoDB binary. Set `MONGOMS_SYSTEM_BINARY` to a compatible installed binary if needed.

## 3. Production deployment on Vercel

1. Import the GitHub repository and select `main` as the production branch. Verify that the production branch contains `vercel.json`, `api/handler.js`, and `backend/vercelHandler.js`.
2. Leave the root directory at the repository root. Select the framework preset **Other** if asked. The included configuration installs backend production dependencies and frontend dependencies, builds Vite, and publishes `frontend/dist`.
3. In the project environment settings, configure the following production values. Keep credentials private and restrict MongoDB user permissions to the application database.

| Name | Value / requirement |
| --- | --- |
| `MONGO_URI` | Atlas connection string with the intended database name |
| `JWT_SECRET` | Stable random secret of at least 32 bytes |
| `APP_ORIGIN` | `https://ai-placement-intelligence-platform-dusky.vercel.app` |
| `AI_PROVIDER` | `groq` for hosted AI, or `disabled` for core workflows |
| `GROQ_API_KEY` | Backend-only private key when Groq is enabled |
| `GROQ_MODEL` | `openai/gpt-oss-20b` or another supported model |
| `AI_TIMEOUT_MS` | Optional per-call timeout, e.g. `30000` |

Generate JWT secrets locally using `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Do not regenerate a working production secret for routine deployments.

4. Configure the Atlas database user and IP access list. Where a fixed outbound IP is available, restrict access to it. Broad IP access should be reviewed, paired with a strong unique database password and narrowly scoped database permissions. Configure backups as appropriate.
5. Deploy and open the stable production domain. Production environment changes apply to new deployments, so redeploy after editing them. Verify `/health` returns HTTP 200 and `{"status":"ready"}`.

The stable production origin must match browser requests exactly. A unique preview/deployment hostname is different and can produce `Trusted Origin required` on login or registration. Do not disable origin validation to resolve this error. Keep `APP_ORIGIN` free of path, query parameters and hash fragments.

## 4. Provision the admin account

Student self-registration creates student accounts only. Seed the admin from a trusted checkout with access to the same Atlas database as Vercel. Use a private backend `.env` file or temporary shell variables. Do not put admin credentials in the repository or frontend.

Windows PowerShell (from the repo root):

```powershell
$env:MONGO_URI = [System.Net.NetworkCredential]::new("", (Read-Host "Production MongoDB URI" -AsSecureString)).Password
$env:ADMIN_EMAIL = Read-Host "Admin email"
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Admin password" -AsSecureString)).Password
npm run seed:admin --prefix backend
$LASTEXITCODE
Remove-Item Env:MONGO_URI, Env:ADMIN_EMAIL, Env:ADMIN_PASSWORD
```

An exit code of 0 indicates success. The seed preserves the password of an existing admin; it does not reset passwords or promote an existing student account. Use a unique email and strong password. When the local Node.js resolver cannot query SRV records, Atlas can supply a standard `mongodb://` connection string through the Legacy URI String option. Preserve its TLS, replica set and authentication parameters, URL-encode credentials and use the same database name as production. Keep the working Vercel URI unchanged unless database credentials are rotated.

## 5. Optional AI providers

| Provider | Environment |
| --- | --- |
| Groq | `AI_PROVIDER=groq`, `GROQ_API_KEY`, `GROQ_MODEL` |
| Ollama | `AI_PROVIDER=ollama`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL` |
| Compatible cloud | `AI_PROVIDER=cloud`, `CLOUD_AI_URL`, `CLOUD_AI_KEY`, `CLOUD_AI_MODEL` |
| Disabled | `AI_PROVIDER=disabled` |

Groq is the hosted provider configured for the Vercel deployment. Cloud providers receive submitted model content. Review their data handling and quotas, and use synthetic content for tests. Provider credentials belong only in backend environment settings.

Resume matching, interview questions and preparation planning can return limited offline results during eligible provider failures. Answer feedback requires an active provider. Core placement workflows operate independently of model availability.

## 6. Local development and optional Docker hosting

For native development, follow the setup in [README.md](README.md). Express runs on port 5000 and Vite on port 5173.

For Docker Compose, install Docker Engine with Compose. Put a private random `JWT_SECRET` in the root `.env` file. Native development instead reads `backend/.env`.

```bash
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Open [the dashboard](http://localhost:5000/dashboard/) and [the readiness check](http://localhost:5000/health). MongoDB uses a private network and a named data volume. The app port is bound to loopback. Use `localhost` to match the configured origin.

Optional local Ollama:

```bash
docker compose --profile ai up -d
docker compose exec ollama ollama pull qwen3:1.7b
```

To seed an admin through Docker, set the temporary admin variables in your shell and run:

```bash
docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD app npm run seed:admin
```

Clear the temporary credentials afterward. Stop the stack while retaining the named data volume with `docker compose down`.

## 7. Optional Render deployment

The repository also includes a Render Blueprint for a Docker web service. Import `render.yaml` if choosing Render, review its plan and actual quotas, set the database URI, exact HTTPS origin, JWT secret, and optional provider settings. The current Blueprint selects Groq; provide `GROQ_API_KEY` or adjust the provider to disabled before deployment. The container exposes its frontend at `/dashboard/` and its readiness check at `/health`.

Vercel is the current live hosting path. Render and Docker are supported alternatives and do not need to be deployed to use the Vercel application.

## 8. Post-deployment verification and rollback

- Check `GET /health` for status 200 and `{"status":"ready"}`.
- Check `GET /api/auth/me` without a session for HTTP 401. This confirms routing and authentication are responding.
- Open the stable production website, register or sign in to a designated test student, refresh a protected page and log out.
- Use a separately provisioned test admin to create a synthetic opportunity, apply as the test student, update a status and interview round, then check analytics.
- Test model features with synthetic text. Check whether results are in AI or offline mode.
- Inspect deployment logs and GitHub Actions. Do not log secrets, full connection URIs, private resume text or session cookies.

Before an upgrade, identify the last healthy deployment and maintain restorable database backups. If a release fails, revert or promote/roll back to the known-good deployment using Vercel's deployment controls. Preserve the existing database and stable credentials. Verify health and sign-in again. Review any intentional data restoration separately.

## 9. Troubleshooting

| Error | Check |
| --- | --- |
| HTTP 404 from `/health` or `/api/*` | Confirm production branch and all three Vercel handler/configuration files |
| Invalid database URI | Confirm exact URI syntax and percent-encoded reserved characters in credentials |
| Database authentication failed | Check database username, password and application-scoped permissions |
| Database connection unavailable | Review Atlas access list, cluster availability and network connectivity |
| Local `querySrv ECONNREFUSED` | Node.js DNS lookup failed; check DNS or use Atlas standard non-SRV URI locally |
| Trusted Origin required | Use the stable production URL and correct `APP_ORIGIN` |
| Admin invalid email/password | Confirm admin role and account in the exact production database; existing admin password is preserved by seeding |
| AI unavailable | Verify model provider configuration, token quota, model availability and timeout |

## 10. Operational notes

Hosting and AI free-tier limits can change. Keep deployment secrets out of Git and chat, rotate exposed credentials, update dependent services after rotation, and review backups, session expiry, rate limits and monitoring before using the platform for real placement data.
