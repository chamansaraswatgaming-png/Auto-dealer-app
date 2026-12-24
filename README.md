# Auto Dealer Management System

A starter application for the YuvaIntern DevOps internship project. The application contains a React frontend, an Express REST API, and a PostgreSQL schema.

## Features

- Email/password sign-up and login (no OTP or email verification)
- Password hashing with bcrypt
- JWT-based protected API routes
- Vehicle create, read, update, and delete
- Service booking create, read, status update, and delete
- Service history created when a booking is marked completed
- Dashboard counts and API/database health endpoint

## Requirements

- Node.js 20 or newer (Node.js 22 LTS recommended)
- PostgreSQL 14 or newer

## 1. Create the database

Open a terminal where `psql` is available and run:

```sql
CREATE USER auto_dealer_user WITH PASSWORD 'ChangeThis_LocalPassword123!';
CREATE DATABASE auto_dealer OWNER auto_dealer_user;
```

Then connect to the database and apply the schema:

```bash
psql -U auto_dealer_user -d auto_dealer -h localhost -f database/schema.sql
```

If PostgreSQL is configured to use a different host, port, username, or password, use those values in the backend `.env` file below.

## 2. Configure the backend

```bash
cd backend
cp .env.example .env
```

Edit `backend/.env` and set `DB_PASSWORD` and a long random `JWT_SECRET` (at least 32 characters). Do not commit `.env` to GitHub.

Install dependencies and start the API:

```bash
npm install
npm run dev
```

The API runs at `http://localhost:5000`. Check `http://localhost:5000/api/health`.

## 3. Start the frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL printed by Vite (normally `http://localhost:5173`). Create an account and sign in.

## 4. Useful API endpoints

- `GET /api/health` - API and database health
- `POST /api/auth/signup` - create account
- `POST /api/auth/login` - sign in
- `GET /api/auth/me` - current account (JWT required)
- `GET|POST /api/vehicles` - list or create vehicles
- `PATCH|DELETE /api/vehicles/:id` - update or delete a vehicle
- `GET|POST /api/bookings` - list or create service bookings
- `PATCH|DELETE /api/bookings/:id` - update status or delete a booking
- `GET /api/history` - service history
- `GET /api/dashboard` - dashboard summary

## Notes

- This is an internship learning application, not a production-certified service. Before real production use, add HTTPS, stronger operational controls, automated tests, database backups, and a formal secrets-management setup.
- Each user can access only their own vehicles, bookings, and history.
- The JWT is stored in browser local storage for this learning app. For a production application, evaluate secure, HttpOnly cookie-based sessions and an appropriate CSRF strategy.
- DevOps deliverables such as Dockerfiles, Docker Compose, CI/CD, Terraform, Ansible, monitoring configuration, deployment manifests, architecture diagram, and runbook are intentionally not included. Build those as separate internship exercises.
