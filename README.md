# CaterPro – Catering Service Management Platform

**Project:** CaterPro – Catering Service Management Platform
**Live Client:** https://caterpro-rclient.vercel.app
**Live Server:** https://caterpro-server-five.vercel.app
**Development Strategy:** Feature-by-Feature Full-Stack Development
**Approach:** Database → Backend → API Testing → Frontend → Integration → Feature Testing
**Data Strategy:** No Mock Data – Real MongoDB Data

## Project Purpose

CaterPro একটি full-stack catering service management platform যেখানে Customer catering package explore ও booking করতে পারে, Catering Manager package এবং booking manage করতে পারে, এবং Admin পুরো platform manage করতে পারে।

## Key Features

- Better Auth email/password ও Google authentication
- MongoDB/Mongoose database
- Customer, Catering Manager এবং Admin RBAC
- Catering package search, filter, sorting এবং pagination
- Package booking এবং booking status management
- Catering Manager application এবং Admin approval
- Package/category/user/booking management
- Customer profile ও payment history
- Package reviews ও ratings
- Responsive Next.js dashboard
- Role-aware Gemini AI Agent with real database actions and confirmation flow

## Environment Variables

### Client

```env
MONGODB_URI=MongoDB connection string
BETTER_AUTH_SECRET=shared Better Auth secret
BETTER_AUTH_URL=https://caterpro-rclient.vercel.app
NEXT_PUBLIC_APP_URL=https://caterpro-rclient.vercel.app
NEXT_PUBLIC_API_URL=https://caterpro-server-five.vercel.app
GOOGLE_CLIENT_ID=Google OAuth client ID
GOOGLE_CLIENT_SECRET=Google OAuth client secret
```

### Server

```env
MONGODB_URI=MongoDB connection string
BETTER_AUTH_SECRET=shared Better Auth secret
BETTER_AUTH_URL=https://caterpro-rclient.vercel.app
CLIENT_URL=https://caterpro-rclient.vercel.app
SERVER_URL=https://caterpro-server-five.vercel.app
SSLCOMMERZ_STORE_ID=your SSLCommerz store ID
SSLCOMMERZ_STORE_PASSWORD=your SSLCommerz store password
SSLCOMMERZ_IS_LIVE=false
GEMINI_API_KEY=Gemini API key for the AI catering assistant
GEMINI_MODEL=gemini-3.5-flash-lite
```

Never commit real secrets. Store production values in Vercel Environment Variables.

## NPM Packages

### Client

- `next`
- `react`
- `better-auth`
- `@better-auth/mongo-adapter`
- `mongodb`
- `tailwindcss`
- `typescript`

### Server

- `express`
- `mongoose`
- `mongodb`
- `better-auth`
- `@better-auth/mongo-adapter`
- `cors`
- `dotenv`
- `zod`
- `jose`
- `@google/genai`
- `typescript`
- `tsx`

---

# 1. Project Development Strategy

এই Project-এ আমরা একসাথে তিনটি অংশ তৈরি করব:

1. Frontend – User Interface
2. Backend – API, Authentication, Business Logic
3. Database – MongoDB Data Storage

প্রতিটি Feature সম্পূর্ণ করার পর পরবর্তী Feature শুরু করব।

### প্রতিটি Feature তৈরির নিয়ম

```text
Step 1: Requirement বুঝে নেওয়া
              ↓
Step 2: Database Model তৈরি
              ↓
Step 3: Backend API তৈরি
              ↓
Step 4: API Testing
              ↓
Step 5: Frontend UI তৈরি
              ↓
Step 6: Real API Connect
              ↓
Step 7: Browser থেকে Testing
              ↓
Step 8: Git Commit
              ↓
Step 9: Next Feature
```

**উদাহরণ: Category Management**

- প্রথমে Category Model তৈরি করবে।
- তারপর Category API তৈরি করবে।
- Postman দিয়ে API Test করবে।
- এরপর Frontend Category Section তৈরি করবে।
- Frontend থেকে API Connect করবে।
- MongoDB-তে থাকা Category Website-এ দেখাবে।
- Admin Dashboard থেকে নতুন Category Add, Edit, Delete করবে।

এভাবে পুরো Project তৈরি হবে।

---

# 2. Technology Stack

## Frontend

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- ShadCN UI অথবা HeroUI অথবা DaisyUI (একটি)
- Framer Motion / Motion
- React Hook Form
- Zod
- Axios অথবা Fetch API

## Backend

- Node.js
- Express.js
- TypeScript
- MongoDB
- Mongoose
- Zod
- BetterAuth
- JWT

## Additional Services

- ImageKit অথবা Cloudinary – Image Upload
- SSLCommerz অথবা Stripe – Payment
- Gemini API – AI Assistant
- Vercel – Frontend Deployment
- Render – Backend Deployment
- MongoDB Atlas – Database Hosting

---

# 3. Initial Project Setup

## Step 1: Create Project Folder

প্রথমে Windows PowerShell অথবা VS Code Terminal খুলবে।

