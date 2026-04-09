# Mobile App Setup Guide

## Prerequisites

- Node.js 14+ and npm installed
- Expo CLI: `npm install -g expo-cli`
- Physical device with Expo Go app OR Android/iOS simulator
- Internet connection with local backend accessible

## Installation

```bash
npm install
```

## Configuration

### Backend URL

Edit `src/services/api.js` and update API_URL:

```javascript
const API_URL = "http://YOUR_IP:5000/api";
```

Replace `YOUR_IP` with your development machine's IP address.

To find your IP:

- **Windows**: `ipconfig` (look for "IPv4 Address")
- **Mac/Linux**: `ifconfig` or `ip addr`

Make sure:

1. Mobile device is on same WiFi network
2. Firewall allows port 5000
3. Backend server is running

## Running the App

### With Expo Go (Easiest)

```bash
npm start
```

Then:

- Scan QR code with Expo Go app (iOS: Camera app, Android: Expo app)
- Or press `i` for iOS simulator
- Or press `a` for Android emulator

### Build Native Apps

**Android APK:**

```bash
eas build --platform android --profile preview
```

**iOS IPA:**

```bash
eas build --platform ios --profile preview
```

## Features

### Login Screen

- Default credentials: superadmin@example.com / Admin@123
- Stores JWT token in AsyncStorage
- Auto-login if token exists

### Dashboard

- **Start Tracking**: Enables background GPS
- **Navigation**: Access Visits, Orders, Products, Profile
- **User Info**: Display current user details

### Visit Management

- **Take Selfie**: Uses expo-camera for selfies
- **GPS Location**: Captures current GPS coordinates
- **Notes**: Add visit notes (optional)
- **Validation**: Based on config settings

### Orders Screen

- **List Orders**: Shows all created orders
- **Create Order**: Button to add new order
- **Order Details**: Tap to view full details
- **Status Badge**: Shows draft, submitted, confirmed, cancelled

### Products Screen

- **Browse**: Swipeable product list
- **Price Display**: Shows selling price and margin
- **Stock Info**: Current inventory levels
- **Category Filter**: Filter by product category (extendable)

### Location Tracking

- **Background Tracking**: Runs even when app closed
- **Configurable Interval**: Default 120 seconds (from config)
- **Auto Sync**: Uploads to server when online
- **Offline Queue**: Stores locally if no internet

### Offline Support

- **Local Storage**: AsyncStorage for unsynced data
- **Auto Sync**: Syncs when internet restored
- **Queue Management**: Tracks synced vs. unsynced items

## Project Structure

```
mobile/
├── src/
│   ├── screens/              # App screens
│   │   ├── LoginScreen.js
│   │   ├── DashboardScreen.js
│   │   ├── VisitFormScreen.js
│   │   ├── OrdersScreen.js
│   │   └── ProductsScreen.js
│   │
│   ├── services/             # API & Location services
│   │   ├── api.js            # Axios API client
│   │   ├── locationService.js # GPS & background tracking
│   │   ├── offlineService.js # Offline data management
│   │   └── storeService.js   # Auth & config stores
│   │
│   ├── components/           # Reusable components
│   │   └── (future custom components)
│   │
│   ├── context/              # State management
│   │   └── (future context providers)
│   │
│   ├── utils/                # Helper functions
│   │   └── (future utilities)
│   │
│   └── App.js                # Main app with navigation
│
├── assets/                   # Images, icons
├── app.json                  # Expo configuration
├── app.config.js             # Runtime configuration
├── package.json
└── index.js                  # Entry point
```

## Key Services

### api.js

- Axios client with base configuration
- Automatic JWT token injection
- Error handling and 401 redirect
- All API methods (auth, visits, orders, etc.)

### locationService.js

- `startLocationTracking()`: Enable background GPS
- `stopLocationTracking()`: Disable GPS
- `getCurrentLocation()`: Get current position
- Background task handler
- Automatic server upload
- Local storage fallback

### offlineService.js

- `storeOfflineData()`: Save data locally
- `getOfflineData()`: Retrieve local data
- `syncOfflineData()`: Upload to server
- `clearSyncedData()`: Remove synced items

### storeService.js

- `useAuthStore()`: Auth state management
- `useConfigStore()`: App config state
- Auto-bootstrap on app start

## Navigation

Uses React Navigation with bottom tab navigator:

- **Home**: Dashboard and visits
- **Orders**: Order management
- **Products**: Product catalog

Stack navigators within tabs for nested screens.

## Permissions Required

Automatically requested:

- **Camera**: For selfies (expo-camera)
- **Location**: For GPS tracking (expo-location)
- **Photo Library**: For image upload (expo-image-picker)

iOS: Configure in app.json
Android: Declared in AndroidManifest (Expo handles)

## Testing Checklist

- [ ] Login with demo credentials
- [ ] View dashboard
- [ ] Start location tracking (check bg task)
- [ ] Create visit with selfie & location
- [ ] Create order with products
- [ ] Go offline, create data, come online to sync
- [ ] Logout and login again

## Troubleshooting

**QR Code not working?**

- Make sure WiFi is on
- Restart Expo: Press `r` in terminal
- Regenerate QR: `npm start`

**Backend connection fails?**

- Check API_URL is correct
- Verify firewall allows port 5000
- Test: `curl http://YOUR_IP:5000/health` from phone browser
- Restart backend server

**Location permission denied?**

- iOS: Settings → App → Location → Allow
- Android: Settings → Permissions → Location
- Restart app after granting

**Offline sync not working?**

- Check network connection
- Review AsyncStorage: Use React Native Debugger
- Check backend is running
- Verify token is still valid

**Camera not working?**

- iOS: Grant camera permission
- Android: Grant camera permission
- Check device has camera
- Restart app

## Performance Tips

1. **Reduce GPS Interval**: If battery drains fast, increase interval
2. **Image Quality**: Lower quality selfies to reduce upload time
3. **Batch Location Updates**: Use batch endpoint for efficiency
4. **Cache Products**: Store in AsyncStorage after first load

## Building for Production

```bash
# Create Expo app.json build profile
# Then use EAS:

eas build --platform android
eas build --platform ios

# Or use traditional build:
expo build:android
expo build:ios
```

## Deployment

1. Build APK/IPA using EAS
2. Upload to Google Play Store (Android)
3. Upload to Apple App Store (iOS)
4. Update API_URL to production backend
5. Rebuild and deploy

## Environment Variables

Create `.env` file (optional, for development):

```
EXPO_PUBLIC_API_URL=http://192.168.1.100:5000/api
```

Access in code:

```javascript
const apiUrl = process.env.EXPO_PUBLIC_API_URL;
```

## Documentation

- Expo Docs: https://docs.expo.dev
- React Navigation: https://reactnavigation.org
- Axios: https://axios-http.com
