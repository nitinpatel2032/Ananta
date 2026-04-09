# Field Sales Tracking & Management System

A complete, production-ready system for managing field sales operations with mobile app, backend APIs, and admin dashboard.

## 📋 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│         Super Admin Dashboard (React Web)                    │
│   - Configuration Management                                │
│   - User Management                                          │
│   - Live Tracking Map                                        │
│   - Analytics & Reports                                      │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴───────────┐
        │                        │
┌───────▼──────────────┐    ┌───▼──────────────────┐
│  Backend (Node.js)   │    │  MongoDB Database    │
│  - Express Server    │◄──►│  - Collections       │
│  - REST APIs         │    │  - Indexes           │
│  - WebSocket (Live   │    │  - Geospatial       │
│    Tracking)         │    │                      │
│  - Real-time Events  │    │                      │
└───────┬──────────────┘    └─────────────────────┘
        │
        │
        ├──────────────────────┬─────────────────────┐
        │                      │                     │
┌───────▼──────────┐  ┌────────▼─────────┐  ┌──────▼──────────┐
│ Mobile App       │  │ External Services│  │ Storage         │
│ (React Native)   │  │ - Google Maps    │  │ - Cloudinary    │
│ - Login          │  │ - Resend Email   │  │ - Local Storage │
│ - Visit Form     │  │ - Socket.io      │  │                 │
│ - Location Track │  │                  │  │                 │
│ - Orders         │  │                  │  │                 │
│ - Offline Sync   │  │                  │  │                 │
└──────────────────┘  └──────────────────┘  └─────────────────┘
```

## 🚀 Quick Start

### Prerequisites

- Node.js 14+
- MongoDB Atlas account (or local MongoDB)
- Expo CLI installed
- npm or yarn

### Backend Setup

```bash
cd backend
npm install

# Create .env file with provided credentials
cp .env.example .env

# Seed initial data
npm run seed

# Start development server
npm run dev
```

Backend runs on `http://localhost:5000`

### Mobile App Setup

```bash
cd mobile
npm install

# Update API_URL in src/services/api.js to your backend IP
# For example: http://192.168.1.100:5000/api

# Start Expo
npm start

# For iOS
npm run ios

# For Android
npm run android

# For Web
npm run web
```

### Admin Dashboard Setup

```bash
cd admin-dashboard
npm install
npm start
```

Dashboard runs on `http://localhost:3000`

## 🏗️ Project Structure

### Backend (`backend/`)

```
backend/
├── src/
│   ├── config/
│   │   ├── database.js        # MongoDB connection
│   │   └── cloudinary.js      # Image upload service
│   ├── controllers/           # Business logic
│   ├── models/                # Mongoose schemas
│   ├── routes/                # API endpoints
│   ├── middleware/            # Auth, error handling
│   ├── services/              # External integrations
│   ├── utils/                 # Helper functions
│   ├── constants/             # App constants
│   ├── scripts/               # Database seeding
│   └── app.js                 # Express app setup
├── server.js                  # Server entry point
├── package.json
└── .env
```

### Mobile App (`mobile/`)

```
mobile/
├── src/
│   ├── screens/               # App screens
│   ├── components/            # Reusable components
│   ├── services/              # API, location, offline
│   ├── context/               # State management
│   ├── navigation/            # Navigation setup
│   ├── utils/                 # Helpers
│   └── App.js                 # Main app component
├── app.json                   # Expo config
├── package.json
└── index.js
```

### Admin Dashboard (`admin-dashboard/`)

```
admin-dashboard/
├── src/
│   ├── pages/                 # Page components
│   ├── components/            # Reusable components
│   ├── services/              # API calls
│   ├── context/               # Auth context
│   ├── App.jsx                # Main app
│   └── index.css              # Tailwind styles
├── public/
├── package.json
└── index.jsx
```

## 📱 Key Features

### Mobile App

- **Authentication**: JWT-based login
- **Location Tracking**: Background GPS tracking with configurable intervals
- **Visit Management**: Capture selfies, location, and notes
- **Order Creation**: Create orders with products and quantities
- **Offline Support**: Store data locally and sync when online
- **Real-time Updates**: Socket.io for live notifications
- **Configuration-Driven**: App behavior controlled by config from admin

### Backend API

