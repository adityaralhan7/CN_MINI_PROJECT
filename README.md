# Smart Secure Exam Monitoring System with Activity Logging and Cheating Score Engine

A full-stack final year engineering project that monitors exam behavior without blocking access.

## Core Behavior

- Users can browse any site during an exam.
- Every navigation event is logged.
- Prohibited domains are flagged, not blocked.
- A cheating score engine evaluates each session and classifies risk.

## Tech Stack

### Backend

- Node.js
- Express.js
- MongoDB with Mongoose
- JWT authentication
- Socket.IO real-time events
- PDFKit report generation

### Frontend

- React (Vite)
- Tailwind CSS
- Recharts for analytics

## Project Structure

```
CN_Project/
  backend/
    src/
      config/
      controllers/
      middleware/
      models/
      routes/
      services/
      utils/
    scripts/
      seed.js
  frontend/
    src/
      components/
      pages/
      services/
      utils/
```

## Database Schema

### User

- username (string, unique)
- role (student/invigilator/examiner/admin)

### Session

- user (ObjectId -> User)
- username (string)
- loginTime (date)
- logoutTime (date)
- totalSessionDurationSeconds (number)
- ipAddress (string)
- userAgent (string)
- deviceInfo (browser, os, deviceType)
- cheatingScore (number)
- riskLevel (SAFE/MEDIUM/HIGH)
- reasons (string[])
- totalWebsitesVisited (number)
- activityCount (number)
- prohibitedVisitCount (number)

### ActivityLog

- session (ObjectId -> Session)
- user (ObjectId -> User)
- username (string)
- websiteUrl (string)
- domain (string)
- startTime (date)
- endTime (date)
- durationSeconds (number)
- timestamp (date)
- referrer (string)
- ipAddress (string)
- userAgent (string)
- status (NORMAL/PROHIBITED)

## API Endpoints

### 1) Start monitored session

- POST /login
- Request body:

```json
{
  "username": "admin"
}
```

- Response: JWT token + session metadata

### 2) Log activity (tracking only, no blocking)

- POST /activity
- Header: Authorization: Bearer <token>
- Request body:

```json
{
  "sessionId": "SESSION_ID",
  "websiteUrl": "https://chat.openai.com/",
  "startTime": "2026-03-30T10:00:00.000Z",
  "endTime": "2026-03-30T10:01:30.000Z",
  "timestamp": "2026-03-30T10:00:00.000Z",
  "referrer": "https://examportal.edu/questions"
}
```

### 3) End monitored session

- POST /logout
- Header: Authorization: Bearer <token>
- Request body:

```json
{
  "sessionId": "SESSION_ID"
}
```

- On logout, cheating score is calculated using logs.

### 4) Admin user lookup

- GET /admin/user/:username
- Header: Authorization: Bearer <admin_token>

### 5) Session timeline

- GET /session/:id/timeline
- Header: Authorization: Bearer <token>
- Returns ordered timeline including LOGIN, ACTIVITY, LOGOUT.

### 6) Session PDF audit report

- GET /session/:id/report/pdf
- Header: Authorization: Bearer <token>
- Downloads a report with summary, reasons, and activity timeline.

## Cheating Score Engine

Rules implemented:

- prohibited site visited: +30
- more than 10 unique websites: +20
- rapid switching (>= 4 transitions with <= 30s gap): +15
- inactivity gaps (>= 2 gaps with >= 5 min): +10

Risk classification:

- SAFE: score < 45
- MEDIUM: 45 to 69
- HIGH: >= 70

Reasons are stored in session.reasons.

## Prohibited Domains (flag only)

- chat.openai.com
- gemini.google.com

Rows are highlighted in red in frontend views, but requests are not blocked.

## Frontend Features

- Login page (username + role + login)
- Admin dashboard page
  - Search user by username
  - Session list view
  - Live activity event count (real-time)
- Session details page
  - Session duration
  - Total websites visited
  - Cheating score highlight
  - Risk badge
  - Reasons list
- Activity table
  - website, time, duration, status
  - prohibited rows in red
- Timeline view
  - ordered login/activity/logout events
- PDF export
  - Download session audit report in one click
- Networking proxy monitor mode (no extension)
  - captures external destination hosts through HTTP/HTTPS proxy
- Analytics charts
  - Pie chart: time spent per website
  - Bar chart: activity frequency

## Real-Time Events

Socket.IO channels:

- `admins`
  - `activity_logged`
  - `session_started`
  - `session_finalized`
- `session:<sessionId>`
  - `activity_logged`
  - `session_finalized`

## Setup and Run

## 1) Backend

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

Environment variables:

- PORT
- MONGODB_URI
- JWT_SECRET
- JWT_EXPIRES_IN
- FRONTEND_URL

## 2) Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Frontend default URL: http://localhost:5173
Backend default URL: http://localhost:5000

## 3) Generate sample data (100+ sessions)

```bash
cd backend
npm run seed
```

Seeder generates:

- 20+ users + admin
- 120 sessions
- normal and cheating patterns
- complete activity logs and precomputed cheating scores

## Bonus Features Included

- JWT authentication and protected routes
- Exam role model: student, invigilator, examiner, admin
- Real-time monitoring updates with Socket.IO
- Exportable PDF audit reports

## Networking Tracking Mode (No Extension)

Modern browsers do not allow a normal web page to read URLs of other tabs directly.
For full external-site visibility using Computer Networks concepts, run the included local proxy monitor.

1. Student logs in and opens exam page.
2. Copy Session ID and JWT token from exam page.
3. Start monitor:

```powershell
cd network-agent
.\start-proxy.ps1 -SessionId "<SESSION_ID>" -Token "<JWT_TOKEN>" -BackendUrl "http://localhost:5000" -ProxyPort 8888
```

4. Set browser/system proxy to `127.0.0.1:8888`.
5. Student browses normally; destinations are logged to backend as `NETWORK_REQUEST`.

Admin session details will show websites opened, prohibited visits, and tab/domain switch count.

## Notes for Evaluation

- System is backend-focused with deep logging and analysis.
- Monitoring is passive and non-blocking by design.
- Architecture follows controllers/routes/models/services/middleware separation.
- JWT authentication is included as bonus.
