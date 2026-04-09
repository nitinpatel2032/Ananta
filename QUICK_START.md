# Quick Start Guide

Get the entire system running in 15 minutes.

## Step 1: Backend Setup (5 min)

```bash
cd backend
npm install
cp .env.example .env

# Edit .env with your MongoDB credentials
# Then seed the database
npm run seed

# Start backend
npm run dev
```

✅ Backend running on `http://localhost:5000`

## Step 2: Admin Dashboard Setup (5 min)

```bash
cd ../admin-dashboard
npm install
npm start
```

✅ Admin dashboard on `http://localhost:3000`

Login with:

- Email: `superadmin@example.com`
- Password: `Admin@123`

## Step 3: Mobile App Setup (5 min)

```bash
cd ../mobile
npm install
npm start
```

**Options:**

- Press `i` for iOS simulator
- Press `a` for Android emulator
- Scan QR code with Expo Go app (phone)

⚠️ **Important**: Update backend IP in `src/services/api.js`

## Testing Flow

### 1. Admin Dashboard

1. Login to admin
2. Navigate to Users
3. View dashboard with stats
4. Check configuration settings

### 2. Mobile App

1. Login with same credentials
2. Dashboard shows user info
3. Try "Start Tracking" button
4. Create a visit with selfie

### 3. Backend Verification

1. Check MongoDB collections
2. View logs in terminal
3. Test location tracking

## Next Steps

1. **Read Full Documentation**: See README.md in each folder
2. **Customize Config**: Adjust settings in admin dashboard
3. **Add Products**: Create products in admin
4. **Create Shops**: Add shop locations for visits
5. **Deploy**: Follow deployment guide

## Architecture Overview

```
┌─────────────────────────────────────────┐
│    Admin Dashboard (React)              │
│    Port: 3000                           │
│    Login: superadmin@example.com        │
└────────────────┬────────────────────────┘
                 │
        ┌────────┴─────────────┐
        │                      │
┌───────▼────────┐    ┌────────▼──────────┐
│ Backend        │    │ Mobile App        │
│ Node.js        │◄──►│ React Native      │
│ Port: 5000     │    │ Expo              │
│                │    │ Login: Same creds │
└───────┬────────┘    └───────────────────┘
        │
        ▼
   MongoDB
   Collections:
   - Users
   - Roles
   - Config
   - Visits
   - Orders
   - Products
   - Locations
```

## Common Commands

### Backend

```bash
npm run dev        # Development with auto-reload
npm run seed       # Initialize database
npm start          # Production start
```

### Mobile

```bash
npm start          # Start Expo dev server
npm run android    # Build and run on Android
npm run ios        # Build and run on iOS
npm run web        # Run in web browser
```

### Admin Dashboard

```bash
npm start          # Development
npm run build      # Production build
```

## Environment Variables

Create `.env` files in each project:

**Backend** (backend/.env)

```
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/db
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
```

**Mobile** (mobile/src/services/api.js)

```javascript
const API_URL = "http://192.168.1.100:5000/api"; // Your IP
```

**Admin** (admin-dashboard/src/services/api.js)

```javascript
const API_URL = "http://localhost:5000/api"; // Localhost
```

## Troubleshooting

**Backend won't start?**

```bash
# Kill process on port 5000
# Windows:
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux:
lsof -ti:5000 | xargs kill -9
```

**Mobile can't connect to backend?**

- Update API_URL to your machine's IP
- Check: `ipconfig` (Windows) or `ifconfig` (Mac)
- Verify backend is running
- Same WiFi network?

**Admin dashboard blank?**

- Clear localStorage: DevTools → Application
- Restart: `npm start`
- Check backend is running

**MongoDB connection fails?**

- Verify MONGO_URI is correct
- Check IP whitelist in MongoDB Atlas
- Test connection: Use MongoDB Compass

## Default Demo Data

After `npm run seed`:

**Super Admin User**

- Email: superadmin@example.com
- Password: Admin@123
- Role: Super Admin (all permissions)

**Default Configs** (6 items)

- requireSelfie: false
- requireLocation: true
- gpsInterval: 120 (seconds)
- allowOfflineMode: true
- enableLiveTracking: false
- maxDistanceFromShop: 500 (meters)

**Default Roles** (3 items)

- Super Admin: Full access
- Admin: Manage products, users, forms
- Employee: Create visits, orders, track location

**Sample Data**

- 2 Shop locations with geospatial data
- 2 Products (Electronics category)
- Visit and Order form definitions

## Next: Full Documentation

Read complete guides:

- [Backend README](backend/README.md)
- [Mobile README](mobile/README.md)
- [Admin README](admin-dashboard/README.md)
- [Main README](README.md)

---

**Happy selling! 🚀**
