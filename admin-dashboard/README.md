# Admin Dashboard Setup Guide

## Prerequisites

- Node.js 14+ and npm installed
- Backend API running on http://localhost:5000
- Modern web browser

## Installation

```bash
npm install
```

## Configuration

### Backend URL

Edit `src/services/api.js` and verify API_URL:

```javascript
const API_URL = "http://localhost:5000/api";
```

If backend is on different machine, update accordingly.

## Running the Dashboard

### Development Mode

```bash
npm start
```

Automatically opens at `http://localhost:3000`

### Production Build

```bash
npm run build
```

Creates optimized build in `build/` folder.

## Features

### Dashboard

- **Stats Cards**: Total visits, orders, sales, active employees
- **Charts**: Weekly visit trends, recent activities
- **Quick Access**: Links to all management sections

### User Management

- **Create Users**: Add new employees/admins
- **Role Assignment**: Set roles (Admin, Employee)
- **Area Assignment**: Assign coverage areas
- **Status Control**: Active/Inactive/Suspended
- **Delete Users**: Remove from system

### Configuration Panel

- **View All Configs**: System-wide settings
- **Edit Values**: Update configuration on-the-fly
- **Categories**: Organized by:
  - Location Tracking: GPS intervals, requirements
  - Visit Requirements: Selfie, location requirements
  - Form Settings: Custom form fields
  - App Behavior: Offline mode, live tracking
  - General: Other settings

### Visits Management

- **View Visits**: List all shop visits
- **Visit Details**: GPS, selfie, notes, products
- **Visit Status**: Track completion status
- **Filters**: By employee, shop, status

### Products Management

- **Product Catalog**: Add/edit/delete products
- **Pricing**: Set base and selling prices
- **Stock Tracking**: Monitor inventory
- **Categories**: Organize products

### Orders & Sales

- **Order List**: View all orders
- **Sales Reports**: Revenue analytics by date
- **Order Status**: Track draft to confirmed
- **Payment Status**: Monitor payment collection

### Form Builder (Future)

- **Custom Fields**: Define required/optional fields
- **Field Types**: Text, number, select, checkbox, etc.
- **Validation**: Set min/max, patterns
- **Forms Supported**: Visit, order entry, daily report

## Architecture

### Authentication

- JWT token stored in localStorage
- Auto-redirect to login if unauthorized (401)
- Token sent in Authorization header

### State Management

- **AuthContext**: User login/logout
- **API Service**: All backend calls
- Hooks for component state

### Styling

- **Tailwind CSS**: Utility-first CSS framework
- **Responsive**: Mobile, tablet, desktop
- **Dark/Light**: Theme ready (extendable)

### Components

**Navbar**

- User info
- Logout button

**Sidebar**

- Navigation menu
- All features accessible

**Dashboard**

- Stats cards with icons
- Charts for visualization
- Recent activities

**Forms**

- User creation form
- Config edit forms
- Product management forms

## API Integration

### Login

```javascript
POST / api / auth / login;
Body: {
  (email, password);
}
Response: {
  (token, user);
}
```

### Get Current User

```javascript
GET /api/auth/me
Headers: Authorization: Bearer {token}
```

### Get Users

```javascript
GET /api/users?page=1&limit=10
```

### Create User

```javascript
POST / api / users;
Body: {
  (firstName, lastName, email, phone, role);
}
```

### Update Config

```javascript
PUT / api / config / { key };
Body: {
  value;
}
```

### Get Config

```javascript
GET / api / config;
GET / api / config / { key };
GET / api / config / category / { category };
```

## Navigation Structure

```
Dashboard (/)
├── Users (/users)
├── Configuration (/config)
├── Products (/products)
├── Visits (/visits)
├── Orders (/orders)
└── Forms (/forms)
```

## Page Components

### LoginPage

- Email/password form
- Demo credentials pre-filled
- Error handling

### DashboardPage

- Stats summary
- Charts and graphs
- Recent activities

### UsersPage

- User list table
- Create user form
- Delete user action
- Role assignment

### ConfigPage

- All configs table
- Inline editing
- Value validation
- Save changes

## Key Hooks

### useContext(AuthContext)

```javascript
const { user, login, logout, isAuthenticated } = useContext(AuthContext);
```

## Styling with Tailwind

Examples:

```jsx
<div className="flex justify-between items-center p-6 bg-gray-50 rounded-lg shadow">
  <h1 className="text-2xl font-bold text-gray-900">Title</h1>
  <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
    Button
  </button>
</div>
```

Common classes:

- Spacing: `p-4`, `m-2`, `space-y-4`
- Colors: `bg-blue-600`, `text-gray-900`, `border-gray-200`
- Layout: `flex`, `grid`, `space-between`, `gap-4`
- Typography: `text-xl`, `font-bold`, `text-center`
- Responsive: `md:`, `lg:`, `xl:` prefixes

## Testing

### Login Test

1. Start backend: `cd ../backend && npm run dev`
2. Start admin: `npm start`
3. Navigate to http://localhost:3000
4. Use: superadmin@example.com / Admin@123

### Create User Test

1. Navigate to Users page
2. Click "Add User" button
3. Fill form with test data
4. Submit and verify in table

### Configure Settings Test

1. Navigate to Configuration page
2. Edit a config value
3. Click Save
4. Verify it updates backend

### View Visits Test (requires mobile data first)

1. Navigate to Visits page
2. Should show any visits created from mobile app
3. Click to view details with GPS, selfie

## Troubleshooting

**Cannot connect to backend**

- Verify backend running: `curl http://localhost:5000/health`
- Check API_URL in src/services/api.js
- Check CORS settings in backend/src/app.js

**Login fails**

- Check credentials: superadmin@example.com / Admin@123
- Run backend seed: `npm run seed` in backend folder
- Check network in browser DevTools

**Data not loading**

- Open browser console (F12) for errors
- Check backend logs for 500 errors
- Verify JWT token in localStorage

**Styling looks broken**

- Run: `npm install` to ensure tailwind is installed
- Restart dev server: `npm start`
- Clear browser cache: Ctrl+Shift+Delete

**Users can't log in after creation**

- Default password is: TempPassword@123
- User needs to change password after first login (future feature)

## Performance

- **Chart Rendering**: Consider limiting data points for large datasets
- **Table Pagination**: Implemented for users, orders lists
- **Lazy Loading**: Images lazy loaded where applicable
- **Code Splitting**: React.lazy for page components could be added

## Future Enhancements

1. **Live Tracking Map**: Integrate Leaflet/MapBox
2. **Export Reports**: CSV/PDF download
3. **Push Notifications**: For admin alerts
4. **Dark Mode**: Toggle theme
5. **Mobile Responsive**: Full mobile admin panel
6. **Advanced Filtering**: Multi-criteria search
7. **Batch Actions**: Select multiple items and act
8. **Two-Factor Auth**: Additional security
9. **Custom Reports**: User-defined queries
10. **Webhook Integrations**: External system sync

## Deployment

### Vercel (Recommended)

```bash
npm install -g vercel
vercel
```

### Netlify

```bash
npm run build
# Drag build/ folder to Netlify
```

### Docker

```dockerfile
FROM node:18
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

### Environment Variables

```
REACT_APP_API_URL=https://api.example.com
```

## Support

- Check browser console for errors: F12
- Review backend logs: `npm run dev` in backend
- Verify all services running via `npm start` in each folder
