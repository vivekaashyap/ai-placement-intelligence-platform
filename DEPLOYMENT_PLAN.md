# Deployment guide

The repository includes a local Compose stack and a Render Blueprint for a single HTTPS web service. Preparing these files does not create infrastructure. Review the hosting plan, database, backups and optional model-provider costs with the owner before provisioning or deploying.

## 1. Run the quality checks

Use Node.js 24. From the repository root:

```sh
npm ci --prefix backend
npm test --prefix backend
npm ci --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
```

The integration suite starts and stops its own MongoDB process. The first run needs network access to fetch the MongoDB binary unless `MONGOMS_SYSTEM_BINARY` points to a compatible installed executable. A running MongoDB service, model server, cloud key and admin account are unnecessary for tests.

## 2. Validate the local Compose stack

Install Docker Engine with Compose. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"`. Put the result in a private root `.env` as `JWT_SECRET=...`. This file supplies Compose interpolation. Native development uses `backend/.env` instead.

```sh
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

Open [the dashboard](http://localhost:5000/dashboard/) and [the readiness check](http://localhost:5000/health). Use the hostname `localhost` for this stack because the configured Origin is exact. MongoDB uses a named volume on the private Compose network. Only the app port is published, on loopback. The local Compose settings support HTTP development. Production uses the Docker image with HTTPS ingress and a dedicated authenticated database.

For an admin, export `ADMIN_EMAIL` and `ADMIN_PASSWORD` in your shell, then run:

```sh
docker compose exec -e ADMIN_EMAIL -e ADMIN_PASSWORD app npm run seed:admin
```

The seed preserves an existing admin password and rejects an email already registered to a student. Remove the seed credentials from your shell afterward. To stop the demo while retaining its data, run `docker compose down`.

## 3. Choose AI settings

| Setting | Purpose |
|---|---|
| `AI_PROVIDER=ollama` | Default. Uses `OLLAMA_BASE_URL` and `OLLAMA_MODEL` (default `qwen3:1.7b`). Native Ollama defaults to loopback port 11434. |
| `AI_PROVIDER=disabled` | Skips model calls. Core workflows and existing plans remain accessible. |
| `AI_PROVIDER=cloud` | Requires `CLOUD_AI_URL` (full HTTPS chat-completions URL), `CLOUD_AI_MODEL` and `CLOUD_AI_KEY`. The provider must accept a JSON-schema response format and return JSON text in the first choice's message. |
| `AI_TIMEOUT_MS` | Per-call deadline, from 1 to 300000 ms. Default 300000. Resume matching performs two calls. |

For the optional local Ollama container, run `docker compose --profile ai up -d`, followed by `docker compose exec ollama ollama pull qwen3:1.7b`. First use requires model download space and sufficient memory. Select cloud mode only after approving the provider's data handling and charges. Model credentials belong on the backend. An outage returns HTTP 503 on generation endpoints without disabling sign-in, company browsing, applications or analytics.

## 4. Prepare hosted deployment

1. Choose an approved MongoDB deployment and database name. Create an application-scoped database user, restrict network access to the hosting service and configure backups. Store the connection string as a secret.
2. Review `render.yaml` and the service plan in the hosting console. The Blueprint defines a Docker web service, manual deploys and a `/health` check. Supply your own database. Review current quotas and billing terms before approval.
3. Once deployment is authorized, import the Blueprint, supply `MONGO_URI` and set `APP_ORIGIN` to the exact public HTTPS origin (scheme and hostname, optional port, no path). Use the stable generated `JWT_SECRET`. If the assigned hostname changes, update `APP_ORIGIN` to match. The Blueprint selects cloud AI. Supply CLOUD_AI_URL, CLOUD_AI_MODEL and CLOUD_AI_KEY in Render during setup. To run without a provider, choose AI_PROVIDER=disabled.
4. Build and start the root Dockerfile. The platform supplies `PORT`. The image serves the frontend under `/dashboard/` and the API under `/api` on that same origin. For another container host, terminate TLS at its ingress and supply the same environment variables. Keep a single instance while using process-local rate limits.
5. Seed the admin once using the approved database URI and temporary admin credentials. Run `npm run seed:admin` from a trusted backend checkout with database access, or from an authorized service shell. Keep these credentials out of the image, Blueprint and logs.

See the [Render Blueprint reference](https://render.com/docs/blueprint-spec) for service and environment fields.

## 5. Verify and roll back

- Check `GET /health` for HTTP 200 and `{"status":"ready"}`. A disconnected database returns 503 while the API is running. AI availability is independent of readiness.
- Open `/dashboard/`, register a test student, sign in, refresh a protected route and log out. Follow the README demo to check eligibility, applications, rounds and analytics.
- Inspect stdout for JSON request records containing method, route template, status and elapsed milliseconds. Check browser responses for CSP and the production Secure session cookie. Use synthetic text for the first AI check if model use is authorized.
- Before an upgrade, record the previous release/image and take a restorable database backup. If the release fails, restore the previous image with the same database configuration and JWT secret. Restore data from backup only after reviewing the impact separately.
