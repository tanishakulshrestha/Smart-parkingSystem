# 🚗 Smart Parking System

A fully working real-time Smart Parking System built with **Node.js + Express + SQLite** backend and a **dark-themed vanilla HTML/CSS/JS** frontend.

---

## 📁 Project Structure

```
smart-parking-system/
├── server/
│   ├── index.js          ← Main Express server
│   ├── db.js             ← SQLite database setup & seeding
│   └── routes/
│       ├── slots.js      ← GET /api/slots, PATCH /api/slots/:id
│       └── bookings.js   ← GET /api/bookings, POST /api/bookings, DELETE /api/bookings/:id/free
├── public/
│   ├── index.html        ← Live parking map
│   ├── booking.html      ← Booking form
│   ├── admin.html        ← Admin dashboard
│   ├── css/
│   │   └── style.css     ← All styles (dark theme)
│   └── js/
│       ├── map.js        ← Parking grid logic
│       ├── booking.js    ← Booking form logic
│       └── admin.js      ← Admin dashboard logic
├── database.db           ← Auto-created on first run
├── package.json
└── README.md
```

---

## ⚡ Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Start the Server

```bash
npm start
```

The server will start on **http://localhost:3000**

---

## 🌐 Pages

| Page | URL | Description |
|------|-----|-------------|
| Live Parking Map | `http://localhost:3000/` | View all 20 slots, click green to book |
| Book a Slot | `http://localhost:3000/booking` | Fill in details to confirm a booking |
| Admin Dashboard | `http://localhost:3000/admin` | Manage bookings and view revenue |

---

## 🔐 Admin Login

- **Password:** `admin123`

---

## ✨ Features

### 🗺️ Parking Map (`index.html`)
- 20 slots displayed in a 4×5 grid
- 🟢 **Green** = Free — click to go to booking page
- 🔴 **Red** = Occupied — cannot be clicked
- Live counter showing available/occupied slots
- Auto-refreshes every 10 seconds

### 📋 Booking Form (`booking.html`)
- Slot number pre-filled from URL parameters
- Fields: Name, Vehicle Number, Duration (1–24 hours)
- **Live fare preview** — ₹10 per hour, updates as you type
- Vehicle number auto-uppercased
- On success: redirects back to the map

### ⚙️ Admin Dashboard (`admin.html`)
- Password-protected (hardcoded: `admin123`)
- Revenue banner with total earnings, total bookings, free/occupied counts
- Table of all bookings with name, vehicle, slot, duration, fare, timestamp
- **"Free Slot"** button next to each active booking
- Refresh button to reload data

---

## 🗄️ Database Schema

### `slots` table
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| slot_number | INTEGER | 1–20, unique |
| status | TEXT | `free` or `occupied` |

### `bookings` table
| Column | Type | Description |
|--------|------|-------------|
| id | INTEGER | Primary key |
| slot_id | INTEGER | FK → slots.id |
| user_name | TEXT | Booker's name |
| vehicle_number | TEXT | Vehicle plate |
| duration_hours | INTEGER | Parking duration |
| fare | REAL | ₹10 × duration |
| booked_at | TEXT | Booking timestamp |

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/slots` | Get all 20 slots |
| GET | `/api/slots/:id` | Get a single slot |
| PATCH | `/api/slots/:id` | Update slot status |
| GET | `/api/bookings` | Get all bookings + total revenue |
| POST | `/api/bookings` | Create a new booking |
| DELETE | `/api/bookings/:id/free` | Free a slot (admin) |

---

## 🛠️ Tech Stack

- **Backend:** Node.js, Express.js
- **Database:** SQLite via `sql.js` (pure JavaScript, no native compilation needed)
- **Frontend:** HTML5, CSS3 (Dark theme, responsive), Vanilla JavaScript
- **Fonts:** Inter, Space Grotesk (Google Fonts)

---

## 📸 Design Highlights

- Dark theme with animated grid background
- Glassmorphism navigation bar
- Animated slot cards with glow effects (green/red)
- Toast notifications for all actions
- Mobile responsive (works on phones)
- Accessible keyboard navigation

---

*Built with ❤️ — Smart Parking System v1.0*