```powershell
mkdir CaterPro
cd CaterPro

mkdir client
mkdir server

New-Item README.md -ItemType File
```

Project Structure:

```text
CaterPro/
│
├── client/
│
├── server/
│
└── README.md
```

## Step 2: Frontend Setup

`CaterPro` Folder থেকে:

```powershell
cd client

npx create-next-app@latest .
```

Setup করার সময় TypeScript, Tailwind CSS এবং App Router নির্বাচন করবে।

Frontend চালাবে:

```powershell
npm run dev
```

Browser:

```text
http://localhost:3000
```

## Step 3: Backend Setup

নতুন Terminal খুলে:

```powershell
cd CaterPro/server

npm init -y

npm install express mongoose cors dotenv
npm install better-auth zod
npm install -D typescript tsx @types/node @types/express @types/cors
```

TypeScript configuration তৈরি করবে:

```powershell
npx tsc --init
```

Backend-এর প্রাথমিক Folder Structure:

```text
server/
│
├── src/
│   ├── app.ts
│   ├── server.ts
│   │
│   ├── config/
│   │
│   ├── middlewares/
│   │
│   ├── modules/
│   │
│   ├── routes/
│   │
│   └── utils/
│
├── .env
├── .env.example
├── package.json
└── tsconfig.json
```

Backend-এর `package.json`-এ প্রয়োজনীয় scripts যোগ করবে:

```json
{
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"
  }
}
```

> TypeScript-এর `rootDir`, `outDir` এবং অন্যান্য compiler options পরে ঠিকভাবে configure করবে।

## Step 4: MongoDB Connection

- MongoDB Atlas account তৈরি করবে।
- Database তৈরি করবে।
- Database username/password সংগ্রহ করবে।
- Server-এর `.env`-এ connection string রাখবে।
- MongoDB connection function তৈরি করবে।
- Server চালিয়ে connection পরীক্ষা করবে।

Example `.env`:

```env
PORT=5000
DATABASE_URL=your_mongodb_connection_string
BETTER_AUTH_SECRET=your_secret
BETTER_AUTH_URL=http://localhost:5000
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
SSLCOMMERZ_STORE_ID=your_sslcommerz_store_id
SSLCOMMERZ_STORE_PASSWORD=your_sslcommerz_store_password
# false = SSLCommerz sandbox, true = live credentials
SSLCOMMERZ_IS_LIVE=false
```

এগুলো শুধু উদাহরণ। Production-এর জন্য আলাদা Environment Variables ব্যবহার করবে।

---

# 4. Phase-by-Phase Full-Stack Development

# Phase 1: Backend Foundation + Frontend Foundation

## Step 1.1: Backend Foundation

যা তৈরি করবে:

- Express App
- Express Server
- MongoDB Connection
- CORS Configuration
- JSON Middleware
- Global Error Handler
- Not Found Middleware
- Health Check API

Suggested Files:

```text
server/src/
│
├── app.ts
├── server.ts
│
├── config/
│   └── database.ts
│
├── middlewares/
│   ├── errorHandler.ts
│   └── notFound.ts
│
└── routes/
    └── health.routes.ts
```

API:

```text
GET /api/health
```

Expected Result:

```json
{
  "success": true,
  "message": "CaterPro API is running"
}
```

### Testing

- Backend Server চালু হচ্ছে কি না।
- MongoDB Connected হচ্ছে কি না।
- Health API কাজ করছে কি না।
- Invalid Route দিলে 404 আসছে কি না।

## Step 1.2: Frontend Foundation

Frontend-এ তৈরি করবে:

- Global CSS
- Root Layout
- Font Setup
- Theme Colors
- Common Container
- Global Button Styles
- API Base URL Configuration

Suggested Structure:

```text
client/src/
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
│
├── components/
│   ├── common/
│   └── layout/
│
├── lib/
│   └── api.ts
│
├── hooks/
│
├── types/
│
└── services/
```

### Testing

- Next.js Server চলছে কি না।
- Backend API থেকে Health Response পাওয়া যাচ্ছে কি না।
- Frontend এবং Backend-এর CORS কাজ করছে কি না।

**Phase Complete:** Frontend এবং Backend দুটোই চালু থাকবে এবং একে অপরের সাথে যোগাযোগ করতে পারবে।

---

# Phase 2: Authentication & Authorization

এই Phase-এ তিন ধরনের User থাকবে:

- Admin
- Catering Manager
- Customer

## Step 2.1: Authentication Planning

প্রথমে বুঝবে:

- Authentication কী?
- Authorization কী?
- Session কী?
- JWT কী?
- RBAC কী?
- Protected Route কী?

## Step 2.2: Backend Authentication

যা তৈরি করবে:

1. BetterAuth Configuration
2. MongoDB Adapter
3. Email/Password Authentication
4. Google Authentication
5. User Model / BetterAuth User Schema
6. Default Customer Role
7. JWT Plugin Configuration
8. Authentication Middleware
9. Role-Based Middleware

Suggested Files:

