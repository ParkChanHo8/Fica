# FICA - Temp Job Marketplace

## Overview
FICA is a full-stack temp job marketplace where workers find jobs and companies manage hiring, escrow payments, and chat.

## Tech Stack
- Backend: Node.js, Express, JWT, bcrypt, Sequelize ORM, SQLite
- Frontend: HTML, CSS, Vanilla JavaScript

## Project Structure
- `/server` backend source (controllers, routes, models, middleware, utils)
- `/public` static frontend assets (CSS, JS)
- `/views` HTML pages
- `server.js` application entry point
- `database_schema.sql` schema reference

## Installation
```bash
npm install
```

## Run
```bash
node server.js
```

Open: `http://localhost:3000`

## API Documentation

### Auth
- `POST /api/auth/register`
  - Body: `{ "name", "email", "phone", "password", "role": "worker|company" }`
- `POST /api/auth/login`
  - Body: `{ "email", "password" }`
- `GET /api/auth/me` (JWT)

### Worker APIs (JWT + worker role)
- `GET /api/worker/jobs?search=&location=&status=open`
- `GET /api/worker/jobs/:jobId`
- `POST /api/worker/jobs/:jobId/apply`
- `DELETE /api/worker/jobs/:jobId/apply`
- `GET /api/worker/applied-jobs`
- `POST /api/worker/ratings`
  - Body: `{ "target_user_id", "job_id", "score", "comment" }`

### Company APIs (JWT + company role)
- `POST /api/company/jobs`
  - Body: `{ "title", "location", "salary", "description", "start_date", "end_date" }`
- `GET /api/company/jobs`
- `GET /api/company/jobs/:jobId/applicants`
- `PATCH /api/company/applications/:applicationId/approve`
- `PATCH /api/company/jobs/:jobId/status`
  - Body: `{ "status": "open|closed|in_progress|completed" }`
- `POST /api/company/escrow/pay`
  - Body: `{ "job_id", "worker_id", "amount" }` (`amount` optional; defaults to job salary)
- `POST /api/company/escrow/:escrowId/release`

### Shared APIs (JWT)
- `POST /api/chat/:jobId/messages`
  - Body: `{ "receiver_id", "message" }`
- `GET /api/chat/:jobId/messages?withUserId=`
- `GET /api/notifications`
- `PATCH /api/notifications/:notificationId/read`
- `GET /api/wallet`
- `POST /api/ratings`
  - Body: `{ "target_user_id", "job_id", "score", "comment" }`

## Escrow Logic
- Company funds 100% amount into escrow.
- Company pays extra 20% platform fee.
- Worker receives 95% of escrow amount when released.
- Worker fee is 5% (deducted from payout).

## Module Explanation
- `server/models`: Sequelize entities and relationships.
- `server/controllers`: Business logic for each feature.
- `server/routes`: HTTP route declarations by domain.
- `server/middleware`: JWT auth and role authorization.
- `server/utils`: Shared helpers (escrow math, notifications).
- `views/index.html`: Main app UI shell.
- `public/js/app.js`: Frontend app logic and API integration.
- `public/css/styles.css`: Responsive professional design styles.
