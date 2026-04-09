# API Documentation

Complete REST API reference for the Field Sales Tracking system backend.

## Base URL

```
Development: http://localhost:5000/api
Production: https://api.example.com/api
```

## Authentication

All endpoints (except /auth/login) require JWT token in Authorization header:

```
Authorization: Bearer <token>
```

Get token from login endpoint. Token valid for 7 days.

## Response Format

All endpoints return JSON:

```json
{
  "success": true|false,
  "data": {...},
  "message": "optional error message"
}
```

## Status Codes

- 200 OK - Request successful
- 201 Created - Resource created
- 400 Bad Request - Invalid input
- 401 Unauthorized - Missing/invalid token
- 403 Forbidden - Insufficient permissions
- 404 Not Found - Resource not found
- 500 Server Error - Internal error

---

## Authentication Endpoints

### Login

```
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}

Response 200:
{
  "success": true,
  "data": {
    "token": "eyJhbGc...",
    "user": {
      "id": "user_id",
      "firstName": "John",
      "lastName": "Doe",
      "email": "user@example.com",
      "role": {
        "id": "role_id",
        "name": "employee"
      }
    }
  }
}
```

### Logout

```
POST /auth/logout
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "message": "Logged out successfully"
}
```

### Get Current User

```
GET /auth/me
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": {
    "id": "user_id",
    "firstName": "John",
    "lastName": "Doe",
    "email": "user@example.com",
    "phone": "+1234567890",
    "role": {
      "name": "employee"
    },
    "assignedAreas": ["Area1"],
    "status": "active",
    "currentLocation": {
      "latitude": 40.7128,
      "longitude": -74.0060,
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  }
}
```

---

## Configuration Endpoints

### Get All Configs

```
GET /config
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": [
    {
      "_id": "config_id",
      "key": "gpsInterval",
      "displayName": "GPS Interval",
      "value": 120,
      "type": "number",
      "category": "location_tracking"
    },
    ...
  ]
}
```

### Get Single Config

```
GET /config/:key
Authorization: Bearer <token>

Example: GET /config/gpsInterval

Response 200:
{
  "success": true,
  "data": {
    "key": "gpsInterval",
    "displayName": "GPS Interval (seconds)",
    "value": 120,
    "type": "number"
  }
}
```

### Get Configs by Category

```
GET /config/category/:category
Authorization: Bearer <token>

Categories:
- location_tracking
- visit_requirements
- form_settings
- app_behavior
- security
- notifications

Example: GET /config/category/location_tracking

Response 200:
{
  "success": true,
  "data": [
    { "key": "gpsInterval", "value": 120 },
    { "key": "requireLocation", "value": true },
    ...
  ]
}
```

### Update Config (Super Admin Only)

```
PUT /config/:key
Authorization: Bearer <token>
Content-Type: application/json

{
  "value": 180
}

Example: PUT /config/gpsInterval
Body: { "value": 180 }

Response 200:
{
  "success": true,
  "data": {
    "key": "gpsInterval",
    "value": 180,
    "updatedAt": "2024-01-15T10:35:00Z"
  }
}
```

### Create Config (Super Admin Only)

```
POST /config
Authorization: Bearer <token>
Content-Type: application/json

{
  "key": "newConfig",
  "displayName": "New Config",
  "value": "value",
  "type": "string|number|boolean|json",
  "category": "general",
  "editable": true,
  "defaultValue": "value"
}

Response 201:
{
  "success": true,
  "data": { ... }
}
```

---

## User Management (Admin Only)

### List Users

```
GET /users?page=1&limit=10
Authorization: Bearer <token>

Query Parameters:
- page: Page number (default: 1)
- limit: Items per page (default: 10)
- role: Filter by role
- status: Filter by status (active|inactive|suspended)

Response 200:
{
  "success": true,
  "data": {
    "users": [
      {
        "id": "user_id",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com",
        "phone": "+1234567890",
        "role": { "name": "employee" },
        "status": "active",
        "createdAt": "2024-01-10T00:00:00Z"
      },
      ...
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 25,
      "pages": 3
    }
  }
}
```