```text
server/src/
│
├── config/
│   └── auth.ts
│
├── middlewares/
│   ├── auth.middleware.ts
│   └── role.middleware.ts
│
└── modules/
    └── auth/
        └── auth.routes.ts
```

**Important:**

BetterAuth-এর নিজস্ব user/session schema এবং JWT plugin ব্যবহার করবে। একই authentication system-এর জন্য অপ্রয়োজনীয় দ্বিতীয় User Authentication System তৈরি করবে না।

## Step 2.3: Frontend Authentication

যা তৈরি করবে:

- Login Page
- Register Page
- Forgot Password Page
- Reset Password Page
- Google Login Button
- Logout Button
- User Profile Dropdown

Suggested Routes:

```text
/login
/register
/forgot-password
/reset-password
```

## Step 2.4: Authentication Integration

Frontend থেকে BetterAuth-এর Client API ব্যবহার করবে।

Testing:

1. নতুন Customer Register করবে।
2. একই Email দিয়ে আবার Register করলে Error আসবে।
3. সঠিক Email/Password দিয়ে Login করবে।
4. ভুল Password দিলে Error আসবে।
5. Page Refresh করলে Session থাকবে।
6. Logout করলে Session শেষ হবে।
7. Customer নিজে Manager/Admin Role নিতে পারবে না।

## Step 2.5: Role-Based Dashboard Redirect

```text
Login
  |
  ├── Admin → /dashboard/admin
  |
  ├── Manager → /dashboard/manager
  |
  └── Customer → /dashboard/customer
```

Backend-এর Protected API-তেও Role Verify করবে।

**Phase Complete:** Real Registration, Login, Logout, Session এবং RBAC কাজ করবে।

---

# Phase 3: Category Management

এই Phase-এ Admin Category তৈরি ও পরিচালনা করতে পারবে।

## Step 3.1: Database

Category Model তৈরি করবে।

Fields:

- name
- slug
- description
- image
- isActive
- createdAt
- updatedAt

## Step 3.2: Backend APIs

```text
POST   /api/categories
GET    /api/categories
GET    /api/categories/:id
PATCH  /api/categories/:id
DELETE /api/categories/:id
```

Authorization:

- Public: Active Categories দেখতে পারবে।
- Admin: Category Create, Update, Delete করতে পারবে।

## Step 3.3: Frontend

Public Page:

- Category Section
- Category Cards

Admin Dashboard:

- Category List
- Add Category Form
- Edit Category Form
- Delete Category Button

## Step 3.4: Integration

- Database থেকে Category Load করবে।
- Admin নতুন Category Add করবে।
- Category Edit করবে।
- Category Delete করবে।
- Public Website-এ Active Category দেখাবে।

### Testing

- Duplicate Category Name
- Invalid Category ID
- Unauthorized User
- Category CRUD
- Empty Category State

**Phase Complete:** Category Management সম্পূর্ণ Dynamic হবে।

---

# Phase 4: Package Management

এটি CaterPro-এর সবচেয়ে গুরুত্বপূর্ণ Feature-গুলোর একটি।

## Step 4.1: Database Design

Package Model তৈরি করবে।

Fields:

- managerId
- categoryId
- name
- slug
- description
- images
- pricePerPerson
- minGuests
- menuItems
- additionalInformation
- isPublished
- createdAt
- updatedAt

### Menu Items

Menu Items আলাদা Management Module হবে না। Package-এর ভিতরেই Embedded Array হিসেবে থাকবে।

প্রতিটি Menu Item:

- name
- image
- description
- foodCategory

Food Category:

- Main Course
- Appetizer
- Dessert
- Beverage

## Step 4.2: Backend APIs

```text
POST   /api/packages
GET    /api/packages
GET    /api/packages/:id
PATCH  /api/packages/:id
DELETE /api/packages/:id
```

Authorization:

- Public: Published Packages দেখতে পারবে।
- Manager: নিজের Package Create/Update/Delete করতে পারবে।
- Admin: সব Package Manage করতে পারবে।

## Step 4.3: Image Upload

- ImageKit অথবা Cloudinary Configure করবে।
- Backend থেকে Image Upload করবে।
- Image URL MongoDB-তে Save করবে।
- Image Validation করবে।

## Step 4.4: Frontend

Manager Dashboard:

```text
/dashboard/manager/packages
/dashboard/manager/packages/create
/dashboard/manager/packages/[id]/edit
```

তৈরি করবে:

- Package List
- Add Package Form
- Edit Package Form
- Delete Package Action
- Multiple Images Upload
- Menu Item Add
- Menu Item Remove
- Menu Item Edit

Public Pages:

```text
/packages
/packages/[id]
```

তৈরি করবে:

- Package Card
- Package Grid
- Package Details
- Menu Item List
- Manager Information
- Book This Package Button

## Step 4.5: Integration

1. Manager Login করবে।
2. Package Create করবে।
3. Menu Items Add করবে।
4. Database-এ Save হবে।
5. Public Packages Page-এ Package দেখাবে।
6. Details Page-এ সম্পূর্ণ Information দেখাবে।
7. Manager নিজের Package Update/Delete করতে পারবে।

