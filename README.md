# Alumni Association Membership & E-Commerce System
## คณะสถาปัตยกรรมศาสตร์ มหาวิทยาลัยรังสิต

Full-stack membership management platform for Alumni Association of Faculty of Architecture, Rangsit University.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Node.js 20+, Express 4 |
| Frontend | React 18, Recharts |
| Database | SQLite (better-sqlite3) |
| Auth | JWT (HS256, 7-day expiry) |
| Payment | Line My Shop API |
| Email | Nodemailer |

---

## Quick Start

### 1. Backend

```bash
cd backend
cp .env.example .env
# Edit .env with your keys
npm install
npm run dev
# → http://localhost:5000
```

### 2. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm start
# → http://localhost:3000
```

### 3. Docker (full stack)

```bash
cp backend/.env.example .env
# Edit .env
docker-compose up
```

---

## Default Admin Account

| Field | Value |
|-------|-------|
| Email | admin@alumni.rsu.ac.th |
| Password | Admin123! |

Change `ADMIN_INITIAL_PASSWORD` in `.env` before production.

---

## API Endpoints

### Members
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/members/register` | — | Register new member |
| POST | `/api/members/verify` | — | Verify email token |
| POST | `/api/members/login` | — | Login → JWT |
| GET | `/api/members/:id` | JWT | Get profile |
| PUT | `/api/members/:id` | JWT | Update profile |
| GET | `/api/members` | Admin | List all members |

### Subscriptions
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/subscriptions/create` | JWT | Create subscription order |
| POST | `/api/subscriptions/webhook` | Sig | Payment webhook |
| GET | `/api/subscriptions/active` | Admin | All active subscriptions |
| GET | `/api/subscriptions/member/:id` | JWT | Member's subscriptions |

### Orders
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/orders/create` | JWT | Create product order |
| POST | `/api/orders/webhook` | Sig | Payment webhook |
| GET | `/api/orders/member/:id` | JWT | Member's orders |
| GET | `/api/orders/:id` | JWT | Order details |
| PUT | `/api/orders/:id` | JWT | Update order status |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/products` | — | Product catalog |
| GET | `/api/products/:id` | — | Product detail |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update product |

### Analytics (Admin only)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/analytics/revenue` | Revenue breakdown |
| GET | `/api/analytics/inventory` | Stock levels |
| GET | `/api/analytics/members` | Member stats |

---

## Subscription Plans

| Plan | Price | Duration | Auto-renew |
|------|-------|----------|------------|
| Annual | ฿1,500 | 365 days | Yes |
| Lifetime | ฿5,000 | Forever | No |

---

## Environment Variables

See `backend/.env.example` for full reference. Key variables:

```
JWT_SECRET=            # 32+ char secret
LINE_MY_SHOP_API_KEY=  # From Line My Shop console
LINE_MY_SHOP_WEBHOOK_SECRET=  # For signature validation
EMAIL_USER=            # SMTP credentials
EMAIL_PASS=
```

---

## Sample Data

Seeded automatically on first start:
- 1 admin account
- 5 sample products (T-shirt, Yearbook, Pin, Portfolio Book, Cap)

---

## Testing

```bash
# Unit tests
npm test -- tests/unit

# Integration tests  
npm test -- tests/integration

# All tests
npm test
```

---

## Project Structure

```
alumni-membership-system/
├── backend/           # Express API server
│   ├── config/       # DB, JWT, Line My Shop clients
│   ├── controllers/  # Request handlers
│   ├── middleware/   # Auth, error handler, webhook validator
│   ├── routes/       # API routing
│   ├── services/     # Business logic
│   └── utils/        # Validators, hashers, constants
├── frontend/          # React app
│   └── src/
│       ├── components/  # UI components
│       └── services/    # API & auth helpers
├── tests/             # Unit & integration tests
├── docker-compose.yml
└── Dockerfile
```