### Get Single User

```
GET /users/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": {
    "id": "user_id",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john@example.com",
    "phone": "+1234567890",
    "role": { "id": "role_id", "name": "employee" },
    "assignedAreas": ["Area1", "Area2"],
    "status": "active",
    "profileImage": { "url": "...", "publicId": "..." },
    "createdAt": "2024-01-10T00:00:00Z"
  }
}
```

### Create User

```
POST /users
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane@example.com",
  "phone": "+1234567890",
  "password": "InitialPass@123",
  "role": "role_id",
  "assignedAreas": ["Area1"],
  "status": "active"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "new_user_id",
    "firstName": "Jane",
    "lastName": "Smith",
    "email": "jane@example.com",
    ...
  }
}
```

### Update User

```
PUT /users/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "Jane",
  "lastName": "Smith",
  "phone": "+1987654321",
  "assignedAreas": ["Area1", "Area2"],
  "status": "active"
}

Response 200:
{
  "success": true,
  "data": { ... }
}
```

### Delete User

```
DELETE /users/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

## Visit Management

### Create Visit

```
POST /visits
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- shop: ObjectId (shop to visit)
- geoLocation: JSON string '{ "latitude": 40.7128, "longitude": -74.0060 }'
- selfie: File (optional, if required by config)
- notes: String (optional)
- products: JSON string '[{"product": "id", "quantity": 5, "unitPrice": 100}]'
- customFields: JSON string '{ "customField": "value" }'

Response 201:
{
  "success": true,
  "data": {
    "id": "visit_id",
    "employee": { "id": "emp_id", "firstName": "John" },
    "shop": { "id": "shop_id", "shopName": "Store 1" },
    "visitDate": "2024-01-15",
    "checkInTime": "2024-01-15T10:30:00Z",
    "geoLocation": { "type": "Point", "coordinates": [-74.0060, 40.7128] },
    "selfie": { "url": "https://...", "publicId": "..." },
    "notes": "Visit notes",
    "products": [
      { "product": "...", "quantity": 5, "unitPrice": 100 }
    ],
    "totalOrderAmount": 500,
    "visitStatus": "completed"
  }
}
```

### Get Visits

```
GET /visits?employee=&shop=&status=&startDate=&endDate=&page=1&limit=10
Authorization: Bearer <token>

Query Parameters:
- employee: Filter by employee ID
- shop: Filter by shop ID
- status: Filter by status (completed|incomplete|cancelled)
- startDate: Start date (YYYY-MM-DD)
- endDate: End date (YYYY-MM-DD)
- page: Page number
- limit: Items per page

Response 200:
{
  "success": true,
  "data": {
    "visits": [ ... ],
    "pagination": { ... }
  }
}
```

### Get Visit Details

```
GET /visits/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": { ... (full visit object) }
}
```

### Update Visit

```
PUT /visits/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "notes": "Updated notes",
  "visitStatus": "completed"
}

Response 200:
{
  "success": true,
  "data": { ... }
}
```

### Complete Visit

```
POST /visits/:id/complete
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "message": "Visit completed successfully"
}
```

---

## Location Tracking

### Update Location

```
POST /location/update
Authorization: Bearer <token>
Content-Type: application/json

{
  "latitude": 40.7128,
  "longitude": -74.0060,
  "accuracy": 10,
  "altitude": 100,
  "speed": 5,
  "heading": 90,
  "timestamp": 1642254600000,
  "source": "automatic|manual|visit_checkin"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "location_id",
    "employee": "emp_id",
    "latitude": 40.7128,
    "longitude": -74.0060,
    "date": "2024-01-15",
    "timestamp": "2024-01-15T10:30:00Z"
  }
}
```

### Batch Update Locations

```
POST /location/batch
Authorization: Bearer <token>
Content-Type: application/json