- **RESTful APIs**: All features exposed via REST endpoints
- **Role-Based Access Control**: Super Admin, Admin, Employee roles
- **Configuration Management**: Dynamic config system
- **Real-time Tracking**: WebSocket support for live tracking
- **Audit Logs**: All important actions tracked
- **Image Upload**: Cloudinary integration for selfie uploads
- **Geospatial Queries**: MongoDB geospatial indexing for location-based queries

### Admin Dashboard

- **Super Admin Control**: Full system management
- **Configuration Panel**: Toggle features, set intervals
- **User Management**: Create, edit, delete users
- **Product Management**: Manage product catalog
- **Live Tracking**: Real-time employee location map
- **Visit Analytics**: View all visits with photos and GPS
- **Sales Reports**: Order summaries and revenue tracking
- **Form Builder**: Create custom form fields

## 🗄️ Database Schema

### Core Collections

**Users**

```javascript
{
  firstName, lastName, email, phone, password,
  role: ObjectId -> Role,
  assignedAreas: [String],
  status: 'active' | 'inactive' | 'suspended',
  currentLocation: { latitude, longitude, updatedAt }
}
```

**Roles**

```javascript
{
  name: 'super_admin' | 'admin' | 'employee',
  displayName, description,
  permissions: [
    'view_config', 'edit_config', 'manage_users',
    'manage_products', 'view_analytics', ...
  ]
}
```

**Config**

```javascript
{
  key: 'requireSelfie',
  displayName: 'Require Selfie',
  value: true,
  type: 'boolean' | 'number' | 'string' | 'json',
  category: 'location_tracking' | 'visit_requirements',
  editable: true
}
```

**Visits**

```javascript
{
  employee: ObjectId -> User,
  shop: ObjectId -> Shop,
  visitDate, checkInTime, checkOutTime,
  geoLocation: { type: 'Point', coordinates: [lon, lat] },
  selfie: { url, publicId },
  notes: String,
  products: [{ product: ObjectId, quantity, unitPrice }],
  totalOrderAmount: Number,
  visitStatus: 'completed' | 'incomplete' | 'cancelled'
}
```

**Locations**

```javascript
{
  employee: ObjectId -> User,
  latitude, longitude, accuracy, altitude, speed, heading,
  timestamp, date,
  source: 'automatic' | 'manual' | 'visit_checkin'
}
```

**Orders**

```javascript
{
  orderNumber: String (unique),
  employee: ObjectId -> User,
  shop: ObjectId -> Shop,
  products: [{ product: ObjectId, quantity, unitPrice, total }],
  subtotal, tax, discount, total,
  paymentStatus: 'pending' | 'paid' | 'partial' | 'failed',
  orderStatus: 'draft' | 'submitted' | 'confirmed' | 'cancelled'
}
```

**Products**

```javascript
{
  productName, productCode (unique),
  category, description,
  basePrice, sellingPrice, unit, quantity,
  tax, discount, status: 'active' | 'inactive'
}
```

## 📡 API Endpoints

### Auth

- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Get current user

### Config

- `GET /api/config` - Get all configs
- `GET /api/config/:key` - Get single config
- `PUT /api/config/:key` - Update config (Super Admin only)
- `POST /api/config` - Create config (Super Admin only)
- `GET /api/config/category/:category` - Get configs by category

### Users (Admin only)

- `GET /api/users` - List users
- `GET /api/users/:id` - Get user details
- `POST /api/users` - Create user
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Visits

- `POST /api/visits` - Create visit
- `GET /api/visits` - Get visits
- `GET /api/visits/:id` - Get visit details
- `PUT /api/visits/:id` - Update visit
- `POST /api/visits/:id/complete` - Complete visit

### Location

- `POST /api/location/update` - Update location
- `POST /api/location/batch` - Batch update locations
- `GET /api/location/history` - Get location history
- `GET /api/location/summary/:date` - Get daily summary

### Orders

- `POST /api/orders` - Create order
- `GET /api/orders` - Get orders
- `GET /api/orders/:id` - Get order details
- `PUT /api/orders/:id` - Update order
- `DELETE /api/orders/:id` - Delete order
- `GET /api/reports/sales` - Get sales report

### Products

- `GET /api/products` - List products
- `GET /api/products/:id` - Get product
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Super Admin)

### Forms

