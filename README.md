# SmartWise

Waste management admin web app (Super Admin + Facility Admin) backed by Firebase Auth, Firestore, and Cloud Functions.

Figma (admin web on left): [SmartWise (TwixApps)](https://www.figma.com/design/7rNQIvwvZWQCuotnFJmLn3/SmartWise--TwixApps-?node-id=0-1)

## Quick start

```bash
npm install
npm --prefix functions install
npm run seed          # creates Auth users + demo Firestore data
npm run dev
```

### Demo logins

| Email | Password | Role |
|-------|----------|------|
| `superadmin@gmail.com` | `Abcd@123` | Super Admin |
| `admin@gmail.com` | `Abcd@123` | Facility Admin |

Forgot password uses Firebase Auth email reset.

## Firebase project

| Item | Value |
|------|--------|
| Project | Waste-Management |
| Project ID | `waste-management-edcfd` |
| Console | https://console.firebase.google.com/project/waste-management-edcfd |

## What’s wired

- **Auth** — email/password login, session restore, protected routes, forgot password
- **Super Admin** — Overview stats/charts, Institutions, Drivers, Sensors, User Role (create Auth+profile)
- **Facility Admin** — Overview, Residents, Pickup Requests, Driver Monitoring, Reports, Announcements
- **Pagination** — cursor-based Firestore pages (`Load more`) + prefix search
- **Security rules** — role + facility scoped access

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Vite dev server |
| `npm run build` | Production build |
| `npm run seed` | Seed Auth users + Firestore demo data |
| `npm run emulators` | Local Firebase emulators |
| `npm run rules:deploy` | Deploy Firestore + Storage rules |
| `npm run deploy` | Build + full Firebase deploy |

## Collections

`users`, `institutions`, `drivers`, `sensors`, `residents`, `pickupRequests`, `announcements`, `driverMonitoring`, `alerts`, `stats`
