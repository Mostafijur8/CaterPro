# CaterPro বাকি ফিচার Checklist

Payment integration বাদে এই featureগুলো পর্যায়ক্রমে implement করতে হবে।

## Priority 1: Customer Dashboard

- [ ] `/dashboard/customer/packages` — Catering package দেখার সেকশন
  - Dynamic package grid
  - Package details navigation
  - Booking request করার link
- [ ] `/dashboard/customer/bookings/[id]` — নির্দিষ্ট booking-এর details
  - Package এবং included menu items
  - Event date ও location
  - Guest count এবং special requirements
  - Per person price ও মোট booking amount
  - Booking ও payment status
- [ ] Pending booking cancellation
- [ ] Confirmed booking-এর progress tracking
- [ ] `/dashboard/customer/profile`
  - Name update
  - Profile image update
  - Phone/address update
- [ ] Customer payment history page
  - Payment history UI
  - Individual transaction details

## Priority 2: Catering Manager Dashboard

- [ ] `/dashboard/manager` — Dynamic dashboard overview
  - মোট catering packages
  - মোট booking requests
  - Confirmed bookings
  - Completed events
  - মোট received revenue
- [ ] `/dashboard/manager/bookings`
  - Booking request list
  - Booking accept/reject
  - Customer ও event details
- [ ] `/dashboard/manager/events`
  - Confirmed events
  - Event Completed হিসেবে update
  - Completed event history
- [ ] `/dashboard/manager/payments`
  - Payment records
  - Customer ও transaction details
  - Received/pending payment summary
- [ ] `/dashboard/manager/profile`
  - Business name
  - Business description
  - Phone ও address
  - Business/profile image

## Priority 3: Admin Dashboard

- [ ] `/dashboard/admin/transactions`
  - Successful, pending, failed ও refunded transactions
  - Customer, manager, amount ও payment method
  - Individual transaction details
  - Completed booking যেগুলোর payment বাকি
- [ ] Manager application review verification
  - Customer application submit করবে
  - Admin approve/reject করবে
  - Role `CATERING_MANAGER` হবে
- [ ] Admin role consistency verification
  - `MANAGER` এবং `CATERING_MANAGER` দুই role সঠিকভাবে manager list-এ দেখাবে

## Priority 4: Public Pages

- [ ] Home page dynamic featured packages
- [ ] Home page popular categories
- [ ] Home page testimonials
- [ ] Home page “Join as Catering Partner” CTA
- [ ] Framer Motion/Motion animations
- [ ] Smooth scrolling ও hover interactions
- [ ] `/packages` search, category filter, price filter, sorting এবং pagination
- [ ] `/packages/[id]` complete menu ও manager/business information
- [ ] `/about` final content ও design verification
- [ ] `/contact` form submission verification
- [ ] `/bookings/[id]` booking details route
- [ ] `/not-found` final design verification

## Priority 5: Reviews

- [ ] Completed service-এর পর customer review submit
- [ ] Booking Completed না হলে review prevent করা
- [ ] Package average rating
- [ ] Review count এবং review list
- [ ] Customer নিজের review update/delete করতে পারবে

## Priority 6: Production ও Assignment Requirements

- [ ] Refresh-এর পর logged-in private route test
- [ ] Customer, Manager ও Admin-এর logged-in RBAC test
- [ ] Backend API authentication ও authorization test
- [x] CORS origin এবং 404 handling configuration
- [ ] Live 504 timeout test
- [x] MongoDB credentials environment variables দিয়ে verify
- [ ] Better Auth Google login ও account linking verify
- [x] README.md update
  - Project name
  - Purpose
  - Live URL
  - Key features
  - NPM packages
- [x] কমপক্ষে 20টি descriptive client commit
- [x] কমপক্ষে 12টি descriptive server commit
- [x] Professional loading, empty ও error states
