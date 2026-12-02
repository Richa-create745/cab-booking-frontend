# Book Easy — Cab Booking Web App (Frontend)

A full-stack, real-time cab booking web application built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and **Leaflet**. Designed for both **Riders** and **Drivers** with interactive map routing, server-calculated fares, JWT authentication, and real-time Gmail OTP password recovery.

> **Live Demo:** [Visit Book Easy Live](https://cab-booking-frontend-two.vercel.app/)  
> **Backend Repository:** [cab-booking-backend](https://github.com/Richa-create745/cab-booking-backend)

---

## Key Features

### For Riders
- **Interactive Map & Route Visualization:** Pick pickup and drop-off points via address search (**Nominatim**) or direct map clicks (**Leaflet**), with live road geometry and ETA (**OSRM**).
- **Dynamic Server-Calculated Fares:** Instant distance-based estimates across **Bike**, **Auto**, and **Cab** before confirming a ride.
- **Live Trip Tracking & Boarding OTP:** Real-time ride polling (`REQUESTED → ACCEPTED → ONGOING → COMPLETED`) with a unique **4-digit trip start OTP** for safe boarding.
- **Payments & Reviews:** Pay fares via `UPI`, `CARD`, or `CASH`, view transaction receipts, submit 5-star ratings, and manage past trips in **My Rides**.

### For Drivers
- **Driver Hub:** Toggle **Online / Offline** availability, monitor incoming ride requests in real time, and accept trips.
- **OTP Trip Verification:** Verify the rider's 4-digit OTP before starting a trip and mark rides complete on arrival.

### Security & Account Management
- **JWT Authentication:** Role-based access for `ROLE_RIDER` and `ROLE_DRIVER`.
- **Email Format & DNS MX Validation:** Rejects invalid email syntax, common domain typos, and non-existent mail domains during signup.
- **3-Step Real-Time Email OTP Password Reset:** Sends a time-limited 6-digit OTP via Gmail webhook (`Email → Verify OTP → Reset Password`).
- **Profile & Account Deletion:** Update profile details or permanently delete an account with safe database cleanup.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | React 19, TypeScript, Vite 8 |
| **Styling** | Tailwind CSS v4, Lucide React |
| **Maps & Routing** | Leaflet, OpenStreetMap / Esri Maps, Nominatim, OSRM |
| **Deployment** | Vercel |

---

## Project Structure

```text
src/
├── components/
│   ├── AccountPages.tsx      # My Rides, Payments & Receipts, Profile & Delete Account
│   ├── AuthModal.tsx         # Login, Register, and 3-step Gmail OTP Forgot Password
│   ├── BookingWorkspace.tsx  # Rider booking flow, fare cards, and live trip status
│   ├── DriverHub.tsx         # Driver availability toggle, dispatch queue, and trip controls
│   ├── InfoPages.tsx         # About Us, Help/FAQ, and Contact pages
│   ├── RideMap.tsx           # Interactive Leaflet map with markers and OSRM route polylines
│   └── SlideDrawer.tsx       # Responsive slide-out navigation menu
├── services/
│   └── api.ts                # REST API client, JWT storage, Nominatim & OSRM helpers
├── types/
│   └── cab.ts                # TypeScript interfaces for Auth, Rides, Payments, and Profiles
├── App.tsx                   # Main layout, navigation, and active ride state polling
├── index.css                 # Tailwind v4 & Leaflet container styling
└── main.tsx                  # React entry point
```

---

## Local Development Setup

### Prerequisites
- **Node.js** 18+ and **npm**
- Running instance of the [Book Easy Backend](https://github.com/Richa-create745/cab-booking-backend)

### 1. Clone the repository
```bash
git clone https://github.com/Richa-create745/cab-booking-frontend.git
cd cab-booking-frontend
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env` file in the root directory:
```env
VITE_API_BASE_URL=http://localhost:8080/api
```
*(In production on Vercel, set `VITE_API_BASE_URL` to your deployed Render backend `/api` URL.)*

### 4. Run the development server
```bash
npm run dev
```

### 5. Type-check & production build
```bash
npm run lint
npm run build
```
