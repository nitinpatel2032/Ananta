# Configuration Reference

Complete guide to all configurable settings in the Field Sales system.

## Configuration System Overview

All application settings are stored in MongoDB's `config` collection and managed through the admin dashboard. This allows Super Admins to modify app behavior without rebuilding or redeploying.

### Config Structure

```javascript
{
  key: "configName",           // Unique identifier
  displayName: "Config Label", // UI label
  value: "current_value",      // Current setting value
  type: "boolean|number|string|json|array",
  category: "category_name",   // Grouping
  editable: true,              // Can be changed
  defaultValue: "default"      // Fallback value
}
```

## Location Tracking Settings

### `gpsInterval`

- **Display Name**: GPS Update Interval (seconds)
- **Type**: Number
- **Current Value**: 120
- **Range**: 30-3600
- **Description**: How often mobile app updates GPS location
- **Impact**:
  - Lower = More battery drain, more data usage
  - Higher = Less responsive tracking
- **Recommendation**: 120 seconds for normal use

### `requireLocation`

- **Display Name**: Require GPS for Visits
- **Type**: Boolean
- **Current Value**: true
- **Options**: true | false
- **Description**: Must employees capture GPS with visit?
- **Impact**: Visit form will require location capture if true

### `maxDistanceFromShop`

- **Display Name**: Max Distance from Shop (meters)
- **Type**: Number
- **Current Value**: 500
- **Range**: 10-10000
- **Description**: How far can employee be from assigned shop to check in?
- **Impact**: Geofencing validation, prevents fake visits

### `enableLiveTracking`

- **Display Name**: Enable Live Tracking
- **Type**: Boolean
- **Current Value**: false
- **Description**: Show real-time employee location on admin map?
- **Impact**: Uses Socket.io, higher server load

## Visit Requirements

### `requireSelfie`

- **Display Name**: Require Selfie with Visits
- **Type**: Boolean
- **Current Value**: false
- **Description**: Must employees take selfie at each visit?
- **Impact**: Visit form displays camera capture field

### `requireCheckIn`

- **Display Name**: Require Check-in Time
- **Type**: Boolean
- **Current Value**: true
- **Description**: Record time employee arrived at shop?
- **Impact**: Tracks visit punctuality

### `requireCheckOut`

- **Display Name**: Require Check-out Time
- **Type**: Boolean
- **Current Value**: true
- **Description**: Record time employee left shop?
- **Impact**: Calculates duration at shop

## Form Settings

### `visitFormFields`

- **Display Name**: Visit Form Custom Fields
- **Type**: JSON
- **Format**:

```json
{
  "fields": [
    {
      "name": "fieldName",
      "displayName": "Field Label",
      "type": "text|number|select|checkbox",
      "required": true,
      "placeholder": "Help text",
      "options": ["option1", "option2"]
    }
  ]
}
```

- **Example**: Add "Quality Rating" field

```json
{
  "fields": [
    {
      "name": "qualityRating",
      "displayName": "Quality Rating",
      "type": "select",
      "required": true,
      "options": ["Poor", "Good", "Excellent"]
    }
  ]
}
```

### `orderFormFields`

- **Display Name**: Order Form Custom Fields
- **Type**: JSON
- **Similar structure to visitFormFields**

## App Behavior

### `allowOfflineMode`

- **Display Name**: Allow Offline Mode
- **Type**: Boolean
- **Current Value**: true
- **Description**: Can employees work without internet?
- **Impact**: AsyncStorage queue enabled/disabled

### `autoSyncInterval`

- **Display Name**: Auto Sync Interval (seconds)
- **Type**: Number
- **Current Value**: 300
- **Range**: 60-3600
- **Description**: How often does offline data sync to server?
- **Impact**: Data freshness vs. network requests

### `minDistanceBetweenTracking`

- **Display Name**: Min Distance Between Updates (meters)
- **Type**: Number
- **Current Value**: 0
- **Description**: How far must employee move before location update?
- **Impact**: 0 = time-based, >0 = distance-based + time-based

