I will find all files in the `Frontend` directory to provide a complete, file-by-file breakdown.

Searched for files: *

I will list all source files inside `Frontend/src` and the root configuration files of `Frontend`.

Searched for files: *

I will list all files inside `Frontend/src` recursively.

Searched for files: *

I will search inside `Frontend/src/pages` to list all page components.

Searched for files: *

Here is a detailed, file-by-file analysis of your **`Frontend`** folder in **Glide-Way**. It explains the role and purpose of every component, config, route, and configuration file.

---

## 1. Root Configuration & Project Entry Files

* **`package.json` / `package-lock.json`**: Defines all frontend npm dependencies (React, Vite, Axios, Socket.IO client, Lucide icons, Framer Motion, Tailwind CSS) and scripts (`dev`, `build`, `lint`, `preview`).
* **`index.html`**: The single HTML page template served by Vite. It contains the `<div id="root"></div>` container where React mounts the SPA (Single Page Application).
* **`eslint.config.js`**: Contains ESLint linting rules and standards for JavaScript/React code quality.
* **`postcss.config.js`**: Configures PostCSS plugins (specifically Tailwind CSS and Autoprefixer) to process styles.
* **`src/main.jsx`**: The application entry point. It imports React, mounts `<App />` into the DOM (`#root`), and wraps the app with style imports.
* **`src/App.jsx`**: The core router and layout hub of the frontend. It imports `react-router-dom` to declare all page routes (`/`, `/search`, `/bus/detail/:id`, `/checkout`, `/dashboard-admin`, `/dashboard-driver`, `/dashboard-passenger`, `/track-bus`, etc.) and enforces role-based route protections (`RequireAuth`).
* **`src/index.css`**: Global CSS stylesheet containing Tailwind CSS directive imports (`@tailwind base;`, `@tailwind components;`, `@tailwind utilities;`) and custom utility classes/animations.

---

## 2. Configuration & API Setup (`src/config/`)

* **`src/config/api.js`**: Centralized API base URL resolver. Dynamically checks `import.meta.env.VITE_API_BASE_URL` (for Render production) and falls back to `http://localhost:5000` (for local development).
* **`src/config/axios.js`**: Pre-configured Axios HTTP client instance. Automatically attaches the Bearer JWT token from `localStorage` (`Authorization: Bearer <token>`) to every outgoing request.

---

## 3. Core Page Components (`src/pages/`)

* **`pages/home_container/HomeContainer.jsx`**: The primary homepage view. Combines Hero search, categories, offers, and search widgets into a unified layout.
  * **`pages/home_container/hero/Hero.jsx`**: The hero section on the landing page featuring the main search form (Source, Destination, Date).
  * **`pages/home_container/category/Category.jsx`**: Displays bus category cards (AC, Sleeper, Volvo, Non-AC) for quick filtering.
  * **`pages/home_container/offer/Offer.jsx`**: Highlights promotional banners, discount coupons, and deal highlights on the homepage.
* **`pages/search/Search.jsx`**: Displays the bus search results page. Fetches filtered buses based on query params (source, destination, travel date, seat type, price range).
* **`pages/bus/Bus.jsx`**: Displays the general bus catalog page with filters for amenities, bus types, and schedules.
* **`pages/bus/Detail.jsx`**: Interactive bus detail page. Shows bus information, amenities, photo gallery (Cloudinary/local URLs), and renders the interactive seat map (`SeatLayout45`/`SeatLayout54`) for seat selection.
* **`pages/checkout/Checkout.jsx`**: Handles seat confirmation, passenger details entry, group booking options, fare breakdown calculations, and checkout submission.
* **`pages/TrackBus.jsx`**: Interactive real-time passenger bus tracking map page. Establishes a Socket.IO connection to subscribe to the bus's live GPS coordinates.
* **`pages/DriverTrack.jsx`**: Driver's live GPS location broadcaster component. Captures browser/device geolocation (`navigator.geolocation.watchPosition`) and emits live coordinates to the server via Socket.IO.
* **`pages/about/About.jsx`**: Informational page presenting platform details, company vision, and features.
* **`pages/services/Services.jsx`**: Informational page detailing available bus services, rental options, and support.
* **`pages/ErrorBoundary.jsx`**: Fallback UI wrapper that catches unhandled JavaScript rendering errors within page trees.

