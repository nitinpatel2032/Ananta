# Deployment Guide

Deploy the Field Sales Tracking system to production.

## Architecture for Deployment

```
┌─────────────────────────────────────────────────────┐
│            Domain: example.com                       │
├──────────────────┬──────────────────┬───────────────┤
│ Static Hosting   │  Node.js Server  │  MongoDB      │
│ admin.example.com│  api.example.com │  (Managed)    │
│ (Netlify/Vercel)│  (Heroku/Railway)│  (Atlas)      │
│ - React app      │ - Express        │               │
│ - Static files   │ - REST API       │               │
│                  │ - Socket.io      │               │
└──────────────────┴──────────────────┴───────────────┘
         ↑                  ↑
         │                  │
    Browsers          Mobile Apps
```

## Prerequisites

- Git repository initialized
- GitHub/GitLab account
- Production domain name
- Hosting accounts:
  - **Frontend**: Vercel, Netlify, or Render
  - **Backend**: Heroku, Railway, Render, or DigitalOcean
  - **Database**: MongoDB Atlas (managed)

## Phase 1: Database Setup

### MongoDB Atlas Setup

1. Go to [mongodb.com/cloud/atlas](https://mongodb.com/cloud/atlas)
2. Create free cluster
3. Add database user (username/password)
4. Whitelist IP: Add 0.0.0.0/0 for production-ready (or specific IPs)
5. Copy connection string:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/fieldtracker
   ```

## Phase 2: Backend Deployment

### Option A: Heroku (Easiest)

1. Create Heroku account
2. Create new app: `heroku create field-sales-api`
3. Add environment variables:
   ```bash
   heroku config:set PORT=5000
   heroku config:set NODE_ENV=production
   heroku config:set MONGO_URI=mongodb+srv://...
   heroku config:set JWT_SECRET=<generate-random-string>
   heroku config:set CLOUDINARY_CLOUD_NAME=<your-value>
   heroku config:set CLOUDINARY_API_KEY=<your-value>
   heroku config:set CLOUDINARY_API_SECRET=<your-value>
   ```
4. Deploy:
   ```bash
   git push heroku main
   ```

Backend running at: `https://field-sales-api.herokuapp.com`

### Option B: Railway

1. Create Railway account
2. Connect GitHub repo
3. Create Node service
4. Add environment variables (same as Heroku)
5. Deploy: Auto-deploys on push

### Option C: DigitalOcean Droplet

1. Create Ubuntu 20.04 droplet
2. SSH into server
3. Install Node.js, npm, PM2:
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   npm install -g pm2
   ```
4. Clone repo and setup:
   ```bash
   git clone <repo>
   cd backend
   npm install --production
   ```
5. Create `.env` with production values
6. Start with PM2:
   ```bash
   pm2 start server.js --name "field-sales-api"
   pm2 startup
   pm2 save
   ```
7. Setup Nginx reverse proxy (optional)

Backend API: `https://api.example.com/api`

## Phase 3: Frontend Deployment

### Option A: Vercel (Recommended)

1. Create Vercel account
2. Import project from GitHub
3. Select `admin-dashboard` folder
4. Environment variables:
   ```
   REACT_APP_API_URL=https://api.example.com/api
   ```
5. Deploy (auto-deploys on push)

Dashboard: `https://admin.example.com`

### Option B: Netlify

1. Connect GitHub repo
2. Build settings:
   ```
   Base directory: admin-dashboard
   Build command: npm run build
   Publish directory: build
   ```
3. Environment variables (same as Vercel)
4. Deploy

### Option C: GitHub Pages

1. Add to package.json:
   ```json
   "homepage": "https://username.github.io/field-sales"
   ```
2. Build:
   ```bash
   npm run build
   npm install -g gh-pages
   npm run deploy
   ```

## Phase 4: Mobile Deployment

### Build for App Stores

#### Android (Google Play Store)

```bash
# Build signed APK
eas build --platform android --type app-signing

# Upload to Google Play Console
# - Create developer account ($25 one-time)
# - Create app
# - Upload APK
# - Set pricing/description
# - Submit for review
```

#### iOS (Apple App Store)

```bash
# Build for iOS
eas build --platform ios --type app-signing

# Requirements:
# - Apple Developer account ($99/year)
# - Extract provisioning profile
# - Extract certificate

# Upload via TestFlight or App Store Connect
# - Create app in App Store Connect
# - Upload build
# - Add screenshots, description
# - Submit for review
```

### Update API URL in Mobile App

Edit `mobile/src/services/api.js`:

```javascript
const API_URL = "https://api.example.com/api";
```

Then rebuild app:

```bash
eas build --platform android
eas build --platform ios
```

## Phase 5: Domain Configuration

### DNS Setup

Add records to your domain registrar:

```
admin          CNAME  vercel.example.com
api            CNAME  heroku.example.com
```

Or use your hosting provider's domain settings.

### SSL/TLS Certificates

Most platforms provide free SSL automatically:

- Vercel: ✅ Auto HTTPS
- Heroku: ✅ Auto HTTPS
- Railway: ✅ Auto HTTPS
- DigitalOcean: Use Let's Encrypt

## Phase 6: Post-Deployment

### Testing in Production

1. **API Health Check**

   ```bash
   curl https://api.example.com/health
   ```

2. **Admin Dashboard**
   - Login with superadmin credentials
   - Create test user
   - View dashboard

3. **Mobile App**
   - Login with test user
   - Create visit
   - Check location tracking
   - Verify sync

### Database Seeding

Run seed script on production:

```bash
# SSH to backend server
cd backend
npm run seed
```

Or run manually via admin dashboard.

### Monitoring

Set up monitoring for:

- **Backend**: Heroku Logs, Datadog, or New Relic
- **Frontend**: Vercel Analytics, LogRocket
- **Database**: MongoDB Atlas Monitoring
- **Errors**: Sentry.io integration

Add Sentry to backend:

```javascript
const Sentry = require("@sentry/node");
Sentry.init({ dsn: "your-sentry-dsn" });
app.use(Sentry.Handlers.errorHandler());
```

## Production Environment Variables

### Backend (.env)

```
NODE_ENV=production
PORT=5000
MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/fieldtracker
JWT_SECRET=<long-random-string>
JWT_EXPIRE=30d
CLOUDINARY_CLOUD_NAME=<value>
CLOUDINARY_API_KEY=<value>
CLOUDINARY_API_SECRET=<value>
RESEND_API_KEY=<value>
GOOGLE_MAPS_API_KEY=<value>
MOBILE_APP_URL=https://example.com/app
ADMIN_DASHBOARD_URL=https://admin.example.com
```

### Admin Dashboard

```
REACT_APP_API_URL=https://api.example.com/api
```

### Mobile App (in app.json)

```json
{
  "extra": {
    "apiUrl": "https://api.example.com/api",
    "environment": "production"
  }
}
```

## Performance Optimization

### Backend

```javascript
// Enable compression
const compression = require("compression");
app.use(compression());

// Add caching headers
app.use((req, res, next) => {
  res.set("Cache-Control", "public, max-age=3600");
  next();
});

// Connection pooling
mongoose.set("maxPoolSize", 10);
```

### Frontend

- Enable code splitting
- Lazy load routes
- Minify assets
- CDN for static files

### Database

- Create indexes on frequently queried fields
- Archive old location data
- Set TTL on temporary data
- Use aggregation pipelines for reports

## Security Checklist

- [ ] JWT_SECRET is strong (min 32 chars)
- [ ] Database credentials rotated
- [ ] API rate limiting enabled
- [ ] CORS restricted to known domains
- [ ] HTTPS enforced
- [ ] Environment variables secured
- [ ] Cloudinary credentials secure
- [ ] API keys not in code
- [ ] Database backups enabled
- [ ] Error logging configured
- [ ] Two-factor auth available (future)
- [ ] Input validation on all endpoints

## Backup Strategy

### Database Backups

```bash
# MongoDB Atlas: Automated backups every 24 hours
# Or manual backup:
mongodump --uri mongodb+srv://...
```

### Code Backups

- GitHub as primary
- Optional: Mirror to GitLab

## Scaling for Growth

As usage grows:

1. **Database**: MongoDB Atlas auto-scaling
2. **API**: Heroku Dynos scaling / Railway resource upgrades
3. **Static Files**: CDN (Cloudflare, CloudFront)
4. **Caching**: Redis for frequently accessed data
5. **Images**: Cloudinary transforms for optimization

## Maintenance

### Regular Tasks

- [ ] Check error logs weekly
- [ ] Monitor database performance monthly
- [ ] Update dependencies monthly
- [ ] Review backups monthly
- [ ] Security patches ASAP
- [ ] Customer feedback integration

### Uptime Monitoring

Use: UptimeRobot, Statuspage.io, or Pingdom

## Troubleshooting Production Issues

**API returning 500 errors**

- Check server logs: Heroku → Logs
- Verify environment variables
- Check database connection

**Slow performance**

- Review database indexes
- Add caching headers
- Check API response times
- Monitor Cloudinary limits

**Mobile app not syncing**

- Verify API_URL is correct
- Check network connectivity
- Review error logs
- Test API endpoints manually

**Admin dashboard stuck on loading**

- Clear browser cache
- Check API connectivity
- Verify JWT token validity
- Check console for errors

## Support & Maintenance

Create a status page: [statuspage.io](https://statuspage.io)

Set up alerts for:

- High error rates
- Database connection issues
- API response time degradation
- Deployment failures

---

**Your system is now live in production! 🚀**
