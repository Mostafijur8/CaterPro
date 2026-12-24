# CaterPro REST API Documentation

Base URL (local): `http://localhost:5000`

## Authentication & Authorization

- Authentication is handled by the **existing Better Auth setup** (Next.js `/api/auth/*` + MongoDB `user`, `session`, `account` collections).
- Express validates the Better Auth session cookie using the same `BETTER_AUTH_SECRET` and MongoDB database. No duplicate auth system or user store is created.
- Send the Better Auth session cookie with protected requests:

```http
Cookie: better-auth.session_token=<token>
```

(For cross-origin browser requests use `credentials: 'include'`.)

### Roles

Existing frontend roles are used: `CUSTOMER`, `MANAGER`, `ADMIN`.
`USER` is accepted as an alias for `CUSTOMER` (for example in admin role update APIs).

| Role | Capabilities |
| --- | --- |
| Public | Browse active packages, package details, package reviews, submit contact message |
| `CUSTOMER` | Create/manage own bookings, pay for own confirmed/completed bookings, verify own payments, manage own reviews, view own bookings/payments |
| `MANAGER` | Everything customer can do + create/update/delete own packages + accept/reject/complete own bookings + view own booking/payment overview |
| `ADMIN` | Full access: all packages, bookings, payments, reviews, contact messages, users, dashboard stats/revenue/recent bookings |

### Standard Response Format

Success:

```json
{
  "success": true,
  "message": "Optional message",
  "data": {},
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

Error:

```json
{
  "success": false,
  "message": "Human readable error",
  "errors": [
    { "field": "email", "message": "Invalid email address" }
  ]
}
```

Common status codes: `200 OK`, `201 Created`, `400 Validation/Business error`, `401 Not authenticated`, `403 Forbidden`, `404 Not found`, `409 Conflict`, `500 Server error`.

---

## Environment Variables (Server)

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
BETTER_AUTH_SECRET=same_secret_as_client_app
BETTER_AUTH_URL=http://localhost:3000
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
SSLCOMMERZ_STORE_ID=your_sslcommerz_store_id
SSLCOMMERZ_STORE_PASSWORD=your_sslcommerz_store_password
# false = SSLCommerz sandbox, true = live credentials
SSLCOMMERZ_IS_LIVE=false
```

SSLCommerz credentials are read only on the server and are never returned to the frontend or stored in payment documents.

---

## 1. Package APIs

Base path: `/api/packages`

### GET `/api/packages` (Public)

Search, filter, sort and pagination (server-side).

Query params:
- `search` — matches package name / description (case-insensitive)
- `category` — `Wedding | Corporate | Birthday | Outdoor | Family`
- `minPrice`, `maxPrice` — price per person range
- `sort` — `default | newest | oldest | price_asc | price_desc | name_asc | name_desc` (`price-asc` / `price-desc` also accepted)
- `page` (default `1`), `limit` (default `9`, max `100`)
- `mine=true` — authenticated manager/admin: include own packages (including inactive)
- `includeInactive=true` — authenticated manager/admin: include inactive packages (manager sees only own)

Response `200`:

```json
{
  "success": true,
  "data": [
    {
      "_id": "6b2a476945378b1b9a51517a",
      "name": "Royal Wedding Feast",
      "description": "...",
      "category": "Wedding",
      "pricePerPerson": 1250,
      "minGuests": 100,
      "images": ["https://..."],
      "isActive": true,
      "manager": "6b2a1bcb94f0f058248e15ce",
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 9, "total": 8, "totalPages": 1 }
}
```

### GET `/api/packages/:id` (Public, optional auth)

Returns package details (populated manager `name/email/phone`, plus `rating`, `reviewCount`).
Inactive packages return `404` unless requester is admin or owner manager.

### POST `/api/packages` (Auth: `MANAGER`, `ADMIN`)

```json
{
  "name": "Royal Wedding Feast",
  "description": "Premium wedding catering with 12 items",
  "category": "Wedding",
  "pricePerPerson": 850,
  "minGuests": 100,
  "images": ["https://example.com/image.jpg"],
  "isActive": true
}
```

- Manager's package is assigned to themselves.
- Only `ADMIN` may pass `manager` (user ObjectId) to assign another manager.
- `images` must be valid URLs, max 10.
- Response `201` with created package.

### PATCH `/api/packages/:id` (Auth: owner `MANAGER` or `ADMIN`)

Any subset of: `name`, `description`, `category`, `pricePerPerson`, `minGuests`, `images`, `isActive`, `manager` (admin only).
Response `200` with updated package.