---

## 4. UI & Business Components (`src/components/`)

### A. Authentication & User Profile
* **`components/Login.jsx`**: User login form for passengers, drivers, and admins. Stores the JWT token and user info upon authentication.
* **`components/Signup.jsx`**: Registration form allowing users to create accounts (selecting role: Passenger or Driver).
* **`components/ForgotPassword.jsx`**: Form to request password reset emails via the backend.
* **`components/ResetPassword.jsx`**: Password reset form that validates the token received in email links.
* **`components/Profile.jsx`**: User profile management page for viewing and editing personal details (name, email, phone).
* **`components/auth/RequireAuth.jsx`**: Higher-Order Component / Route Guard that checks JWT authentication and restricts access based on user roles (`admin`, `driver`, `passenger`).

### B. Role Dashboards
* **`components/DashboardAdmin.jsx`**: Central administrator dashboard. Displays platform revenue trends, booking aggregations, bus counts, driver performance, and navigation tabs.
* **`components/DashboardDriver.jsx`**: Driver dashboard. Shows assigned buses, upcoming schedules, trip completion triggers, and quick links to live location sharing.
* **`components/DashboardPassenger.jsx`**: Passenger dashboard. Displays active bookings, trip history, social travel options, and cancellation controls.

### C. Fleet & Route Management (Admin Tools)
* **`components/ManageBus.jsx`**: Admin panel component to create, update, delete, and view all buses in the system.
* **`components/ManageDriver.jsx`**: Admin panel component to assign drivers, view driver ratings, and manage driver accounts.
* **`components/ManageRoute.jsx`**: Admin panel component to define and modify travel routes (source, destination, halting points).
* **`components/ManageSchedule.jsx`**: Admin panel component to create, edit, or adjust bus departure and arrival schedules.

### D. Driver Operations
* **`components/AssignedTrips.jsx`**: Displays a list of trips currently assigned to the logged-in driver.
* **`components/EditSchedule.jsx`**: Allows drivers/admins to update bus schedule details, pricing, and bus photos.
* **`components/DriverChat.jsx`**: Driver-side interface to communicate in real-time with passengers assigned to their bus.

### E. Booking, Groups & Seat Maps
* **`components/BookingSummary.jsx`**: Card component displaying a summary of selected seats, route details, and total fare.
* **`components/MyBookings.jsx`**: List component showing all past and current bookings for a passenger, with options to download tickets or cancel.
* **`components/GroupBookingForm.jsx`**: Form allowing passengers to initiate a group booking and enter fellow travelers' email addresses for invitations.
* **`components/ConfirmGroupBooking.jsx`**: Public landing component for invited group members to confirm their participation via an emailed link.
* **`components/TrackBooking.jsx`**: Modal/widget component to track the status of a specific booking ID.
* **`components/seat/SeatLayout45.jsx`**: Interactive 45-seat bus grid layout rendering available, reserved (pending hold), and booked seats.
* **`components/seat/SeatLayout54.jsx`**: Interactive 54-seat bus grid layout for larger 3x2 seating configurations.

### F. Real-Time Communication & Ratings
* **`components/ChatWindow.jsx`**: General real-time chat interface using Socket.IO.
* **`components/ChatWithDriver.jsx`**: Direct chat component enabling 1-on-1 communication between a passenger and their bus driver.
* **`components/GroupChat.jsx`**: Group messaging component for passengers in a group booking.
* **`components/GroupChatLink.jsx`**: Guest-accessible group chat component for verified group booking members.
* **`components/AmenityFeedbackForm.jsx`**: Form allowing passengers to submit ratings (1-5 stars) and reviews for onboard amenities (WiFi, Cleanliness, Seats, Charging).
* **`components/JourneyRating.jsx`**: Component for rating overall driver performance and journey quality post-trip.

