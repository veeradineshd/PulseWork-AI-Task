# PulseWorks AI

A responsive task and project dashboard built with React, Vite, and Zod, with an Express/Mongoose API.

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run warrior
```

The Tasks, Analytics, and Settings pages are available from the workspace navigation. Analytics also loads five public sample tasks from JSONPlaceholder. This is a read-only request; no account details or API keys are sent.

If Vite reports that another process is already running, first use that server or stop it from its original terminal with `Ctrl+C`. If the reported PID is not a Vite process and its listed port is not listening, check for a stale lock record in `node_modules/.vite/lock` and remove only the record that matches the old process. Avoid `--bypass-lock` unless you intentionally want to run a second server.

The optional dashboard system banner can be configured with `VITE_SYSTEM_STATUS` (`operational`, `degraded`, or `maintenance`) and `VITE_SYSTEM_MESSAGE` in `.env`.

## Backend API

The Express API is in `backend/` and uses MongoDB. Configure `MONGODB_URI`, `PORT`, and `CLIENT_ORIGINS` in `.env`; `CLIENT_ORIGINS` is a comma-separated allowlist and defaults to `http://localhost:5173`. Requests without an `Origin` header are allowed for non-browser clients.

```powershell
npm install
Copy-Item .env.example .env
npm run server:dev
```

The API listens on port 3001 by default. Helmet sets security headers, CORS rejects origins outside the configured allowlist, Mongo operator keys are sanitized, and a global error handler returns consistent JSON errors. Task and user CRUD endpoints are available at `/api/tasks` and `/api/users`; `GET /api/health` is a health check. User passwords are hashed on creation and updates and are excluded from responses.

Optional task image attachments are uploaded as `multipart/form-data` to `POST /api/tasks`. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`; uploads accept one image up to 5 MB. The task stores Cloudinary's HTTPS `secure_url` in `attachmentUrl`. The task form uses `VITE_API_URL` (default `http://localhost:3001/api`) for attachment uploads.

## Available scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run Oxlint
- `npm run preview` — preview a production build
- `npm run server` — start the API
- `npm run server:dev` — start the API with Node watch mode

New tasks are validated in the browser against the strict Zod schema in `src/schemas/taskSchema.js`.
