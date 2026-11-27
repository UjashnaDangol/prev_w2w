# Waste2Worth
Surplus-food platform linking Businesses, Customers and Organizations (food banks, animal shelters, compost facilities).
Stack: Vite, React 18, React Router 6, Zustand (persisted), Framer Motion, Lucide icons, Recharts, react-hot-toast.

    npm install
    npm --prefix backend install
    Copy-Item backend\.env.example backend\.env
    npm run dev:api
    npm run dev

Set `MONGODB_URI` and a long random `JWT_SECRET` in `backend/.env` before starting the API.
Set the Cloudinary credentials there to enable listing image uploads. Set `GEMINI_API_KEY` for food-condition
analysis and label interpretation. `PADDLEOCR_URL` should point to a self-hosted PaddleOCR PP-OCRv5 HTTP
service that accepts multipart field `image` and returns recognized text in JSON. Optional keys and safe
placeholders are listed in `backend/.env.example`; do not commit real credentials.
In development Vite proxies `/api` to `http://localhost:5000`, so the frontend and API work
without browser CORS configuration. `VITE_API_URL` defaults to `/api`; set it to the deployed
API URL for production. The API refuses to start until MongoDB is configured.
Start the API once; if a healthy Waste2Worth API is already listening on the configured port, a duplicate startup exits cleanly.

## Accounts
Create an account at `/register` as a Customer, a Food business or an Organization (Food Bank, Animal Shelter or Compost Facility).
Sign in at `/login`. The role comes from the account, so there is no role switcher. Passwords are bcrypt-hashed by the API;
authenticated requests use expiring JWTs. Application data is stored in MongoDB.

## Rules worth knowing
- Organic scraps and food past its date are routed to **compost facilities only**; they cannot be sold or given to food banks.
- Listing images have separate product-display, food-condition, and product-label roles. Gemini/OCR output is editable evidence, not a food-safety certificate; unverified analyses, suspected mold/contamination, or unconfirmed date discrepancies hold a listing from distribution until the business records a manual review.
- One quantity pool per listing, so stock is never sold and donated twice. Listings need a manufacturing date.
- Order flow: reserved, confirmed, ready, (out for delivery), completed. A customer can review a business after an order completes; an organization can review after a collection completes.
- Donation handover is two steps: the organization verifies the business's 4-digit code (3 attempts, then a new code is needed), then confirms the quantity.
- Customers earn 50 points per completed order (no coupons).

- Phone numbers are exactly 10 digits (registration and profile edit); optional PAN numbers contain exactly 9 digits.
- Every listing has an expandable "About business" panel and a full business profile. Names of businesses, customers and organizations open a profile pop-up anywhere they appear; everyone also has a **My Profile** page. Customer phone numbers are only shown to a business with a live order from that customer.
- Donations are tracked like orders: offered, accepted, scheduled, packed, dispatched, collected. For delivery, the business packs and dispatches the donation; the organization watches its live progress and verifies the handover code. Pickup skips packing and dispatch.
- Food banks choose pickup or delivery per accepted donation, and the owning business can schedule on their behalf. Businesses can delete an offer after all matching organizations decline it.
- Compost is a separate collection workflow, not a donation: a business listing routed to compost appears under a compost facility's **Available Collections**. The facility claims and schedules it, then marks it collected; the business can see the collection status.

Organizations and owning businesses can schedule either collection at the business (pickup) or business delivery. The API provides authenticated
CRUD/workflow endpoints for profiles, listings, orders, donations, compost collections, reviews, favorites and notifications; role and ownership
checks run on the server. Routes and middleware live under `backend/src/`.

Structure: `app/` routes + root, `store/` (`useStore.js` composes `slices/` accounts, notifications, listings, orders, dispatch, reviews, donations, profile; shared `helpers.js`), `lib/` domain rules, profile helpers and API client, `components/ui|layout|orders|reviews` shared UI,
`features/auth|business|customer|org|profile` role modules, and `backend/src/` for the Express/Mongoose API.
