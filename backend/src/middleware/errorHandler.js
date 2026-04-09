// Error handling middleware
exports.errorHandler = (err, req, res, next) => {
    console.error(err);

    const status = err.status || 500;
    const message = err.message || 'Server Error';

    res.status(status).json({
        success: false,
        message,
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
};

// 404 handler
exports.notFound = (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Route not found',
    });
};
