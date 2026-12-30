# BookEase – SaaS Appointment & Booking Management Platform

BookEase is a full-stack MERN + TypeScript SaaS platform for managing appointments, services, staff schedules, customers, payments, invoices, and notifications across multi-tenant business workspaces.

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Recharts
- **Backend:** Node.js, Express 5, TypeScript, Mongoose 9, Zod, JWT + HttpOnly Cookies, bcryptjs, Nodemailer, PDFKit
- **Database:** MongoDB / MongoDB Atlas

## Core Features

- **Authentication & RBAC:** Secure JWT cookie-based auth (`Business Owner`, `Customer`, `Platform Administrator`), rate limiting, password reset tokens.
- **Business Owner Dashboard:** Workspace analytics, upcoming appointments, today's schedule, quick actions, and activity feed.
- **Service & Staff Management:** Multi-service catalog with buffers/advance booking rules, staff profiles, assigned services, and weekly working hours.
- **Appointment Booking & Availability Engine:** Multi-step customer booking flow with server-side availability revalidation, double-booking prevention, and reschedule/cancel policies.
- **Calendar & Scheduling:** Day, Week, and Month views, drag-and-drop rescheduling with backend validation, business hours, and holiday management.
- **Payments & Invoices:** Static/manual payment management (`Cash`, `UPI (Manual)`, `Bank Transfer`, `Other`), automated invoice generation, INR formatting, and PDF invoice download.
- **Notifications & Reminders:** In-app notification bell, preferences, automated 24h/1h appointment reminders, and HTML email templates.
- **Platform Admin Dashboard:** Platform-wide user, business, appointment, payment, activity log, and settings management.

## Project Structure

```text
BookEase/
├── frontend/               # React + TypeScript + Vite application
│   ├── src/
│   │   ├── components/     # Reusable UI components & layouts
│   │   ├── config/         # Environment & theme configuration
│   │   ├── context/        # Auth & Theme contexts
│   │   ├── pages/          # Public, Auth, Business, Customer & Admin pages
│   │   └── services/       # Centralized API client & module services
│   ├── vercel.json         # Vercel SPA routing fallback
│   └── .env.example
├── backend/                # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/         # Env & MongoDB connection
│   │   ├── controllers/    # Route handlers
│   │   ├── middleware/     # Auth, RBAC, error handling, rate limiters
│   │   ├── models/         # Mongoose schemas & indexes
│   │   ├── routes/         # Express routers
│   │   ├── services/       # Availability, reminders, email, PDF services
│   │   └── utils/          # Cookies, tokens, helpers
│   └── .env.example
└── render.yaml             # Render backend deployment blueprint
```

## Local Development Setup

### 1. Prerequisites
- Node.js 20+
- MongoDB (local instance or MongoDB Atlas URI)

### 2. Backend Setup
```bash
cd backend
npm install
cp .env.example .env
# Update MONGODB_URI and JWT_SECRET in backend/.env
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:5000/api/v1
npm run dev
```

## Environment Variables

### Backend (`backend/.env`)
- `PORT` – Server port (default: `5000`)
- `NODE_ENV` – `development` or `production`
- `MONGODB_URI` – MongoDB / MongoDB Atlas connection string
- `JWT_SECRET` – Strong secret key (minimum 32 characters)
- `JWT_EXPIRES_IN` – Token lifetime (e.g. `7d`)
- `FRONTEND_URL` – Allowed CORS origin (e.g. `http://localhost:5173` or your Vercel URL)
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` – Optional SMTP credentials for email notifications

### Frontend (`frontend/.env`)
- `VITE_API_URL` – Backend API base URL (e.g. `http://localhost:5000/api/v1`)

## Admin Account Setup

Platform Administrator accounts cannot be created via public registration. Use the backend CLI script:
```bash
cd backend
npm run create:admin
```

## Production Build Commands

### Backend
```bash
cd backend
npm install
npm run typecheck
npm run build
npm start
```

### Frontend
```bash
cd frontend
npm install
npm run build
npm run lint
```

## Deployment Instructions

### 1. Database (MongoDB Atlas)
1. Create a MongoDB Atlas cluster and database user.
2. Allow network access from your Render service (or `0.0.0.0/0` if dynamic IPs are used).
3. Copy the connection string into `MONGODB_URI`.

### 2. Backend (Render)
1. Connect your repository to Render using `render.yaml` (or create a Web Service with Root Directory `backend`).
2. Set Build Command: `npm install && npm run build` and Start Command: `npm start`.
3. Set Health Check Path: `/api/health`.
4. Configure environment variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL=https://your-app.vercel.app`, and optional SMTP keys).

### 3. Frontend (Vercel)
1. Import the repository in Vercel with Root Directory `frontend`.
2. `frontend/vercel.json` is included for SPA client-side routing.
3. Set `VITE_API_URL=https://your-render-service.onrender.com/api/v1`.
4. Deploy.

## Known Limitations

- **Email Delivery:** Requires valid SMTP credentials (`SMTP_*`). Without them, in-app notifications work normally while email sends are skipped gracefully.
- **Payments:** BookEase uses a static/manual payment management system (`Cash`, `UPI (Manual)`, `Bank Transfer`, `Other`) with PDF invoices and no online payment gateway.
- **Real-time Updates:** Notifications use reliable polling rather than Socket.IO.
