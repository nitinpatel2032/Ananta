// Calculate distance using Haversine formula
exports.getDistance = (coord1, coord2) => {
    const [lon1, lat1] = coord1;
    const [lon2, lat2] = coord2;

    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);

    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * (Math.PI / 180)) *
        Math.cos(lat2 * (Math.PI / 180)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c;

    return distance;
};

// Calculate total distance traveled
exports.calculateTotalDistance = (locations) => {
    if (locations.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < locations.length; i++) {
        const prev = locations[i - 1];
        const curr = locations[i];
        totalDistance += this.getDistance(
            [prev.longitude, prev.latitude],
            [curr.longitude, curr.latitude]
        );
    }

    return totalDistance;
};

// Check if location is within shop
exports.isWithinShopRadius = (location, shop, radiusKm = 0.5) => {
    const distance = this.getDistance(
        [location.longitude, location.latitude],
        shop.geoLocation.coordinates
    );

    return distance <= radiusKm;
};

// Generate geohash for location clustering
exports.getCoordinatesHash = (latitude, longitude, precision = 6) => {
    const latMin = -90, latMax = 90;
    const lngMin = -180, lngMax = 180;

    let geohash = '';
    let isEven = true;
    let bit = 0;
    let ch = 0;

    const base32 = '0123456789bcdefghjkmnpqrstuvwxyz';

    while (geohash.length < precision) {
        if (isEven) {
            const mid = (lngMin + lngMax) / 2;
            if (longitude > mid) {
                ch |= (1 << (4 - bit));
                lngMin = mid;
            } else {
                lngMax = mid;
            }
        } else {
            const mid = (latMin + latMax) / 2;
            if (latitude > mid) {
                ch |= (1 << (4 - bit));
                latMin = mid;
            } else {
                latMax = mid;
            }
        }

        isEven = !isEven;

        if (bit < 4) {
            bit++;
        } else {
            geohash += base32[ch];
            bit = 0;
            ch = 0;
        }
    }

    return geohash;
};