**Important:** Existing Booking থাকলে Package Delete করার কারণে Historical Booking নষ্ট হওয়া যাবে না। প্রয়োজন হলে Archive/Unpublish করবে।

### Testing

- Package CRUD
- Image Upload
- Menu Item Validation
- Manager Ownership
- Public Package Visibility
- Invalid Category ID

**Phase Complete:** Dynamic Package System তৈরি হবে।

---

# Phase 5: Advanced Search, Filter, Sort & Pagination

## Step 5.1: Backend

API:

```text
GET /api/packages
```

Query Parameters:

```text
?search=wedding
&category=wedding-category-id
&minPrice=300
&maxPrice=1000
&sort=price_asc
&page=1
&limit=9
```

Backend-এ তৈরি করবে:

- Search by Name
- Category Filter
- Minimum Price
- Maximum Price
- Low to High
- High to Low
- Pagination
- Total Count

## Step 5.2: Frontend

`/packages` Page-এ তৈরি করবে:

- Search Input
- Category Dropdown
- Minimum Price Input
- Maximum Price Input
- Sort Dropdown
- Package Count
- Pagination
- Clear Filters Button

## Step 5.3: Integration

Filter পরিবর্তন হলে Backend API-তে Query পাঠাবে।

Backend Database থেকে Filtered Data পাঠাবে।

Frontend সেই Data Display করবে।

**Important:** শুধু আগে থেকে Load করা Data-তে Frontend Filtering করলে হবে না। Challenge অনুযায়ী Server-Side Query করতে হবে।

---

# Phase 6: Home Page

এখন পর্যন্ত Category এবং Package Database তৈরি হয়ে গেছে। এবার Home Page Dynamic করবে।

## Step 6.1: Backend

প্রয়োজনীয় API:

```text
GET /api/categories
GET /api/packages?featured=true
```

Featured Package-এর জন্য Package Model-এ `isFeatured` Field যোগ করতে পারো, অথবা নির্ধারিত নিয়মে Featured Package Query করতে পারো।

Testimonials Database-এ না থাকলে Empty State বা Section Hide করবে। Fake Review দেখাবে না।

## Step 6.2: Frontend Home Page

Sections:

1. Navbar
2. Hero Section
3. Featured Packages
4. Popular Categories
5. How CaterPro Works
6. Why Choose CaterPro
7. Testimonials (যদি Data থাকে)
8. Partner CTA
9. Footer

## Step 6.3: Integration

- Featured Packages API থেকে Load করবে।
- Categories API থেকে Load করবে।
- Loading Skeleton দেখাবে।
- কোনো Data না থাকলে Empty State দেখাবে।

**Phase Complete:** Home Page Dynamic হবে।

---

# Phase 7: Booking Management

এটি Project-এর Core Business Workflow।

## Step 7.1: Booking Workflow বুঝবে

```text
Customer Selects Package
          ↓
Customer Submits Booking
          ↓
Booking Status: Pending
          ↓
Manager Reviews Request
          |
          ├── Reject → Rejected
          |
          └── Accept → Confirmed
```

## Step 7.2: Database

Booking Model তৈরি করবে।

Fields:

- customerId
- managerId
- packageId
- packageSnapshot
- eventType
- eventDate
- eventLocation
- guestCount
- specialRequirements
- pricePerPerson
- totalAmount
- bookingStatus
- paymentStatus
- createdAt
- updatedAt

`packageSnapshot`-এ Booking-এর সময়কার Package Information সংরক্ষণ করবে, যাতে পরে Package Edit হলেও পুরোনো Booking-এর তথ্য পরিবর্তন না হয়।

## Step 7.3: Backend APIs

```text
POST  /api/bookings
GET   /api/bookings/my-bookings
GET   /api/bookings/manager
GET   /api/bookings/:id
PATCH /api/bookings/:id/accept
PATCH /api/bookings/:id/reject
PATCH /api/bookings/:id/cancel
```

Backend Validation:

- Event Date Past Date হতে পারবে না।
- Guest Count Minimum Guest Requirement পূরণ করবে।
- Package Published থাকতে হবে।
- Customer শুধু নিজের Booking দেখতে পারবে।
- Manager শুধু নিজের Booking দেখতে পারবে।
- Total Amount Backend Calculate করবে।

Formula:

```text
Total Amount = Price Per Person × Guest Count
```

## Step 7.4: Frontend

Customer:

```text
/dashboard/customer/bookings
/dashboard/customer/bookings/[id]
```

তৈরি করবে:

- Booking Form
- My Bookings
- Booking Details
- Cancel Booking Button
- Booking Status

Manager:

```text
/dashboard/manager/bookings
```

তৈরি করবে:

- Booking Requests
- Booking Details
- Accept Button
- Reject Button

## Step 7.5: Integration