### DELETE `/api/packages/:id` (Auth: owner `MANAGER` or `ADMIN`)

- If package has related bookings, it is **archived** (`isActive: false`) instead of deleted to preserve booking history.
- Otherwise package and its reviews are deleted.

Response `200`:

```json
{
  "success": true,
  "message": "Package deleted successfully",
  "data": { "_id": "..." }
}
```

---

## 2. Booking APIs

Base path: `/api/bookings`

### POST `/api/bookings` (Auth: any signed-in user)

```json
{
  "packageId": "6b2a476945378b1b9a51517a",
  "eventType": "Wedding",
  "eventDate": "2026-12-30T10:00:00.000Z",
  "eventLocation": "Dhaka",
  "guestCount": 120,
  "specialRequirements": "Vegetarian options"
}
```

Validation / business rules:
- Package must exist and be active.
- `eventDate` must be in the future.
- `guestCount >= package.minGuests`.
- `totalAmount = pricePerPerson × guestCount` calculated on server.
- Package snapshot is stored in booking.
- Response `201` with booking (`bookingStatus: "Pending"`, `paymentStatus: "Pending"`).

### GET `/api/bookings/my-bookings` (Auth)

Own bookings, newest first.
Query: `status`, `awaitingPayment` (`true | false`), `page`, `limit`.

Every booking response includes a computed `awaitingPayment` boolean
(`bookingStatus` is `"Confirmed"` or `"Completed"` and no paid/refunded payment
exists yet). Use `?awaitingPayment=true` to list confirmed/completed unpaid
bookings only.

### GET `/api/bookings` & GET `/api/bookings/manager` (Auth: `MANAGER`, `ADMIN`)

- Manager: bookings assigned to them.
- Admin: all bookings (optional `?managerId=<id>`).
- Query: `status`, `paymentStatus`, `awaitingPayment`, `page`, `limit`.

### GET `/api/bookings/:id` (Auth: owner customer, assigned manager, or admin)

Response `200` with booking + populated package/customer/manager.
Others receive `403`.

### PATCH `/api/bookings/:id` (Auth: owner customer or admin)

Only while `bookingStatus === "Pending"`.
Allowed body fields: `eventType`, `eventDate`, `eventLocation`, `guestCount`, `specialRequirements`.
Total is recalculated when `guestCount` changes; cannot set status/payment fields here.

### PATCH `/api/bookings/:id/status` (Auth: assigned `MANAGER` or `ADMIN`)

```json
{ "bookingStatus": "Confirmed" }
```

Allowed transitions:

- `Pending → Confirmed | Rejected | Cancelled`
- `Confirmed → Completed | Cancelled`
- `Completed`, `Rejected`, `Cancelled` are terminal.

### PATCH `/api/bookings/:id/accept` (Auth: assigned `MANAGER` or `ADMIN`)

`Pending → Confirmed`

### PATCH `/api/bookings/:id/reject` (Auth: assigned `MANAGER` or `ADMIN`)

`Pending → Rejected`

### PATCH `/api/bookings/:id/cancel` (Auth: owner customer, assigned manager, or admin)

`Pending | Confirmed → Cancelled`. Paid bookings cannot be cancelled (`400`).

### DELETE `/api/bookings/:id` (Auth: owner customer or admin)

- Paid bookings cannot be deleted (`409`).
- Customer can delete only `Pending`, `Rejected`, or `Cancelled` bookings.
- Pending/failed payments for the booking are removed.

---

## 3. Payment APIs

Base path: `/api/payments`

Payment gateway: **SSLCommerz** (sandbox or live based on `SSLCOMMERZ_IS_LIVE`).

Business rules:
- Payment allowed only when booking is owned by customer and `bookingStatus` is `"Confirmed"` or `"Completed"` (pay after confirmation).
- Amount is always calculated on the server from the database package: `package.pricePerPerson × booking.guestCount`. Frontend prices/amounts are ignored.
- Every payment gets a unique `transactionId`, enforced by a unique index.
- Only one successful (`Paid`) payment per booking (controller guard + partial unique index). Only one `Pending` checkout per booking.
- Gateway callbacks/IPN are never trusted on their own: payment becomes `Paid` only after server-side validation through the SSLCommerz Validation API, with transaction ID, amount, and currency checks.
- Canonical payment field is `status` (`Pending | Paid | Failed | Refunded`). Responses also include backward-compatible `paymentStatus` with the same value.
- `gatewayResponse` stores a credential-redacted copy of gateway responses; credentials/session secrets are never stored or returned.
- Refunds are represented by the `Refunded` status; failed payments can be retried with a new payment attempt.