## Security Settings

### `passwordExpiryDays`

- **Display Name**: Password Expiry (days)
- **Type**: Number
- **Current Value**: 90
- **Range**: 0 (disabled), 1-365
- **Description**: Days before password reset required?
- **Impact**: Forces password change policy

### `maxLoginAttempts`

- **Display Name**: Max Login Attempts
- **Type**: Number
- **Current Value**: 5
- **Description**: Failed attempts before account locked?
- **Impact**: Prevents brute force attacks

### `sessionTimeout`

- **Display Name**: Session Timeout (minutes)
- **Type**: Number
- **Current Value**: 480
- **Range**: 15-1440
- **Description**: Minutes before automatic logout?
- **Impact**: Security vs. user convenience

## Server Configuration

### `apiRateLimit`

- **Display Name**: API Rate Limit (requests/15min)
- **Type**: Number
- **Current Value**: 100
- **Description**: Requests per IP per 15 minutes
- **Impact**: Prevents API abuse

### `maxUploadSize`

- **Display Name**: Max File Upload Size (MB)
- **Type**: Number
- **Current Value**: 10
- **Description**: Maximum selfie/image file size
- **Impact**: Storage and bandwidth costs

## Notification Settings

### `emailNotifications`

- **Display Name**: Send Email Notifications
- **Type**: Boolean
- **Current Value**: false
- **Description**: Send order/visit alerts via email?
- **Impact**: Requires Resend API configuration

### `pushNotifications`

- **Display Name**: Enable Push Notifications
- **Type**: Boolean
- **Current Value**: false
- **Description**: Send mobile push notifications?
- **Impact**: Requires Firebase Cloud Messaging

## How Mobile App Uses Config

Mobile app fetches config on startup and stores in useConfigStore:

```javascript
// In mobile app
import { useConfigStore } from "@/services/storeService";

const { configs } = useConfigStore();

// Usage examples:
if (configs.requireSelfie) {
  // Show camera capture
}

const gpsInterval = configs.gpsInterval || 120;
// Start location tracking with interval
```

## How to Change Settings via Admin Dashboard

1. Go to Admin Dashboard → Configuration
2. Find setting by name or category
3. Edit the `value` field
4. Click "Save"
5. Changes apply to new app sessions (immediate for web)

## API: Programmatic Configuration

### Get All Configs

```bash
curl https://api.example.com/api/config \
  -H "Authorization: Bearer <token>"
```

### Get Config by Key

```bash
curl https://api.example.com/api/config/requireSelfie \
  -H "Authorization: Bearer <token>"
```

### Get Configs by Category

```bash
curl https://api.example.com/api/config/category/location_tracking \
  -H "Authorization: Bearer <token>"
```

### Update Config (Super Admin Only)

```bash
curl -X PUT https://api.example.com/api/config/gpsInterval \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{ "value": 180 }'
```

## Configuration Best Practices

### 1. GPS Interval Tuning

```
High Battery Devices (tablets):  60-120 seconds
Normal Phones:                   120-180 seconds
Low Battery Mode:                300-600 seconds
```

### 2. Selfie Policy

```javascript
// For high-value visits:
requireSelfie = true;
maxDistanceFromShop = 100; // strict
requireCheckIn = true;
requireCheckOut = true;

// For routine visits:
requireSelfie = false;
maxDistanceFromShop = 500; // relaxed
```

### 3. Offline Mode

```
// For rural areas with poor connectivity:
allowOfflineMode = true
autoSyncInterval = 300 // 5 min checks

// For urban areas with good coverage:
allowOfflineMode = false // realtime only
```

### 4. Performance Tuning

```javascript
// High volume users (100+):
gpsInterval = 180; // reduce server load
apiRateLimit = 200;
minDistanceBetweenTracking = 100;

// Low volume (1-10 users):
gpsInterval = 60; // fine-grained tracking
apiRateLimit = 50;
minDistanceBetweenTracking = 0;
```

