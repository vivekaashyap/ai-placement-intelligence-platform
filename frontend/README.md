# Placement Tracker frontend

Run `npm ci` and `npm run dev` from this directory. Vite serves the UI on port 5173 and proxies same-origin API requests to the backend on port 5000. Set `API_PROXY_TARGET` in `.env.local` to change the development backend. Set `VITE_API_BASE` to change the same-origin API prefix (default `/api`).

Run `npm run lint` and `npm run build` to check the frontend. The backend serves the built files under `/dashboard/`. React Router uses hash routes so bookmarked pages work with the existing static file server, including `/dashboard/#/student/opportunities` and `/dashboard/#/admin/analytics`.
