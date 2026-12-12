"""
Documented Prototype Requirement Classification Dataset.

NOTE: This is an initial, curated prototype dataset of representative client
requirement sentences across 4 classes:
- 'confirmed': Explicit, concrete, actionable requirement or constraint.
- 'unclear': Vague, subjective, or unmeasurable statement needing clarification.
- 'missing': Statement explicitly deferring, omitting, or leaving a decision open.
- 'conflict': Statement containing competing or contradictory constraints.

This dataset is designed to be expanded with real annotated project data and
retrained via `app.ml.pipeline.train_and_evaluate()`.
"""

PROTOTYPE_REQUIREMENT_DATASET: list[tuple[str, str]] = [
    # --- CONFIRMED (24 examples) ---
    ("Customers must sign up with email and password and verify via OTP.", "confirmed"),
    ("Integrate Stripe and Razorpay for online credit card and UPI payments.", "confirmed"),
    ("The web application should be built with React and a Python Flask REST API.", "confirmed"),
    ("Faculty need an attendance tracking module and marks entry dashboard.", "confirmed"),
    ("Students must be able to download exam results as PDF reports.", "confirmed"),
    ("Launch deadline is within 6 weeks with a fixed budget of $4,500.", "confirmed"),
    ("Build native mobile apps for both iOS and Android using Flutter.", "confirmed"),
    ("Include a product catalog with search and filter by size and price.", "confirmed"),
    ("Users should receive automated email notifications via SendGrid on order status changes.", "confirmed"),
    ("We need three user roles: Admin, Seller, and Buyer with role-based access control.", "confirmed"),
    ("Add a shopping cart, checkout flow, and order history page.", "confirmed"),
    ("The portfolio needs a project gallery with case studies and a resume download button.", "confirmed"),
    ("Support Google OAuth login and two-factor authentication for all admin accounts.", "confirmed"),
    ("Include live GPS delivery tracking on Google Maps for active orders.", "confirmed"),
    ("The system must export monthly sales reports in CSV and Excel formats.", "confirmed"),
    ("Use dark mode as the default theme with our existing Figma brand colors.", "confirmed"),
    ("Provide a contact form that sends inquiries directly to our support email.", "confirmed"),
    ("Budget is $12,000 and Phase 1 delivery is scheduled for Q3 2026.", "confirmed"),
    ("Admins should be able to add, edit, and archive products with SKU inventory counts.", "confirmed"),
    ("Enable promo code discounts and automatic invoice generation after checkout.", "confirmed"),
    ("Integrate Twilio SMS alerts for delivery partner arrival updates.", "confirmed"),
    ("Include a blog section with markdown editing and category tags.", "confirmed"),
    ("Support table booking and restaurant menu browsing for local restaurants.", "confirmed"),
    ("All user passwords must be hashed and API endpoints protected with JWT tokens.", "confirmed"),

    # --- UNCLEAR (24 examples) ---
    ("We want a modern and attractive website that looks very professional.", "unclear"),
    ("Make the application super fast and high-performance for everyone.", "unclear"),
    ("The user interface should be clean, intuitive, and easy to use.", "unclear"),
    ("We need it to be very secure and completely future-proof.", "unclear"),
    ("Please deliver this quickly as soon as possible.", "unclear"),
    ("Build something similar to Amazon or Flipkart with lots of cool features.", "unclear"),
    ("The pricing needs to be affordable and budget-friendly for a startup.", "unclear"),
    ("Make the checkout experience seamless and smooth for all buyers.", "unclear"),
    ("We want an eye-catching design that stands out from competitors.", "unclear"),
    ("The platform must be scalable and robust enough for future growth.", "unclear"),
    ("Add some smart AI features and analytics to make it impressive.", "unclear"),
    ("It should have a polished look with nice-looking animations and transitions.", "unclear"),
    ("Make sure the app feels snappy and loads really quickly on mobile.", "unclear"),
    ("We need standard e-commerce features, payment stuff, etc.", "unclear"),
    ("Just build a simple, user-friendly portal like Zomato or Swiggy.", "unclear"),
    ("Keep the architecture flexible and modern with good user experience.", "unclear"),
    ("We want top-notch security and enterprise-grade reliability.", "unclear"),
    ("Need a responsive website that looks great and works well everywhere.", "unclear"),
    ("Can you make it super engaging with modern SaaS vibes?", "unclear"),
    ("We need urgent delivery and reasonable cost for the MVP.", "unclear"),
    ("Add social features, notifications, and more later on.", "unclear"),
    ("Make the dashboard look sleek, minimal, and very professional.", "unclear"),
    ("Performance should be blazing fast even when traffic increases.", "unclear"),
    ("Give users a seamless onboarding flow that feels effortless.", "unclear"),

    # --- MISSING (22 examples) ---
    ("We have not decided which payment gateway to use yet.", "missing"),
    ("Hosting and cloud deployment details are still to be determined.", "missing"),
    ("Not sure yet whether customers will need accounts or guest checkout.", "missing"),
    ("We haven't finalized the shipping rates or courier partners.", "missing"),
    ("Brand guidelines and logo assets are not ready at this stage.", "missing"),
    ("We still need to confirm the exact budget and timeline with management.", "missing"),
    ("Refund and cancellation policies have not been defined yet.", "missing"),
    ("We don't know how many user roles or permissions will be needed.", "missing"),
    ("Third-party API documentation is not available yet.", "missing"),
    ("Data migration requirements from the old system are currently unknown.", "missing"),
    ("We haven't picked between iOS only or cross-platform mobile support.", "missing"),
    ("Accessibility compliance level has not been discussed yet.", "missing"),
    ("We are unsure about the expected number of concurrent users.", "missing"),
    ("Content for the landing page and case studies is still pending.", "missing"),
    ("Tax calculation rules and invoice format are TBD.", "missing"),
    ("We haven't decided if push notifications or email alerts are preferred.", "missing"),
    ("Backup and disaster recovery expectations are not specified.", "missing"),
    ("Admin moderation workflow for user reviews is still open.", "missing"),
    ("We don't have a finalized domain name or SSL setup yet.", "missing"),
    ("Testing and QA acceptance criteria have not been agreed upon.", "missing"),
    ("Language localization requirements are not decided yet.", "missing"),
    ("Analytics tracking tools have not been selected for this release.", "missing"),

    # --- CONFLICT (22 examples) ---
    ("The app must work completely offline with zero internet, while sending real-time cloud notifications.", "conflict"),
    ("Users must not log in or create accounts, but every user needs a private saved dashboard.", "conflict"),
    ("We want a full-featured enterprise marketplace like Amazon built in 1 week for $300.", "conflict"),
    ("Store no personal user data anywhere, yet provide personalized order history and saved addresses.", "conflict"),
    ("Keep the layout ultra-minimalist with only 3 elements, while displaying 20 live charts on the home screen.", "conflict"),
    ("The mobile app must run natively on iOS and Android without any mobile codebase or web wrapper.", "conflict"),
    ("Allow anonymous guest users to access confidential admin financial records without authentication.", "conflict"),
    ("Guarantee zero server costs forever while streaming 4K video to 50,000 concurrent users.", "conflict"),
    ("Never use any third-party APIs or external services, but integrate Stripe, Google Maps, and Twilio.", "conflict"),
    ("Deliver a custom ERP with biometric hardware integration and AI forecasting within 5 days.", "conflict"),
    ("Make all pages publicly indexed by search engines while requiring login before viewing any page.", "conflict"),
    ("We want zero maintenance or database usage, yet store millions of searchable user transactions.", "conflict"),
    ("Support real-time multiplayer editing without WebSockets, polling, or server synchronization.", "conflict"),
    ("The system must be 100% static HTML only, yet process dynamic cart checkouts and user logins.", "conflict"),
    ("Encrypt all data so nobody including the server can read it, while running server-side full-text search.", "conflict"),
    ("We need a fixed deadline of tomorrow for a complete multi-vendor food delivery platform.", "conflict"),
    ("No cookies or local storage allowed, yet keep users permanently logged in across browser restarts.", "conflict"),
    ("Build a desktop-only interface that must also work seamlessly on smartwatches and mobile screens.", "conflict"),
    ("Require manual admin approval for every order while promising instant automated 1-second checkout.", "conflict"),
    ("Use zero external libraries or frameworks, while demanding React, Tailwind, and spaCy.", "conflict"),
    ("Keep all student grades completely public while enforcing strict GDPR and FERPA privacy.", "conflict"),
    ("Provide unlimited free file uploads with zero storage limits on a $5/month shared server.", "conflict"),
]