1. Customer Package Details Page-এ যাবে।
2. Book This Package ক্লিক করবে।
3. Event Information দেবে।
4. Booking Submit করবে।
5. Backend Total Amount Calculate করবে।
6. MongoDB-তে Booking Save হবে।
7. Manager Dashboard-এ Request দেখাবে।
8. Manager Accept/Reject করবে।
9. Customer Dashboard-এ Status Update হবে।

**Important:** Detailed Assignment Requirement অনুযায়ী Fixed Package Price থাকবে। Individual Booking-এর জন্য Manager Price Change, Quotation বা Negotiation করতে পারবে না।

---

# Phase 8: Event Management

## Step 8.1: Backend

Event Status:

```text
Confirmed
    ↓
Preparation
    ↓
In Progress
    ↓
Completed
```

API:

```text
GET   /api/events
PATCH /api/events/:bookingId/status
```

Validation:

- শুধু সংশ্লিষ্ট Manager Status Update করতে পারবে।
- Invalid Status Transition Block করবে।
- Completed হওয়ার আগে Payment Enable হবে না।

## Step 8.2: Frontend

Manager:

```text
/dashboard/manager/events
```

তৈরি করবে:

- Upcoming Events
- Ongoing Events
- Completed Events
- Event Details
- Update Status Button

Customer:

Booking Details Page-এ Event Progress দেখবে।

## Step 8.3: Integration

Manager Event Status Update করলে Customer Dashboard-এ নতুন Status দেখতে পাবে।

**Phase Complete:** Event Tracking Dynamic হবে।

---

# Phase 9: Payment Integration

Payment System তৈরি করার আগে Booking এবং Event Workflow সম্পূর্ণ কাজ করতে হবে।

## Step 9.1: Backend

Payment Model:

- bookingId
- customerId
- managerId
- transactionId
- amount
- currency
- paymentMethod
- status (Pending | Paid | Failed | Refunded)
- gatewayResponse
- paidAt
- createdAt

> Existing clients read `paymentStatus`; API responses include it as an alias of `status`.

Payment Status:

```text
Pending
Paid
Failed
Refunded
```

## Step 9.2: Payment APIs

```text
POST /api/payments/initiate  (alias: /api/payments/create)
POST /api/payments/verify
POST /api/payments/sslcommerz/success
POST /api/payments/sslcommerz/fail
POST /api/payments/sslcommerz/cancel
POST /api/payments/sslcommerz/ipn  (alias: /api/payments/webhook)
GET  /api/payments/history
GET  /api/payments
GET  /api/payments/:id
```

## Step 9.3: Payment Business Rules

- Booking Completed হওয়ার আগে Payment করা যাবে না।
- Customer Full Payment করবে।
- Backend Package Price থেকে Amount Calculate করবে।
- Frontend Amount বিশ্বাস করা যাবে না।
- একই Booking-এর Duplicate Successful Payment Prevent করতে হবে।
- Gateway Response Server-Side Verify করতে হবে।
- Verification সফল হলেই Paid Status Update হবে।
- Manager Manually Paid করতে পারবে না।

## Step 9.4: Frontend

Customer:

- Pay Now Button
- Payment Processing
- Payment Success
- Payment Failed
- Payment History

Manager:

- Payment Overview
- Received Revenue
- Awaiting Payment
- Transaction Details

Admin:

- All Transactions
- Transaction Status
- Payment Details

## Step 9.5: Integration

```text
Event Completed
      ↓
Customer Clicks Pay Now
      ↓
Backend Validates Booking
      ↓
Payment Gateway
      ↓
Server Verifies Payment
      ↓
Payment Status: Paid
      ↓
Customer Dashboard Updated
```

---

# Phase 10: Customer Dashboard

এখন Customer-এর প্রয়োজনীয় সব Backend Feature তৈরি হয়ে গেছে।

## Step 10.1: Backend APIs

```text
GET   /api/customer/dashboard
GET   /api/customer/bookings
GET   /api/customer/payments
GET   /api/customer/profile
PATCH /api/customer/profile
```

Dashboard Statistics:

- Total Bookings
- Pending Requests
- Confirmed Bookings
- Completed Events
- Total Amount Paid

## Step 10.2: Frontend Routes

```text
/dashboard/customer
/dashboard/customer/packages
/dashboard/customer/bookings
/dashboard/customer/bookings/[id]
/dashboard/customer/profile
```

তৈরি করবে:

- Dashboard Overview
- Recent Bookings
- Explore Packages
- My Bookings
- Booking Details
- Payment History
- Profile Management

## Step 10.3: Integration

Customer Login অনুযায়ী তার নিজের Database Records দেখাবে।

অন্য Customer-এর Booking বা Payment দেখা যাবে না।

---

# Phase 11: Manager Dashboard

## Step 11.1: Backend APIs

```text
GET   /api/manager/dashboard
GET   /api/manager/packages
GET   /api/manager/bookings
GET   /api/manager/events
GET   /api/manager/payments
GET   /api/manager/profile
PATCH /api/manager/profile
```

Statistics:

- Total Packages
- Total Booking Requests
- Confirmed Bookings
- Completed Events
- Total Revenue Received
- Completed Events Awaiting Payment

## Step 11.2: Frontend Routes

```text
/dashboard/manager
/dashboard/manager/packages
/dashboard/manager/packages/create
/dashboard/manager/packages/[id]/edit
/dashboard/manager/bookings
/dashboard/manager/events
/dashboard/manager/payments
/dashboard/manager/profile
```

## Step 11.3: Integration

- Manager শুধু নিজের Packages দেখতে পারবে।
- Manager শুধু নিজের Bookings দেখতে পারবে।
- Manager নিজের Event Status Update করতে পারবে।
- Manager নিজের Payment Overview দেখতে পারবে।

---

# Phase 12: Admin Dashboard

## Step 12.1: Backend APIs

```text
GET   /api/admin/dashboard

GET   /api/admin/managers
PATCH /api/admin/managers/:id

GET   /api/admin/customers
PATCH /api/admin/customers/:id/role

GET   /api/admin/packages
PATCH /api/admin/packages/:id

GET    /api/admin/categories
POST   /api/admin/categories
PATCH  /api/admin/categories/:id
DELETE /api/admin/categories/:id

GET /api/admin/bookings
GET /api/admin/transactions
```

Admin Dashboard Statistics:

- Total Customers
- Total Managers
- Total Packages
- Total Bookings
- Total Completed Events
- Total Revenue Received

## Step 12.2: Frontend Routes

```text
/dashboard/admin
/dashboard/admin/managers
/dashboard/admin/customers
/dashboard/admin/packages
/dashboard/admin/categories
/dashboard/admin/bookings
/dashboard/admin/transactions
```

## Step 12.3: Integration

Admin পুরো Platform-এর Data Manage করতে পারবে।

**Security:** Admin Role পরিবর্তন, Manager Authorization এবং User Activation/Deactivation-এর জন্য Backend Permission অবশ্যই Verify করবে।

---

# Phase 13: AI Catering Assistant

## Step 13.1: Backend

CaterPro AI Chat একটি role-aware Gemini Agent যা authenticated user-এর জন্য real MongoDB-backed actions execute করে। Identity ও role শুধু server-verified `req.user` (Better Auth JWT/JWKS অথবা session + MongoDB user reload) থেকে আসে; request body বা chat text-এর role/userId কখনো trust করা হয় না।

Environment variables:

- `GEMINI_API_KEY`: Gemini API key
- `GEMINI_MODEL`: Gemini model (default `gemini-3.5-flash-lite`)

API endpoints (`/general` ছাড়া সবগুলোর জন্য `Authorization: Bearer <token>` অথবা Better Auth session cookie প্রয়োজন):

| Method | Endpoint | Purpose |
| --- | --- | --- |
| POST | `/api/chat/chat` | Send `{ question, conversationId? }`; runs the authenticated role's agent tools |
| POST | `/api/chat/actions/:confirmationId/confirm` | Confirm and execute a prepared sensitive action |
| POST | `/api/chat/actions/:confirmationId/cancel` | Cancel a prepared action without changes |
| GET | `/api/chat/general` | Existing general Gemini helper route |

### Agent tools by role

- **Customer:** search/read active packages, view own bookings/details, create booking, cancel own booking when rules allow.
- **Catering Manager (MANAGER):** list/read own packages, create/update/delete own packages, view assigned bookings and customer requirements, update assigned booking status, cancel assigned bookings.
- **Admin:** manage all packages/users/categories/contact messages/manager applications/bookings, view dashboard statistics and revenue reports.

Tools delegate to the existing backend controllers, so ownership, RBAC, duplicate-pending-booking, paid-cancellation, last-admin and archive-on-delete rules still apply.

### Explicit confirmation flow

Sensitive actions (`create_booking`, `cancel_booking`, `update_booking_status`, package/user/category/contact/application mutations) use a two-step flow:

1. Gemini invokes a `confirm` tool → server preflight validates business rules and stores a pending action (`AiPendingAction`) with a server-generated `confirmationId` and 10-minute expiry. Nothing is mutated yet.
2. User clicks **Confirm** or **Cancel** in the chat UI → `/api/chat/actions/:confirmationId/confirm` or `/cancel`. Confirm atomically claims the pending action (`Pending → Processing → Completed/Failed`), scoped to the authenticated user and role, and rejects expiry, replay/duplicate, and already-processed requests.

Tool calls and confirmation lifecycle events are persisted in `AiAuditLog` (`Success`, `Failed`, `Denied`, `PendingConfirmation`, `ConfirmedSuccess`, `ConfirmedFailed`, `Cancelled`, `Expired`).

AI কখনো Database-এ নেই এমন Package, Price, User, Booking বা Statistics বানিয়ে বলতে পারবে না; error হলে actual result/error দেখাবে।

## Step 13.2: Frontend

AI Chat Interface (dashboard widget):