### Payment model fields

`bookingId`, `customerId`, `managerId`, `transactionId`, `amount`, `currency`, `status`, `gatewayResponse`, `paidAt` (plus `paymentMethod`, `gatewayTransactionId`, timestamps).

### POST `/api/payments/create` (Auth: booking owner)

Alias: `POST /api/payments/initiate`

```json
{
  "bookingId": "6b2a...",
  "paymentMethod": "SSLCommerz"
}
```

- Only for `Confirmed` or `Completed` bookings; otherwise `400`.
- Customer must own the booking (`403` otherwise).
- Existing paid/refunded booking returns `409`.
- Reuses the existing `Pending` payment/checkout session for the booking if present.

Response `201` (or `200` when an existing pending payment is returned):

```json
{
  "success": true,
  "message": "Payment initiated successfully",
  "data": {
    "payment": {
      "_id": "...",
      "bookingId": "...",
      "customerId": "...",
      "managerId": "...",
      "transactionId": "PAY-...",
      "amount": 10000,
      "currency": "BDT",
      "status": "Pending",
      "paymentStatus": "Pending",
      "paymentMethod": "SSLCommerz"
    },
    "gateway": {
      "provider": "SSLCommerz",
      "mode": "sandbox",
      "gatewayPageURL": "https://sandbox.sslcommerz.com/gwprocess/v4/..."
    }
  }
}
```

Redirect the customer's browser to `gateway.gatewayPageURL` to complete payment on the SSLCommerz hosted checkout, which lists the payment methods enabled for the store (bKash, Nagad, cards, bank, etc.).

### SSLCommerz callbacks (Public, `application/x-www-form-urlencoded`)

Configured automatically from server URLs:
- `POST /api/payments/sslcommerz/success` → verifies server-side, then `303` redirects to `/payment/success?payment=success&bookingId=...&transactionId=...` when verified paid; otherwise redirects to `/payment/fail?payment=pending|failed|refunded&...`
- `POST /api/payments/sslcommerz/fail` → verifies/updates failure state, redirects to `/payment/fail?payment=failed&...` (or `/payment/success` if verification shows paid)
- `POST /api/payments/sslcommerz/cancel` → verifies/updates failure state, redirects to `/payment/fail?payment=cancelled&...`
- `POST /api/payments/sslcommerz/ipn` (alias `POST /api/payments/webhook`) → returns JSON `200` on processed IPN, `503` when gateway verification is temporarily unavailable so SSLCommerz can retry.

Note: `fail`/`cancel` callbacks only mark a payment `Failed` after server-side transaction status verification.

### POST `/api/payments/verify` (Auth: payment owner or admin)

```json
{
  "transactionId": "PAY-..."
}
```

Server-side verification by transaction ID (SSLCommerz validation/query APIs). No frontend-supplied status or signature is accepted. Returns the payment with updated `status`; `503` if the gateway cannot be reached.

### GET `/api/payments/history` (Auth)

Current user's payments, newest first. Query: `status`, `bookingId`, `page`, `limit`.
Each item includes `status` and `paymentStatus`.

### GET `/api/payments` (Auth: `MANAGER`, `ADMIN`)

- Manager: payments where they are `managerId`.
- Admin: all payments; optional `customerId`, `managerId`, `status`.
- Query: `status`, `page`, `limit`.

### GET `/api/payments/:id` (Auth: payment customer, assigned manager, or admin)

Others receive `403`. Returns both `status` and `paymentStatus`.

---

## 4. Review APIs

Support both generic and package-nested routes:
- Base path: `/api/reviews`
- Nested: `/api/packages/:packageId/reviews`

### GET `/api/packages/:packageId/reviews` / GET `/api/reviews/package/:packageId` (Public)

Query: `page`, `limit`.
Response includes paginated reviews and:

```json
{
  "success": true,
  "data": [
    {
      "_id": "...",
      "packageId": "...",
      "userId": { "_id": "...", "name": "Customer Name", "image": null },
      "rating": 5,
      "comment": "Great service",
      "createdAt": "..."
    }
  ],
  "pagination": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 },
  "summary": { "averageRating": 4.5, "reviewCount": 2 }
}
```

### POST `/api/packages/:packageId/reviews` or POST `/api/reviews` (Auth)

Nested body:

```json
{ "rating": 5, "comment": "Great service" }
```

Generic body:

```json
{ "packageId": "6b2a...", "rating": 5, "comment": "Great service" }
```

