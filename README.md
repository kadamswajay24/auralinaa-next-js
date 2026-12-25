# Auralinaa Foods

Auralinaa Foods is a seafood storefront and catalog-management application for a business focused on connecting responsibly sourced seafood with customers. The public site introduces the brand, communicates its sustainability and community-support story, and presents seafood products with prices, units, availability, certifications, and images. The administrative side lets staff maintain the catalog and manage registered accounts.

The larger product idea is to give customers a clear place to discover seafood and give the business a manageable digital catalog. The current codebase provides the storefront with cash-on-delivery ordering and some operational foundations; it does **not** yet implement a complete commerce or seafood traceability platform. Claims shown in the interface are currently marketing content, not data calculated or verified by this application.

## Product experience and current capabilities

### Public storefront

- A landing page with sections for the brand story, offerings, sustainability messaging, catalog, and contact information.
- A seafood catalog populated from MongoDB. Each product can include its name, category, description, price, unit, stock quantity, certification label, icon, and optional image.
- Stock availability is displayed from the stored product quantity. Product information is managed by administrators rather than checked against a live supplier or inventory system.
- A browser cart (local storage) and guest-capable checkout for cash on delivery, with OpenStreetMap/Nominatim address suggestions and browser geolocation (“Use my location”) to fill address, city, and pincode. Placing an order re-validates prices and stock on the server, decrements stock, and stores an order snapshot; cancelling an order in admin restocks its items.
- Registration and credential-based sign-in for customer accounts, with an account section (`/account`) for order history and details, cancellation/reordering of own orders, saved addresses from past orders (the most recent is prefilled at checkout when signed in), and profile/password settings.

### Administration

Users with the `admin` role can access `/admin`. The admin area includes:

- A dashboard showing user and product counts, order count, and revenue collected from delivered-and-paid COD orders.
- Product creation, editing, and deletion, including image upload.
- User account listing and management tools, with role actions restricted in the application.
- COD order management: view orders and update order/payment status through an enforced lifecycle (`pending → confirmed → delivered`, cancellation restocks items and is terminal; COD payment can only be marked paid after delivery). Every status/payment change is recorded in the order history with actor, timestamp, and optional note; cancelling or correcting a payment is an explicit transition, never a silent edit. Orders carry sequential numbers (`AUR-######`), and checkout is idempotent — retrying a submission with the same key returns the original order instead of duplicating stock decrements.

### Important limitations

This repository is an early-stage storefront foundation, not a finished online shop:

- Ordering is cash on delivery only. There is no online payment processing, delivery fee or tax calculation, shipping workflow, or customer-facing order tracking.
- There is no operational traceability ledger, supplier integration, catch-origin record, certification verification, or reporting workflow. Product certification labels are entered as catalog data.
- There is no account-recovery (password reset) workflow, and changing a password does not revoke other existing sessions.
- The landing-page story content is static and should be verified and updated by the business before being treated as factual reporting.

## Technology

