// Generate unique order ID
exports.generateOrderId = () => {
    return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

// Calculate order totals
exports.calculateOrderTotals = (products) => {
    let subtotal = 0;
    const processedProducts = products.map((item) => {
        const total = item.quantity * item.unitPrice;
        subtotal += total;
        return {
            ...item,
            total,
        };
    });

    return {
        products: processedProducts,
        subtotal,
    };
};

// Format currency
exports.formatCurrency = (amount, currency = 'USD') => {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
    }).format(amount);
};
