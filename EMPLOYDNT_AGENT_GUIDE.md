# Employdnt — Agent & Remote Management Guide

This project is configured so both the browser UI (email + password auth) and AI agents / scripts from **any workspace directory** can run, read, and update freelance client pipelines and job applications.

## Location & Runtime
- **Repo Path:** `D:\myprojects\employdnt`
- **Default URL:** `http://127.0.0.1:3008`
- **Start Dev Server:** `npm run dev` (inside `D:\myprojects\employdnt`) or from anywhere:
  ```powershell
  node D:\myprojects\employdnt\scripts\employdnt-cli.mjs server start
  ```

## Authentication Modes
1. **Browser (Email & Password):**
   - `/register` creates a user account (`POST /api/auth/register`).
   - `/login` signs in via NextAuth Credentials (`email` + `password`).
   - Google OAuth has been completely removed.
2. **API Key (for AI Agents, Scripts & Cross-Workspace Updates):**
   - Pass header `x-api-key: <EMPLOYDNT_API_KEY>` (or `Authorization: Bearer <EMPLOYDNT_API_KEY>`) from `D:\myprojects\employdnt\.env`.
   - Optionally pass `x-user-email: <email>` to target a specific user; otherwise it automatically resolves to `EMPLOYDNT_DEFAULT_USER_EMAIL` or the primary user in MongoDB.

## Cross-Workspace CLI (Works from Any Folder)
Run from **any** project directory (e.g., while working inside a client project repo):

```powershell
# Check server and DB health
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs health

# List / register users
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs user list
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs user register --email "you@example.com" --password "yourpass" --name "Your Name"

# Manage Freelance CRM clients (auto-uses API if server is running, or MongoDB directly)
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs clients list
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs clients create --company "Acme Corp" --contact "Jane Doe" --email "jane@acme.com" --source "LinkedIn"
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs clients update <CLIENT_ID> --stage Build --repo "https://github.com/..." --staging "https://staging.acme.com"
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs clients update <CLIENT_ID> --stage Launch --prod "https://acme.com" --deploy-date "2026-12-20"

# Call any API route directly
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs api GET /api/freelance/clients
node D:\myprojects\employdnt\scripts\employdnt-cli.mjs api PATCH /api/freelance/clients/<ID> --json '{"currentStage":"Test","test":{"testingUrl":"https://test.acme.com"}}'
```

## Available API Endpoints
All `/api/*` endpoints accept either a browser session cookie or `x-api-key` / `Authorization: Bearer`:

- **Health & Auth:**
  - `GET /api/health`
  - `POST /api/auth/register` (`{ email, password, name }`)
- **Freelance CRM:**
  - `GET /api/freelance/clients?stage=&search=&clientDate=`
  - `POST /api/freelance/clients` (`{ companyName, contactName, email, mobile, website, location, leadSource, outreachDate, initialNotes, stageDueDate }`)
  - `GET /api/freelance/clients/check?companyName=&contactName=&email=&website=&mobile=`
  - `GET / PATCH / DELETE /api/freelance/clients/:id`
    - Valid `currentStage` values: `Outreached`, `Scoping`, `Contract`, `Build`, `Test`, `Launch`, `Post-launch`
    - Partial nested updates on `scoping`, `contract`, `build`, `test`, `launch`, `postLaunch` automatically merge with existing fields.
  - `POST /api/freelance/clients/:id/snooze` (`{ days }` or `{ snoozeUntil }`)
  - `GET / POST /api/freelance/outreach`, `DELETE /api/freelance/outreach/:id`
  - `GET / POST /api/freelance/resources`, `PATCH / DELETE /api/freelance/resources/:id`
- **Job Applications & Account:**
  - `GET / POST /api/applications`, `GET / PATCH / DELETE /api/applications/:id`
  - `GET / POST /api/categories`
  - `GET /api/follow-up`, `POST /api/follow-up/:id/action`
  - `GET /api/progress/today`
  - `GET / POST /api/resources`, `PATCH / DELETE /api/resources/:id`
  - `GET / POST /api/resumes`, `PATCH / DELETE /api/resumes/:id`
  - `GET / PUT /api/profile`
  - `GET / PUT /api/user/preferences`
  - `POST /api/upload`
