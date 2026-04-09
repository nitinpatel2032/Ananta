const Location = require('../models/Location');

// @desc Create/Update location
// @route POST /location/update
exports.updateLocation = async (req, res) => {
    try {
        const { latitude, longitude, accuracy, altitude, speed, heading, date } =
            req.body;

        const location = await Location.create({
            employee: req.user.id,
            latitude,
            longitude,
            accuracy,
            altitude,
            speed,
            heading,
            date: date || new Date(),
            source: 'automatic',
        });

        res.status(201).json({
            success: true,
            data: location,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get location history
// @route GET /location/history
exports.getLocationHistory = async (req, res) => {
    try {
        const { employeeId, startDate, endDate, limit = 100 } = req.query;

        const filter = {};
        if (employeeId) {
            filter.employee = employeeId;
        } else {
            filter.employee = req.user.id;
        }

        if (startDate || endDate) {
            filter.date = {};
            if (startDate) filter.date.$gte = new Date(startDate);
            if (endDate) filter.date.$lte = new Date(endDate);
        }

        const locations = await Location.find(filter)
            .limit(parseInt(limit))
            .sort('-timestamp');

        res.status(200).json({
            success: true,
            data: locations,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Get location summary for a date
// @route GET /location/summary/:date
exports.getLocationSummary = async (req, res) => {
    try {
        const { employeeId } = req.query;
        const date = new Date(req.params.date);
        const nextDate = new Date(date.getTime() + 24 * 60 * 60 * 1000);

        const filter = {
            date: {
                $gte: date,
                $lt: nextDate,
            },
        };

        if (employeeId) {
            filter.employee = employeeId;
        } else {
            filter.employee = req.user.id;
        }

        const locations = await Location.find(filter).sort('timestamp');

        res.status(200).json({
            success: true,
            data: locations,
            summary: {
                totalLocations: locations.length,
                startTime: locations[0]?.timestamp,
                endTime: locations[locations.length - 1]?.timestamp,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

// @desc Batch update locations
// @route POST /location/batch
exports.batchUpdateLocations = async (req, res) => {
    try {
        const { locations } = req.body;

        if (!Array.isArray(locations) || locations.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Please provide array of locations',
            });
        }

        const processedLocations = locations.map((loc) => ({
            ...loc,
            employee: req.user.id,
            source: 'automatic',
            date: loc.date || new Date(),
        }));

        const result = await Location.insertMany(processedLocations);

        res.status(201).json({
            success: true,
            message: `${result.length} locations created successfully`,
            data: result,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