- [Next.js 16](https://nextjs.org/) App Router and React 19
- [MongoDB](https://www.mongodb.com/) with [Mongoose](https://mongoosejs.com/)
- [NextAuth.js v5](https://authjs.dev/) credentials authentication
- Tailwind CSS 4

## Run locally

### Prerequisites

- Node.js (a current LTS release is recommended) and npm
- A running MongoDB instance or an accessible MongoDB deployment

### Setup

1. Install the dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env` in the repository root. For a local MongoDB server, the file can contain:

   ```dotenv
   MONGODB_URI=mongodb://127.0.0.1:27017/auralinaa
   AUTH_SECRET=replace-with-a-long-random-secret
   ```

   Replace `AUTH_SECRET` with a long, unique random value. For example, `openssl rand -base64 32` generates one on systems with OpenSSL. Set `MONGODB_URI` to your own database connection string. Keep `.env` private and never commit production credentials.

3. Start the development server:

   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000).

The home page and admin pages query MongoDB, so MongoDB must be reachable for these routes to work. Register a user at `/register` to create an account. The database can start with an empty product catalog; use the seed script below if you want demo products.

## First admin account and demo catalog

To create the first administrator, register normally and promote that account by its exact email address:

```bash
node scripts/set-admin.js you@example.com
```

Sign in with that account and visit `/admin`. To list accounts and roles instead of promoting one:

```bash
node scripts/set-admin.js
```

To insert the sample seafood catalog:

```bash
node scripts/seed-products.js --yes
```

> **Destructive operation:** `seed-products.js` deletes all existing Product documents before inserting the demo catalog and refuses to run without the `--yes` flag. Do not run it against a database containing catalog data you need unless you have made a backup.

## Images and uploaded files

The landing-page hero and story images are hosted by Unsplash. They are configured to load directly in the visitor's browser rather than through Next.js's server-side image optimizer, so those two images require browser access to `images.unsplash.com`. The logo and product uploads are served from the app's `public/` directory.

Product image uploads are written to an `uploads/` directory on the application server and served through the `/uploads/[filename]` route handler (legacy files in `public/uploads/` are served as a fallback), and MongoDB stores the resulting URL path. This is suitable for local development but is not durable shared storage for many production hosting environments: deploys may remove uploaded files, and separate app instances will not automatically share them. A production deployment should use persistent object storage or an image service and store stable image URLs.

## Data model overview

- **Product** (`models/Product.js`): name, price, category, description, unit, image path, icon, certification label, stock state, and stock quantity. Mongoose timestamps record creation and update times.
- **User** (`models/User.js`): name, unique email, bcrypt password hash (`select: false`), role (`user` or `admin`), and timestamps.
- **Order** (`models/Order.js`): sequential `orderNumber`, customer name/email/phone, structured delivery address (address lines, landmark, city, state, pincode, plus a composed `deliveryAddress` snapshot for legacy compatibility), item snapshots (product id, name, price, quantity, unit), total amount, payment method (`cod`), payment status (`unpaid`/`paid`), order status (`pending`/`confirmed`/`delivered`/`cancelled`), a status/payment `history` audit trail (from/to, actor, note, timestamp), transition timestamps (`confirmedAt`/`deliveredAt`/`cancelledAt`/`paidAt`), and the checkout `idempotencyKey` (unique when present). Optimistic concurrency is enabled so simultaneous admin edits conflict instead of silently overwriting each other.

The sample catalog lives in `scripts/seed-products.js`; the public home page reads the actual catalog from MongoDB.

## Routes at a glance

| Route | Purpose |
| --- | --- |
| `/` | Public brand landing page and MongoDB-backed product catalog |
| `/register` | Create a customer account |
| `/login` | Sign in with email and password |
| `/checkout` | Cash-on-delivery checkout for the browser cart |
| `/account` | Signed-in customer overview (order stats and recent orders) |
| `/account/orders` | Signed-in customer order history |
| `/account/orders/[id]` | Order detail with history, cancellation, and buy again |
| `/account/addresses` | Delivery addresses saved from past orders |
| `/account/settings` | Profile name and password settings |
| `/admin/login` | Admin sign-in page |
| `/admin` | Admin dashboard |
| `/admin/products` | Browse and manage catalog products |
| `/admin/products/add` | Add a catalog product |
| `/admin/products/[id]/edit` | Edit a catalog product |
| `/admin/users` | View and manage registered accounts |
| `/admin/orders` | View COD orders and update order/payment status |

## Repository map

```text
app/
  page.js                    Home route; reads products from MongoDB
  components/HomePage.js     Public landing page and catalog UI
  login/ register/ checkout/  Customer authentication and COD checkout pages
  account/                    Signed-in customer account (orders, addresses, settings)
  admin/                      Admin dashboard and management screens
  api/auth/                   NextAuth route handler
  lib/actions.js              Server actions for forms and catalog operations
lib/db.js                     Cached Mongoose connection
models/                       Mongoose Product and User models
public/                       Static brand assets and local product uploads
scripts/                      Demo product seed and admin-promotion utilities
auth.js                       NextAuth credentials configuration
auth.config.js                Authentication and route authorization callbacks
```

## Common commands

```bash
npm run dev    # Start the development server
npm run build  # Build the production app
npm start      # Serve the production build (run npm run build first)
npm run lint   # Run ESLint
```

## Security and production readiness

**Do not use this application with real customer credentials or payments as-is.** Passwords are bcrypt-hashed (Mongoose pre-save hook) with transparent migration of legacy plain-text records on their next successful login, server actions re-check roles against the database, and auth/product inputs are validated with MongoDB-backed rate limiting shared across instances (fail-open if the limiter store is unavailable). Before production use, still: force-reset dormant legacy plain-text accounts, configure secure secrets, database access, backups, and durable media storage (object storage for uploads), and add privacy, monitoring, and operational safeguards. Any online-payment release also needs a secured payment integration, plus shipping and customer support processes around COD fulfilment. Never commit `.env` or expose database credentials.

## Contributing

Use a feature branch, run `npm run lint` and `npm run build`, and include any required environment, database, or deployment changes in the pull request description.