### G. Layout & Filter Controls
* **`components/navbar/Navbar.jsx`**: Top navigation header bar with dynamic links based on user authentication state and role.
* **`components/footer/Footer.jsx`**: Page footer displaying quick links, contact info, and branding.
* **`components/destination/Destination.jsx`**: Auto-complete drop-down selector for picking departure and arrival cities.
* **`components/departTime/DepartTime.jsx`**: Time-picker component for selecting or filtering bus departure slots.
* **`components/theme/Theme.jsx`**: Theme toggle component (Dark Mode / Light Mode).

### H. Component Error Boundaries
* **`components/ErrorBoundary.jsx`**: Generic React Error Boundary catching UI crash exceptions.
* **`components/ErrorBoundaryAdmin.jsx`**: Error Boundary specifically protecting Admin dashboard views.
* **`components/ErrorBoundaryDriver.jsx`**: Error Boundary specifically protecting Driver dashboard views.

---

## 5. Static Assets (`src/assets/`)

* **`acbus.png`, `volvobus.png`, `volvobus1.png`, `sleeperbus.png`, `nonacbus.png`, `primobus.png`, `govtbus.png`, `bus11.png`**: Fallback thumbnail images for various bus types.
* **`logo2.png`, `logo3.png`, `logo4.png`**: Brand logo variants used in the Navbar, Footer, and loading screens.
* **`bg3.png`**: Background banner graphic for the homepage hero section.
* **`save.png`**: Icon/graphic asset used in offer banners.





I will find all files in the `Backend` directory to provide a complete, file-by-file breakdown.

Searched for files: *

I will search inside `Backend/utils` to list any utility modules.

Searched for files: *

Here is the detailed, file-by-file analysis of your **`Backend`** folder in **Glide-Way**. It covers the architecture, entry points, configuration, database schemas, controllers, routes, security middleware, and utility engines.

---

## 1. Root Entry & Project Configuration

* **`server.js`**: The main entry point of the Node.js Express server.
  * Connects to MongoDB via `config/db.js`.
  * Configures middleware (`cors`, `express.json()`, `express.urlencoded()`).
  * Attaches Socket.IO to the HTTP server instance and manages real-time socket connections/rooms (passenger chat rooms, group chats, live bus coordinate streams).
  * Mounts all REST API routes under `/api/...` and serves static files from the `uploads/` folder.
* **`package.json` / `package-lock.json`**: Manages backend dependencies (`express`, `mongoose`, `jsonwebtoken`, `bcryptjs`, `socket.io`, `cloudinary`, `nodemailer`, `cors`, `dotenv`, `date-fns`, `multer`). Defines the startup script (`npm start` -> `node server.js`).

---

## 2. Server Configuration (`config/`)