- `GET /api/forms` - Get all forms
- `GET /api/forms/:type` - Get form by type
- `POST /api/forms` - Create/update form
- `PUT /api/forms/:id` - Update form

## 🔐 Authentication & Authorization

Uses JWT tokens with role-based access control:

```javascript
// Login returns JWT token
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": { ... }
}

// Token includes user ID and role
{
  "id": "user_id",
  "role": "super_admin" | "admin" | "employee",
  "iat": 1234567890,
  "exp": 1234654290
}
```

## 🌍 Environment Variables

### Backend (.env)

```
PORT=5000
NODE_ENV=development

# Database
MONGO_URI=mongodb+srv://user:password@cluster.mongodb.net/db

# Auth
JWT_SECRET=your_secret_key
JWT_EXPIRE=7d

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret

# Email
RESEND_API_KEY=your_key
EMAIL_FROM=noreply@example.com

# Frontend URLs
MOBILE_APP_URL=http://localhost:19000
ADMIN_DASHBOARD_URL=http://localhost:3000
```

## 📍 Location Tracking

Mobile app uses Expo Location for background tracking:

```javascript
// GPS tracking interval (configurable)
GPS_INTERVAL = 120 seconds (from config)

// Accuracy: High (10-100m)
// Data stored in Location collection
// Synced to server in real-time (WebSocket)
```

## 💾 Offline Support

Mobile app stores data locally:

```javascript
AsyncStorage keys:
- token: JWT token
- offlineLocations: Unsync'd location data
- offlineVisits: Unsync'd visit data
- offlineOrders: Unsync'd order data

// Auto-sync when online
```

## 🎯 Configuration Examples

### Disable Selfie Requirement

```javascript
PUT /api/config/requireSelfie
{ "value": false }
```

### Change GPS Interval

```javascript
PUT /api/config/gpsInterval
{ "value": 300 } // 5 minutes
```

### Enable Offline Mode

```javascript
PUT /api/config/allowOfflineMode
{ "value": true }
```

## 📊 Real-time Tracking

Uses Socket.io for live employee tracking:

```javascript
// Client emits location update
socket.emit("employee-location-update", {
  employeeId,
  latitude,
  longitude,
  speed,
});

// Admin subscribed to live tracking
socket.on("live-tracking-update", (data) => {
  // Update map with new position
});
```

## 🧪 Testing Default Credentials

**Super Admin:**

- Email: `superadmin@example.com`
- Password: `Admin@123`

(Run `npm run seed` in backend to create)

## 🚀 Deployment

### Backend (Node.js)

```bash
# On your server
git clone <repo>
cd backend
npm install
npm run seed  # Initial data
npm start
```

Set environment variables on your hosting platform.

### Mobile App

```bash
# Build APK/IPA
expo build:android
expo build:ios

# Or use Expo Go for testing
```

### Admin Dashboard

```bash
npm run build
# Deploy build/ folder to static hosting (Netlify, Vercel, etc.)
```

## 📚 Key Technologies

- **Frontend**: React, React Native, Expo
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Real-time**: Socket.io
- **Storage**: Cloudinary
- **Maps**: Google Maps API, React Leaflet
- **State Management**: Zustand, Context API
- **Styling**: Tailwind CSS, React Native StyleSheet

## 🔧 Customization

### Add Custom Form Fields

1. Admin dashboard: Config → Forms
2. Define field names, types, validation
3. Mobile app auto-renders fields

### Add New Config Options

1. Create in admin dashboard
2. Reference in mobile app conditionally
3. Mobile fetches at startup

### Extend Location Services

- Modify `locationService.js`
- Change GPS interval
- Add geofencing logic

## 🐛 Troubleshooting

**Location not tracking?**

- Check permissions granted
- Verify GPS_INTERVAL in config
- Check AsyncStorage for offline data

**Orders not syncing?**

- Check internet connection
- Verify backend is running
- Check AsyncStorage for pending data

**Admin dashboard not loading?**

- Verify backend running on port 5000
- Check CORS settings
- Clear browser cache

## 📞 Support

For issues, check:

1. Server logs: `npm run dev`
2. Mobile console: Expo DevTools
3. Browser console: Admin Dashboard
4. Database: MongoDB Atlas UI

## 📄 License

ISC

---

**Built for scalability, configurability, and real-world field sales operations.**