## Real-World Configuration Scenarios

### Scenario 1: Retail Store Visits (Frequent, Multiple Locations)

```json
{
  "gpsInterval": 120,
  "requireSelfie": true,
  "requireLocation": true,
  "maxDistanceFromShop": 100,
  "allowOfflineMode": true,
  "autoSyncInterval": 300,
  "minDistanceBetweenTracking": 50
}
```

### Scenario 2: Courier/Delivery Service

```json
{
  "gpsInterval": 60,
  "requireSelfie": false,
  "requireLocation": true,
  "maxDistanceFromShop": 5000,
  "allowOfflineMode": false,
  "enableLiveTracking": true,
  "minDistanceBetweenTracking": 0
}
```

### Scenario 3: Field Service (HVAC, Plumbing)

```json
{
  "gpsInterval": 300,
  "requireSelfie": false,
  "requireLocation": true,
  "maxDistanceFromShop": 50000,
  "allowOfflineMode": true,
  "autoSyncInterval": 600,
  "visitFormFields": {
    "fields": [
      {
        "name": "workCompleted",
        "displayName": "Work Completed",
        "type": "checkbox",
        "required": true
      }
    ]
  }
}
```

## Monitoring Configuration Usage

View which configs are actively used:

```javascript
// Backend: src/utils/configAnalytics.js
const getConfigUsage = async (configKey) => {
  const auditLogs = await AuditLog.find({
    action: "CONFIG_UPDATED",
    "changes.before.key": configKey,
  }).sort({ timestamp: -1 });
  return auditLogs;
};
```

## Configuration Versioning

Every config change creates an audit log:

```javascript
{
  action: 'UPDATE_CONFIG',
  performedBy: <userId>,
  resourceType: 'Config',
  resourceId: 'gpsInterval',
  changes: {
    before: { value: 120 },
    after: { value: 180 }
  },
  timestamp: '2024-01-15T10:30:00Z'
}
```

## Default Configuration Values

When system initializes, these defaults are used:

| Key                        | Default | Type    | Category           |
| -------------------------- | ------- | ------- | ------------------ |
| gpsInterval                | 120     | Number  | location_tracking  |
| requireLocation            | true    | Boolean | location_tracking  |
| maxDistanceFromShop        | 500     | Number  | location_tracking  |
| enableLiveTracking         | false   | Boolean | location_tracking  |
| requireSelfie              | false   | Boolean | visit_requirements |
| requireCheckIn             | true    | Boolean | visit_requirements |
| requireCheckOut            | true    | Boolean | visit_requirements |
| allowOfflineMode           | true    | Boolean | app_behavior       |
| autoSyncInterval           | 300     | Number  | app_behavior       |
| minDistanceBetweenTracking | 0       | Number  | app_behavior       |
| passwordExpiryDays         | 90      | Number  | security           |
| maxLoginAttempts           | 5       | Number  | security           |
| sessionTimeout             | 480     | Number  | security           |
| apiRateLimit               | 100     | Number  | server             |
| maxUploadSize              | 10      | Number  | server             |
| emailNotifications         | false   | Boolean | notifications      |
| pushNotifications          | false   | Boolean | notifications      |

## Resetting Configuration

To reset all configs to defaults:

```bash
# Backend: Run this script
npm run reset-config

# Or manually in MongoDB:
db.configs.deleteMany({})
npm run seed
```

## Future Configuration Options

Planned configurations for future versions:

- [ ] `enableBiometricAuth` - Fingerprint/Face login
- [ ] `enableOCR` - Auto-read visit form from image
- [ ] `enableAI` - Machine learning insights
- [ ] `multiLanguageSupport` - App language selection
- [ ] `darkModeDefault` - Default UI theme
- [ ] `customBranding` - Logo, colors per tenant
- [ ] `two_factor_auth` - 2FA enforcement
- [ ] `data_retention_days` - Auto-delete old data

---

**Master your configuration and optimize your field operations!**
