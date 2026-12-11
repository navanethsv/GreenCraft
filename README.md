# GreenCraft B2B — AI-Powered Corporate Gifting Platform

A full-stack B2B corporate gifting platform built with **React (Vite + Tailwind CSS)**, **Node.js (Express + Mongoose)**, **MongoDB Atlas**, **Google Gemini (`@google/genai`)**, and **PDFKit**.

Companies can get AI-curated gift hamper recommendations, customize hampers with live Eco Scores and logo previews, generate GST-compliant PDF quotations, place multi-address bulk orders, and track fulfillment from order to delivery.

---

## Tech Stack

- **Frontend (`/client`)**: React 19, Vite 6, Tailwind CSS 4, React Router 7, Axios, Lucide Icons (port `5173`)
- **Backend (`/server`)**: Node.js, Express 4, Mongoose 8, JWT, bcryptjs, Zod, Multer, Helmet, CORS, Express Rate Limit (port `5000`)
- **Database**: MongoDB Atlas
- **AI**: Google Gemini API via `@google/genai` (backend-only, with deterministic Budget Optimizer and Rule-Based Fallback)
- **PDF Generation**: PDFKit with embedded `DejaVuSans` TTF font for native `₹` symbol rendering

---

## Setup Instructions

### 1. Prerequisites
- Node.js `v20+` (tested on `v24.11.1`)
- A **MongoDB Atlas** cluster connection string (`MONGODB_URI`)
- Optional: A **Google Gemini API Key** (`GEMINI_API_KEY`) — if omitted or quota-exhausted, the AI Gift Assistant automatically falls back to the deterministic rule-based recommender (`"Rule-based suggestion"`).

### 2. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Configure Environment Variables

Copy the `.env.example` files and fill in your credentials:

#### `server/.env` (from `server/.env.example`)
| Variable | Description | Example / Default |
|---|---|---|
| `PORT` | Backend server port | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection URI | `mongodb+srv://...` |
| `JWT_SECRET` | Secret key for signing JWT tokens | Strong random string |
| `GEMINI_API_KEY` | Google Gemini API key (optional) | `AIza...` |
| `GEMINI_MODEL` | Gemini model ID | `gemini-3.8-flash` |
| `CLIENT_URL` | Allowed CORS frontend origin | `http://localhost:5173` |
| `ADMIN_EMAIL` | Seeded admin login email | `admin@greencraftgifts.in` |
| `ADMIN_PASSWORD` | Seeded admin login password | Strong password |

#### `client/.env` (from `client/.env.example`)
| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000/api` |

### 4. Seed the Database (Idempotent)
Creates the admin user (from `ADMIN_EMAIL` / `ADMIN_PASSWORD`), 5 suppliers, 46 corporate gift products (₹30–₹1,450 with high stock for bulk orders), locally generated SVG product illustrations (`client/public/images/products/`), and 5 hamper templates. Running `npm run seed` multiple times does not create duplicates.

```bash
cd server
npm run seed
```

### 5. Run the Application Locally
```bash
# Terminal 1 — Backend (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend (http://localhost:5173)
cd client
npm run dev
```

### 6. Run Automated Tests
```bash
cd server
npm test
```
Tests cover quotation pricing & GST slabs, deterministic Eco Score calculation, budget optimizer & minimum budget detection, and role/JWT access control + order validations.

---

## Admin Login Instructions
1. Ensure `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set in `server/.env`.
2. Run `npm run seed` inside `/server`.
3. Open `http://localhost:5173/login` and sign in with the exact `ADMIN_EMAIL` and `ADMIN_PASSWORD` values.
4. Access the Admin Operations Console at `/admin` to view KPI charts, update order fulfillment statuses, manage products/stock, suppliers, and customers.

> Public `/register` strictly creates `"customer"` accounts and ignores any role parameter.

---

## API Reference (`/api`)

### Auth
- `POST /api/auth/register` — Register a customer account
- `POST /api/auth/login` — Login (rate-limited)
- `GET /api/auth/me` — Get current user profile
- `PUT /api/auth/me` — Update current user profile

### Products & Suppliers
- `GET /api/products` — Search, filter (category, occasion, price, eco score, customizable, in-stock), sort & paginate
- `GET /api/products/:id` — Product details + deterministic Eco Score breakdown
- `POST /api/products` — *(Admin)* Create product
- `PUT /api/products/:id` — *(Admin)* Update product
- `PATCH /api/products/:id/stock` — *(Admin)* Quick stock adjustment
- `DELETE /api/products/:id` — *(Admin)* Archive product
- `GET /api/suppliers` — *(Admin)* List suppliers with product counts
- `POST /api/suppliers` — *(Admin)* Add supplier
- `PUT /api/suppliers/:id` — *(Admin)* Update supplier

### Hampers & Templates
- `GET /api/hampers/config` — Packaging options, branding rate, bulk discount rules (illustrative)
- `GET /api/hampers/templates` — 5 curated B2B gift box templates
- `POST /api/hampers/upload-logo` — Upload company logo (PNG/JPG, max 2 MB)
- `GET /api/hampers` — List authenticated user's saved hampers
- `GET /api/hampers/:id` — Get template or user's saved hamper
- `POST /api/hampers` — Save hamper
- `PUT /api/hampers/:id` — Update saved hamper
- `DELETE /api/hampers/:id` — Delete saved hamper

### AI Gift Assistant
- `POST /api/ai/recommend` — Plain-English or structured hamper recommendations via Gemini with budget optimizer and automatic rule-based fallback (rate-limited)

### Quotations & PDF
- `POST /api/quotations/preview` — Server-side live pricing & GST preview
- `POST /api/quotations` — Issue quotation with locked price snapshot & 15-day validity
- `GET /api/quotations` — List quotations (own for customer, all for admin)
- `GET /api/quotations/:id` — Get quotation details
- `GET /api/quotations/:id/pdf` — Download itemized PDF quotation

### Orders & Admin Analytics
- `POST /api/orders` — Convert quotation to bulk order (validates >= 7-day delivery, address qty split, deducts stock safely)
- `GET /api/orders` — List orders
- `GET /api/orders/:id` — Order details & status timeline
- `PATCH /api/orders/:id/status` — *(Admin)* Update order status (restores stock on cancel)
- `POST /api/orders/:id/cancel` — Cancel order & restore stock
- `POST /api/orders/:id/reorder` — Load order items back into Hamper Builder
- `GET /api/admin/overview` — *(Admin)* KPIs, chart datasets, low-stock alerts
- `GET /api/admin/customers` — *(Admin)* Corporate buyer spend & order metrics

---

## Deployment Guide

1. **Database**: Provision a MongoDB Atlas cluster, allow your backend host IP (or `0.0.0.0/0` with strong credentials), and copy the connection URI.
2. **Backend (`/server`)** — deploy on Render, Railway, or Fly.io:
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Set all environment variables from `server/.env.example`, setting `CLIENT_URL` to your deployed frontend URL (e.g., `https://your-app.vercel.app`).
   - Run `npm run seed` once via the platform shell to seed admin, suppliers, products, and templates.
3. **Frontend (`/client`)** — deploy on Vercel or Netlify:
   - Root Directory: `client`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Set `VITE_API_URL` to your deployed backend `/api` URL (e.g., `https://your-api.onrender.com/api`).
