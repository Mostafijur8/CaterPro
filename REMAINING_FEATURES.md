তোমার CaterPro project-এর জন্য AI Agent-কে এমন command দিতে হবে, যাতে সে existing codebase inspect করে বর্তমান Authentication, Booking ও Package system-এর সঙ্গে Payment Integration যুক্ত করে। নতুন করে existing system rewrite করবে না।

আমার পরামর্শ: **SSLCommerz ব্যবহার করো**, কারণ CaterPro বাংলাদেশভিত্তিক এবং SSLCommerz স্থানীয় payment gateway হিসেবে উপযোগী।

নিচের ৪টি ছোট command পর্যায়ক্রমে AI Agent-কে দাও।

## **Command 1: Payment System Analysis & Database**

First command

Inspect the existing CaterPro codebase, especially Package, Booking, User, Auth, and API structures.

Implement the payment database model and backend payment architecture using SSLCommerz.

Requirements:

- Follow Pay After Service Completion.
- Payment model fields: bookingId, customerId, managerId, transactionId, amount, currency, status (Pending, Paid, Failed, Refunded), gatewayResponse, paidAt.
- Generate a unique transaction ID for every payment.
- One successful payment per booking.
- Add Awaiting Payment identification for completed unpaid bookings.
- Calculate total amount using database package price × guest count.
- Never trust frontend prices or amounts.

Reuse existing models and conventions. Avoid duplicate models, unnecessary packages, and breaking existing APIs. Inspect first, then implement only necessary changes.

## **Command 2: Payment API & SSLCommerz Integration**

Second command

Implement SSLCommerz payment integration in the existing CaterPro Express backend.

Requirements:

- Create payment initiation API.
- Allow payment only when booking status is Completed.
- Verify booking ownership and unpaid status.
- Calculate amount from trusted database records.
- Create SSLCommerz transaction securely.
- Implement success, fail, cancel, and IPN callback endpoints.
- Verify transactions server-side using SSLCommerz validation API.
- Update payment status to Paid only after successful verification.
- Prevent duplicate and concurrent payments for the same booking.
- Store gateway transaction details securely.
- Keep SSLCommerz credentials in environment variables.
- Never expose secret credentials to frontend.

Follow existing project architecture and TypeScript conventions. Do not trust frontend callback parameters.

## **Command 3: Frontend Payment UI**

Third command

Implement the CaterPro frontend payment system using existing UI components and API services.

Requirements:

- Customer dashboard: Show Completed bookings with Awaiting Payment status.
- Show Pay Now button only for completed unpaid bookings.
- Display package name, guest count, price per person, and total amount.
- Redirect customers to SSLCommerz hosted checkout.
- Display payment success, failure, and cancellation feedback.
- Show transaction ID and payment status.
- Add customer payment history.
- Add manager payment history.
- Add admin transaction monitoring page.

Keep the UI responsive and consistent with CaterPro's existing orange theme. Never calculate or submit trusted payment amounts from frontend.

## **Command 4: Security & Testing**

Final command

Audit and test the complete CaterPro payment integration.

Verify:

- Uncompleted bookings cannot initiate payments.
- Customers cannot pay for another customer's booking.
- Frontend price manipulation is rejected.
- Managers cannot manually mark bookings as Paid.
- Invalid gateway responses cannot update payment status.
- Duplicate and concurrent payments are prevented.
- Only one successful payment exists per booking.
- Failed payments can be retried safely.
- Payment history is correctly displayed.
- Admin can monitor all transactions.
- Refunded status is handled securely.

Check TypeScript errors, npm run build, API validation, and existing booking functionality. Fix all issues without rewriting unrelated code.

Do not use mock payment success or fake transaction data. Report completed changes and required environment variables.

## **Expected Payment Workflow**

1. **Booking Requested**

   Pending Approval
2. **Manager Accepts Booking**

   Confirmed
3. **Catering Service Delivered**

   Manager completes the booking.
4. **Payment Becomes Available**

   Awaiting Payment
5. **Customer Pays via SSLCommerz**

   Full amount in one transaction.
6. **Backend Verifies Transaction**

   Paid

## **Important Environment Variables**

তোমার server-এর `.env` ফাইলে SSLCommerz-এর জন্য এগুলো লাগবে:

```env
SSLCOMMERZ_STORE_ID=your_store_id
SSLCOMMERZ_STORE_PASSWORD=your_store_password
SSLCOMMERZ_IS_LIVE=false
CLIENT_URL=http://localhost:3000
SERVER_URL=http://localhost:5000
```

Production-এ SSLCommerz-এর live credentials এবং deployed URLs ব্যবহার করবে।

## **আমার বিশেষ পরামর্শ**

AI Agent-কে একবারে চারটি command দেবে না। এই ক্রমে কাজ করবে:

1. Command 1 → Database ও Architecture তৈরি।
2. Command 2 → Backend Payment Integration।
3. Command 3 → Frontend Payment UI।
4. Command 4 → Security ও Testing।

**বিশেষভাবে মনে রাখবে:** Payment verification-এর ক্ষেত্রে SSLCommerz-এর server-side validation/IPN verification ব্যবহার করতে হবে। শুধু success callback পেলেই Paid করা যাবে না।

এভাবে করলে CaterPro-এর existing Booking System অক্ষত রেখে নিরাপদ Payment System তৈরি করা যাবে।
