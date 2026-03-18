# EduAI Platform

Monorepo scaffold for EduAI Platform (frontend + backend).

Folders:
- eduai-frontend: React frontend
- eduai-backend: Node/Express backend

See docs/ for additional documentation.

Run backend:

```powershell
cd "eduai-backend"
npm install
# copy .env.example to .env and set values, or set env vars:
$env:MONGODB_URI = '<your-mongo-uri>'
# Optional fallback when SRV DNS is blocked (for mongodb+srv issues):
$env:MONGODB_DIRECT_URI = '<your-direct-mongo-uri>'
$env:JWT_SECRET = 'your_jwt_secret'
# Optional: enable external AI responses for tutor
$env:OPENAI_API_KEY = '<your_openai_api_key>'
$env:OPENAI_MODEL = 'gpt-4.1-mini'
npm run dev   # or `npm start` for production
```

Security notes:

- Do not commit `eduai-backend/.env` to source control.
- Rotate DB/JWT secrets if they were shared.
- `JWT_SECRET` is required at runtime.

Verify backend is connected to the expected DB/cluster:

```powershell
Invoke-RestMethod http://localhost:5001/api/health
# returns dbName and dbHost so you can confirm Atlas target
```

Run DB diagnostics (connection mode + latest users + API health):

```powershell
cd "eduai-backend"
npm run db:diagnose
```

Normalize legacy `customers` data into `users`:

```powershell
cd "eduai-backend"
npm run db:migrate-customers          # dry run
npm run db:migrate-customers:apply    # apply migration
```

Expected Atlas structure for this app:

- Database: `rev`
- Collections: `users`, `admins`, `courses`, `quizzes`, `certificates`
- Member records are in `rev.users`
- Passwords are stored as bcrypt hashes (not plain text)

Atlas troubleshooting (important):

- Do not inspect app data in `local.oplog.rs`.
- `local.oplog.rs` is internal replication log and can be very large, so Atlas may stay on "Fetching Documents".
- Open `rev > users` (for members) or `rev > admins` (for admin accounts).
- Use query `{}` and click `Find`.

Run frontend:

```powershell
cd "eduai-frontend"
npm install
# Optionally set API base URL, default is http://localhost:5001/api
$env:REACT_APP_API_URL = 'http://localhost:5001/api'
npm start
```

Admin routes:

- Admin login page: `/admin/login`
- Admin dashboard: `/admin`
- Admin create course: `/admin/courses/new`
- Admin create quiz: `/admin/quizzes/new`

AI Tutor API:

- Endpoint: `POST /api/tutor/ask`
- Works with local fallback by default
- Uses OpenAI when `OPENAI_API_KEY` is configured