- Chat Window, Message Input, Send Button, AI Response, Recommended Packages, Loading Indicator, Error Message
- Pending confirmation cards with summary, expiry time, **Confirm** / **Cancel** buttons
- Real tool success/error results rendered as chat messages; expired or already-processed actions disabled and reported

## Step 13.3: Integration

Customer, Catering Manager এবং Admin dashboard থেকে একই widget ব্যবহার করবে; widget dashboard role অনুযায়ী welcome/help copy দেখাবে, আর server সবসময় verified JWT/session role ও ownership rules enforce করবে।

---

# Phase 14: Additional Pages & Features

## Frontend Pages

- About Us
- Contact Us
- FAQ
- Privacy Policy
- Unauthorized Page
- Not Found Page

## Backend (প্রয়োজন অনুযায়ী)

- Contact Form API
- FAQ API
- Notification API

## Additional UI

- Newsletter Section (UI Requirement)
- Toast Notification
- Loading Skeleton
- Empty State
- Error State
- Confirmation Dialog

---

# Phase 15: Advanced Analytics

MongoDB Aggregation Pipeline ব্যবহার করবে।

## Backend Analytics

- Manager Total Bookings
- Monthly Revenue
- Booking Status Distribution
- Popular Packages
- Admin Platform Statistics
- Completed Unpaid Bookings

## Frontend Analytics

- Dashboard Cards
- Revenue Chart
- Booking Chart
- Popular Packages Table
- Payment Overview

**Important:** Statistics Backend থেকে Calculate করে পাঠাবে। Frontend-এ সব Records এনে হিসাব করবে না।

---

# Phase 16: Final Testing

প্রতিটি Feature আলাদাভাবে Test করার পাশাপাশি পুরো System-এর Workflow Test করবে।

## Authentication

- Register
- Login
- Logout
- Session Persistence
- Google Login
- Role Permission

## Package

- Create
- Read
- Update
- Delete
- Search
- Filter
- Sort
- Pagination

## Booking

- Booking Submit
- Accept
- Reject
- Cancel
- Booking Details
- Ownership Validation

## Event

- Confirmed
- Preparation
- In Progress
- Completed

## Payment

- Payment Initiation
- Successful Payment
- Failed Payment
- Duplicate Payment
- Server Verification

## Dashboard

- Customer Dashboard
- Manager Dashboard
- Admin Dashboard
- Statistics
- Authorization

## Responsive

- Mobile
- Tablet
- Desktop

---

# Phase 17: Deployment

## Frontend

Vercel-এ Deploy করবে।

## Backend

Render-এ Deploy করবে।

## Database

MongoDB Atlas ব্যবহার করবে।

## Production Checklist

- Production Environment Variables
- Correct CORS Configuration
- Frontend API URL
- Backend API URL
- BetterAuth Production URL
- JWT Verification
- MongoDB Production Connection
- Payment Gateway Production Configuration
- AI API Key Security
- Image Upload Configuration

### Final Deployment Testing

1. Live Website Open হবে।
2. Refresh করলে Route Error হবে না।
3. Login Session বজায় থাকবে।
4. Private Route Secure থাকবে।
5. Backend API কাজ করবে।
6. Payment কাজ করবে।
7. Role Permission কাজ করবে।
8. কোনো CORS/404/504 Error থাকবে না।

---

# 5. Complete Folder Structure (Target)

নিচের Structure একবারে তৈরি করবে না। Feature অনুযায়ী প্রয়োজনীয় Folder/File তৈরি করবে।

## Client

```text
client/
│
└── src/
    │
    ├── app/
    │   ├── (public)/
    │   │   ├── page.tsx
    │   │   ├── packages/
    │   │   ├── about/
    │   │   └── contact/
    │   │
    │   ├── (auth)/
    │   │   ├── login/
    │   │   └── register/
    │   │
    │   ├── dashboard/
    │   │   ├── admin/
    │   │   ├── manager/
    │   │   └── customer/
    │   │
    │   ├── layout.tsx
    │   └── not-found.tsx
    │
    ├── components/
    │   ├── common/
    │   ├── layout/
    │   ├── packages/
    │   ├── booking/
    │   └── dashboard/
    │
    ├── hooks/
    │
    ├── lib/
    │
    ├── services/
    │
    ├── types/
    │
    └── utils/
```

## Server

```text
server/
│
└── src/
    │
    ├── config/
    │
    ├── middlewares/
    │
    ├── modules/
    │   ├── auth/
    │   ├── category/
    │   ├── package/
    │   ├── booking/
    │   ├── payment/
    │   ├── review/
    │   ├── dashboard/
    │   └── ai/
    │
    ├── routes/
    │
    ├── utils/
    │
    ├── app.ts
    └── server.ts
```

প্রতিটি Module-এ প্রয়োজন অনুযায়ী Model, Controller, Service, Route, Validation এবং Type File থাকবে।

---

# 6. Beginner হিসেবে প্রতিদিন কীভাবে কাজ করবে

প্রতিটি ছোট Task-কে নিচের নিয়মে সম্পন্ন করবে।