Rules: package must be active; `rating` integer 1–5; one review per user per package (`409` on duplicate). Response `201`.

### GET `/api/reviews/my-reviews` (Auth)

Current user's reviews with populated package (`name`, `category`, `images`, `pricePerPerson`).

### GET `/api/reviews/:id` (Public)

Single review with populated user/package.

### PATCH `/api/reviews/:id` (Auth: review owner or admin)

Body: any of `rating`, `comment`.

### DELETE `/api/reviews/:id` (Auth: review owner or admin)

Response `200` with `{ "_id": "..." }`.

---

## 5. Contact Message APIs

Base paths: `/api/contact` (alias: `/api/contact-messages`)

### POST `/api/contact` (Public, optional auth)

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "01712345678",
  "subject": "Catering inquiry",
  "message": "I want to know more about wedding packages."
}
```

If signed in, `userId` is attached automatically. Response `201` with `status: "New"`.

### GET `/api/contact` (Auth: `ADMIN`)

Query: `status` (`New | Read | Replied | Archived`), `search` (name/email/subject/message), `page`, `limit`.

### GET `/api/contact/:id` (Auth: `ADMIN`)

### PATCH `/api/contact/:id` (Auth: `ADMIN`)

```json
{ "status": "Replied" }
```

### DELETE `/api/contact/:id` (Auth: `ADMIN`)

---

## 6. Admin User Management APIs

All routes require `ADMIN` (`/api/admin/*`).

### GET `/api/admin/users`

Query: `search` (name/email/phone), `role` (`CUSTOMER | MANAGER | ADMIN`, `USER` alias supported), `page`, `limit`.
Returns public user fields only (no passwords/accounts/sessions) with pagination.

### GET `/api/admin/users/:id`

Returns user + `stats`:

```json
{
  "success": true,
  "data": {
    "_id": "...",
    "id": "...",
    "name": "...",
    "email": "...",
    "role": "CUSTOMER",
    "phone": "...",
    "address": "...",
    "image": null,
    "emailVerified": true,
    "stats": {
      "bookingsAsCustomer": 3,
      "successfulPayments": 2,
      "totalPaid": 25000
    }
  }
}
```

### PATCH `/api/admin/users/:id/role`

```json
{ "role": "MANAGER" }
```

- Accepts `CUSTOMER | MANAGER | ADMIN` (`USER` is mapped to `CUSTOMER`).
- Admin cannot change own role (`400`).
- Last remaining admin cannot be demoted (`400`).

### DELETE `/api/admin/users/:id`

- Cannot delete self or last admin (`400`).
- Cannot delete a user with existing bookings, payments, or packages (`409`).
- Removes user, Better Auth sessions/accounts, and user's reviews.

---

## 7. Admin Dashboard APIs

All routes require `ADMIN`.

### GET `/api/admin/dashboard` or GET `/api/admin/dashboard/stats`

```json
{
  "success": true,
  "data": {
    "users": { "total": 10, "customers": 7, "managers": 2, "admins": 1 },
    "packages": { "total": 8, "active": 7, "inactive": 1 },
    "bookings": {
      "total": 15,
      "pending": 2,
      "confirmed": 3,
      "completed": 8,
      "rejected": 1,
      "cancelled": 1
    },
    "payments": {
      "totalRevenue": 125000,
      "paidTransactions": 8,
      "pendingAmount": 15000,
      "pendingTransactions": 2
    },
    "reviews": { "total": 12, "averageRating": 4.6 },
    "contactMessages": {
      "total": 4,
      "new": 1,
      "read": 1,
      "replied": 2,
      "archived": 0
    }
  }
}
```

### GET `/api/admin/dashboard/revenue`

MongoDB aggregation over `Paid` payments:

```json
{
  "success": true,
  "data": {
    "totalRevenue": 125000,
    "totalPaidTransactions": 8,
    "monthly": [
      { "month": "2026-11", "revenue": 40000, "transactions": 3 },
      { "month": "2026-12", "revenue": 85000, "transactions": 5 }
    ],
    "byMethod": [
      { "paymentMethod": "bKash", "revenue": 70000, "transactions": 4 }
    ]
  }
}
```

### GET `/api/admin/dashboard/recent-bookings?limit=5`

Query `limit` default `5`, max `50`. Returns latest bookings with populated `customerId`, `managerId`, and `packageId`.

---

## Health Endpoints

- `GET /api/health` → `{ success: true, message, status: "Running" }`
- `GET /api/db-health` → `{ success: true, database: "Connected" }`
