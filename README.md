# PulseWorks AI

A responsive task and project dashboard built with React, Vite, and Zod, with an Express/Mongoose API.

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run warrior
```

The Tasks, Live workspace, Analytics, and Settings pages are available from the workspace navigation. Analytics also loads five public sample tasks from JSONPlaceholder. This is a read-only request; no account details or API keys are sent.

If Vite reports that another process is already running, first use that server or stop it from its original terminal with `Ctrl+C`. If the reported PID is not a Vite process and its listed port is not listening, check for a stale lock record in `node_modules/.vite/lock` and remove only the record that matches the old process. Avoid `--bypass-lock` unless you intentionally want to run a second server.

The optional dashboard system banner can be configured with `VITE_SYSTEM_STATUS` (`operational`, `degraded`, or `maintenance`) and `VITE_SYSTEM_MESSAGE` in `.env`.

## Backend API

The Express API is in `backend/` and uses MongoDB. Configure `MONGODB_URI`, `PORT`, `CLIENT_ORIGINS`, and a random `JWT_SECRET` of at least 32 characters in `.env`; `CLIENT_ORIGINS` is a comma-separated allowlist and defaults to `http://localhost:5173`. Requests without an `Origin` header are allowed for non-browser clients.

### Deploying the API to Render

The root `render.yaml` defines a Render web service for the API. In Render, choose **New + → Blueprint**, connect this repository, and set the required environment variables when prompted:

- `MONGODB_URI`: a production MongoDB connection string (for example, from MongoDB Atlas; do not use the local URI).
- `JWT_SECRET`: Render generates a random 256-bit value for this.
- `CLIENT_ORIGINS`: comma-separated production frontend origins, without trailing slashes.
- `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`: credentials for the initial Admin account. Use a unique, strong password.

Keep these values in Render's environment settings only; do not commit them or copy values from a local `.env`. The OpenAI and Cloudinary settings are optional and can be added in Render if those features are needed. After deployment, Render provides the API URL; set the frontend's `VITE_API_URL` to `<API URL>/api` when building the frontend.

```powershell
npm install
Copy-Item .env.example .env
npm run server:dev
```

The API listens on port 3001 by default. Helmet sets security headers, credentialed CORS rejects origins outside the configured allowlist, Mongo operator keys are sanitized, and a global error handler returns consistent JSON errors. Public registration at `POST /api/auth/register` always creates a Member; `POST /api/auth/login`, `POST /api/auth/logout`, and `GET /api/auth/me` manage the session. Successful registration and login set a one-hour JWT in an HttpOnly, SameSite=Lax cookie. Set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` together to create the initial Admin account at startup (the account is only created if that email is not already registered). The API will not start until at least one Admin exists. Admins can manage users and roles through `/api/users`; authenticated Admins and Members can use task CRUD at `/api/tasks`. User passwords are hashed and excluded from responses.

### Live workspace activity and chat

The authenticated Live workspace page connects to Socket.IO using the existing HttpOnly session cookie. Task creation, updates, and deletion are persisted to the workspace activity feed; team chat messages are stored and broadcast live. The feed and chat load their most recent 50 entries when a socket connects. Socket sessions expire when the JWT expires, and each connection is limited to 10 chat messages per 10 seconds (messages are limited to 1,000 characters). The navbar notification button shows unread activity and incoming chat updates while you are on another page.

### PDF assistant

The floating PDF assistant is available to signed-in users. It reuses the PDF chatbot backend for uploads, retrieval, and cited answers; the browser talks to the authenticated PulseWorks API, which proxies requests to the PDF service. Provider keys are never sent to the browser.

For local development, start the PDF service in a third terminal:

```powershell
cd "PDF AI ChatBot/server"
Copy-Item .env.example .env
npm ci
npm run dev
```

Set `MONGODB_URI` and `LLM_PROVIDER` in `PDF AI ChatBot/server/.env`. For hosted AI, set `LLM_PROVIDER=openai` with `OPENAI_API_KEY`, or `LLM_PROVIDER=gemini` with `GEMINI_API_KEY`; keep those keys in the PDF server environment only. The Ollama provider remains available for local inference. Set `PDF_AI_SERVICE_URL` in the root `.env` to the PDF service URL (default `http://127.0.0.1:5000`). For local deployments, configure the same random `PDF_AI_INTERNAL_TOKEN` in both server environments to restrict direct access to the PDF service.

The Render blueprint includes a separate PDF service. Configure its MongoDB URI, provider, and provider key in the service environment. Set `PDF_AI_SERVICE_URL` in the PulseWorks API service and set the same high-entropy `PDF_AI_INTERNAL_TOKEN` on both services. Keep the token and provider keys in server environment settings, not in frontend `VITE_` variables or committed files.

Optional task image attachments are uploaded as `multipart/form-data` to `POST /api/tasks`. Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in `.env`; uploads accept one image up to 5 MB. The task stores Cloudinary's HTTPS `secure_url` in `attachmentUrl`. The task form uses `VITE_API_URL` (default `http://localhost:3001/api`) for attachment uploads.

### AI task summaries

Set `OPENAI_API_KEY` in the backend `.env` to enable task summaries; `OPENAI_MODEL` is optional and defaults to `gpt-4o-mini`. The authenticated `POST /api/ai/summarize` endpoint proxies task title and description to OpenAI without exposing the API key to the browser. Each authenticated user can request up to five summaries per minute per API process. The rate limit uses in-memory storage, so deployments with multiple API instances should use a shared rate-limit store. Task text is sent to OpenAI when a user requests a summary.

## Available scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run Oxlint
- `npm run preview` — preview a production build
- `npm run server` — start the API
- `npm run server:dev` — start the API with Node watch mode

New tasks are validated in the browser against the strict Zod schema in `src/schemas/taskSchema.js`.