### Daily Development Process

**1. Understand**

আজ কী Feature তৈরি করবে তা বুঝবে।

**2. Plan**

কোন Database Field, API এবং Frontend Page লাগবে তা লিখবে।

**3. Database**

প্রয়োজনীয় Model তৈরি করবে।

**4. Backend**

API এবং Business Logic তৈরি করবে।

**5. Test API**

Postman দিয়ে API Test করবে।

**6. Frontend**

UI তৈরি করবে।

**7. Integration**

Real API Connect করবে।

**8. Browser Testing**

Website থেকে পুরো Feature Test করবে।

**9. Fix Errors**

Error থাকলে ঠিক করবে।

**10. Git Commit**

কাজ সম্পন্ন হলে Commit করবে।

Example:

```bash
git add .
git commit -m "feat: implement category management"
```

---

# 7. Git Commit Plan

Assignment অনুযায়ী:

- Client: Minimum 20 meaningful commits
- Server: Minimum 12 meaningful commits

প্রতিটি Feature সম্পন্ন হওয়ার পর আলাদা Commit করবে।

### Example Client Commits

```text
feat: initialize nextjs project
feat: add global layout and theme
feat: create authentication pages
feat: implement home page layout
feat: add category section
feat: implement package listing
feat: add package details page
feat: add package search and filters
feat: create customer dashboard
feat: create manager dashboard
feat: create admin dashboard
feat: integrate booking UI
feat: integrate payment UI
feat: add AI assistant interface
fix: improve responsive layout
```

### Example Server Commits

```text
feat: initialize express server
feat: connect mongodb database
feat: configure better-auth
feat: implement authentication middleware
feat: implement role authorization
feat: add category APIs
feat: implement package CRUD
feat: add advanced package queries
feat: implement booking APIs
feat: implement event management
feat: integrate payment gateway
feat: add dashboard analytics
feat: integrate AI assistant
```

---

# 8. Important Assignment Rules

1. Mock Data ব্যবহার করবে না।
2. MongoDB থেকে Real Data Fetch করবে।
3. প্রতিটি Feature-এর Backend এবং Frontend একসাথে তৈরি করবে।
4. Manager নিজে Admin/Manager Role নিতে পারবে না।
5. Manager শুধু নিজের Packages ও Bookings Manage করবে।
6. Customer শুধু নিজের Bookings ও Payments দেখতে পারবে।
7. Booking Amount Backend Calculate করবে।
8. Booking Completed হওয়ার আগে Payment করা যাবে না।
9. Manager Payment Paid করতে পারবে না।
10. Payment Gateway Response Backend Verify করবে।
11. Search, Filter, Sort এবং Pagination Backend-এ Implement করবে।
12. Dashboard Statistics MongoDB Aggregation দিয়ে তৈরি করবে।
13. Gemini API Key Backend-এ রাখবে।
14. AI Actual Database Package Information ব্যবহার করবে।
15. Responsive Design নিশ্চিত করবে।

**Quotation Note:** Assignment-এর Overview-তে Quotation Management উল্লেখ আছে, কিন্তু বিস্তারিত Booking ও Payment Requirements-এ Quotation, Negotiation এবং Advance Payment নিষিদ্ধ করা হয়েছে। তাই বিস্তারিত নির্দিষ্ট নিয়ম অনুসরণ করে Fixed Package Price এবং Full Payment After Completion Implement করবে।

---

# 9. Final Development Sequence

```text
01. Project Setup
       ↓
02. Backend + Frontend Foundation
       ↓
03. Authentication + RBAC
       ↓
04. Category Management
       ↓
05. Package Management
       ↓
06. Advanced Search & Filtering
       ↓
07. Home Page
       ↓
08. Booking Management
       ↓
09. Event Management
       ↓
10. Payment Integration
       ↓
11. Customer Dashboard
       ↓
12. Manager Dashboard
       ↓
13. Admin Dashboard
       ↓
14. AI Assistant
       ↓
15. Additional Pages
       ↓
16. Advanced Analytics
       ↓
17. Full System Testing
       ↓
18. Deployment
       ↓
19. Final README & Submission
```

---

# 10. প্রথমে যে কাজগুলো করবে

এখনই পুরো Project শুরু করার দরকার নেই।

প্রথমে শুধু এই কাজগুলো শেষ করবে:

- [ ] `CaterPro` Root Folder তৈরি।
- [ ] `client` Folder তৈরি।
- [ ] `server` Folder তৈরি।
- [ ] `README.md` তৈরি।
- [ ] Client-এ Next.js Setup।
- [ ] Server-এ Express + TypeScript Setup।
- [ ] MongoDB Connection।
- [ ] Frontend থেকে Backend Health API Test।

এই কাজগুলো শেষ হলে Authentication Feature শুরু করবে।

**Development Rule:** একটি Phase সম্পূর্ণ Test না করে পরবর্তী Phase-এ যাবে না। প্রতিটি ধাপে প্রয়োজনে ছোট ছোট Task করে কাজ করবে।
