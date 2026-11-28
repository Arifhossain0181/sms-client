# School Management System — Client

A role based web application for managing school operations. The client includes dashboards and workflows for administrators, teachers, students, parents, and school staff, and connects to a separately hosted backend API.

## Features

- Role-aware dashboards for Super Admin, School Admin, Accountant, HR, Teacher, Exam Controller, Student, and Parent.
- Student, teacher, class, subject, and admission management.
- Attendance, timetables, homework, exams, marks, grading, and results.
- Fee structures, payments, refunds, payment history, and financial reporting.
- Notices and optional real time notifications.
- HR workflows for staff, leave, payroll, onboarding, and appraisals.
- Library, visitor, inquiry, and receptionist workflows.

Available screens and permissions depend on the signed-in role. Role permissions are defined in `src/config/roles.ts`.

## Tech Stack

- Next.js 16 (App Router) and React 19
- TypeScript and Tailwind CSS 4
- Radix UI, shadcn, and Lucide icons
- TanStack Query, Zustand, Axios
- React Hook Form and Zod
- Socket.IO Client, Recharts, and Framer Motion

## Requirements

- Node.js and npm
- A running School Management System backend API
- A Socket.IO server if real time notifications are needed

Use the Node.js version supported by your deployment platform and package manager. Install dependencies from the lockfile with `npm ci` when available; otherwise use `npm install`.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` in the project root. Set the API URL for your backend:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
   ```

   For real time notifications, also set the Socket.IO server URL:

   ```env
   NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
   ```

   `NEXT_PUBLIC_API_URL` defaults to `http://localhost:5000/api/v1` when omitted. `NEXT_PUBLIC_SOCKET_URL` is optional; leave it unset to disable the configured socket connection. These values are included in browser code, so do not put secrets in them.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Visit [http://localhost:3000](http://localhost:3000).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server |
| `npm run lint` | Run ESLint |
| `npm run build` | Build the production application |
| `npm run start` | Serve the production build |

## Project Structure

```text
src/
├── app/                 # App Router pages, dashboards, and feature modules
│   ├── dashboard/       # Role specific dashboard routes
│   ├── modules/         # Feature screens and API integration
│   └── providers/       # App providers
├── components/          # Shared components and UI primitives
├── config/              # Roles and permission configuration
├── hooks/               # Reusable React hooks
├── lib/                 # Axios client and utilities
├── middleware.ts        # Route protection and request middleware
├── service/             # Authentication and shared services
├── store/               # Zustand stores
└── tyPes/               # Shared TypeScript types
```

## Backend Configuration

The backend is maintained separately. Configure the client with `NEXT_PUBLIC_API_URL` and, when needed, `NEXT_PUBLIC_SOCKET_URL`. The API and client must agree on endpoint paths, authentication and refresh-token behavior, CORS origins, and cookie credentials. The Axios client sends credentialed requests and attempts to refresh the session after an unauthorized response.

## Production

Set the public API and socket URLs for the target environment, then build and start the app:

```bash
npm run build
npm run start
```

## Contributing

Keep changes focused on the relevant route or feature module. Before submitting a change, run the lint and production build scripts and describe the user-visible behavior in the pull request.
