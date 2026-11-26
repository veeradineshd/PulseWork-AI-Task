# PulseWorks AI

A responsive task and project dashboard built with React, Vite, and Zod.

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

The dashboard system banner is configured with `VITE_SYSTEM_STATUS` (`operational`, `degraded`, or `maintenance`) and `VITE_SYSTEM_MESSAGE` in `.env`.

## Available scripts

- `npm run dev` — start the development server
- `npm run build` — create a production build
- `npm run lint` — run Oxlint
- `npm run preview` — preview a production build

New tasks are validated in the browser against the strict Zod schema in `src/schemas/taskSchema.js`.