* **`config/db.js`**: Database connection configuration. Connects Node.js to MongoDB Atlas using Mongoose (`mongoose.connect()`) via `process.env.MONGO_URI`. Handles database connection success and failure event logs.
* **`config/cloudinary.js`**: Cloudinary SDK initialization file. Exports a configured Cloudinary v2 SDK instance using your account credentials (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`).

---

## 3. Mongoose Schemas & Data Models (`models/`)

* **`models/User.js`**: User schema for authentication and user accounts.
  * Fields: `name`, `email`, `password` (bcrypt hashed), `role` (`passenger`, `driver`, `admin`), `phone`, `earnings`, `tripsCompleted`, `averageRating`, `resetPasswordToken`, `resetPasswordExpires`.
* **`models/Driver.js`**: Specialized Driver profile schema storing driver credentials, assigned bus IDs, performance metrics, and rating statistics.
* **`models/Bus.js`**: Bus & Schedule schema representing a physical bus and its active route.
  * Fields: `busName`, `busNumber`, `source`, `destination`, `date`, `departureTime`, `arrivalTime`, `destinationTime`, `totalSeats` (45 or 54), `fare`, `busType` (`AC`, `Non-AC Seater`, `Sleeper`, `Volvo`, `Primo`), `image` (Cloudinary URL or local filename), `isTrackingEnabled`, `currentLocation` (`latitude`, `longitude`, `timestamp`), `haltingTime`, `boardingPoints`, `pendingBookings` (temporary seat locks), and `maintenance` records array.
* **`models/Booking.js`**: Core transaction schema representing passenger seat reservations.
  * Fields: `busId`, `userId`, `seatsBooked` (array of seat numbers), `totalFare`, `travelDate`, `status` (`confirmed`, `cancelled`, `completed`), `contactDetails` (`name`, `email`, `phone`), `passengers` array, `fareBreakdown`, `boardingPoint`, `trackingLink`, `isGroupBooking`, `groupSize`, `groupLeadUserId`, `groupMembers` array, `allowSocialTravel` (opt-in for social sharing), `delayNotice`, and `amenityRatings`.
* **`models/Message.js`**: Chat message schema for 1-on-1 real-time communications between a passenger and their assigned bus driver. Stores `bookingId`, `senderId`, `senderModel` (`User` or `Driver`), `message`, and `timestamp`.
* **`models/GroupMessage.js`**: Chat message schema for group booking rooms, storing `bookingId`, `senderId`, `senderName`, `message`, and `timestamp`.
* **`models/Rating.js`**: Rating and feedback schema storing passenger ratings (1-5 stars) and qualitative reviews for completed bus journeys.

---

## 4. Security & Access Control Middleware (`middleware/`)

* **`middleware/auth.js`**: JWT Authentication middleware. Extracts the `Authorization: Bearer <token>` header, verifies token validity using `process.env.JWT_SECRET`, checks for expiration, and attaches the decoded payload (`req.user = { id, role }`) to incoming HTTP requests.
* **`middleware/restrictTo.js`**: Role-Based Access Control (RBAC) middleware generator (`restrictTo('admin', 'driver')`). Checks `req.user.role` against authorized roles and returns a `403 Forbidden` error if the user lacks sufficient permissions.

---

## 5. Controllers (`controllers/`)

* **`controllers/authcontroller.js`**: Contains business logic functions for user signup, password hashing, credential validation, JWT token creation, and password reset flows.
* **`controllers/bookingController.js`**: Contains database controller logic for seat reservation validation, fetching driver-assigned buses (`getAssignedBuses`), and owner-verified booking retrieval (`getBookingsByBus`).

---

## 6. REST API Routes (`routes/`)

* **`routes/auth.js`**: Authentication endpoints (`/api/auth`):
  * `POST /signup`: Registers new passengers or drivers.
  * `POST /login`: Authenticates users and returns JWT tokens.
  * `GET /me` & `PUT /me`: Retrieves and updates the current user's profile.
  * `POST /forgot-password` & `POST /reset-password/:token`: Handles password recovery emails and token verification.
* **`routes/userRoutes.js`**: User & Driver endpoints (`/api/users`):
  * `GET /drivers`: Admin-only route to view all drivers, trips completed, and ratings.
  * `GET /driver/performance`: Driver-only route returning personal performance metrics and trip completion rates.
* **`routes/bus.js`**: Fleet & Schedule management endpoints (`/api/bus`):
  * `POST /add`: Driver/Admin route to add a bus (uploads image to Cloudinary).
  * `PUT /:id`: Driver/Admin route to update bus details, schedule, or image.
  * `DELETE /:id`: Deletes a bus schedule.
  * `GET /all`, `GET /search`, `GET /mybuses`, `GET /:id`: Public/authenticated endpoints returning bus schedules with pre-resolved CDN/local `imageUrl`s.
  * `POST /:busId/location` & `PUT /:busId/tracking`: Location broadcasting endpoints for live GPS tracking.
  * `POST /:busId/maintenance` & `GET /:busId/maintenance`: Bus maintenance scheduling routes.
* **`routes/bookingRoutes.js`**: Seat booking & Transaction endpoints (`/api/bookings`):
  * `POST /`: Creates seat reservations, checks seat availability, and triggers email confirmation.
  * `POST /:id/cancel`: Cancels bookings and releases reserved seats.
  * `POST /:id/complete`: Marks journey completed and records driver earnings.
  * `GET /mybookings`: Fetches passenger booking history.
  * `GET /:id`: Owner-verified route returning full booking details.
  * `GET /social/:busId`: Returns opted-in social travel passengers for a specific bus.
  * `GET /trends`, `GET /status-breakdown`, `GET /daily-trends`, `GET /revenue-trends`, `GET /today-revenue`: Admin-only analytics endpoints powering the Admin Dashboard charts.
  * `GET /public/:id/:email` & `GET /:bookingId/public-group-passengers/:email`: Secure guest confirmation and group link validation endpoints.
  * `GET /__email-test` & `GET /__debug-email`: Protected admin endpoints for inspecting email keys and server status.
* **`routes/admin.js`**: Administrative fleet operations endpoints (`/api/admin`):
  * Admin-only management endpoints (`/buses`, `/drivers`, `/routes`) with cascade deletion for buses and routes.
* **`routes/amenities.js`**: Onboard amenity feedback & rating endpoints (`/api/amenities`):
  * `POST /feedback/:bookingId`: Submits passenger amenity ratings (WiFi, cleanliness, seats, charging).
  * `GET /ratings/bus/:busId/details`: Driver/Admin route to inspect detailed amenity feedback.
  * `GET /amenity-analytics`: Admin-only analytics endpoint returning aggregated amenity scores.
* **`routes/chat.js`**: Communication endpoints (`/api/chat`):
  * `GET /messages/:bookingId`: Owner/Driver/Admin verified route returning historical 1-on-1 chat logs for a booking.
* **`routes/upload.js`**: Generic image upload endpoint (`/api/upload`):
  * Handles standalone file uploads via Multer and Cloudinary with fallback handling.

---

## 7. Utilities & Support Modules (`utils/`)

* **`utils/cloudinaryUpload.js`**: Resilient image uploader. Inspects Cloudinary environment keys; if present, uploads the Multer file to Cloudinary and unlinks the local file from disk. If keys are missing or upload fails, gracefully falls back to local disk storage (`uploads/`).
* **`utils/email.js`**: Central transactional email delivery engine. Contains templates (`sendBookingEmail`, `sendCancellationEmail`, `sendGroupInvitationEmail`, `sendDelayNoticeEmail`) and handles multi-tier failover:
  1. Primary: **Resend HTTP API** (using Node core `https` module over port 443).
  2. Secondary: **Nodemailer SMTP** (Gmail).
  3. Fallback: **Mock Console Logging** (ensures email failures never crash bookings).
* **`utils/sendEmail.js`**: Legacy general email wrapper function.
* **`utils/sendBookingEmail.js`**: Legacy booking confirmation email formatter wrapper.
* **`utils/testEmail.js`**: CLI utility script for testing email delivery configurations locally.
* **`utils/axios.js`**: Server-side Axios helper instance with pre-configured backend base URLs.

---

## 8. File Storage (`uploads/`)

* **`uploads/`**: Local media storage directory. Holds uploaded bus images and fallback graphics (`no-image.png`). Images stored here are served publicly via `app.use('/uploads', express.static(...))` when Cloudinary is disabled or falling back.