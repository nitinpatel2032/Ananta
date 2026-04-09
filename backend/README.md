# Backend Setup Guide

## Prerequisites

- Node.js 14+ installed
- MongoDB Atlas account or local MongoDB
- Cloudinary account for image uploads
- Resend account for email (optional)

## Installation

```bash
npm install
```

## Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret_key
CLOUDINARY_CLOUD_NAME=your_cloudinary_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

## Database Setup

### Seeding Initial Data

```bash
npm run seed
```

This will:

- Create default roles (Super Admin, Admin, Employee)
- Create default configurations
- Create super admin user
- Create sample shops and products
- Create visit and order forms

## Running the Server

### Development Mode

```bash
npm run dev
```

Uses nodemon for auto-reload. Server runs on `http://localhost:5000`

### Production Mode

```bash
npm start
```

## API Documentation

### Health Check

```
GET /health
Response: { success: true, message: "Server is running" }
```

### Authentication

#### Login

```
POST /api/auth/login
Body: { email, password }
Response: { token, user }
```

Stores JWT token in Authorization header: `Bearer <token>`

#### Get Current User

```
GET /api/auth/me
Headers: Authorization: Bearer <token>
Response: { user }
```

### Configuration API

Get all configs:

```
GET /api/config
```

Update config:

```
PUT /api/config/:key
Body: { value: any }
```

### User Management

Create user (Admin):

```
POST /api/users
Body: { firstName, lastName, email, phone, role, password }
```

List users:

```
GET /api/users?page=1&limit=10
```

### Visit Tracking

Create visit:

```
POST /api/visits
Body: {
  shop: ObjectId,
  geoLocation: { type: 'Point', coordinates: [lon, lat] },
  selfie: { url: string },
  notes: string
}
```

Get visits:

```
GET /api/visits?employee=id&status=completed
```

### Location Tracking

Update location:

```
POST /api/location/update
Body: {
  latitude, longitude, accuracy,
  altitude, speed, heading, date
}
```

Get history:

```
GET /api/location/history?employeeId=id&startDate=&endDate=
```

Batch update:

```
POST /api/location/batch
Body: { locations: [...] }
```

### Orders

Create order:

```
POST /api/orders
Body: {
  shop: ObjectId,
  products: [{product, quantity, unitPrice}],
  notes: string
}
```

Get orders:

```
GET /api/orders?employee=id&shop=id&status=draft
```

Sales report:

```
GET /api/reports/sales?startDate=&endDate=
```

### Products

List products:

```
GET /api/products?category=electronics&limit=20
```

Create product (Admin):

```
POST /api/products
Body: {
  productName, productCode, category,
  basePrice, sellingPrice, quantity
}
```

### Forms

Get form:

```
GET /api/forms/:type
Example: GET /api/forms/visit
```

Update form:

```
POST /api/forms
Body: {
  formName, fields: [{name, type, required, ...}]
}
```

## Database Collections

### Users

- Authentication and user management
- Geospatial index on currentLocation

### Roles

- Define permissions (view_config, edit_config, manage_users, etc.)

### Config

- Dynamic application configuration
- Indexed by category for fast queries

### Visits

- Shop visit records with GPS, selfies
- Geospatial index for location queries

### Locations

- GPS tracking history
- Compound index: employee + date

### Orders

- Sales orders with line items
- Auto-generated order numbers

### Products

- Product catalog
- Pricing, quantities, status

### Forms

- Dynamic form definitions
- Field validation rules

### AuditLogs

- Track all important actions
- Indexed by timestamp and resource

## Real-time Features (Socket.io)

### Events

**Client → Server:**

- `employee-location-update`: Send GPS update
- `visit-completed`: Notify visit complete
- `order-submitted`: Notify new order

**Server → Client:**

- `live-tracking-update`: Broadcast to admins
- `visit-completed-notification`: Notify completion
- `order-notification`: Notify new order

## Error Handling

All responses follow standard format:

```json
{
  "success": true/false,
  "data": {...},
  "message": "error message if failed"
}
```

HTTP Status Codes:

- 200: OK
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 500: Server Error

## Rate Limiting

API rate limited to 100 requests per 15 minutes per IP.

## Security

- JWT authentication
- Password hashing with bcrypt
- CORS middleware
- Helmet for security headers
- Input validation with express-validator
- Role-based access control (RBAC)

## Logging

Morgan logger configured for combined format logging.

## Development Tips

1. **Database Queries**: Check MongoDB Atlas for collections
2. **JWT Tokens**: Decode at jwt.io to inspect
3. **Image Uploads**: Test with /api/products POST
4. **Socket.io**: Test with Socket.io client library
5. **CORS**: Check origin in app.js if getting CORS errors

## Troubleshooting

**"Cannot connect to MongoDB"**

- Check MONGO_URI in .env
- Verify IP whitelist in MongoDB Atlas
- Check network connectivity

**"JWT is invalid"**

- Token may be expired (7 days default)
- Check JWT_SECRET matches
- Verify token format: `Bearer <token>`

**"CORS error"**

- Update allowed origins in app.js
- Check MOBILE_APP_URL and ADMIN_DASHBOARD_URL

**"Cloudinary upload fails"**

- Verify credentials in .env
- Check image file format
- Check account storage limits