{
  "locations": [
    { "latitude": 40.7128, "longitude": -74.0060, "timestamp": 1642254600000 },
    { "latitude": 40.7129, "longitude": -74.0061, "timestamp": 1642254660000 },
    ...
  ]
}

Response 201:
{
  "success": true,
  "data": {
    "inserted": 3,
    "failed": 0
  }
}
```

### Get Location History

```
GET /location/history?employeeId=&startDate=2024-01-01&endDate=2024-01-31
Authorization: Bearer <token>

Query Parameters:
- employeeId: Employee ID (required for non-admin users)
- startDate: Start date (YYYY-MM-DD)
- endDate: End date (YYYY-MM-DD)

Response 200:
{
  "success": true,
  "data": [
    {
      "id": "location_id",
      "employee": "emp_id",
      "latitude": 40.7128,
      "longitude": -74.0060,
      "accuracy": 10,
      "timestamp": "2024-01-15T10:30:00Z"
    },
    ...
  ]
}
```

### Get Location Summary

```
GET /location/summary/:date
Authorization: Bearer <token>

Example: GET /location/summary/2024-01-15

Response 200:
{
  "success": true,
  "data": {
    "date": "2024-01-15",
    "totalLocations": 100,
    "employees": [
      {
        "employeeId": "emp_id",
        "firstName": "John",
        "totalUpdates": 50,
        "distanceTraveled": 15.5,
        "startPoint": { "latitude": 40.7128, "longitude": -74.0060 },
        "endPoint": { "latitude": 40.7200, "longitude": -74.0200 }
      },
      ...
    ]
  }
}
```

---

## Order Management

### Create Order

```
POST /orders
Authorization: Bearer <token>
Content-Type: application/json

{
  "shop": "shop_id",
  "products": [
    { "product": "product_id", "quantity": 5, "unitPrice": 100 },
    ...
  ],
  "discount": 50,
  "tax": 150,
  "notes": "Order notes"
}

Response 201:
{
  "success": true,
  "data": {
    "id": "order_id",
    "orderNumber": "ORD-20240115-001",
    "employee": "emp_id",
    "shop": "shop_id",
    "products": [ ... ],
    "subtotal": 500,
    "discount": 50,
    "tax": 150,
    "total": 600,
    "paymentStatus": "pending",
    "orderStatus": "draft",
    "createdAt": "2024-01-15T10:30:00Z"
  }
}
```

### Get Orders

```
GET /orders?employee=&shop=&status=&startDate=&endDate=&page=1&limit=10
Authorization: Bearer <token>

Query Parameters:
- employee: Filter by employee
- shop: Filter by shop
- status: Order status (draft|submitted|confirmed|cancelled)
- paymentStatus: Payment status (pending|paid|partial|failed)
- startDate: Start date
- endDate: End date
- page: Page number
- limit: Items per page

Response 200:
{
  "success": true,
  "data": {
    "orders": [ ... ],
    "pagination": { ... }
  }
}
```

### Get Order Details

```
GET /orders/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": { ... (full order object) }
}
```

### Update Order

```
PUT /orders/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "products": [ ... ],
  "discount": 75,
  "tax": 175,
  "paymentStatus": "paid",
  "notes": "Updated"
}

Response 200:
{
  "success": true,
  "data": { ... }
}
```

### Delete Order

```
DELETE /orders/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "message": "Order deleted successfully"
}
```

### Get Sales Report

```
GET /reports/sales?startDate=2024-01-01&endDate=2024-01-31&employee=
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": {
    "startDate": "2024-01-01",
    "endDate": "2024-01-31",
    "totalOrders": 50,
    "totalRevenue": 50000,
    "totalDiscount": 2500,
    "totalTax": 7500,
    "averageOrderValue": 1000,
    "byEmployee": [
      {
        "employeeId": "emp_id",
        "firstName": "John",
        "orders": 25,
        "revenue": 25000
      },
      ...
    ],
    "byShop": [
      {
        "shopId": "shop_id",
        "shopName": "Store 1",
        "orders": 15,
        "revenue": 15000
      },
      ...
    ]
  }
}
```

---

## Product Management

### Get Products

```
GET /products?category=&search=&page=1&limit=10
Authorization: Bearer <token>

