require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/database');
const { errorHandler, notFound } = require('./middleware/errorHandler');

// Connect to database
connectDB();

// Routes
const authRoutes = require('./routes/auth');
const configRoutes = require('./routes/config');
const userRoutes = require('./routes/users');
const visitRoutes = require('./routes/visits');
const locationRoutes = require('./routes/location');
const orderRoutes = require('./routes/orders');
const productRoutes = require('./routes/products');
const formRoutes = require('./routes/forms');
const roleRoutes = require('./routes/roles');
const shopRoutes = require('./routes/shops');
const analyticsRoutes = require('./routes/analytics');

const app = express();

// Security middleware
app.use(helmet());

// CORS
app.use(cors({
    origin: [process.env.MOBILE_APP_URL, process.env.ADMIN_DASHBOARD_URL, 'http://localhost:3000', 'http://localhost:19000'],
    credentials: true,
}));

// Body parser
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Logging
app.use(morgan('combined'));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
});
app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
    res.status(200).json({ success: true, message: 'Server is running' });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/config', configRoutes);
app.use('/api/users', userRoutes);
app.use('/api/visits', visitRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/products', productRoutes);
app.use('/api/forms', formRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/analytics', analyticsRoutes);

// 404 handler
app.use(notFound);

// Error handling middleware (must be last)
app.use(errorHandler);

module.exports = app;
