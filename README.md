# Somato - Full-Stack Food Delivery Application

A comprehensive, interactive food delivery platform inspired by Zomato, featuring custom aesthetics, multi-role panels, live tracking, and interactive dashboards.

## Technology Stack

- **Frontend**: Next.js 15+ (App Router), Tailwind CSS v4, Lucide React, Socket.io-client
- **Backend**: Node.js, Express, Socket.io, Prisma ORM, JWT authentication
- **Database**: SQLite (`dev.db` located inside `backend/prisma/`)

---

## Folder Structure

```
Somato_Food_Delivery_App/
├── backend/                  # Express REST API & Websocket server
│   ├── prisma/               # Prisma SQLite schema and seed script
│   └── src/                  # Controllers, routes, services (Socket/AI/Notifications)
└── frontend/                 # Next.js App Router workspace
    ├── src/app/              # Next.js pages (Customer, Admin, Merchant, Rider)
    ├── src/components/       # Reusable components (Navbar, Footer, RestaurantCard)
    └── src/context/          # Auth and Cart React context providers
```

---

## Setup & Running Locally

Both workspaces are managed using npm workspaces from the root.

### 1. Install Dependencies
Run the following at the root directory:
```bash
npm install
```

### 2. Database Initialization
Ensure the SQLite database has tables and seeded data.
```bash
cd backend
npx prisma db push
npx prisma db seed
cd ..
```

### 3. Run Applications
To start the backend and frontend dev servers concurrently:

* **Backend Dev Server** (Runs on port `5000`):
  ```bash
  cd backend
  npm run dev
  ```

* **Frontend Dev Server** (Runs on port `3000`):
  ```bash
  cd frontend
  npm run dev
  ```

---

## Test Accounts / Demo Credentials

All test accounts use the password: **`password123`**

| Role | Email | Features |
| :--- | :--- | :--- |
| **Customer** | `customer@somato.com` | Browse restaurants, apply filters/search, add items to cart, checkout with coupons, view history, track live order status |
| **Restaurant Partner** | `restaurant@somato.com` | View sales analytics dashboard, manage menus (CRUD), accept/reject active customer orders |
| **Delivery Partner** | `delivery@somato.com` | View earnings dashboard, submit KYC documentation, toggle online/offline status, accept jobs, run live GPS simulation |
| **Admin** | `admin@somato.com` | Access system-wide statistics, manage users and restaurant partners, review and approve rider KYC requests, create coupon codes |