Query Parameters:
- category: Filter by category
- search: Search product name or code
- page: Page number
- limit: Items per page
- status: Filter by status (active|inactive|discontinued)

Response 200:
{
  "success": true,
  "data": {
    "products": [
      {
        "id": "product_id",
        "productName": "Product Name",
        "productCode": "P001",
        "category": "Electronics",
        "basePrice": 100,
        "sellingPrice": 150,
        "quantity": 50,
        "unit": "piece",
        "tax": 15,
        "discount": 10,
        "status": "active"
      },
      ...
    ],
    "pagination": { ... }
  }
}
```

### Get Product Details

```
GET /products/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": { ... (full product object) }
}
```

### Create Product (Admin Only)

```
POST /products
Authorization: Bearer <token>
Content-Type: multipart/form-data

Form Data:
- productName: String
- productCode: String (unique)
- category: String
- basePrice: Number
- sellingPrice: Number
- unit: String
- quantity: Number
- tax: Number
- discount: Number
- status: String (active|inactive|discontinued)
- image: File (optional)
- description: String

Response 201:
{
  "success": true,
  "data": { ... }
}
```

### Update Product

```
PUT /products/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "sellingPrice": 200,
  "quantity": 75,
  "status": "active"
}

Response 200:
{
  "success": true,
  "data": { ... }
}
```

### Delete Product (Super Admin Only)

```
DELETE /products/:id
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "message": "Product deleted successfully"
}
```

---

## Forms API

### Get All Forms

```
GET /forms
Authorization: Bearer <token>

Response 200:
{
  "success": true,
  "data": [
    {
      "id": "form_id",
      "formName": "visit",
      "displayName": "Visit Form",
      "fields": [
        {
          "name": "notes",
          "displayName": "Notes",
          "type": "text",
          "required": false,
          "placeholder": "Visit notes..."
        },
        ...
      ],
      "version": 1
    },
    ...
  ]
}
```

### Get Form by Type

```
GET /forms/:type

Types: visit, order_entry, daily_report

Example: GET /forms/visit

Response 200:
{
  "success": true,
  "data": { ... (form object) }
}
```

### Create/Update Form

```
POST /forms
Authorization: Bearer <token>
Content-Type: application/json

{
  "formName": "visit",
  "displayName": "Visit Form",
  "description": "Form for recording visits",
  "fields": [
    {
      "name": "notes",
      "displayName": "Notes",
      "type": "text",
      "required": false,
      "placeholder": "Add notes...",
      "helpText": "Optional visit notes"
    },
    {
      "name": "qualityRating",
      "displayName": "Quality Rating",
      "type": "select",
      "required": true,
      "options": ["Poor", "Good", "Excellent"]
    }
  ]
}

Response 201:
{
  "success": true,
  "data": { ... }
}
```

---

## Error Handling

All errors follow this format:

```json
{
  "success": false,
  "message": "Error description",
  "error": {
    "code": "ERROR_CODE",
    "details": "Additional details"
  }
}
```

Common Errors:

- `INVALID_CREDENTIALS` - Wrong email/password
- `UNAUTHORIZED` - Missing/invalid token
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource doesn't exist
- `VALIDATION_ERROR` - Invalid input data
- `DUPLICATE_ENTRY` - Unique field already exists
- `INTERNAL_ERROR` - Server error

---

## Pagination

List endpoints support pagination:

```json
{
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "pages": 3
  }
}
```

Use `page` and `limit` query parameters to navigate.

---

## Rate Limiting

API rate limited to 100 requests per 15 minutes per IP.

Response when rate limited:

```
HTTP 429 Too Many Requests
```

---

**Complete API documentation ready for integration!**
